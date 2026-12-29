/* V404: presentation only. Quality is measured by the server, never inferred from Wi-Fi bars. */
(function(root){
 'use strict';
 const LABELS={good:'اتصال جيد',fair:'اتصال متوسط',weak:'اتصال ضعيف',offline:'غير متصل',away:'خارج التطبيق مؤقتًا',unknown:'جودة الاتصال لم تُقَس بعد',bot:'بوت'};
 const LEVELS={good:3,fair:2,weak:1,offline:0,away:0,unknown:0,bot:0};
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function describe(connection,options={}){
  const input=connection&&typeof connection==='object'?connection:{};
  let quality=options.bot===true?'bot':Object.prototype.hasOwnProperty.call(LABELS,input.quality)?input.quality:'unknown';
  // A timestamp is not itself proof of a measured connection. A stale sample loses its good/fair/weak claim.
  const now=Number(options.now),at=Number(input.updatedAt);
  if(['good','fair','weak'].includes(quality)&&Number.isFinite(now)&&Number.isFinite(at)&&now-at>75000)quality='unknown';
  const ms=typeof input.rttMs==='number'&&Number.isFinite(input.rttMs)&&input.rttMs>=0&&input.rttMs<=60000&&['good','fair','weak'].includes(quality)?Math.round(input.rttMs):null;
  const label=LABELS[quality]+(ms!==null?' · زمن الاستجابة '+ms+' مللي ثانية':'');
  return {quality,level:LEVELS[quality],rttMs:ms,label,accessible:(options.name?String(options.name)+' · ':'')+label};
 }
 function badgeHTML(connection,options){
  const d=describe(connection,options),glyph=d.quality==='bot'?'▣':d.quality==='away'?'◷':d.quality==='offline'?'×':d.quality==='unknown'?'—':'';
  return '<span class="uiConnectionBadge" data-quality="'+d.quality+'" role="img" aria-label="'+escape(d.accessible)+'" title="'+escape(d.accessible)+'">'+(glyph?'<span class="uiConnectionGlyph" aria-hidden="true">'+glyph+'</span>':'<span class="uiConnectionBars" aria-hidden="true">'+[1,2,3].map(n=>'<i'+(n<=d.level?' class="lit"':'')+'></i>').join('')+'</span>')+'</span>';
 }
 function paint(anchor,connection,options){
  if(!anchor)return;
  anchor.classList.add('uiConnectionAnchor');
  const d=describe(connection,options),key=d.quality+'|'+d.accessible;
  let badge=Array.from(anchor.children).find(el=>el.classList.contains('uiConnectionBadge'));
  if(badge?.dataset.connectionKey===key)return;
  const temp=document.createElement('template');temp.innerHTML=badgeHTML(connection,options);const next=temp.content.firstElementChild;
  next.dataset.connectionKey=key;
  if(badge)badge.replaceWith(next);else anchor.appendChild(next);
 }
 function paintMajabeed(view,you,connections,now){
  if(!view?.seats?.length)return;
  const count=view.seats.length,ids=['oIdent','oSeatR','oSeat','oSeatL'];
  const base=Math.max(0,view.seats.indexOf(you)),map=connections||view.connections||{};
  ids.forEach((id,k)=>{
   const seat=document.getElementById(id),pid=view.seats[(base+k)%count];
   if(!seat||!pid)return;
   const anchor=seat.querySelector('.avaWrap')||seat.querySelector('.ava');
   paint(anchor,map[pid],{name:view.names?.[pid]||'لاعب',bot:Array.isArray(view.humans)&&!view.humans.includes(pid),now});
  });
 }
 function paintSakka(state,connections,now){
  if(!state?.seats)return;const map=connections||state.connections||{};
  state.seats.forEach((player,seat)=>{
   if(!player)return;
   const el=document.querySelector('#blGame .blSeat[data-seat="'+seat+'"] .blAvatarFrame');
   paint(el,map[player.uid],{name:player.name||'لاعب',bot:player.bot===true,now});
  });
 }
// Shared visual shell for return, match exit and local training exit.
 const icons={"home":"<svg viewBox=\"0 0 24 24\" class=\"tj-home\" aria-hidden=\"true\"><path d=\"M3 11 12 3l9 8m-2-1v11h-5v-7h-4v7H5V10\"/></svg>","play":"<svg viewBox=\"0 0 24 24\" class=\"tj-play\" aria-hidden=\"true\"><path d=\"M4 8h10a6 6 0 0 1 0 12h-4M9 3 4 8l5 5\"/></svg>","leave":"<svg viewBox=\"0 0 24 24\" class=\"tj-leave\" aria-hidden=\"true\"><path d=\"M12 4H4v16h8m-2-8h11m-4-4 4 4-4 4\"/></svg>","door":"<svg viewBox=\"0 0 80 80\" class=\"tj-door\" aria-hidden=\"true\"><path fill=\"#4f2b19\" d=\"M8 72V26L35 7l27 19v46Z\" stroke=\"#fbd681\" stroke-width=\"3\"/><path fill=\"#ffd981\" d=\"M14 68V29l21-15 21 15v39Z\"/><path fill=\"#5a3421\" d=\"M18 68V31l17-12 17 12v37Z\"/><path fill=\"#a46031\" stroke=\"#ffe69f\" stroke-width=\"2.4\" stroke-linejoin=\"round\" d=\"M16 30l23-8v44l-23 9z\"/><path stroke=\"#552d18\" stroke-width=\"1.2\" d=\"M20 30v42m5-44v43m5-45v43m5-45v43\"/><path fill=\"#ffda8c\" d=\"M17 36l21-8v4l-21 8zm0 26 21-8v4l-21 8z\"/><circle cx=\"33\" cy=\"47\" r=\"2.3\" fill=\"#ffe194\"/><path d=\"M45 45h27M61 34l11 11-11 11\" fill=\"none\" stroke=\"#072b20\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"10\"/><path d=\"M45 45h27M61 34l11 11-11 11\" fill=\"none\" stroke=\"#fff1bd\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"5.5\"/></svg>","trim":"<svg viewBox=\"0 0 100 16\" class=\"tj-motif\" aria-hidden=\"true\"><path d=\"M0 8H46M76 8h24\" stroke=\"currentColor\"/><path fill=\"currentColor\" d=\"M43 8l5-4 5 4-5 4zM54 8l7-7 7 7-7 7zM69 8l5-4 5 4-5 4z\"/><path fill=\"#91402e\" d=\"M57 8l4-4 4 4-4 4z\"/></svg>"};
 function action(button,label,symbol,secondary=false){
  button.classList.add('tj-action',secondary?'tj-danger':'tj-primary');
  button.type='button';
  button.innerHTML=icons[symbol]+'<span></span>';
  button.lastElementChild.textContent=label;
 }
 function describe(){
  const mode=root.MajabeedRanked?.returnMode?.();
  const cup=typeof ONL==='object'&&ONL.cup;
  if(cup?.face||/^face(?:-\d+)?$/.test(mode))return ['وجه لوجه','يُحسب خروجك خسارة، ويفوز خصمك بالجائزة.'];
  if(typeof ONL==='object'&&ONL.room&&root.UIFriendlyDuel?.room(ONL.room))return ['ودّي فردي 1 ضد 1','يفوز خصمك بالمواجهة دون مكافأة.'];
  if(mode==='ranked')return ['اللعب التنافسي','يُحسب خروجك خسارة، ويكمل البوت مكانك.'];
  if(mode==='cup')return ['كأس مجابيد','تخسر فرصة من محاولتك الحالية، ويكمل البوت مكانك.'];
  if(typeof G_TIER!=='undefined'&&G_TIER)return ['اللعب التنافسي','يُحسب خروجك خسارة، ويكمل البوت مكانك. تُخصم منك 30 نقطة تنافسية.'];
  const title=cup?'كأس مجابيد':typeof ONL==='object'&&ONL.tournament?'بطولة مجابيد':'جلسة ودّية';
  return [title,'يكمل البوت مكانك حتى نهاية الجولة.'];
 }
 function panel(timed){
  const badge=timed?'<svg class="tj-clock" viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="40" stroke="#ffffff1d"/><circle pathLength="60" cx="45" cy="45" r="40" stroke-linecap="round"/></svg><div role="timer" class="uiReturnCountdown"><b data-return-counter>0</b><small>ثانية</small></div>':icons.door;
  const prefix=timed?'uiReturn':'mjQuit';
  return '<section class="tj-plate '+(timed?'uiReturnPanel':'tj-decision')+'" role="dialog" aria-modal="true" aria-labelledby="'+prefix+'Title" aria-describedby="'+prefix+'Description" tabindex="-1">'+
   '<div class="tj-paper">'+icons.trim+icons.trim+'<div class="tj-badge"><div class="tj-medal">'+badge+'</div></div>'+
   '<h2 id="'+prefix+'Title">'+(timed?'مقعدك بانتظارك':'تغادر المباراة؟')+'</h2><div class="tj-kind"></div>'+
   '<div id="'+prefix+'Description" class="tj-copy"></div>'+
   (timed?'<p class="uiReturnMessage" role="status" aria-live="polite"></p>':'')+
   '<div class="tj-choices">'+(timed?'<button type="button" class="uiReturnAccept"></button><button type="button" class="uiReturnLeave"></button>':'')+
   '</div></div></section>';
 }
 root.MJMatchDialog={action,describe,panel};
 let prompt=null,promptTimer=0,promptSeq=0,restoreFocus=null,inerted=[];
 const clock=()=>Date.now();
 function stopPromptClock(){clearTimeout(promptTimer);promptTimer=0;}
 function hideReturnPrompt(){
  ++promptSeq;stopPromptClock();prompt?.node.remove();prompt=null;
  for(const item of inerted){if(item.node.isConnected&&!item.had)item.node.removeAttribute('inert');}inerted=[];
  if(restoreFocus?.isConnected)try{restoreFocus.focus({preventScroll:true});}catch(_){}restoreFocus=null;
 }
 function setReturnPending(pending,message){
  if(!prompt)return;
  prompt.pending=!!pending;prompt.returnButton.disabled=prompt.pending||prompt.expired;
  prompt.returnButton.lastElementChild.textContent=prompt.pending?'جارٍ العودة…':'العودة إلى المباراة';
  prompt.message.textContent=String(message||'');
 }
 function updateReturnDeadline(deadline){
  const value=Number(deadline);
  if(!prompt||!Number.isFinite(value)||value>=prompt.deadline)return false;
  prompt.deadline=value;tickReturn();return true;
 }
 function tickReturn(){
  stopPromptClock();if(!prompt)return;
  const remaining=Math.max(0,Math.ceil((prompt.deadline-clock())/1000));
  prompt.counter.textContent=String(remaining);
  prompt.panel.style.setProperty('--tj-left',Math.min(60,remaining));
  prompt.panel.toggleAttribute('data-low',remaining<=10);
  if(!remaining&&!prompt.expired){
   prompt.expired=true;prompt.leaveButton.disabled=prompt.returnButton.disabled=true;prompt.message.textContent='انتهت مهلة العودة';
   const fn=prompt.onExpire;try{fn?.();}catch(_){}return;
  }
  if(!document.hidden&&!prompt.expired)promptTimer=setTimeout(tickReturn,Math.min(1000,Math.max(50,prompt.deadline-clock())));
 }
 function showReturnPrompt(options={}){
  const deadline=Number(options.deadline);
  if(!Number.isFinite(deadline))return false;
  root.UISessionDetails?.close();
  hideReturnPrompt();const sequence=promptSeq;
  restoreFocus=document.activeElement;
  const host=document.getElementById('frame')||document.body,node=document.createElement('div');
  node.id='uiReturnPrompt';node.className='uiReturnPrompt';node.dir='rtl';
  // Both steps share this prompt, lease and timer. No new departure on confirmation.
  document.getElementById('quitConfirm')?.classList.add('hidden');
  node.innerHTML=panel(true);
  const card=node.querySelector('.uiReturnPanel'),leaveButton=node.querySelector('.uiReturnLeave');
  card.querySelector('.tj-kind').textContent=describe()[0];
  card.querySelector('.tj-copy').textContent='ارجع قبل انتهاء المهلة، وإلا ستغادر المباراة وتعود للرئيسية.';
  action(card.querySelector('.uiReturnAccept'),'العودة إلى المباراة','play');
  action(leaveButton,'الخروج للرئيسية','home',true);
  for(const child of Array.from(host.children)){inerted.push({node:child,had:child.hasAttribute('inert')});child.setAttribute('inert','');}
  host.appendChild(node);
  prompt={node,panel:card,leaveButton,deadline,onExpire:options.onExpire,expired:false,pending:false,counter:node.querySelector('[data-return-counter]'),message:node.querySelector('.uiReturnMessage'),returnButton:node.querySelector('.uiReturnAccept')};
  prompt.returnButton.onclick=()=>{if(!prompt||promptSeq!==sequence||prompt.pending||prompt.expired)return;if(clock()>=prompt.deadline){tickReturn();return;}setReturnPending(true);try{options.onReturn?.();}catch(_){setReturnPending(false,'تعذّر الاتصال؛ حاول مجددًا خلال المهلة.');}};
  let confirmAfter=null;
  leaveButton.onclick=()=>{
   if(!prompt||promptSeq!==sequence||prompt.expired)return;
   if(clock()>=prompt.deadline){tickReturn();return;}
   if(confirmAfter===null){
    const [mode,warning]=describe();
    card.querySelector('.tj-kind').textContent=mode;
    card.querySelector('h2').textContent='تغادر المباراة؟';
    card.querySelector('.tj-copy').textContent=warning;
    action(leaveButton,'تأكيد الخروج','leave',true);
    confirmAfter=clock()+350;
    (prompt.returnButton.disabled?card:prompt.returnButton).focus({preventScroll:true});
    return;
   }
   if(clock()<confirmAfter||leaveButton.disabled)return;
   leaveButton.disabled=true;
   try{options.onLeave?.();}catch(_){leaveButton.disabled=false;}
  };
  tickReturn();if(prompt)card.focus({preventScroll:true});return true;
 }
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPromptClock();else tickReturn();});
  document.addEventListener('keydown',event=>{
   if(!prompt)return;
   const inside=prompt.node.contains(event.target);
   if(!inside){event.preventDefault();event.stopImmediatePropagation();prompt.node.querySelector('.uiReturnPanel').focus();return;}
   // Keep global table shortcuts from consuming keys while the dialog owns focus.
   // Default button keyboard activation remains available unless explicitly prevented below.
   event.stopImmediatePropagation();
   if(event.key==='Tab'){
    const items=Array.from(prompt.node.querySelectorAll('button')).filter(el=>!el.disabled),index=items.indexOf(document.activeElement);
    event.preventDefault();if(items.length)items[index<0?(event.shiftKey?items.length-1:0):(index+(event.shiftKey?-1:1)+items.length)%items.length].focus();
   }else if(event.key==='Escape'){event.preventDefault();}
  },true);
 }
 root.UIConnectionQuality={describe,badgeHTML,paintMajabeed,paintSakka,showReturnPrompt,hideReturnPrompt,setReturnPending,updateReturnDeadline};
})(typeof window!=='undefined'?window:globalThis);
