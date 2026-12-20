/* The existing Android mode picker owns loading, persistence and error recovery. */
(()=>{
 'use strict';
 const home=document.getElementById('layaliLobby');
 if(!home)return;
 const id=key=>document.getElementById(key);
 const fit=()=>{
   const w=home.clientWidth,h=home.clientHeight;
   if(!w||!h)return;
   const unit=Math.min(w/420,h/720);
   home.style.setProperty('--ly-unit',unit+'px');
   home.style.setProperty('--ly-x',w/420+'px');
   home.dataset.short=String(h/w<1.53);
   home.dataset.wide=String(h/w<1.22);
 };
 fit();
 const syncBalance=()=>id('hGoldBtn').dataset.long=String(id('hGold').textContent.trim().length>6);
 new MutationObserver(syncBalance).observe(id('hGold'),{childList:true,characterData:true,subtree:true});
 syncBalance();
 if('ResizeObserver' in window)new ResizeObserver(fit).observe(home);
 else{window.addEventListener('resize',fit);new MutationObserver(fit).observe(id('home'),{attributes:true,attributeFilter:['class']})}
 const group=id('mjModes'),switcher=home.querySelector('.n-switch');
 if(!group)switcher.hidden=true;
 else{
   const choices=[...switcher.querySelectorAll('button')];
   const sync=()=>{
     const pending=id('mjModeValue').textContent.includes('التحميل');
     for(const b of choices){
       const on=b.dataset.mode===group.dataset.mjMode;
       b.setAttribute('aria-pressed',String(on));
       if(b.dataset.mode==='real'){
         b.disabled=pending;
         b.querySelector('span').textContent=pending?'تحميل…':id('mjModeHint').textContent.includes('المحاولة')?'أعد المحاولة':'واقعي';
       }
     }
   };
   id('mjModeOpen').setAttribute('aria-label','إعدادات الطاولة وأسلوب اللعب');
   for(const b of choices)b.addEventListener('click',()=>{
     if(typeof SFX!=='undefined')SFX.tick();
     id(b.dataset.mode==='real'?'mjRealToggle':'mjClassicMode').click();
   });
   const obs=new MutationObserver(sync);
   obs.observe(group,{attributes:true,attributeFilter:['data-mj-mode']});
   for(const k of ['mjModeValue','mjModeHint'])obs.observe(id(k),{childList:true,subtree:true,characterData:true});
   sync();
 }
 const gift=id('lyCollect'),clock=id('hAdCountdown').parentElement;
 const showGift=()=>gift.hidden=clock.hidden;
 new MutationObserver(showGift).observe(clock,{attributes:true,attributeFilter:['hidden']});
 showGift();
 gift.onclick=()=>id('hDaily').click();
})();

/* Ranked and cup overlays must go through their own close/cancel path before navigating. */
window.MJLobbies={
 navigation(panel,close){
  if(typeof navHTML!=='function'||typeof uiNavIcon!=='function')return;
  panel.querySelector('.mj-header').insertAdjacentHTML('beforeend','<button type="button" class="ly-to-home" aria-label="الرئيسية" data-nav="home">'+uiNavIcon('home')+'</button>');
  attachCompetitionGuide(panel);
  panel.insertAdjacentHTML('beforeend',navHTML('home'));
  panel.addEventListener('click',e=>{
   const b=e.target.closest('.ly-journey');
   if(!b)return;
   const open=b.getAttribute('aria-expanded')!=='true';
   b.setAttribute('aria-expanded',String(open));
   if(typeof SFX!=='undefined')SFX.tick();
   const target=open?panel.querySelector('.mj-cup-route'):panel.querySelector('.mj-cup-hero');
   target?.scrollIntoView?.({block:'start',behavior:'instant'});
  });
  uiNavRefreshBadges();
  for(const button of panel.querySelectorAll('[data-nav]')){
   button.addEventListener('click',async()=>{
    const key=button.dataset.nav;
    const destination=NAV_ITEMS.find(item=>item.k===key);
    if(!destination||panel.hidden)return;
    if(typeof SFX!=='undefined')SFX.tick();
    if(await close()&&key!=='home'){destination.go(button);uiNavFocusCurrent()}
   });
  }
 }
};

/* Show the tier associated with the displayed account, including live changes. */
(()=>{
 const root=document.getElementById('rankCard'),label=document.getElementById('lyRankName');
 if(!root||!label)return;
 const score=document.getElementById('hCompetitivePoints'),badge=document.getElementById('rcBadge'),likes=document.getElementById('hPlayerLikes');
 function sync(){
  const points=score.textContent.trim().replaceAll(',','');
  const name=/^\d+$/.test(points)&&typeof rankFor==='function'?rankFor(Number(points)).name:badge.textContent.trim();
  if(label.textContent!==name)label.textContent=name;
  root.dataset.compact=String(score.textContent.length+likes.textContent.length+name.length>16);
  root.setAttribute('aria-label',[name,score.textContent+' نقطة تنافسية',likes.textContent+' إعجاب'].filter(Boolean).join('، '));
 }
 const observer=new MutationObserver(sync);
 for(const el of [score,badge,likes])observer.observe(el,{subtree:true,childList:true,characterData:true});
 sync();
})();


function attachCompetitionGuide(panel){
 const help=document.createElement('button');
 help.type='button';help.className='ly-help';help.textContent='؟';
 help.setAttribute('aria-label','قوانين اللعب');help.setAttribute('aria-haspopup','dialog');
 panel.querySelector('.mj-header').append(help);
 help.onclick=()=>{
  if(panel.hidden||document.querySelector('dialog.ly-guide[open]'))return;
  if(typeof SFX!=='undefined')SFX.tick();
  const cup=panel.id==='majabeedCup'||panel.classList.contains('mjCupPage');
  const face=panel.classList.contains('mjFaceSadu'),modern=panel.classList.contains('mjOpenDuel');
  const name=cup?'كأس مجابيد':face?'وجه لوجه':'اللعب التنافسي';
  const rules=panel.querySelector('.mj-details>div');
  const guide=document.createElement('dialog');
  guide.dir='rtl';guide.className='ly-guide';guide.setAttribute('aria-labelledby','ly-guide-title');
  function line(tag,text){const el=document.createElement(tag);el.textContent=text;guide.append(el);return el;}
  line('h2','قوانين '+name).id='ly-guide-title';
  if(face&&!modern){
   line('p','تستمر المواجهة بشروط الفئة المعروضة عند دخولك. تصل إلى هدف النقاط لتفوز بجائزة الفئة.');
  }else{
   line('p',(face?'لاعب ضد لاعب':'فريقان، كل فريق من لاعبين')+' في جولة كاملة. يفوز الأعلى نقاطًا، وعند تساوي النقاط يفوز الأكثر أوراقًا.');
   if(face){
    line('p','نبحث عن خصم من فئتك أول 5 ثوانٍ، ثم نفتح البحث للفئات الأخرى. مبلغ خصمك لا يغيّر جائزتك.');
    line('p','تُخصم قيمة دخولك عند اكتمال الحضور. إذا فزت تستلم ضعف دخولك، وإذا خسرت تفقد دخولك فقط. التعادل يعيد دخولك.');
   }else if(rules){
    const copy=rules.cloneNode(true);
    copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
    for(const text of copy.textContent.split('\n'))if(text.trim())line('p',text);
   }
  }
  if(panel.id==='mjRanked'&&(!face||modern))line('p','يمكنك إلغاء البحث حتى يكتمل اختيار اللاعبين.');
  const done=line('button','تم');done.type='button';done.autofocus=true;
  done.onclick=()=>guide.close();
  const observer=new MutationObserver(()=>{if(panel.hidden||!panel.querySelector('.mj-lobby,.faceLobby,.faceDetails'))guide.close();});
  guide.onclose=()=>{observer.disconnect();guide.remove();if(!panel.hidden)help.focus({preventScroll:true});};
  guide.onclick=e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();}};
  document.body.append(guide);guide.showModal();
  observer.observe(panel,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
 };
}
