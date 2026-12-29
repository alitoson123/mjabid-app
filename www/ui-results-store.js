/* v320 presentation: reads existing rewards; never grants gold, XP or rank. */
'use strict';
const UI_RESULT={online:null,local:null};
const UI_SHOP={tab:'main'};
let uiArtSerial=0;
function uiGoldCoin(){return '<img class="uiGoldCoin" src="ui-art/gold-coin.svg" alt="" aria-hidden="true" width="32" height="32">';}
function uiShopIcon(kind){
  const paths={themes:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="m12 7 3 5-3 5-3-5 3-5Z"/>',gold:'<ellipse cx="12" cy="7" rx="8" ry="4"/><path d="M4 7v5c0 2 4 4 8 4s8-2 8-4V7M4 12v5c0 2 4 4 8 4s8-2 8-4v-5"/>'};
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+paths[kind]+'</svg>';
}
function uiGoldArt(size){
  const id='uiGold'+(++uiArtSerial),n=Math.max(0,Math.min(4,size));
  const coin=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="3" rx="14" ry="7" fill="#9b5717"/><ellipse rx="14" ry="7" fill="url(#${id})" stroke="#ffe2a0"/><ellipse rx="9" ry="4" fill="none" stroke="#b87b26"/><path d="m-2-3 4 3-4 3-3-3Z" fill="#c28b32"/></g>`;
  const stack=(x,y,h)=>Array.from({length:h},(_,i)=>coin(x,y-i*5)).join('');
  let shape=stack(56,76,2)+coin(80,80,.8);
  if(n===1)shape=stack(39,78,4)+stack(69,80,6)+coin(88,83,.8);
  if(n===2)shape='<path d="m43 28 10 9-15 26Q28 91 61 91t24-28L69 37l10-9-10-5-8 5-8-5Z" fill="#b98132" stroke="#edc572" stroke-width="2"/><path d="M50 39h22M47 45q14 5 28 0" stroke="#624923" stroke-width="4"/><path d="m61 53 12 16-12 14-12-14Z" fill="#f3d28b"/>'+stack(29,85,3)+coin(83,88);
  if(n>=3)shape='<path d="M24 51V35q38-22 76 0v19" fill="#714428" stroke="#d4a252" stroke-width="3"/><path d="M24 34q38-17 76 0M39 28v26m45-26v26" fill="none" stroke="#e2b568" stroke-width="4"/>'+stack(41,57,4)+stack(66,56,n===4?7:4)+stack(89,58,3)+'<path d="M19 56h87l-7 36H25Z" fill="#64462a" stroke="#e1b974" stroke-width="3"/><path d="m32 57 5 35m50-35-5 35M20 63h84" stroke="#bb863c" stroke-width="4"/><rect x="54" y="60" width="17" height="19" rx="3" fill="#f2d48b"/><path d="m62 64 4 6-4 5-4-5Z" fill="#8f6225"/>'+(n===4?coin(20,87)+coin(105,87,.8)+coin(86,99,.7):'');
  return `<svg class="uiGoldArt" viewBox="0 0 124 110" aria-hidden="true"><defs><linearGradient id="${id}" x2=".6" y2="1"><stop stop-color="#fff1b7"/><stop offset=".5" stop-color="#efc563"/><stop offset="1" stop-color="#bd7b22"/></linearGradient></defs><ellipse cx="62" cy="96" rx="48" ry="8" fill="#000" opacity=".1"/>${shape}<path d="m99 18 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#d6a450" opacity="${n?1:.4}"/></svg>`;
}
function uiResultArt(kind){
  const friendly=kind==='friendly';
  return '<svg viewBox="0 0 160 120" aria-hidden="true"><circle cx="80" cy="61" r="48" fill="none" stroke="currentColor" opacity=".25"/><circle cx="80" cy="61" r="41" fill="none" stroke="currentColor" opacity=".12"/><g fill="none" stroke="currentColor" stroke-width="2"><path d="M35 89q-22-18-11-41m101 41q22-18 11-41M29 78l-10-2m8-8-10-4m12-5-9-6m111 25 10-2m-8-8 10-4m-12-5 9-6"/></g><g fill="#fff1d3" stroke="#d2af6e" stroke-width="1.5"><rect x="48" y="25" width="43" height="65" rx="6" transform="rotate(-17 70 60)"/><rect x="69" y="25" width="43" height="65" rx="6" transform="rotate(15 90 60)"/></g><path d="m88 43 12 18-12 18-12-18Z" fill="#285442"/><path d="M62 40c-5-9-14-1-6 7l6 6 6-6c8-8-1-16-6-7Z" fill="#ad694b"/>'+(friendly?'<path d="M62 96q18 12 36-1" fill="none" stroke="currentColor" stroke-width="2"/>':'<path d="m59 89 7-13 14 9 14-9 7 13-4 16H63Z" fill="#eac77f" stroke="#cba464"/><path d="M66 100h28" stroke="#937239"/>')+'</svg>';
}
function uiRewardSnapshot(){return {gold:ST.n('gold'),xp:ST.n('xp'),rank:ST.n('rank'),level:ST.n('level')||1};}
function uiRewardDelta(value){return (value>0?'+':value<0?'−':'')+toH(Math.abs(value));}
function uiAnimateRewardNumber(el,value,format=toH){
  if(!el||!Number.isFinite(value))return;
  if(el._uiFrame&&el._uiTarget===value)return;
  const from=Number.isFinite(el._uiValue)?el._uiValue:value;
  if(el._uiFrame)cancelAnimationFrame(el._uiFrame);
  el._uiTarget=value;
  const finish=()=>{el._uiValue=value;el.textContent=format(value);el._uiFrame=0;};
  if(from===value||document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  const start=performance.now();
  const step=now=>{const p=Math.min(1,(now-start)/850),n=Math.round(from+(value-from)*(1-Math.pow(1-p,3)));el._uiValue=n;el.textContent=format(n);if(p<1)el._uiFrame=requestAnimationFrame(step);else finish();};
  el._uiFrame=requestAnimationFrame(step);
}
function uiShowResultRewards(scope){
  const model=UI_RESULT[scope];if(!model||!model.seated)return;
  const p=scope==='online'?'o':'l';
  for(const [field,label] of [['gold','Gold'],['rank','Rank']]){
    const total=document.getElementById(p+'My'+label+'Num');
    const delta=document.getElementById(p+'My'+label+'Delta');
    if(!total)continue;
    if(scope==='online'&&model.preparing&&!model.revealed)total.textContent=toH(model.current[field]);
    else uiAnimateRewardNumber(total,model.current[field]);
    if(delta){
      const amount=scope==='online'?model.delta[field]:model.current[field]-model.base[field];
      delta.classList.toggle('is-pending',amount===null);delta.classList.toggle('is-negative',amount<0);
      if(amount===null){delta.textContent='بانتظار التأكيد';delta._uiValue=0;}
      else if(scope==='online'&&model.preparing&&!model.revealed)delta.textContent=uiRewardDelta(amount);
      else uiAnimateRewardNumber(delta,amount,uiRewardDelta);
    }
  }
  const fill=document.getElementById(p+'XpFill');if(fill)fill.style.width=((Math.max(0,model.current.xp)%100))+'%';
  const level=document.getElementById(p+'XpLevel');if(level)level.textContent='المستوى '+toH(model.current.level);
  const note=document.getElementById(p+'RewardNote');
  if(note)note.textContent=scope!=='online'?'رصيدك بعد الجولة':model.synced?'تم تأكيد النتيجة · رصيدك الحالي':model.fetching?'جارٍ التحقق من المكافأة…':model.exhausted?'لم يكتمل تأكيد المكافأة بعد. حدّث الرصيد للتحقق.':'بانتظار تأكيد مكافأة الجولة…';
  if(scope==='online')uiResultFeeLine(model);
  window.MajabeedTicket?.update(scope);
  const refresh=document.getElementById('oRewardRefresh');
  if(scope==='online'&&refresh){refresh.hidden=model.synced||!model.financial;refresh.disabled=!!model.fetching;refresh.onclick=()=>{if(typeof uiRequestWalletSync==='function')uiRequestWalletSync();pullServerStats(0);};}
}
function uiSetupResult(scope,opts){
  const online=scope==='online',p=online?'o':'l',root=document.getElementById(online?'oOver':'results');
  root.dataset.outcome=opts.draw?'draw':opts.won?'win':'loss';
  root.dataset.kind=online&&ONL.cup?'majabeed-cup':online&&ONL.tournament?'tournament':opts.competitive?'competitive':online?'friendly':'practice';
  root.dataset.financial=String(!!opts.competitive||!!opts.friendlyPaid);
  const kind=document.getElementById(p+'ResultKind');
  if(kind)kind.textContent=online&&ONL.cup?'نتيجة كأس مجابيد':online&&ONL.tournament?'بطولة التاسعة · نتيجة المباراة':opts.watching?'مشاهدة · نهاية الجولة':opts.competitive?'نتيجة اللعب التنافسي':online?'جمعتكم أحلى · جلسة ودية':'تدريب · نهاية الجولة';
  const art=document.getElementById(p+'ResultArt');if(art)art.innerHTML=uiResultArt(online&&!opts.competitive?'friendly':'competitive');
  const goldIcon=document.querySelector('#'+p+'GoldReward .uiRewardIcon');if(goldIcon)goldIcon.innerHTML=uiGoldCoin();
  const title=document.getElementById(online?'oResTtl':'resTtl');
  title.textContent=opts.watching?'اكتملت الجولة':opts.draw?'تعادل يليق بكم':opts.won?'يا سلام على الفوز!':'نعوّضها الجاية';
  document.getElementById(p+'MyStats').classList.toggle('hidden',!!opts.watching||(online&&!opts.competitive&&!opts.friendlyPaid));
  const rank=document.getElementById('oRankReward');if(online&&rank)rank.classList.toggle('hidden',!opts.competitive);
  if(online)for(const el of document.querySelectorAll('#oMyStats .uiRewardXp, #oMyStats .uiXpProgress'))el.classList.toggle('hidden',!!opts.friendlyPaid);
}
function uiBeginOnlineResult(r,seated,key){
  if(UI_RESULT.online&&UI_RESULT.online.key===key){uiReceiveResultReward(ONL.reward);return;}
  uiCancelResultPreparation();
  const base=uiRewardSnapshot();
  const draw=!!r.draw||r.winnerTeam==='draw',won=r.mode==='team'?r.teams?.[r.winnerTeam]?.includes(ONL.you):r.winner===ONL.you;
  const competitive=!ONL.cup&&!ONL.league&&!ONL.tournament&&!!r.tier?.fee;
  const friendlyPaid=!ONL.cup&&!ONL.league&&!ONL.tournament&&!competitive&&!!uiFriendlyEconomy(ONL.friendlyEconomy)&&ONL.friendlyEconomy.freeParticipation!==true;
  UI_RESULT.online={key,seated,uid:FB.user?.uid,rewardKey:ONL.reward?.key||null,base,current:{...base},synced:false,competitive,friendlyPaid,financial:competitive||friendlyPaid,won:!!won&&!draw,
    receiptStatus:ONL.reward?.status||null,received:{entry:null,gold:!friendlyPaid&&(draw||!won||r.tier?.win===0)?0:null,rank:!friendlyPaid&&draw?0:null},entry:null,payout:null,delta:{gold:null,rank:null},applied:{},revision:0,lastReadRevision:-1,fetching:false,exhausted:false};
  for(const label of ['Gold','Xp','Rank'])for(const suffix of ['Num','Delta']){const el=document.getElementById('oMy'+label+suffix);if(el){if(el._uiFrame)cancelAnimationFrame(el._uiFrame);el._uiFrame=0;el._uiValue=suffix==='Num'?base[label.toLowerCase()]:0;}}
  uiReceiveResultReward(ONL.reward);
  uiShowResultRewards('online');
}
function uiReceiveResultReward(receipt){
  const m=UI_RESULT.online;
  if(!m||!m.seated||!receipt||receipt.key!==m.rewardKey||FB.user?.uid!==m.uid)return;
  if(m.friendlyPaid&&receipt.kind!=='friendly')return;
  let changed=false;
  if(receipt.status&&m.receiptStatus!==receipt.status){m.receiptStatus=receipt.status;changed=true;}
  for(const field of ['entry','gold','rank'])if(Number.isSafeInteger(receipt[field]?.delta)&&(field!=='entry'||receipt[field].delta<=0)&&m.received[field]!==receipt[field].delta){m.received[field]=receipt[field].delta;changed=true;}
  if(changed){m.revision++;m.synced=false;m.exhausted=false;}
  if(typeof UI_WALLET!=='undefined'&&UI_WALLET.lastSnapshot)uiResultWallet(UI_WALLET.lastSnapshot);
}
// Use totals from the same confirmed server transaction; do not infer an award from balance differences.
function uiResultWallet(wallet){
  const m=UI_RESULT.online;
  if(!m||!m.seated||!m.financial||m.receiptStatus!=='confirmed'||wallet?.uid!==m.uid||wallet.resultKey!==m.rewardKey||ONL.status!=='over')return;
  m.lastReadRevision=m.revision;
  uiResultServerStats(wallet.gold,wallet.rank,{key:m.key,uid:m.uid,revision:m.revision});
}
function uiResultReadToken(){
  const m=UI_RESULT.online;if(!m?.seated||!m.financial||ONL.status!=='over'||FB.user?.uid!==m.uid)return null;
  m.lastReadRevision=m.revision;m.fetching=true;m.exhausted=false;uiShowResultRewards('online');
  return {key:m.key,uid:m.uid,revision:m.revision};
}
function uiResultNeedsRead(){const m=UI_RESULT.online;return !!(m?.seated&&m.financial&&ONL.status==='over'&&FB.user?.uid===m.uid&&m.lastReadRevision<m.revision);}
function uiResultReadFinished(token){
  const m=UI_RESULT.online;if(!token||!m||m.key!==token.key||FB.user?.uid!==token.uid)return;
  m.fetching=false;m.exhausted=!m.synced;uiShowResultRewards('online');
}
function uiPresentOnlineResult(r,seated){
  if(UI_RESULT.online&&UI_RESULT.online.presented)return;
  if(UI_RESULT.online)UI_RESULT.online.presented=true;
  const won=r.mode==='team'?r.winnerTeam===r.teams.findIndex(t=>t.includes(ONL.you)):r.winner===ONL.you;
  uiSetupResult('online',{competitive:!!UI_RESULT.online?.competitive,friendlyPaid:!!UI_RESULT.online?.friendlyPaid,won,draw:r.draw||r.winnerTeam==='draw',watching:!seated});
}
function uiResultLocalXp(){
  const model=UI_RESULT.online;if(!model||!model.seated)return;
  model.current.xp=ST.n('xp');model.current.level=ST.n('level')||1;
  uiShowResultRewards('online');
}
function uiResultServerStats(gold,rank,token){
  const model=UI_RESULT.online;
  if(!model||!model.seated||ONL.status!=='over'||!token||token.key!==model.key||token.uid!==FB.user?.uid||token.revision!==model.revision)return;
  if(!Number.isSafeInteger(gold)||!Number.isSafeInteger(rank))return;
  model.current.gold=gold;model.current.rank=rank;
  model.entry=model.received.entry;model.payout=model.received.gold;
  const netGold=model.entry!==null&&model.payout!==null?model.entry+model.payout:null;
  for(const [field,label] of [['gold','Gold'],['rank','Rank']]){
    const amount=field==='gold'?netGold:model.received[field];if(amount===null)continue;
    model.delta[field]=amount;
    if(!model.applied[field]){
      model.applied[field]=true;
      const total=document.getElementById('oMy'+label+'Num');
      if(total){if(total._uiFrame)cancelAnimationFrame(total._uiFrame);total._uiFrame=0;total._uiValue=Math.max(0,model.current[field]-amount);}
      const box=document.getElementById('o'+label+'Reward');
      if(amount>0&&box){box.classList.remove('is-gaining');void box.offsetWidth;box.classList.add('is-gaining');}
    }
  }
  model.current.xp=ST.n('xp');model.current.level=ST.n('level')||1;
  model.synced=(model.friendlyPaid?model.receiptStatus==='confirmed'&&model.delta.rank===0:model.receiptStatus!=='pending'&&model.delta.rank!==null)&&model.delta.gold!==null;
  uiShowResultRewards('online');uiTryRevealOnlineResult();
}
// v332: prepare one complete result off-screen; the only deadline belongs to this visible client.
function uiResultFeeLine(m){
  const line=document.getElementById('oFeeWinLine');if(!line)return;
  const visible=m.financial&&m.seated;line.classList.toggle('hidden',!visible);if(!visible)return;
  const amount=n=>n===null?'غير مؤكد':uiRewardDelta(n);
  line.innerHTML='<span>'+(m.friendlyPaid?'رسوم الجلسة المحتسبة':'رسوم الدخول')+' <bdi>'+amount(m.entry)+'</bdi>'+uiGoldCoin()+'</span>'+(m.won?'<span>الجائزة <bdi>'+amount(m.payout)+'</bdi>'+uiGoldCoin()+'</span>':'');
}
function uiResultIsCurrent(m){return !!(m&&UI_RESULT.online===m&&ONL.status==='over'&&FB.user?.uid===m.uid);}
function uiCancelResultPreparation(){
  const m=UI_RESULT.online;if(!m)return;
  if(m.prepareTimer)clearTimeout(m.prepareTimer);m.prepareTimer=null;
  for(const done of m.assetCleanups||[])done();m.assetCleanups=[];m.preparing=false;
}
function uiPrepareOnlineResult(){
  const m=UI_RESULT.online;if(!m||m.preparing||m.revealed)return;
  m.preparing=true;m.contentReady=false;m.assetCleanups=[];
  const root=document.getElementById('oOver'),loading=document.getElementById('oResultLoading');
  if(window.MajabeedTicket){loading.hidden=true;return;}
  root.dataset.ready='false';root.setAttribute('aria-busy','true');loading.hidden=false;
  document.getElementById('oResultLoadingBack').onclick=()=>document.getElementById('oMenu').click();
  m.prepareTimer=setTimeout(()=>{if(uiResultIsCurrent(m)){m.timedOut=true;uiTryRevealOnlineResult();}},8000);
}
function uiFinishOnlineResultContent(ranksReady){
  const m=UI_RESULT.online;if(!m?.preparing||m.contentStarted)return;m.contentStarted=true;
  if(window.MajabeedTicket){uiTryRevealOnlineResult();return;}
  Promise.resolve(ranksReady).catch(()=>{}).then(()=>{if(uiResultIsCurrent(m)&&m.preparing){m.rowsReady=true;uiTryRevealOnlineResult();}});
}
function uiWaitResultImages(m){
  m.assetsStarted=true;
  const badge=document.getElementById('oRankBadge_'+ONL.you);if(badge&&m.competitive&&m.synced)badge.innerHTML=rankBadgeHTML(m.current.rank,10);
  const images=Array.from(document.querySelectorAll('#oOver #resCard img'));
  const assets=images.map(img=>window.MajabeedImages&&img.getAttribute?.('data-mj-avatar')?MajabeedImages.prepare(img):img.complete?Promise.resolve():new Promise(resolve=>{
    const done=()=>{img.removeEventListener('load',done);img.removeEventListener('error',done);resolve();};
    img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true});m.assetCleanups.push(done);
  }));
  Promise.allSettled(assets).then(()=>{if(uiResultIsCurrent(m)&&m.preparing){m.contentReady=true;uiTryRevealOnlineResult();}});
}
function uiDeferResultRankToast(from,to){
  const m=UI_RESULT.online;if(!uiResultIsCurrent(m))return false;
  if(window.MajabeedTicket&&m.revealed)return true;
  if(!m.preparing||m.revealed)return false;
  m.rankChange={from:m.rankChange?.from??from,to};return true;
}
function uiTryRevealOnlineResult(){
  const m=UI_RESULT.online;if(!uiResultIsCurrent(m)||!m.preparing||m.revealed)return;
  if(!window.MajabeedTicket&&!m.timedOut){
    if(!m.rowsReady||(m.seated&&m.financial&&!m.synced))return;
    if(!m.assetsStarted){uiWaitResultImages(m);return;}
    if(!m.contentReady)return;
  }
  m.revealed=true;
  if(m.timedOut&&!m.synced)m.exhausted=true;
  uiCancelResultPreparation();
  const root=document.getElementById('oOver');root.dataset.ready='true';root.setAttribute('aria-busy','false');root.scrollTop=0;
  document.getElementById('oResultLoading').hidden=true;
  uiShowResultRewards('online');
  if(window.MajabeedTicket)MajabeedTicket.show('online');
  else{if(m.seated&&m.won&&typeof SFX!=='undefined')SFX.win();
  if(m.rankChange)showRankChangeToast(m.rankChange.from,m.rankChange.to);}
}
function uiPresentLocalResult(won,draw){
  G._ticketOutcome={won,draw};
  const base=G._uiRewardBase||uiRewardSnapshot();
  UI_RESULT.local={seated:true,base,current:uiRewardSnapshot(),synced:true};
  for(const label of ['Gold','Xp']){const el=document.getElementById('lMy'+label+'Num');if(el){if(el._uiFrame)cancelAnimationFrame(el._uiFrame);el._uiValue=base[label.toLowerCase()];}}
  uiSetupResult('local',{won,draw,competitive:!!G._tierResult,watching:false});
  uiShowResultRewards('local');
  if(UI_RESULT.local.current.gold>base.gold){const box=document.getElementById('lGoldReward');box.classList.remove('is-gaining');void box.offsetWidth;box.classList.add('is-gaining');}
  window.MajabeedTicket?.show('local');
}

// Use the same shop routes for top tabs, the gold balance and the main storefront.
const shopPages = ['jokers','themes','main','gold','plus'];
function uiOpenShop(tab){
  if(!SHOW_STORE)return;
  KhatfaScenes.reset();
  uiSelectShopTab(tab);
  renderAdRewardBtn();
  show('shop');mountNav('shop','shop');
}
function uiSelectShopTab(tab){
  if(!SHOW_STORE)return;
  UI_SHOP.tab=shopPages.includes(tab)?tab:'main';
  const shop=document.getElementById('shop');
  shop.querySelector('.uiStoreScroll').scrollTop=0;
  uiRenderShop();
  if(UI_SHOP.tab==='plus'){
    uiBenefitSlide(0);
    window.VipClient?.refresh().catch(()=>{});
  }
}
function uiRenderShop(){
  if(!SHOW_STORE)return;
  const shop=document.getElementById('shop'),page=UI_SHOP.tab;
  document.getElementById('shopGold').textContent=toH(ST.n('gold'));
  shop.dataset.section=page;
  for(const tab of shop.querySelectorAll('.uiStoreTabs [data-shop]')){
    const on=tab.dataset.shop===page;
    tab.setAttribute('aria-selected',String(on));
    tab.classList.toggle('active',on);
    tab.tabIndex=on?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).classList.toggle('hidden',!on);
  }
  if(page==='jokers')window.MajabeedJokers?.render();
  if(page==='themes')KhatfaScenes.render();
  if(page==='gold'){
    const art=shop.querySelector('.mjGoldArt');
    if(!art.firstElementChild)art.innerHTML=uiGoldArt(4);
    renderGoldPackages();
  }
  if(page==='plus')window.VipClient?.showPlans();
}
async function uiRenderGoldPackages(){
  const wrap=document.getElementById('goldPkgList');if(!wrap)return;
  wrap.hidden=false;
  try{
    await window.NativeShop.renderGold(wrap);
    wrap.querySelectorAll('.uiGoldPackage').forEach((button,index)=>{
      if(!button.querySelector('.uiGoldArt'))button.insertAdjacentHTML('afterbegin',uiGoldArt(index));
    });
  }catch{wrap.textContent='تعذّر تحميل المتجر. أعد فتح تبويب الذهب للمحاولة.';}
}

// The benefit carousel previews planned features. Prices come from StoreKit.
function uiBenefitSlide(index){
  const wrap=document.getElementById('mjBenefits');
  const views=wrap.querySelectorAll('[data-benefit-page]');
  const current=(index+views.length)%views.length;
  wrap.dataset.current=String(current);
  views.forEach((view,i)=>view.hidden=i!==current);
  wrap.querySelectorAll('.mjSlideDots button').forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===current)));
}
(()=>{
  const shop=document.getElementById('shop');
  const tabs=shop.querySelector('.uiStoreTabs');
  const card=document.getElementById('mjBenefits');
  const advance=n=>uiBenefitSlide(Number(card.dataset.current)+n);
  shop.addEventListener('click',e=>{
    const tab=e.target.closest('[data-shop]');
    if(tab){
      uiSelectShopTab(tab.dataset.shop);
      if(!tabs.contains(tab))tabs.querySelector('[aria-selected=true]').focus({preventScroll:true});
    }
    const item=e.target.closest('[data-slide]');
    if(item)uiBenefitSlide(Number(item.dataset.slide));
    const arrow=e.target.closest('[data-slide-step]');
    if(arrow)advance(Number(arrow.dataset.slideStep));
  });
  tabs.addEventListener('keydown',e=>{
    const i=shopPages.indexOf(UI_SHOP.tab),n=shopPages.length;
    const next={Home:0,End:n-1,ArrowRight:(i+n-1)%n,ArrowLeft:(i+1)%n}[e.key];
    if(next==null)return;
    e.preventDefault();uiSelectShopTab(shopPages[next]);tabs.querySelector('[aria-selected=true]').focus();
  });
  let origin;
  card.addEventListener('pointerdown',e=>{
    origin=e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  });
  card.addEventListener('pointercancel',()=>{origin=null});
  card.addEventListener('pointerup',e=>{
    if(!origin||e.pointerId!==origin.id)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y;origin=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){
      advance(Math.sign(dx));
      if(e.isTrusted)SFX.tick();
      const block=event=>{
        if(event.isTrusted&&event.detail&&event.pointerId===e.pointerId){
          event.preventDefault();event.stopImmediatePropagation();
        }
      };
      window.addEventListener('click',block,{capture:true,once:true});
      setTimeout(()=>window.removeEventListener('click',block,true),100);
    }
  });
})();
