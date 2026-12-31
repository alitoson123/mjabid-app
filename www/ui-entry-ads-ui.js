/* One shared entry allowance, presented by the same gate that authorizes entry. */
(function(root){
 'use strict';
 if(!root.MajabeedEntryAds?.create)return;
 const selectors='#hOnl,#hSessions,#hTournament,#mjRanked [data-rk="join"],#majabeedCup [data-mc="start"],#majabeedCup [data-mc="join"],#blHomeMenu [data-bl="competitive"],#blHomeMenu [data-bl="sessions"],#blHomeMenu [data-bl="createDialog"],#blModal [data-bl="create"]';
 const plusBadgeSelectors='#hOnl,#blHomeMenu [data-bl="competitive"]';
 const account=()=>typeof FB!=='undefined'?FB.user?.uid||null:null;
 let gate=null,queued=false,serial=0,lastAdCancelled=false;
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
 function chooseEntry({isCurrent}){
  if(document.hidden||!isCurrent())return Promise.resolve('cancel');
  // This explicit offer can attach to an existing load without presenting it.
  root.MajabeedRewardedAd?.preload?.();
  return new Promise(resolve=>{
   const previous=document.activeElement,host=document.getElementById('frame'),wasInert=host?.inert;
   const overlay=document.createElement('section');overlay.className='mjEntryOffer';overlay.id='mjEntryOffer';
   overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','mjEntryOfferTitle');overlay.setAttribute('aria-describedby','mjEntryOfferText');
   overlay.innerHTML='<div class="mjEntryOfferPanel" dir="rtl"><button type="button" class="mjEntryOfferClose" aria-label="إغلاق">×</button><span class="mjEntryOfferMark" aria-hidden="true">♠</span><span class="mjEntryOfferPlus">مجابيد بلس</span><h2 id="mjEntryOfferTitle">هل تريد اللعب دون إعلانات؟</h2><p id="mjEntryOfferText">أكمل مشاهدة الإعلان لتلعب الآن وتحصل على فرصتين إضافيتين دون إعلان.</p><button type="button" class="mjEntryOfferSubscribe">مزايا بلس · قريبًا</button><button type="button" class="mjEntryOfferWatch">شاهد الإعلان والعب</button></div>';
   document.body.append(overlay);if(host)host.inert=true;
   let done=false,timer;
   const valid=()=>!document.hidden&&isCurrent();
   overlay.majabeedAdIsCurrent=()=>!done&&valid();
   function finish(choice){
    if(done)return;done=true;
    if(!valid())choice='cancel';
    clearInterval(timer);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pause',cancel);
    root.removeEventListener('pagehide',cancel);root.removeEventListener('popstate',cancel);root.removeEventListener('keydown',keyboard,true);
    if(choice==='watch'){
     // Hand off the current explicit intent to the loading dialog in the same
     // turn. A native init callback between these two dialogs must still see it.
     overlay.majabeedAdIsCurrent=valid;
     overlay.querySelectorAll('button').forEach(button=>{button.disabled=true;});
     setTimeout(()=>overlay.remove(),0);
    }else overlay.remove();
    if(host)host.inert=wasInert;
    if(choice!=='store'&&previous?.isConnected&&!document.hidden)previous.focus?.({preventScroll:true});
    resolve(choice);
   }
   function cancel(){finish('cancel');}
   function visibility(){if(document.hidden)cancel();}
   function keyboard(event){
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cancel();return;}
    if(event.key!=='Tab')return;
    const controls=[...overlay.querySelectorAll('button')],first=controls[0],last=controls.at(-1);
    if(!overlay.contains(document.activeElement)||event.shiftKey&&document.activeElement===first){event.preventDefault();(event.shiftKey?last:first).focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
   }
   overlay.querySelector('.mjEntryOfferClose').onclick=cancel;
   overlay.querySelector('.mjEntryOfferSubscribe').onclick=()=>finish('store');
   overlay.querySelector('.mjEntryOfferWatch').onclick=()=>finish('watch');
   overlay.onclick=event=>{if(event.target===overlay)cancel();};
   document.addEventListener('visibilitychange',visibility);document.addEventListener('pause',cancel);
   root.addEventListener('pagehide',cancel);root.addEventListener('popstate',cancel);root.addEventListener('keydown',keyboard,true);
   // A changed account or destination invalidates this choice, even without a click.
   timer=setInterval(()=>{if(!valid())cancel();},200);
   overlay.querySelector('.mjEntryOfferSubscribe').focus({preventScroll:true});
  });
 }
 async function showEntryAd(options){
  lastAdCancelled=false;
  document.getElementById('mjEntryOffer')?.remove();
  let cancelled=false;
  const current=()=>!cancelled&&!document.hidden&&options.isCurrent();
  if(!current())return false;
  const overlay=document.createElement('section'),previous=document.activeElement;
  overlay.className='mjEntryOffer';overlay.id='mjEntryLoading';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','mjEntryLoadingTitle');
  overlay.innerHTML='<div class="mjEntryOfferPanel" dir="rtl"><h2 id="mjEntryLoadingTitle">إعلان الدخول</h2><p role="status" aria-live="polite">بعد اكتمال المشاهدة تحصل على فرصتين إضافيتين.</p><button type="button" class="mjEntryOfferWatch">إلغاء</button></div>';
  const host=document.getElementById('frame'),wasInert=host?.inert;
  overlay.majabeedAdIsCurrent=current;
  document.body.append(overlay);if(host)host.inert=true;
  function presenting(){return root.MajabeedAdSafety?.presenting===true;}
  function cancel(){if(presenting())return;cancelled=true;lastAdCancelled=true;root.MajabeedRewardedAd?.cancelPending?.();}
  function visibility(){if(document.hidden)cancel();}
  const button=overlay.querySelector('button');button.onclick=cancel;
  function keyboard(event){if(presenting())return;if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cancel();}else if(event.key==='Tab'){event.preventDefault();button.focus();}}
  root.addEventListener('keydown',keyboard,true);
  root.addEventListener('popstate',cancel);root.addEventListener('pagehide',cancel);
  document.addEventListener('pause',cancel);document.addEventListener('visibilitychange',visibility);
  const paint=()=>{const state=root.MajabeedAds?.getState('rewarded');overlay.hidden=state?.status==='presenting';};
  const unsubscribe=root.MajabeedAds?.subscribe(paint);paint();button.focus({preventScroll:true});
  try{return (await root.MajabeedRewardedAd?.show({purpose:'entry',isCurrent:()=>current()&&!root.VipClient?.active?.()}))===true;}
  finally{unsubscribe?.();root.removeEventListener('keydown',keyboard,true);root.removeEventListener('popstate',cancel);root.removeEventListener('pagehide',cancel);document.removeEventListener('pause',cancel);document.removeEventListener('visibilitychange',visibility);overlay.remove();if(host)host.inert=wasInert;if(previous?.isConnected&&!document.hidden)previous.focus?.({preventScroll:true});}
 }
 gate=root.MajabeedEntryAds.create({
  getUser:account,
  isNative:()=>!!root.Capacitor?.isNativePlatform?.(),
  isExempt:async()=>{if(!root.VipClient?.checkActive)throw Error('Membership not ready');return root.VipClient.checkActive();},
  exempt:()=>!!root.VipClient?.active?.(),
  chooseEntry,
  openStore:()=>{goHome();openShop('plus');},
  showAd:showEntryAd,
  onCheckUnavailable:(notify=toast2)=>notify('تعذّر التحقق من الاشتراك. تأكد من الاتصال وحاول مرة ثانية.'),
  onAdUnavailable:(notify=toast2)=>{if(!lastAdCancelled)notify('لم تكتمل مشاهدة الإعلان. لم تُضف الفرصتان. حاول مرة ثانية.');},
  storage:()=>root.localStorage,
  onChange:schedule
 });
 root.MajabeedEntryGate=gate;
 function refresh(){
  if(!gate)return;
  const uid=account(),state=gate.snapshot(),kind=state.exempt?'exempt':!state.native?'web':state.due?'due':'free';
  const remaining=Math.max(0,Math.min(2,Number(state.remaining)||0));
  const label=kind==='free'?(remaining===2?'متبقي دخولان بلا إعلان':'متبقي دخول واحد بلا إعلان')+'؛ الرصيد مشترك بين خيارات اللعب.':kind==='due'?'الدخول التالي بعد الإعلان؛ بعد اكتمال المشاهدة يعود رصيد دخولين بلا إعلان.':kind==='exempt'?'بلس · دخول دون إعلان':'الدخول من المتصفح دون إعلان';
  // A group shares a single description. Independent entry dialogs keep their own.
  const groups=new Map();
  for(const button of document.querySelectorAll(selectors)){
   const home=button.closest('#home'),menu=button.closest('#blHomeMenu');
   const slot=home?.querySelector('.playground')||home||menu||button;
   if(!groups.has(slot))groups.set(slot,[]);
   groups.get(slot).push(button);
   button.classList.add('mjEntryGateTarget');
   if(button.dataset.entryBusy!==String(!!state.busy))button.dataset.entryBusy=String(!!state.busy);
  }
  for(const old of document.querySelectorAll('.mjEntryShared')){
   if(!groups.has(old.parentElement))old.remove();
  }
  for(const [slot,buttons] of groups){
   const shared=slot!==buttons[0];
   const visible=!!uid&&!(slot.matches('[data-rk="join"]')&&slot.disabled)&&(kind!=='exempt'||buttons.some(b=>b.matches(plusBadgeSelectors)));
   let badge=slot.querySelector(':scope > .mjEntryAdBadge');
   if(visible&&!badge){
    badge=document.createElement('span');
    badge.className='mjEntryAdBadge'+(shared?' mjEntryShared':'');
    badge.id='mj-entry-ad-'+(++serial);
    badge.setAttribute('role','img');
    slot.append(badge);
   }
   for(const button of buttons){
    button.classList.toggle('mjHasEntryAd',visible&&!shared);
    const ids=(button.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&!id.startsWith('mj-entry-ad-'));
    if(visible)ids.push(badge.id);
    if(ids.length)button.setAttribute('aria-describedby',ids.join(' '));else button.removeAttribute('aria-describedby');
   }
   if(!badge)continue;
   badge.hidden=!visible;
   if(!visible)continue;
   const renderKey=[kind,remaining,uid].join(':');
   if(badge.dataset.renderKey===renderKey)continue;
   badge.dataset.renderKey=renderKey;badge.dataset.state=kind;badge.dataset.remaining=String(remaining);
   badge.setAttribute('aria-label',label);badge.title=label;
   const dots=[0,1].map(i=>'<i class="mjEntryAdDot'+(i<remaining?' available':'')+'" aria-hidden="true"></i>').join('');
   if(shared&&(kind==='free'||kind==='due')){
    badge.innerHTML='<span>'+(kind==='due'?'الدخول بعد الإعلان':'رصيد الدخول')+'</span>'+dots;
   }else if(kind==='free')badge.innerHTML=dots;
   else badge.textContent=kind==='due'?'بعد الإعلان':kind==='exempt'?'بلس · دون إعلان':'دون إعلان';
  }
 }
 const host=document.getElementById('frame')||document.body;
 new MutationObserver(schedule).observe(host,{childList:true,subtree:true});
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
 root.addEventListener('storage',event=>{if(event.key===null||event.key?.startsWith('mj-entry-ads-v398:'))schedule();});
 root.addEventListener('focus',schedule);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
 root.MajabeedAdIndicators={refresh};refresh();
})(window);
