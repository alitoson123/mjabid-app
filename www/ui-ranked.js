/* V415: opt-in ranked presentation. Prices, membership, countdown and awards are authoritative. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),user=()=>typeof FB!=='undefined'?FB.user:null,on=()=>typeof ONL!=='undefined'?ONL:null;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=x=>String(Math.max(0,Math.trunc(Number(x)||0))),delta=x=>(x<0?'−':x>0?'+':'')+num(Math.abs(x));
 const ranks=['جديد','مبتدئ','صاعد','متقدم','أسطوري','فنان','نخبوي','نابغة','سيد اللعبة','شيخ المجابيد'];
 const R={allowBots:false,uid:null,mode:'ranked',open:false,data:null,error:'',busy:false,loading:false,seq:0,view:0,timer:0,tick:0,controller:null,requestId:null,unconfirmed:null,retries:0,autoEnterRequest:null,cancelling:null,gate:null,gateTimer:0,offset:0,connecting:null,connectTimer:0,match:null,result:null,resultTimer:0,resultBusy:false,resultSeq:0,focus:null,exit:null,exitBusy:false,exitSeq:0,exitTimer:0,exitController:null};
 const face=mode=>/^face-(500|1000|1500|2000|3000|4000|5000)$/.test(mode);
 const H={active:false};
 const L={rows:null,cursor:null,legacy:null,loading:false,error:'',expired:false,seq:0,controller:null};
 function stopLeaders(){L.seq++;L.controller?.abort();L.controller=null;L.loading=false;}
 const legacy={open:window.MajabeedCup?.openLegacy,state:window.uiCupState,lobby:window.uiCupLobby,result:window.MajabeedCup?.renderResult,account:window.MajabeedCup?.accountChanged};
 const isNew=()=>on()?.cup?.rankedProtocol===1;
 const watching=()=>!!on()?.spectateOnly||on()?.view?.viewerStatus==='spectator';
 const key=()=> 'majabeed-ranked-request:'+R.uid;
 // The persisted id identifies the last reservation, never a right to enter it.
 // An unacknowledged write must also be fenced after a cold launch.
 function pendingKey(){return key()+':unconfirmed';}
 function unconfirmed(id,mode=R.mode){
  R.unconfirmed=id?{id,mode}:null;
  try{if(id)localStorage.setItem(pendingKey(),JSON.stringify(R.unconfirmed));else localStorage.removeItem(pendingKey());}catch(_){}
 }
 function restoreIntent(){
  try{
   const pending=JSON.parse(localStorage.getItem(pendingKey())||'null');
   if(pending&&pending.id===R.requestId&&/^rk-[a-z0-9-]{1,90}$/i.test(pending.id)&&
      (['ranked','cup'].includes(pending.mode)||face(pending.mode)))return pending;
  }catch(_){}
  return null;
 }
 function remember(id){
  R.requestId=id;
  if(!id||R.autoEnterRequest!==id)R.autoEnterRequest=null;
  if(R.unconfirmed&&R.unconfirmed.id!==id)unconfirmed(null);
  try{if(id)localStorage.setItem(key(),id);else localStorage.removeItem(key());}catch(_){}
 }
 function stored(){try{return localStorage.getItem(key())||null;}catch(_){return null;}}
 // Explicit exits survive transport loss and cold starts, scoped to the departing account.
 const exitKey=()=> 'majabeed-ranked-exit:'+R.uid;
 function saveExit(value){R.exit=value;try{if(value)localStorage.setItem(exitKey(),JSON.stringify(value));else localStorage.removeItem(exitKey());}catch(_){}}
 function storedExit(){try{const e=JSON.parse(localStorage.getItem(exitKey())||'null');return e&&e.uid===R.uid&&/^cm-[a-zA-Z0-9-]+$/.test(e.room)&&e.match===e.room&&/^cp-[a-zA-Z0-9-]{1,60}$/.test(e.pid)&&(['ranked','cup'].includes(e.mode)||face(e.mode))?e:null;}catch(_){return null;}}
 function exitSnapshot(d){
  const own=k=>Object.prototype.hasOwnProperty.call(d,k),id=x=>typeof x==='string'&&x.length>0;
  return own('assignment')&&own('search')&&(d.assignment===null||d.assignment&&typeof d.assignment==='object'&&!Array.isArray(d.assignment)&&/^cm-[a-zA-Z0-9-]+$/.test(d.assignment.room)&&id(d.assignment.requestId))&&(d.search===null||d.search&&typeof d.search==='object'&&!Array.isArray(d.search)&&id(d.search.requestId));
 }
 function exitReleased(d,e){
  if(!exitSnapshot(d))return false;
  if(d.assignment?.room===e.room||d.assignment?.requestId&&d.assignment.requestId===e.requestId||d.search?.requestId&&d.search.requestId===e.requestId)return false;
  // This authenticated coordinator snapshot reads current ownership after settlement.
  // Receipt retention is not required: another device may have advanced lastResult.
  return true;
 }
 function beginExit(message={}){
  account();const o=on();if(R.exit)return R.exit.room===o?.room;
  if(!R.uid||!o?.active||o.status!=='playing'||!isNew()||watching()||!o.view?.seats?.includes(o.you)||!/^cm-[a-zA-Z0-9-]+$/.test(o.room||'')||!/^cp-[a-zA-Z0-9-]{1,60}$/.test(o.pid||'')||o.cup.match!==o.room)return false;
  const e={uid:R.uid,match:o.cup.match,room:o.room,pid:o.pid,mode:R.match?.mode||R.mode,requestId:R.requestId||null,previousResult:R.data?.lastResult?.match||null,acknowledged:false,...(message.competitiveMatchId?{competitiveMatchId:message.competitiveMatchId}:{})};
  R.seq++;R.controller?.abort();R.controller=null;R.loading=false;R.busy=false;R.cancelling=null;R.gate?.controller?.abort();R.gate=null;R.autoEnterRequest=null;R.connecting=null;R.resultSeq++;clearResultRead();
  clearTimeout(R.timer);clearTimeout(R.gateTimer);clearTimeout(R.connectTimer);clearTimeout(R.resultTimer);saveExit(e);
  if(e.mode==='cup')window.MajabeedCup?.pendingResult?.(e.room);
  // Run after leaveOnline has detached the old room. All network data comes from e.
  Promise.resolve().then(()=>confirmExit());return true;
 }
 async function confirmExit(){
  const e=R.exit;if(!e||R.exitBusy||document.hidden||user()?.uid!==e.uid)return false;
  const seq=++R.exitSeq,controller=new AbortController(),current=()=>seq===R.exitSeq&&R.exit===e&&R.uid===e.uid&&user()?.uid===e.uid;
  clearTimeout(R.exitTimer);R.exitController=controller;R.exitBusy=true;R.error='';render();let done=false;
  try{
   let departureError=null;
   if(!e.acknowledged){try{await api('leave',e,controller.signal,null,e.mode);if(!current())return false;e.acknowledged=true;saveExit(e);}catch(err){departureError=err;}}
   if(!current())return false;
   const d=await api('state',null,controller.signal,null,e.mode);if(!current())return false;if(!exitSnapshot(d))throw Error('incomplete ownership snapshot');
   if(exitReleased(d,e)){
    saveExit(null);remember(null);R.match=null;R.connecting=null;R.error='';done=true;
    if(e.mode==='cup'&&R.mode!==d.mode)window.MajabeedCup?.acceptRanked?.(d);
    if(R.mode===d.mode)accept(d);else R.data=null;
    if(typeof pullServerStats==='function')pullServerStats(0);return true;
   }
   // An accepted old-room leave is safe to repeat until ownership is released.
   e.acknowledged=false;saveExit(e);if(departureError)throw departureError;
  }catch(_){if(current())R.error='تعذّر تأكيد الانسحاب. تحقق من الاتصال ثم حدّث الحالة.';}
  finally{if(seq===R.exitSeq){R.exitController=null;R.exitBusy=false;render();if(R.exit&&!document.hidden)R.exitTimer=setTimeout(confirmExit,R.error?5000:1500);else if(done&&R.open&&!R.data)refresh();}}
  return false;
 }
 function exitView(){return '<div class="mj-screen mj-empty-state"><h2>جارٍ تأكيد الانسحاب</h2><p>نؤكد نتيجة المباراة السابقة قبل بدء بحث جديد. لن نعيدك إلى الطاولة التي غادرتها.</p>'+button('refresh',R.exitBusy?'جارٍ التأكيد…':'إعادة التحقق',true,R.exitBusy)+'</div>';}
 function game(){return window.MajabeedBaloot?.state?.selected||$('frame')?.dataset.majabeedGame||'majabeed';}
 function hide(restore=true){clearSeatAttempt();attendance=null;stopLeaders();R.retries=0;R.cancelling=null;R.gate?.controller?.abort();R.open=false;R.view++;R.seq++;R.controller?.abort();R.controller=null;R.loading=false;R.busy=false;R.gate=null;R.autoEnterRequest=null;clearTimeout(R.gateTimer);clearTimeout(R.timer);clearInterval(R.tick);$('mjRanked')?.setAttribute('hidden','');document.documentElement.classList.remove('mjRankedLocked');document.body.classList.remove('mjRankedLocked');if(restore)R.focus?.focus?.({preventScroll:true});if(restore&&H.active)refreshCount();}
 function account(uid=user()?.uid||null){if(uid===R.uid)return;clearResultRead();R.exitSeq++;R.exitController?.abort();R.exitController=null;clearTimeout(R.exitTimer);R.exitBusy=false;resetCount();hide(false);Object.assign(L,{rows:null,cursor:null,legacy:null,error:'',expired:false,returnTo:null});clearTimeout(R.resultTimer);clearTimeout(R.connectTimer);R.resultSeq++;Object.assign(R,{allowBots:false,uid,data:null,error:'',requestId:null,connecting:null,match:null,result:null,resultBusy:false,tab:'journey',legacyResolved:null});R.requestId=stored();R.unconfirmed=restoreIntent();R.exit=storedExit();$('rankedResult')?.remove();}
 async function api(route,body,signal,cursor=null,modeOverride=null){
  const u=user(),mode=modeOverride||R.mode;if(!u)throw Error('سجّل الدخول للعب');const controller=new AbortController();let reject;
  const interruption=new Promise((_,r)=>{reject=r;}),abort=()=>{controller.abort();reject(Object.assign(Error('request interrupted'),{name:'AbortError'}));};
  signal?.addEventListener('abort',abort,{once:true});let timeout=setTimeout(abort,12000);
  try{if(signal?.aborted)abort();return await Promise.race([interruption,(async()=>{
   const token=await u.getIdToken();if(controller.signal.aborted||user()?.uid!==u.uid)throw Error('identity changed');
   // Auth has its own limit. Give the coordinator's 15-second operation room
   // for transport latency, without disabling the in-flight cancel control.
   if(['state','join','cancel'].includes(route)){clearTimeout(timeout);timeout=setTimeout(abort,20000);}
   const payload=body?(route==='leave'?{type:'leave',idToken:token,...(body.competitiveMatchId?{competitiveMatchId:body.competitiveMatchId}:{})}:{...body,protocol:1,mode,matchRules:2}):null;
   const path=route==='leave'?'/ws/'+encodeURIComponent(body.room)+'?send=1&pid='+encodeURIComponent(body.pid):route==='legacy-state'?'/cup/state?fresh=1':route==='leaders'?'/cup/leaders?pageSize=50'+(cursor?'&cursor='+encodeURIComponent(cursor):''):'/ranked/'+route+(body?'':'?protocol=1&mode='+mode+'&matchRules=2');
   const cupRead=mode==='cup'&&route==='state'&&!R.data?.search&&!R.data?.assignment&&!R.unconfirmed&&!R.exit&&!resultRead;
   const response=await fetch('https://'+GAME_SRV+path+(cupRead?'&fresh=1':''),{method:body?'POST':'GET',headers:{...(route==='leave'?{}:{'x-mjabid-rules':'344'}),authorization:'Bearer '+token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(payload)}:{}),cache:'no-store',signal:controller.signal,...(route==='leave'?{keepalive:true}:{})});
   const d=await response.json();if(controller.signal.aborted||user()?.uid!==u.uid)throw Error('identity changed');
   if(!response.ok||d.ok===false){
    const code=d.code||(response.status===401?'AUTH_REQUIRED':null);
    const denied=!!code&&['CUP_TICKET_CHANGED','AUTH_REQUIRED','ENTRY_PRICE_CHANGED','INSUFFICIENT_GOLD','ENTRY_PAUSED',
     'LEGACY_CUP_ACTIVE','LEGACY_MATCH_ACTIVE','ACTIVE_MATCH','MATCH_STARTED'].includes(code);
    throw Object.assign(Error(d.message||d.error||'تعذّر تأكيد الحالة'),{code,denied});
   }
   if(route==='count'){if(d.protocol!==1||!d.facePresence)throw Error('count unavailable');return d;}
   if(route==='leave'){if(d.ok!==true&&d.type!=='state')throw Error('departure not acknowledged');return d;}
   if(route==='legacy-state'){if(d.profile?.uid!==u.uid||!d.progress||!d.entry||!d.rules)throw Error('invalid cup response');return d;}
   if(route==='leaders'){if(!Array.isArray(d.leaders))throw Error('invalid champions response');return d;}
   if(d.protocol!==1||(!['ranked','cup'].includes(d.mode)&&!face(d.mode))||d.profile?.uid!==u.uid)throw Error('invalid ranked response');return d;
  })()]);}finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
 }
 // Keep the observer hook so old home count sockets stay closed; no count is shown or polled.
 function resetCount(){const el=$('uiQuickTotal');if(el)el.remove();}
 function refreshCount(){resetCount();}
 function searchCountScreen(id,overlay=false){if(overlay)return;H.active=false;resetCount();}
 function explain(e){return e?.name==='AbortError'?'لم يصل التأكيد. حدّث الحالة قبل إعادة المحاولة.':({CUP_TICKET_CHANGED:'تغيّرت التذكرة أو المحاولة. حدّث الحالة قبل المتابعة.',LEGACY_CUP_ACTIVE:'لديك محاولة كأس قائمة؛ حدّث الحالة لمتابعتها.',LEGACY_MATCH_ACTIVE:'لديك مباراة أو بحث سابق؛ أكمله أولًا.',ACTIVE_MATCH:'نتيجة المباراة السابقة قيد التأكيد؛ حدّث الحالة.',ENTRY_PRICE_CHANGED:'تغيّرت رسوم الدخول؛ راجع السعر ثم أعد البحث.',INSUFFICIENT_GOLD:'رصيد الذهب لا يكفي للدخول.',MATCH_STARTED:'تُؤكّد المباراة الآن؛ عد إلى الطاولة.',ENTRY_PAUSED:'الدخول الجديد متوقف مؤقتًا.',AUTH_REQUIRED:'سجّل الدخول للعب.'}[e?.code]||'تعذّر تأكيد الحالة. اضغط تحديث للمحاولة مجددًا.');}
 function accept(d){
  R.retries=0;
  if(d.mode==='cup'&&!d.assignment)window.MajabeedCup?.acceptRanked?.(d);
  if(R.unconfirmed)unconfirmed(null);
  if(R.tab==='face-details'&&(d.search||d.assignment))R.tab='journey';
  if(d.botFillSupported!==true)R.allowBots=false;else if(d.search)R.allowBots=d.search.allowBots===true;
  const prior=R.data?.assignment;
  // A polling response sent before the socket confirmed this seat can arrive
  // after startAt. Do not go back to attendance on the very same assignment.
  if(prior?.room&&prior.locked&&prior.startAt&&sameSeat(prior,d.assignment)&&
     ['starting','playing'].includes(prior.status)&&['waiting','preparing','committing'].includes(d.assignment.status)&&!d.assignment.startAt){
   d={...d,assignment:{...d.assignment,status:prior.status,startAt:prior.startAt,locked:true}};
  }
  // A coordinator can replace a room within the same search between two reads.
  // Detach only our superseded pregame seat. Never post a voluntary leave.
  if(prior?.locked&&exitSnapshot(d)&&d.profile?.uid===R.uid&&R.uid===user()?.uid&&
     (!d.assignment||d.assignment.status==='cancelled'||d.assignment.locked&&validSeat(d.assignment)&&!sameSeat(prior,d.assignment))){
   clearSeatAttempt();
   if(attendance?.seat&&sameSeat(attendance.seat,prior))attendance=null;
   const o=on();
   if(o?.active&&o.room===prior.room&&o.pid===prior.playerId&&!watching()&&
      [null,'lobby','waiting','closed'].includes(o.status)&&typeof uiFinishOnlineSession==='function')uiFinishOnlineSession(true);
  }
  R.data=d;R.mode=d.mode;R.offset=d.serverNow-Date.now();
  remember(d.search?.requestId||d.assignment?.requestId||null);
  if(['cancelled','settling'].includes(d.assignment?.status))R.autoEnterRequest=null;
  render();
 }
 const delays=[1200,2500,5000,10000,20000];
 const offline=()=>typeof navigator!=='undefined'&&navigator.onLine===false;
 function recover(error){
  if(error?.denied){R.retries=0;R.error=explain(error);return;}
  R.retries=Math.min(delays.length,R.retries+1);
  const active=R.unconfirmed||R.data?.search||R.data?.assignment;
  if(offline()||error?.message==='offline')R.error='انقطع الاتصال. نعيد التحقق من الحالة عند عودته.';
  else if(!active)R.error='تعذّر تحميل الحالة. نعيد المحاولة تلقائيًا.';
  else R.error=R.retries>1?'الاتصال بطيء. نعيد التحقق من حالة البحث…':'';
 }
 function schedule(){
  clearTimeout(R.timer);
  if(!R.open||document.hidden||R.busy||R.exit||R.controller||R.tab==='leaders')return;
  if(R.retries){
   if(!offline())R.timer=setTimeout(refresh,delays[R.retries-1]);
   return;
  }
  if(R.error)return;
  if(R.data?.search||R.data?.assignment)R.timer=setTimeout(refresh,2500);
  else if(R.data?.face)R.timer=setTimeout(refreshPresence,5000);
 }
 async function refreshPresence(){
  const data=R.data,seq=R.seq,uid=R.uid,view=R.view;
  if(!R.open||document.hidden||R.busy||!data?.face||data.search||data.assignment)return;
  let counts;
  try{counts=(await api('count')).facePresence;}catch(_){counts=null;}
  if(!R.open||document.hidden||R.busy||R.seq!==seq||R.view!==view||!R.data?.face||R.data.search||R.data.assignment||user()?.uid!==uid)return;
  R.data.facePresence=counts;
  for(const el of $('mjBody').querySelectorAll('[data-presence]')){
   el.innerHTML=MajabeedFace.presence(counts?.[el.dataset.presence]);
  }
  schedule();
 }
 async function refresh(){
  account();if(R.exit)return confirmExit();
  if(!R.open||R.busy||R.controller||document.hidden||R.tab==='leaders')return;
  clearTimeout(R.timer);
  const seq=++R.seq,uid=R.uid,controller=new AbortController(),mode=R.unconfirmed?.mode||R.mode;
  R.controller=controller;R.loading=!(R.data?.search||R.data?.assignment)||!!R.error;
  R.error='';if(R.loading)render();
  try{
   // An owned modern request is reconciled by its coordinator. Consult the
   // legacy Cup only when resolving a lobby or a marked legacy continuation.
   const modern=!!(R.unconfirmed||R.data?.search||R.data?.assignment);
   const [ranked,cup]=await Promise.all([api('state',null,controller.signal,null,mode),
      mode==='cup'&&!modern?api('legacy-state',null,controller.signal):null]);
   if(seq!==R.seq||uid!==user()?.uid||!R.open||document.hidden)return;
   let d=ranked;
   if(!exitSnapshot(d))throw Error('incomplete search state');
   if(R.unconfirmed&&!d.search&&!d.assignment){
    // This read might have overtaken a delayed join. Fence that exact id at
    // the coordinator before allowing a new paid attempt. Never replay join.
    return await cancel(true);
   }
   if(d.mode==='cup'&&(cup||d.legacyCup)){
    const previous=cup||await api('legacy-state',null,controller.signal);
    if(seq!==R.seq||uid!==user()?.uid||!R.open||document.hidden)return;
    const resolved=reconcileCup(d,previous);if(resolved===null)return;
    // On re-entry an idle legacy snapshot can lag an active V2 assignment.
    // Keep the coordinator's journey for the VS screen only.
    d=d.assignment&&!d.legacyCup&&d.progress?.rulesVersion===2&&d.progress.status==='active'&&
      previous.progress?.status==='idle'&&resolved.progress?.status==='idle'?
      {...resolved,introProgress:d.progress}:resolved;
   }
   accept(d);autoEnter(d);
  }catch(e){if(seq===R.seq&&uid===user()?.uid&&!controller.signal.aborted){controller.abort();recover(e);}}
  finally{if(seq===R.seq){R.loading=false;R.controller=null;render();schedule();}}
 }
 // Both coordinators can hold an owned reservation before an attempt becomes active.
 // A terminal snapshot prevents their short profile caches from bouncing back to V1.
 function terminalCup(d){return d?.profile?.uid===R.uid&&!d.search&&!d.assignment&&['idle','won','lost'].includes(d.progress?.status);}
 function reconcileCup(d,cup){
  const previous=R.legacyResolved,same=p=>p?.progress?.attemptId===cup.progress.attemptId;
  if(terminalCup(cup))R.legacyResolved=cup;
  else if(previous&&!same(previous))R.legacyResolved=null;
  if(cup.search||cup.assignment||(cup.progress.status==='active'&&cup.progress.rulesVersion!==2&&(cup.progress.rulesVersion===1||d.legacyCup)&&!R.legacyResolved)){
   if(typeof legacy.open!=='function')throw Error('cup continuation unavailable');hide(false);legacy.open(cup);return null;
  }
  // A V1 status read may have started before a concurrent V2 forfeit settled.
  if(d.entry?.ticketRules===344&&!d.legacyCup)return d;
  const current=R.legacyResolved||cup;
  if(current.progress.rulesVersion===2||terminalCup(current)&&(d.legacyCup||Number.isInteger(cup.progress.rulesVersion))){
   return {...d,legacyCup:false,profile:{...d.profile,...current.profile},progress:{...d.progress,...current.progress},entry:{...current.entry,continuation:current.progress.status==='active'},lastResult:d.lastResult};
  }
  if(d.legacyCup)throw Error('cup status not confirmed');
  return d;
 }
 function mount(){if($('mjRanked'))return;const el=document.createElement('section');el.id='mjRanked';el.hidden=true;el.dir='rtl';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','mjTitle');
  el.innerHTML='<article class="mj-app"><header class="mj-header"><button type="button" class="mj-back" data-rk="close" aria-label="العودة">‹</button><div class="mj-brand"><span class="mj-brand-mark" aria-hidden="true">♠</span><div><strong id="mjTitle">مجابيد</strong><small id="mjSubtitle"></small></div></div><span class="mj-wallet"><span aria-hidden="true">◈</span><bdi id="mjGold"></bdi><small>ذهب</small></span></header><div id="mjMessage" class="mj-message" role="status" aria-live="polite"></div><div id="mjBody"></div></article>';
  window.MJLobbies?.navigation(el,async()=>{
   if(!R.open||R.cancelling||R.exit||R.data?.assignment)return false;
   if(R.tab==='leaders'){hide();return true;}
   const view=R.view;
   await action('close');
   return !R.open&&R.view===view+1;
  });
  el.addEventListener('click',e=>{const b=e.target.closest('[data-rk]');if(!b||b.disabled)return;
   if(b.dataset.rk==='cup-guide')return el.querySelector('.ly-help')?.click();
   if(b.dataset.rk!==R.mode)SFX.tick();
   action(b.dataset.rk);});el.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove();},true);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();action('close');}if(e.key==='Tab'){const nodes=[...el.querySelectorAll('button:not(:disabled),summary')].filter(x=>x.getClientRects().length);const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});document.body.appendChild(el);
 }
 const button=(name,text,primary=false,disabled=false)=>'<button type="button" class="'+(primary?'mj-primary':'mj-secondary')+'" data-rk="'+name+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
 function avatar(p){const src=p?.avatar;return '<div class="mj-avatar'+(!p?' mj-empty':'')+'"><span>'+esc(p?String(p.name||'م').slice(0,1):'؟')+'</span>'+(typeof src==='string'&&/^(https:\/\/|avatars\/|ui-art\/)/.test(src)?'<img src="'+esc(src)+'" alt="" referrerpolicy="no-referrer">':'')+'</div>';}
 function ticketReady(e){return e?.ticketRules===344&&e.price===0&&[1,3].includes(e.limit)&&Number.isInteger(e.remaining)&&e.remaining>=0&&e.remaining<=e.limit&&Number.isSafeInteger(e.renewAt);}
 function ticketText(e){return e.remaining===3?'لديك 3 تذاكر مجانية':e.remaining===2?'لديك تذكرتان مجانيتان':e.remaining===1?'لديك تذكرة مجانية':'نفدت تذاكر اليوم';}
 function ticketClock(ms){const s=Math.max(0,Math.ceil(ms/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');}
 function ticketInfo(e){
  if(!ticketReady(e)||e.verifyPending)return '';
  const remaining=e.renewAt-(Date.now()+R.offset);
  return '<div class="mj-ticket-line"><strong>'+(e.plus?'<b>بلس</b> ':'')+(window.mjPassIcons?.(e.remaining,e.limit)||ticketText(e))+'</strong><small>التجديد بعد <bdi dir="ltr" id="mjTicketClock">'+ticketClock(remaining)+'</bdi></small></div>';
 }
 function ticketButton(d){
  const e=d.entry;
  if(!ticketReady(e)||e.verifyPending&&!e.continuation)return button('refresh','تحديث التذاكر',false,R.busy||R.loading);
  const waiting=!e.continuation&&!e.remaining;
  return button('join',R.busy?'جارٍ تأكيد الدخول…':e.continuation?'متابعة المحاولة':waiting?'بانتظار التجديد':'استخدام التذكرة المجانية',true,R.busy||R.loading||!d.enabled||waiting);
 }
 function hearts(p){if(['lost','won'].includes(p?.status))return '<div class="mj-cup-hearts mj-closed-attempt"><strong>'+(p.status==='lost'?'انتهت الفرص الثلاث':'اكتملت الرحلة')+'</strong><small>كل تذكرة تبدأ محاولة بثلاث فرص</small></div>';const remaining=p?.status==='active'?Math.max(0,3-(Number(p.losses)||0)):3;return '<div class="mj-cup-hearts"><div><strong>الفرص المتبقية</strong><small>'+ (p?.status==='lost'?'انتهت هذه المحاولة':p?.status==='won'?'اكتملت هذه المحاولة':remaining===3?'تبقّت لك 3 فرص':remaining===2?'تبقّت لك فرصتان':remaining===1?'تبقّت لك فرصة واحدة':'نفدت الفرص')+'</small></div><div class="mj-heart-icons" role="img" aria-label="'+num(remaining)+' من 3 فرص متبقية">'+[0,1,2].map(i=>'<span class="'+(i>=remaining?'mj-heart-spent':'')+'" aria-hidden="true">'+(i<remaining?'♥':'♡')+'</span>').join('')+'</div></div>';}
 function leadersView(){
  const rows=L.rows||[],more=L.legacy?rows.length<L.legacy.length:!!L.cursor;
  return '<div class="mj-screen mj-champions"><div class="mj-champions-heading"><h2>أبطال مجابيد</h2><p>الترتيب حسب عدد البطولات</p></div>'+button('journey','العودة إلى رحلتي')+
   (L.error?'<p class="mj-champions-status" role="status">'+esc(L.error)+'</p>':'')+
   (!rows.length?'<p class="mj-champions-status">'+(L.loading?'جارٍ تحميل الأبطال…':L.error?'': 'الصدارة تنتظر أول أبطالها')+'</p>':'<ol class="mj-champions-list">'+rows.map(p=>'<li class="'+(p.position===1?'mj-champion-first':p.position===2?'mj-champion-second':'')+'"><bdi class="mj-champion-position">'+num(p.position)+'</bdi>'+avatar(p)+'<div class="mj-champion-name"><strong>'+esc(p.name||'لاعب')+'</strong><small>'+esc(p.position===1?'الزعيم':p.position===2?'الوصيف':'المركز '+num(p.position))+'</small></div><span class="mj-champion-titles"><bdi>'+num(p.titles)+'</bdi><small>بطولة</small></span></li>').join('')+'</ol>')+
   (L.expired?button('leaders-refresh','تحديث الترتيب',false,L.loading):more?button('leaders-more',L.loading?'جارٍ تحميل المزيد…':L.error?'إعادة محاولة تحميل المزيد':'عرض 50 بطلًا آخر',false,L.loading):L.error?button('leaders-refresh','إعادة المحاولة',false,L.loading):rows.length?'<p class="mj-champions-status">'+(L.legacy&&L.legacy.length>=100?'المتاح حاليًا: أول '+num(L.legacy.length)+' بطل':'تم عرض جميع الأبطال')+'</p>':'')+'</div>';
 }
 async function loadLeaders(more=false){
  if(!R.open||R.mode!=='cup'||R.tab!=='leaders'||L.loading)return;
  if(more&&L.legacy){L.rows=L.legacy.slice(0,L.rows.length+50);L.error='';render();return;}
  if(more&&!L.cursor)return;
  stopLeaders();const seq=L.seq,uid=R.uid,controller=new AbortController();L.controller=controller;L.loading=true;L.error='';L.expired=false;
  if(!more){L.rows=null;L.cursor=null;L.legacy=null;}render();
  try{const d=await api('leaders',null,controller.signal,more?L.cursor:null);if(seq!==L.seq||uid!==user()?.uid||!R.open||R.tab!=='leaders')return;
   const rows=d.leaders.filter(p=>p&&typeof p.uid==='string'&&Number.isSafeInteger(p.position)&&p.position>0&&Number.isSafeInteger(p.titles)&&p.titles>0);
   if(d.pagination===1){if(rows.length>50||d.hasMore&&typeof d.nextCursor!=='string')throw Error('invalid champions page');const previous=more?(L.rows||[]):[],seen=new Set(previous.map(p=>p.uid));L.rows=previous.concat(rows.filter(p=>!seen.has(p.uid)));L.cursor=d.hasMore?d.nextCursor:null;}
   else{L.legacy=rows;L.rows=rows.slice(0,50);L.cursor=null;}
  }catch(e){if(seq===L.seq&&!controller.signal.aborted){L.expired=e?.code==='LEADERS_EXPIRED';L.error=L.expired?'انتهت صلاحية عرض الترتيب؛ حدّث القائمة للمتابعة.':'تعذّر تحميل الأبطال الآن. أعد المحاولة.';}}
  finally{if(seq===L.seq){L.loading=false;L.controller=null;render();}}
 }
 // Quotes apply to a new attempt; an active attempt continues without another fee.
 function cupEntryNote(d,pending=false){
  if(d.entry?.continuation===true||d.progress?.status==='active')return 'متابعة المحاولة مجانية · بطولة مجابيد';
  if(d.entry?.verifyPending)return 'تعذّر التحقق من التذاكر. حدّث الحالة.';
  if(ticketReady(d.entry))return pending?'تُستخدم تذكرة عند بدء المباراة فقط':d.entry.remaining?'تذكرة واحدة لمحاولة بثلاث فرص':'تتجدد التذاكر يوميًا ولا تتراكم';
  const price=d.entry?.price;
  if(Number.isSafeInteger(price)&&price>=0)return price===0?'المشاركة مجانية · بطولة مجابيد':num(price)+' ذهب للمحاولة الجديدة'+(pending?' · لم تُخصم بعد':'');
  return 'بطولة مجابيد · جارٍ تأكيد المشاركة';
 }
 const cupContent=markup=>'<div class="mj-cup-content">'+markup+'</div>';
 function cupLobby(d,champions=''){const p=d.progress,stage=Math.max(0,Math.min(2,p.stage||0)),won=p.status==='won',active=p.status==='active';return '<div class="mj-cup-hero"><div class="mj-cup-emblem"><img src="ui-art/majabeed-cup.svg" alt="" /></div>'+(won||active||p.status==='lost'?'<h2>'+(won?'أنت بطل الكأس':p.status==='lost'?'انتهت المحاولة':'المرحلة '+['الأولى','الثانية','الثالثة'][stage])+'</h2>':'')+'</div>'+hearts(p)+nightStats(d,true)+'<div class="ly-cup-tools">'+champions+'<button type="button" class="ly-journey" aria-expanded="false">مراحل الكأس <span aria-hidden="true">⌄</span></button></div>'+
  '<div class="mj-cup-route" aria-label="مراحل الكأس">'+[2,3,4].map((target,i)=>{const done=won||active&&i<stage,selected=!won&&(active?stage:0)===i;return '<div class="'+(done?'mj-stage-done':selected?'mj-stage-current':'')+'"><span>'+(done?'✓':num(i+1))+'</span><strong>'+['الأولى','الثانية','الثالثة'][i]+'</strong><small>'+(done?'مكتملة':selected?num(active?p.wins:0)+' من '+target+' انتصارات':target+' انتصارات')+'</small></div>';}).join('')+'</div>'+
  '<div class="mj-cup-reward"><div><span>مكافأة اجتياز المرحلة</span><strong><bdi>+'+num([100,150,250][active?stage:0])+'</bdi><small>نقطة</small></strong></div><small>'+(active&&d.progress.stageBonusAvailable===false?'استُلمت مكافأة هذه المرحلة اليوم':'مرة واحدة لكل مرحلة يوميًا')+'</small></div><div class="mj-cup-prize"><span>جائزة البطل</span><strong>3000 ذهب <span>+ لقب البطل</span></strong></div><details class="mj-details"><summary>قوانين الكأس</summary><div>لا تُضاف أو تُخصم نقاط التصنيف عند نتيجة المباراة نفسها. نقاط الكأس لاجتياز المراحل فقط. الفرص الثلاث لا تتجدد بين المراحل ولا بتغيّر اليوم؛ الخسارة الثالثة تنهي المحاولة. الانسحاب يستهلك فرصة، والتعادل لا يستهلك فرصة.<br>تذكرة يومية، أو 3 تذاكر لمشتركي بلس. تتجدد عند منتصف الليل بتوقيت السعودية ولا تتراكم. لكل تذكرة محاولة بثلاث فرص. مواصلة المحاولة مجانية.</div></details>';
 }
 function legacyPresentation(snapshot){
  const {data:d,busy,loading,entering,requestId,error}=snapshot,disabled=busy||loading||entering;
  const btn=(name,text,primary=false,off=disabled)=>button(name,text,primary,off).replace('data-rk=','data-mc=');
  if(!d)return {body:'<div class="mj-screen mj-empty-state"><h2>كأس مجابيد</h2><p>جارٍ التحقق من محاولتك…</p></div>',footer:btn('refresh','تحديث الحالة')};
  const p=d.progress||{},rules=d.rules||{},a=d.assignment,q=d.search;
  let body='',footer='';
  if(q){
   body='<div class="mj-screen mj-search ly-queue">'+nightSearch(d,true,true)+'</div>';
   footer=btn('cancel','إلغاء البحث',false,busy)+'<p class="mj-rules-note">'+cupEntryNote(d,true)+'</p>';
  }else if(a){
   const settling=a.status==='settling';
   body='<div class="mj-screen mj-empty-state"><div class="mj-cup-emblem"><img src="ui-art/majabeed-cup.svg" alt=""></div><h2>'+(settling?'جارٍ تأكيد النتيجة':'جارٍ تجهيز مباراة الكأس')+'</h2><p>'+(settling?'ستظهر نتيجتك بعد اكتمال التأكيد.':entering?'نتصل بطاولتك الآن…':'طاولتك محفوظة؛ تابع المباراة من مكانك.')+'</p></div>';
   footer=settling?btn('refresh','تحديث النتيجة'):btn('resume',entering?'جارٍ الاتصال بالطاولة…':'العودة إلى الطاولة',true);
   if(['waiting','preparing'].includes(a.status))footer+=btn('cancel','إلغاء البحث',false,busy);
  }else{
   // Reuse the complete journey layout; replace only rules that belong to this existing attempt.
   const total=Math.max(1,Number(rules.lossesPerStage)||3),left=p.status==='lost'?0:p.status==='active'?Math.max(0,total-(Number(p.losses)||0)):total;
   let journey=cupLobby(d,'<div class="mj-champions-entry">'+btn('leaders','أبطال مجابيد',false,busy)+'</div>');
   journey=journey.replace(hearts(p),'<div class="mj-cup-hearts"><div><strong>الفرص المتبقية</strong><small>لهذه المرحلة من المحاولة القائمة</small></div><div class="mj-heart-icons" role="img" aria-label="'+num(left)+' من '+num(total)+' فرص متبقية">'+Array.from({length:total},(_,i)=>'<span class="'+(i>=left?'mj-heart-spent':'')+'" aria-hidden="true">'+(i<left?'♥':'♡')+'</span>').join('')+'</div></div>');
   const instructions='تستمر هذه المحاولة بالقواعد التي بدأت بها: '+num(total)+' فرص في كل مرحلة، وتتجدد عند اجتيازها. الفوز +'+num(rules.rankWin)+' والخسارة −'+num(rules.rankLoss)+' نقطة تصنيف. مكافآت المراحل '+(rules.stageBonuses||[100,150,250]).map(num).join(' / ')+' نقطة، مرة لكل مرحلة يوميًا. مواصلة المحاولة مجانية. بعد نهايتها، تبدأ محاولتك التالية بالقواعد الجديدة.';
   journey=journey.replace(/<details class="mj-details">[\s\S]*?<\/details>/,'<details class="mj-details"><summary>قواعد المحاولة القائمة</summary><div>'+instructions+'</div></details>');
   body='<div class="mj-screen mj-lobby">'+journey+'<div class="mj-rules"><span>2 ضد 2</span><span>'+num(rules.basras||10)+' رزم</span><span>'+num(rules.jokers||9)+' جوكرات</span></div></div>';
   footer=(requestId?btn('cancel','إلغاء البحث'):btn('start','متابعة البحث',true))+'<p class="mj-rules-note">'+cupEntryNote(d)+'</p>';
  }
  if(error)footer=btn('refresh','تحديث الحالة')+((q||requestId)?btn('cancel','إلغاء البحث',false,busy):'');
  return {body,footer};
 }

 function rankedLobby(d){const t=d.tier,p=d.profile,progress=t.next?Math.max(0,Math.min(100,100*(p.rank-t.min)/(t.next-t.min))):100;return '<div class="mj-rank-hero">'+nightMedallion(d,false)+'<div class="ly-rank-title"><img class="mj-rank-crest" src="ui-art/rank-'+num(t.index)+'.svg" alt=""><h2 class="mj-rank-name">'+esc(t.name)+'</h2></div><div class="mj-rank-caption">'+esc(p.name)+' · <bdi>'+num(p.rank)+'</bdi> نقطة</div></div><div class="mj-rank-progress"><div class="mj-progress-label"><span>'+(t.next?'طريقك إلى <b>'+esc(ranks[t.index+1]||t.nextName||'الرتبة التالية')+'</b>':'أعلى رتبة')+'</span><bdi>'+(t.next?num(t.next-p.rank)+' نقطة متبقية':'واصل المنافسة')+'</bdi></div><div class="mj-track" role="progressbar" aria-label="التقدم إلى الرتبة التالية" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(progress)+'"><span style="width:'+progress+'%"></span></div></div><div class="mj-stakes"><div class="mj-fee"><span>رسوم الدخول</span><strong><bdi>'+num(t.fee)+'</bdi><small>ذهب</small></strong></div><div class="mj-profit"><span>صافي ربح الفوز</span><strong><bdi>+'+num(t.win-t.fee)+'</bdi><small>ذهب</small></strong></div><div class="mj-rank-deltas"><span>نقاط الفوز <bdi class="mj-positive">+'+num(t.rankWin)+'</bdi></span><span>نقاط الخسارة <bdi>−'+num(t.rankLoss)+'</bdi></span></div></div><details class="mj-details"><summary>تفاصيل المكافآت</summary><div>عند الفوز يُضاف '+num(t.win)+' ذهب. الصافي بعد رسوم الدخول '+num(t.win-t.fee)+' ذهب. عند الخسارة لا تعود رسوم الدخول. التعادل يعيد رسوم الدخول دون تغيير نقاط التصنيف. رتبتك عند الدخول تحدد مكافأة هذه المباراة.</div></details>';}
 function botChoice(d){
  if(d.botFillSupported!==true||d.assignment||d.face)return '';
  const checked=d.search?d.search.allowBots===true:R.allowBots;
  return '<button type="button" class="mj-bot-choice nqBot" data-rk="bots" role="switch" aria-checked="'+checked+'"'+(R.busy||R.loading||R.error?' disabled':'')+'><span class="nqBotIcon"><svg width="27" height="27" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M16 5v5m-5 0h10q6 0 6 6v5q0 6-6 6H11q-6 0-6-6v-5q0-6 6-6ZM2 16v5m28-5v5"/><circle fill="currentColor" cx="16" cy="4" r="1.5"/><path stroke-width="3" d="M11.5 16v2m9-2v2"/><path d="M13 22q3 2 6 0"/></svg></span><span class="nqBotCopy"><b>إكمال العدد بالبوت</b><small>'+(checked?'بعد دقيقة من انتظار أقدم لاعب موافق':'ننتظر لاعبين حقيقيين فقط')+'</small></span><span class="nqSwitch" aria-hidden="true"></span></button>';
 }
 async function changeBots(){
  if(R.busy||R.loading||R.error||R.exit||!R.open||!R.data?.botFillSupported||R.data.assignment)return;
  if(!R.data.search){R.allowBots=!R.allowBots;render();return;}
  const uid=R.uid,id=R.data.search.requestId,allowBots=!R.data.search.allowBots;
  R.controller?.abort();const seq=++R.seq,controller=new AbortController();R.controller=controller;R.loading=true;clearTimeout(R.timer);render();
  try{
   const d=await api('preferences',{requestId:id,allowBots},controller.signal);
   if(seq!==R.seq||uid!==user()?.uid||!R.open||document.hidden)return;
   if(!('search' in d&&'assignment' in d))throw Error('incomplete preferences');
   accept(d);autoEnter(d);
  }catch(e){if(seq===R.seq&&uid===user()?.uid)recover(e);}
  finally{if(seq===R.seq){R.loading=false;R.controller=null;render();schedule();}}
 }
 // A completed run never spends the next ticket automatically.
 function cupDashboard(d){
  const e=d.entry,p=d.progress,profile=d.profile,active=p.status==='active',won=p.status==='won',lost=p.status==='lost';
  const stage=active?Math.min(2,Math.max(0,Math.trunc(p.stage)||0)):0;
  const names=['الأولى','الثانية','الثالثة'],wins=Math.max(0,Number(p.wins)||0);
  const blocked=!active&&!e.remaining,available=e.verifyPending?null:e.remaining;
  const card=window.mjPlayerCard({kind:'cup',name:profile.name,avatar:profile.avatar,plus:e.plus??e.limit===3,count:profile.titles,remaining:available,limit:e.limit});
  const lock='<svg viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="9" width="14" height="11" rx="2"/><path d="M6 9V6a4 4 0 0 1 8 0v3m-4 4v3"/></svg>';
  const track=[2,3,4].map((target,i)=>{
   const done=won||active&&i<stage,now=!won&&i===stage,score=done?target:active&&now?wins:0;
   const note=done?'مكتملة':now&&active?num(score)+' من '+target:['فوزان','3 انتصارات','4 انتصارات'][i];
   return '<div class="mpStage '+(done?'mpDone':now?'mpNow':'')+'"'+(now?' aria-current="step"':'')+'><i>'+(done?'✓':now?i+1:lock)+'</i><b>'+names[i]+'</b><div class="mpWins" aria-hidden="true">'+Array.from({length:target},(_,j)=>'<span'+(j<score?' class="earned"':'')+'></span>').join('')+'</div><small>'+note+'</small></div>';
  }).join('');
  const lives=active?Math.max(0,3-(Number(p.losses)||0)):3;
  const marks=lost||won||blocked?'':'<div class="mpLife" role="img" aria-label="'+num(lives)+' من 3 فرص متبقية">'+[0,1,2].map(i=>'<svg viewBox="0 0 32 30" aria-hidden="true" class="'+(i<lives?'':'used')+'"><path d="M16 28C10 23 1 18 1 10A8 8 0 0 1 16 6A8 8 0 0 1 31 10C31 18 22 23 16 28Z"/><path d="M5 10Q6 5 11 6" fill="none" stroke="white" stroke-width="2.6" stroke-linecap="round"/></svg>').join('')+'</div>';
  const title=active?'المرحلة '+names[stage]:won?'أنت بطل الكأس':lost?'انتهت المحاولة':'محاولة جديدة';
  const subtitle=active?'متابعة مجانية · '+num(lives)+' من 3 فرص':e.verifyPending?'حدّث التذاكر قبل بدء محاولة':blocked?'نفدت تذاكر اليوم':lost||won?'تقدر تبدأ محاولة جديدة':'كل تذكرة تمنحك 3 فرص';
  const renew=e.verifyPending?'':e.limit===1&&e.remaining?'تذكرة مجانية كل يوم':'التجديد بعد <bdi dir="ltr" id="mjTicketClock">'+ticketClock(e.renewAt-Date.now()-R.offset)+'</bdi>';
  return '<div class="mj-screen mj-lobby mpCup"><div class="mpHead">'+card+'</div>'+
   '<section class="mpJourney"><div class="mpRow"><strong>طريق الكأس</strong><button type="button" data-rk="leaders">أبطال مجابيد <span aria-hidden="true">‹</span></button></div>'+
    '<div class="mpTrack" aria-label="مراحل الكأس">'+track+'</div>'+
    '<div class="mpRow mpPrize"><span><img src="layali/cup-art.svg" alt="">جائزة البطل <bdi>3,000</bdi><img src="ui-art/gold-coin.svg" alt="ذهب"></span><button type="button" data-rk="cup-guide">شروط الكأس <span aria-hidden="true">ⓘ</span></button></div>'+
    '<div class="mj-details" hidden><div>تذكرة يومية، أو 3 تذاكر لمشتركي بلس. تتجدد عند منتصف الليل بتوقيت السعودية ولا تتراكم.<br>تمنحك التذكرة 3 فرص للمحاولة كلها. الانسحاب يستهلك فرصة، والتعادل يحسمه عدد الأوراق. متابعة المحاولة مجانية.<br>اللعب 2 ضد 2 مع 10 رزم و9 جوكرات. اجتياز المراحل يمنحك 100 ثم 150 ثم 250 نقطة، مرة واحدة لكل مرحلة يوميًا. لا تتغير نقاط التصنيف بنتيجة المباراة نفسها.<br>جائزة البطل 3,000 ذهب ولقب البطل.'+(active&&p.stageBonusAvailable===false?'<br>استلمت مكافأة هذه المرحلة اليوم.':'')+'</div></div></section>'+
   '<div class="mpState"><div><strong>'+title+'</strong><small>'+subtitle+'</small></div>'+marks+'</div>'+
   '<div class="mj-action-area mpActions">'+botChoice(d)+'<div class="mpRenew">'+renew+'</div>'+
    (R.requestId?button('cancel','إلغاء البحث'):ticketButton(d))+'</div></div>';
 }
 function lobby(d){
  if(d.face){
   const disabled=R.busy||R.loading||!d.enabled;
   if(R.tab==='face-details'&&!R.requestId)return '<div class="mj-screen faceDetails"><div class="faceCaption"><h2>تفاصيل المواجهة</h2><span class="mj-wallet"><svg viewBox="0 0 36 36" aria-hidden="true"><use href="#nCoinArt"></use></svg><bdi>'+MajabeedFace.number(d.profile.gold)+'</bdi></span></div>'+MajabeedFace.matchPreview(d.face,d.facePresence?.[R.mode])+
    '<div class="mj-action-area">'+button('join','ابحث عن خصم بـ '+MajabeedFace.number(d.face.fee)+' ذهب',true,disabled)+
    button('face-back','العودة للفئات',false,R.busy)+'<p>'+(d.face.matchRules===2?'تواجه خصمًا من فئتك. جائزتك ضعف دخولك.':'يُخصم الدخول عند تأكيد حضور اللاعبين.')+'</p></div></div>';
   const rows=d.faceTiers.filter(t=>face(t.mode)).map(t=>MajabeedFace.tier(t,t.mode===R.mode,d.facePresence?.[t.mode])).join('');
   return '<div class="mj-screen faceLobby"><div class="faceCaption"><h2>اختر فئة التحدي</h2><span class="mj-wallet"><svg viewBox="0 0 36 36" aria-hidden="true"><use href="#nCoinArt"></use></svg><bdi>'+MajabeedFace.number(d.profile.gold)+'</bdi></span></div><div class="mj-face-tiers">'+rows+'</div><div class="mj-action-area">'+
    (R.requestId?button('cancel','إلغاء البحث'):button('face-next','التالي · '+MajabeedFace.number(d.face.fee)+' ذهب',true,disabled))+'</div></div>';
  }
  if(R.mode==='cup'&&ticketReady(d.entry)&&window.mjPlayerCard)return cupDashboard(d);
  const isCup=R.mode==='cup',journey=(isCup?cupLobby(d,'<div class="mj-champions-entry">'+button('leaders','أبطال مجابيد')+'</div>'):rankedLobby(d))+'<div class="mj-rules"><span>2 ضد 2</span><span>10 رزم</span><span>9 جوكرات</span></div>';
  return '<div class="mj-screen mj-lobby">'+(isCup?cupContent(journey):journey)+'<div class="mj-action-area">'+(isCup?ticketInfo(d.entry):'')+botChoice(d)+(R.requestId?button('cancel','إلغاء البحث'):isCup?ticketButton(d):button('join',R.busy?'جارٍ تأكيد الدخول…':'ابحث عن لاعبين',true,R.busy||R.loading||!d.enabled))+'<p>'+(isCup?cupEntryNote(d):'رسوم الدخول عند تأكيد المباراة')+'</p></div></div>';
 }
// One shared card-and-players illustration. Only show portraits supplied by this match.
 function nightMedallion(d,waiting){
  const people=d.search?.players||[],self=d.profile||{},slots=d.face?2:4;
  const mine=people.find(p=>p?.uid&&p.uid===self.uid)||people[0];
  const available=[{...mine,...self},...people.filter(p=>p&&p!==mine)].slice(0,slots);
  return '<div class="ly-orbit mj-radar"><div class="ly-deck"><img alt="" src="ui-art/majlis-card-back-v460.webp"></div><div class="mj-search-slots" data-size="'+available.length+'">'+
   Array.from({length:slots},(_,i)=>{
    const p=available[i],label=i===0?'أنت':p?.name||'مقعد شاغر',rank=p?.rankName||'';
    return '<div class="mj-slot'+(p?' mj-filled':'')+'" aria-label="'+esc(label+' '+rank)+'">'+
     (p?avatar(p):'<div class="mj-avatar mj-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg></div>')+
     (p&&available.length>1?'<span class="ly-seat">'+esc(label)+(rank?'<small>'+esc(rank)+'</small>':'')+'</span>':'')+
     (i===1&&!p&&waiting?'<i aria-hidden="true"></i>':'')+'</div>';
   }).join('')+'</div></div>';
 }
 function nightStat(icon,value,label){
  return '<div><span class="ly-stat-mark" aria-hidden="true">'+icon+'</span><strong>'+value+'</strong><small>'+label+'</small></div>';
 }
 function nightStats(d,cup){
  const coin='<img src="ui-art/gold-coin.svg" alt="">';
  const team='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="13" cy="7" r="4"/><path d="M5 21v-2a8 6 0 0 1 16 0v2M7 3a4 4 0 0 0 0 8M2 21v-2q0-4 4-5"/></svg>';
  const point='<img alt="" src="ui-art/rank-'+num(d.tier?.index??0)+'.svg">';
 const cards='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 2h12v18H10zM7 6l-5 1 4 15h6M16 7l2 4-2 3-2-3z"/></svg>';

  const fmt=n=>'<bdi>'+Number(n).toLocaleString('en-US')+'</bdi>';
  const entry=d.entry,active=entry?.continuation===true||d.progress?.status==='active';
  let cells;
  if(d.face)cells=nightStat(coin,fmt(d.face.win)+' ذهب','جائزة الفوز')+nightStat(team,'1 ضد 1','اللاعبون');
  else if(cup&&ticketReady(entry))cells=nightStat(team,'2 ضد 2','اللعب')+nightStat(cards,active?'مستمرة':entry.verifyPending?'—':entry.remaining?'متاحة':'انتظار','المحاولة');
  else if(cup)cells=nightStat(team,'2 ضد 2','اللعب')+nightStat(point,active?'مستمرة':entry?.freeAvailable===true?'1 / 1':entry?.price===0?'مجانية':entry?.price>0?'جديدة':'—','المحاولة');
  else cells=nightStat(point,Number.isFinite(d.profile?.rank)?fmt(d.profile.rank):'—','نقاطك التنافسية')+nightStat(cards,'الكلاسيكي','أسلوب اللعب');
  return '<div class="ly-stats">'+cells+'</div>';
 }
 const journeyNames=['الأولى','الثانية','الثالثة'];
 function journeyProgress(d){
  const p=d.progress||{},rules=d.rules||{},active=p.status==='active';
  const stage=active?Math.min(2,Math.max(0,Number(p.stage)|0)):0;
  const goals=[2,3,4].map((n,i)=>Number.isSafeInteger(rules.stages?.[i])&&rules.stages[i]>0?rules.stages[i]:n);
  const wins=active?Math.max(0,Math.min(goals[stage],Number(p.wins)|0)):0;
  return {stage,wins,goals,p,rules,active};
 }
 function journey(d){
  const {stage,wins,goals,p,rules,active}=journeyProgress(d);
  const total=Math.max(1,Math.min(10,Number(rules.lossesPerAttempt||rules.lossesPerStage)|0||3));
  const lost=active?Math.max(0,Math.min(total,Number(p.losses)|0)):0,left=total-lost;
  const steps=goals.map((goal,i)=>{
   const done=i<stage,now=i===stage;
   return '<div class="nqStep'+(done?' done':'')+'"'+(now?' aria-current="step"':'')+'><i>'+(done?'✓':i+1)+'</i><b>'+journeyNames[i]+'</b><small>'+(done?'مكتملة':now?wins+' من '+goal:goal+' انتصارات')+'</small></div>';
  }).join('');
  const need=goals[stage]-wins;
  const next=need?'باقي '+(need===1?'فوز':need===2?'فوزين':need+' انتصارات')+(stage===2?' وتحقق الكأس':' وتتأهل للمرحلة '+journeyNames[stage+1]):'اكتملت المرحلة';
  return {stage:journeyNames[stage],html:'<section class="nqJourney" aria-label="رحلة بطولة مجابيد"><div class="nqBoxLine"><strong>رحلتك في الكأس</strong><div class="nqLives"><span>الفرص</span><b dir="ltr" aria-label="المتبقي '+left+' من '+total+' فرص">'+'♥'.repeat(left)+'♡'.repeat(lost)+'</b></div></div><div class="nqSteps">'+steps+'</div><div class="nqNext">'+next+'</div></section>'};
 }
 function searchFacts(d){
  const fmt=n=>Number.isSafeInteger(n)?n.toLocaleString('en-US'):'—';
  const f=d.face,t=d.tier||{},rank=d.profile?.rank;
  if(f)return '<section class="nqFace"><div class="nqBoxLine"><strong>تحدي الذهب</strong><small>'+(f.matchRules===2?'جولة كاملة':fmt(f.goal)+' نقطة')+'</small></div>'+
   '<div class="nqPot"><div>دخولك<bdi>'+fmt(f.fee)+'</bdi>ذهب</div><i class="nqCoin"></i><div>جائزة الفوز<bdi>'+fmt(f.win)+'</bdi>ذهب</div></div><div class="nqNext">نبحث عن خصم من فئتك نفسها</div></section>';
  const level=t.next>t.min?Math.max(0,Math.min(100,100*(rank-t.min)/(t.next-t.min))):100;
  return '<section class="nqRank"><div class="nqBoxLine"><strong><span class="nqBadge">♠</span> '+esc(t.name||'التنافسي')+'</strong><b><bdi>'+fmt(rank)+'</bdi> نقطة</b></div>'+
   '<div class="nqLevel"><i style="width:'+(level||0)+'%"></i></div><div class="nqBoxLine"><small>'+(t.next?'باقي <bdi>'+fmt(Math.max(0,t.next-rank))+'</bdi> نقطة':'أعلى رتبة')+'</small><small>'+esc(t.next?(ranks[t.index+1]||t.nextName||'الرتبة التالية'):'')+'</small></div>'+
   '<div class="nqFacts"><div><i class="nqCoin"></i><b>'+fmt(t.fee)+'</b> الدخول</div><div><i class="nqCoin"></i><b>'+fmt(t.win)+'</b> جائزة الفوز</div></div></section>';
 }
 function nightSearch(d,cup,old=false){
  const duel=!!d.face,players=(d.search?.players||[]).filter(Boolean),me=d.profile||{};
  const mine=players.find(p=>p.uid&&p.uid===me.uid)||players[0];
  const seats=[{...mine,...me},...players.filter(p=>p!==mine)].slice(0,duel?2:4);
  function seat(i){
   const p=seats[i];
   if(!p)return '<div class="nqOpponent"><i></i><span>'+(duel?'خصمك':'بانتظار لاعب')+'</span></div>';
   return '<div class="nqSlot '+(i?'nqPeer':'nqSelf')+'"><div class="nqPhoto">'+avatar(p)+'</div><b>'+esc(i?p.name||'لاعب':'أنت')+'</b><small>'+esc(p.rankName||(!i&&d.tier?.name)||'')+'</small></div>';
  }
  const badge=i=>seats[i]?'<div aria-label="'+esc(seats[i].name||'لاعب')+'">'+avatar(seats[i])+'</div>':'<span aria-label="مقعد شاغر"></span>';
  const route=cup?journey(d):null;
  const info=old?'<span class="mj-search-count"><bdi>'+num(Math.max(1,Number(d.search?.humanCount)||1))+'</bdi> في قائمة البحث</span>':
   cup?'<span class="mj-search-count"><bdi dir="ltr">'+seats.length+' / 4</bdi> لاعبين</span>':duel?'وجه لوجه · 1 ضد 1':'مباراة تنافسية · 2 ضد 2';
  const timer=old?'':'<span class="nqTime"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="13" r="8.5"/><path d="M9 1h6m-3 0v3m0 4v5l3 2m3-9 2-2"/></svg><bdi id="mjTimer" class="mj-timer">00:00</bdi></span>';
  return '<section class="nqMain"><div class="nqTop"><div class="nqLine"><h3 role="status">'+(duel?'نبحث عن خصم':'نبحث عن لاعبين')+'</h3>'+timer+'</div><p class="nqStatus">'+info+(cup?' · المرحلة '+route.stage:'')+'</p></div>'+
   '<div class="nqArena"><div class="nqRing" aria-hidden="true"></div>'+(duel?'<div class="nqDuel" aria-hidden="true"></div>':'<div class="nqFan" aria-hidden="true"><i></i><i></i><i></i></div><div class="nqVacant">'+badge(2)+'<i></i>'+badge(3)+'</div>')+seat(0)+seat(1)+'</div>'+
   (cup?route.html:searchFacts(d))+'</section>';
 }
 function search(d){
  const cup=R.mode==='cup',content=nightSearch(d,cup);
  const note=d.face?'لم يُخصم ذهب الدخول':cup?cupEntryNote(d,true):'لم تُخصم رسوم الدخول بعد';
  return '<div class="mj-screen mj-search ly-queue nqSearch">'+(cup?cupContent(content):content)+'<div class="mj-action-area nqFoot">'+
    (d.face?'':botChoice(d))+button('cancel','إلغاء البحث',false,R.busy)+'<p class="nqFee">'+note+'</p></div></div>';
 }

 // Only the existing server deadline can release the manual fallback.
 function tableReturnReady(a,now){
  if(!a||!['starting','playing'].includes(a.status))return false;
  if(a.startAt?now<a.startAt:a.status!=='playing')return false;
  const o=on();
  return !!$('onl')?.classList.contains('hidden')||!(liveSeat(a)&&['playing','over'].includes(o.status));
 }
 function assignmentActions(a){
  if(!['preparing','waiting'].includes(a.status)){
   if(!['starting','playing'].includes(a.status))return '';
   return button('resume','العودة إلى الطاولة').replace('<button ','<button id="mjDelayedReturn" hidden style="display:none" ');
  }
  const held=R.autoEnterRequest!==a.requestId&&a.room!==R.connecting;
  if(a.locked){
   const ready=liveSeat(a);
   if(ready)return '<p class="mp-arrived" role="status">تم حضورك · بانتظار بقية اللاعبين</p>';
   if(a.arrivalAt&&Date.now()+R.offset>=a.arrivalAt)return '<p role="status">نحدّث حالة الحضور…</p>';
   if(currentAttempt(a)&&!seatAttempt.failed&&R.connecting===a.room&&!R.error)return '<p class="mp-arrived" role="status">نتصل بمقعدك…</p>';
   if(held||!on()?.active||on().room!==a.room||!on().joinTimer&&!on().stateReady||R.error)return button('resume','الدخول إلى الطاولة',true,R.busy);
   return '<p class="mp-arrived" role="status">نتصل بمقعدك…</p>';
  }
  return (held?button('resume','الدخول إلى الطاولة',true,R.busy):'')+button('cancel','إلغاء البحث',false,R.busy);
 }
 // The roster belongs to the assigned match. Never use the search preview to
 // infer opponents, team membership, the opponent's mode or entry price.
 function introPortrait(p,bot){
  const av=p.avatar;
  if(typeof avatarHTML==='function'){
   if(bot)return avatarHTML('mj-bot',128);
   if(typeof av==='string'&&(/^(?:https:\/\/|avatars\/)/.test(av)||
      (typeof AV_PRO!=='undefined'&&AV_PRO.some(item=>item.id===av))))return avatarHTML(av,128);
  }
  return typeof av==='string'&&/^(?:https:\/\/|avatars\/|ui-art\/)/.test(av)?
   '<img alt="" referrerpolicy="no-referrer" src="'+esc(av)+'">':'';
 }
 function introPlayer(p,a,i,duel){
  const self=p.pid===a.playerId,bot=/^bot-cup-/.test(String(p.pid));
  const name=String(p.name||'').trim()||(bot?'بوت':'لاعب');
  const points=typeof uiPlayerPanelRank==='function'?uiPlayerPanelRank(p.rank):p.rank;
  const ranks=typeof PLAYER_RANKS==='undefined'?[]:PLAYER_RANKS;
  const tier=bot?null:Number.isSafeInteger(points)&&points>=0&&typeof rankFor==='function'?rankFor(points):ranks.find(level=>level.name===p.rankName);
  const index=tier?ranks.indexOf(tier):-1;
  const rankName=bot?'':tier?.name||p.rankName||'';
  const crown=index>=0&&index===ranks.length-1?'<svg class="mi-crown" aria-hidden="true" viewBox="0 0 40 25" fill="#ffce69" stroke="#35200c" stroke-width="1.4" stroke-linejoin="round"><path d="M5 18 2 5l10 6 8-10 8 10 10-6-3 13z"/><path d="M5 19h30v4H5z" fill="#fff0aa"/><path d="m20 7 3 5-3 4-3-4z" fill="#291811" stroke="none"/></svg>':'';
  return '<div class="mi-player'+(!duel&&i%2?' mi-second':'')+'" style="--t:'+(duel&&i===2?210:[20,150,290,420][i])+'ms">'+
   '<div class="mi-avatar" aria-hidden="true"><div class="mi-photo"><span>'+esc(bot?'ب':Array.from(name)[0])+'</span>'+introPortrait(p,bot)+'</div>'+crown+'</div>'+
   '<div class="mi-identity"><div class="mi-name"><bdi dir="auto">'+esc(name)+'</bdi>'+(self?'<small>أنت</small>':'')+'</div>'+
   (rankName?'<div class="mi-rank">'+(index>=0?'<img alt="" src="ui-art/rank-'+index+'.svg">':'')+esc(rankName)+'</div>':'')+'</div>'+
   '<div class="mi-fan" aria-hidden="true"><i></i><i></i></div></div>';
 }
 function introSub(d,mode){
  if(mode==='cup'){
   const {stage,wins,goals}=journeyProgress(d.introProgress?{...d,progress:d.introProgress}:d);
   return 'مرحلتك '+journeyNames[stage]+' <span>·</span> '+(wins===1?'فوز واحد':wins===2?'فوزان':wins===0?'0':wins+' انتصارات')+' من '+goals[stage];
  }
  if(mode==='face'){
   const win=d.face?.win;
   return Number.isSafeInteger(win)&&win>0?'جائزة الفوز <bdi>'+win.toLocaleString('en-US')+'</bdi><img src="ui-art/gold-coin.svg" alt="ذهب">':'1 ضد 1';
  }
  return '2 ضد 2';
 }
 function found(d){
  const a=d.assignment,players=Array.isArray(a.players)?a.players:[],me=players.findIndex(p=>p&&p.pid===a.playerId);
  const mode=d.face||face(R.mode)?'face':R.mode==='cup'?'cup':'team',duel=mode==='face';
  const [title,pic]=duel?['وجه لوجه','majlis-card-back-v460.webp']:mode==='cup'?['كأس مجابيد','majabeed-cup.svg']:['التنافسي','rank-8.svg'];
  const own=me<0?[]:[players[me],...players.filter((p,k)=>p&&!duel&&k!==me&&k%2===me%2)];
  const other=me<0?[]:players.filter((p,k)=>p&&(duel?k!==me:k%2!==me%2));
  const group=(list,us)=>'<div class="mi-team '+(us?'mi-own':'mi-other')+'"><div class="mi-label">'+
    (duel?(us?'بطاقتك':'خصمك'):(us?'فريقك':'الفريق المنافس'))+'</div>'+
    list.slice(0,duel?1:2).map((p,i)=>introPlayer(p,a,i+(us?0:2),duel)).join('')+'</div>';
  const lineup=own.length&&other.length?group(own,true)+'<div class="mi-vs"><b>ضد</b><i aria-hidden="true"></i></div>'+group(other,false):
   '<div class="mi-pending">'+(a.status==='settling'?'انتهت المباراة':a.status==='cancelled'?'أُلغيت المباراة':'جارٍ تحميل بطاقات اللاعبين…')+'</div>';
  const text=a.startAt?(duel?'تم تأكيد دخول اللاعبين':mode==='cup'?'تم تأكيد المشاركة في بطولة مجابيد':'تم تأكيد رسوم الدخول'):'';
  const actions=['settling','cancelled'].includes(a.status)?button('close','العودة'):assignmentActions(a);
  return '<div class="mj-screen mj-found mi-intro" data-mode="'+mode+'">'+
   '<div class="mi-frame" aria-hidden="true"></div><div class="mi-heading"><div role="heading" aria-level="2" class="mi-title"><img alt="" src="ui-art/'+pic+'">'+title+'</div>'+
   '<div class="mi-sub">'+introSub(d,mode)+'</div></div>'+lineup+
   '<div class="mi-footer"><div id="mjCountdown" role="status" aria-live="polite" aria-atomic="true"></div>'+
   (text?'<span class="mi-confirm">'+text+'</span>':'')+
   '<div class="mi-actions">'+actions+'</div></div></div>';
 }
 function updateIntroClock(c,a,seconds,attendance){
  const settling=a.status==='settling',cancelled=a.status==='cancelled';
  const count=!settling&&!cancelled&&seconds>0;
  const text=settling?'جارٍ تأكيد النتيجة…':cancelled?'تم إلغاء المواجهة':count?'تبدأ خلال '+seconds:
   seconds!==null||a.status==='playing'?'جارٍ فتح الطاولة…':attendance>0?'مهلة الحضور · '+attendance+' ث':'جارٍ تجهيز المباراة…';
  if(c.textContent===text)return;
  if(count){
   c.innerHTML='<span>تبدأ خلال </span><bdi class="mi-timer">'+num(seconds)+'</bdi>';
  }else c.textContent=text;
 }
 // Preserve the animation phase through roster refreshes and the first startAt
 // event. The server countdown never waits for the end of an animation.
 function mountIntro(host,a,now){
  const previous=host._intro;
  if(!sameSeat(previous,a)||previous.account!==R.uid){
   const elapsed=a.startAt?Math.max(0,3000-(a.startAt-now)):0;
   host._intro={account:R.uid,room:a.room,requestId:a.requestId,playerId:a.playerId,at:Date.now()-elapsed};
  }
  const elapsed=Math.max(0,Date.now()-host._intro.at);
  const node=host.firstElementChild;
  if(!node)return;
  if(elapsed>1650||document.hidden||['playing','settling','cancelled'].includes(a.status))node.classList.add('mi-still');
  else node.style.setProperty('--mi-elapsed',elapsed+'ms');
  const intro=host._intro,view=R.view;
  const current=()=>R.open&&R.view===view&&host._intro===intro&&R.uid===intro.account&&R.uid===user()?.uid&&
   !document.hidden&&!R.exit&&!R.cancelling&&sameSeat(intro,R.data?.assignment)&&
   ['preparing','waiting','committing','starting'].includes(R.data.assignment.status);
  // Only the initial reveal from this search. Network refreshes, return to
  // a saved match and delayed roster updates must not replay the cue.
  if(!intro.soundChecked&&node.querySelector?.('.mi-vs')){
   intro.soundChecked=true;
   if(R.autoEnterRequest===a.requestId&&elapsed<300&&current()&&typeof uiMatchIntroSound==='function'){
    try{uiMatchIntroSound(current);}catch(_){}
   }
  }
 }
 function tick(){if(!R.open||!R.data)return;const now=Date.now()+R.offset,s=R.data.search,a=R.data.assignment,t=$('mjTimer'),c=$('mjCountdown');if(R.mode==='cup'&&!s&&!a&&R.tab==='journey'&&ticketReady(R.data.entry)){
   const left=R.data.entry.renewAt-now,clock=$('mjTicketClock');
   if(clock){const v=ticketClock(left);if(clock.textContent!==v)clock.textContent=v;}
   if(left<=0&&!document.hidden&&!R.loading&&!R.error&&!R.busy&&!R.controller&&!R.exit&&!R.retries&&R.dayCheck!==R.data.entry.renewAt){R.dayCheck=R.data.entry.renewAt;refresh();}
  }if(t&&s){const n=Math.max(0,Math.floor((now-s.joinedAt)/1000));t.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}if(c&&a){const seconds=a.startAt?Math.max(0,Math.ceil((a.startAt-now)/1000)):null;const attendance=a.locked&&a.arrivalAt&&a.status==='waiting'?Math.ceil((a.arrivalAt-now)/1000):0;updateIntroClock(c,a,seconds,attendance);
   const fallback=$('mjDelayedReturn');
   if(fallback){
    const show=tableReturnReady(a,now);
    if(fallback.hidden===show){
     fallback.hidden=!show;
     fallback.style.display=show?'':'none';
    }
   }
  }
 }
// Keep a confirmed seat across a short app switch, never create or pay for a new search.
 var attendance,seatAttempt;
 function validSeat(a){
  return !!a&&/^cm-[a-zA-Z0-9-]+$/.test(a.room)&&/^cp-[a-zA-Z0-9-]{1,60}$/.test(a.playerId);
 }
 function clearSeatAttempt(){
  clearTimeout(R.connectTimer);R.connectTimer=0;R.connecting=null;seatAttempt=null;
 }
 function currentAttempt(a){
  return seatAttempt&&seatAttempt.uid===R.uid&&seatAttempt.view===R.view&&sameSeat(seatAttempt.seat,a);
 }
 // One automatic transport retry, only after another authenticated ownership read.
 // No new ranked admission, paid action or replay of the previous room's token.
 function armSeat(a){
  const retry=currentAttempt(a)&&seatAttempt.failed;
  const attempt=seatAttempt={seat:a,uid:R.uid,view:R.view,tries:retry?seatAttempt.tries+1:1,failed:false};
  R.connecting=a.room;clearTimeout(R.connectTimer);
  R.connectTimer=setTimeout(()=>{
   if(seatAttempt!==attempt||R.connecting!==a.room||!R.open||R.uid!==user()?.uid||R.view!==attempt.view)return;
   if(liveSeat(a)){clearSeatAttempt();return;}
   if(a.locked&&entryFailed(a.room,a.playerId))return;
   clearSeatAttempt();R.error='تعذّر الاتصال بالطاولة. حدّث الحالة للعودة.';render();
  },a.locked?10000:15000);
 }
 function entryFailed(room,pid){
  const a=R.data?.assignment,o=on();
  if(!a?.locked||!currentAttempt(a)||!R.open||R.exit||R.cancelling||R.uid!==user()?.uid||
     a.room!==room||a.playerId!==pid||!o?.active||o.room!==room||o.pid!==pid||watching())return false;
  clearTimeout(R.connectTimer);R.connectTimer=0;R.connecting=null;
  seatAttempt.failed=true;
  if(!document.hidden){
   render();
   if(seatAttempt.tries<2&&!R.controller&&!R.busy)refresh();
  }
  return true;
 }
 function retryPrompt(){
  const a=R.data?.assignment;
  return currentAttempt(a)&&seatAttempt.failed&&seatAttempt.tries>=2&&seatOpen(a)&&!liveSeat(a);
 }
 function sameSeat(a,b){
  return !!a&&!!b&&a.room===b.room&&a.playerId===b.playerId&&a.requestId===b.requestId;
 }
 function seatOpen(a){
  return !!a?.locked&&['preparing','waiting','committing','starting','playing'].includes(a.status)&&
   (!['preparing','waiting'].includes(a.status)||!a.arrivalAt||Date.now()+R.offset<a.arrivalAt);
 }
 function liveSeat(a){
  const o=on();
  return !!o?.active&&o.room===a.room&&o.pid===a.playerId&&!o.spectateOnly&&o.stateReady&&
   (o.transport==='poll'||o.ws?.readyState===1)&&['lobby','waiting','playing','over'].includes(o.status);
 }
 function rememberSeat(){
  const a=R.data?.assignment;
  if(!R.open||R.exit||R.cancelling||R.uid!==user()?.uid)return;
  if(seatOpen(a)||R.autoEnterRequest&&R.requestId===R.autoEnterRequest){
   attendance={uid:R.uid,view:R.view,id:a?.requestId||R.requestId,seat:a||null};
   if(a&&R.connecting===a.room){clearTimeout(R.connectTimer);R.connecting=null;}
  }
 }
 function returnSeat(a,manual=false){
  const t=attendance;
  if(!manual&&(!t||t.uid!==R.uid||t.view!==R.view||a?.requestId!==t.id||t.seat&&!sameSeat(a,t.seat)))return false;
  if(!validSeat(a)||!seatOpen(a)||R.exit||R.cancelling||!R.open||document.hidden||R.uid!==user()?.uid)return false;
  const o=on();
  if(o?.active&&o.room!==a.room&&!['over','closed'].includes(o.status))return false;
  if(o?.active&&o.room===a.room&&(o.pid&&o.pid!==a.playerId||o.spectateOnly))return false;
  if(liveSeat(a)&&!(manual&&['lobby','waiting'].includes(o.status)&&tableReturnReady(a,Date.now()+R.offset))){
   clearSeatAttempt();
   if(['playing','over'].includes(o.status)){hide(false);if(typeof show==='function')show('onl');return true;}
  }else{
   if(R.connecting===a.room&&o?.active&&o.room===a.room&&(o.entryTimer||o.joinTimer||o.reconnectTimer))return true;
   R.connecting=null;clearTimeout(R.connectTimer);
   if(o?.active&&o.room===a.room&&o.pid===a.playerId){
    if(typeof oConnect!=='function'||typeof oDisconnectTransport!=='function')return false;
    oDisconnectTransport();o.transport='ws';o.wsFails=0;
    if(typeof uiOnlineEntryBegin==='function'&&o.status===null)uiOnlineEntryBegin(o.generation,a.room);
    armSeat(a);
    try{oConnect();}catch(_){entryFailed(a.room,a.playerId);}
   }else enter(a);
  }
  attendance=null;R.autoEnterRequest=a.requestId;
  return true;
 }
 function foregroundSeat(){
  if(document.hidden||!R.open||R.uid!==user()?.uid||R.exit||R.cancelling||R.tab==='leaders')return;
  const a=R.data?.assignment;
  if(attendance&&returnSeat(a))render();
  if(!R.controller&&!R.busy)refresh();
 }
 document.addEventListener('pause',rememberSeat);
 document.addEventListener('resume',foregroundSeat);
 window.addEventListener('pageshow',()=>{if(R.open&&attendance)foregroundSeat();});
 function autoEnter(d){
  if(attendance){
   if(returnSeat(d.assignment)){render();return;}
   if(R.uid!==attendance.uid||R.view!==attendance.view||attendance.id!==(d.assignment||d.search)?.requestId||['cancelled','settling'].includes(d.assignment?.status))attendance=null;
  }
  const a=d.assignment;
  // The first game snapshot may lag the coordinator clock. A healthy lobby
  // stays attached until a manual return or a confirmed state transition.
  if(a?.locked&&['lobby','waiting'].includes(on()?.status)&&
     (liveSeat(a)||on().active&&on().room===a.room&&!on().pid&&on().cup?.match===a.room&&on().stateReady!==false))return;
  if(a?.locked&&currentAttempt(a)&&seatAttempt.failed){
   if(R.autoEnterRequest===a.requestId&&seatAttempt.tries<2&&seatOpen(a))returnSeat(a,true);
   return;
  }
  if(a?.locked&&['preparing','waiting'].includes(a.status)&&!seatOpen(a))return;
  if(!document.hidden&&R.open&&R.uid===user()?.uid&&R.autoEnterRequest&&a?.requestId===R.autoEnterRequest&&!R.cancelling&&!['cancelled','settling'].includes(a.status))enter(a,{freshMatch:true});
 }
 function pendingView(){
  const cancel=!!R.cancelling,starting=!!(R.gate||R.unconfirmed);
  const title=cancel?'جارٍ إلغاء البحث':R.gate&&!R.unconfirmed&&window.MajabeedEntryGate?.snapshot?.().due?'التحقق من الدخول':starting?(face(R.mode)?'جارٍ البحث عن خصم':'جارٍ البحث عن لاعبين'):face(R.mode)?'تجهيز المواجهة':R.mode==='cup'?'تجهيز الكأس':'تجهيز التنافسي';
  const art='<div class="ly-orbit mj-radar" aria-hidden="true"><div class="ly-deck"><img alt="" src="ui-art/majlis-card-back-v460.webp"></div></div>';
  if(R.error&&!starting&&!cancel)return '<div class="mj-screen ly-queue ly-preparing mp-offline"><section class="ly-search-body">'+art+'<h2 role="status">'+esc(R.error)+'</h2></section><div class="mj-action-area">'+button('refresh','إعادة المحاولة',true,R.busy||R.loading)+button('close','العودة')+'</div></div>';
  const actions=cancel?'':starting?button('cancel','إلغاء البحث'):R.error?button('close','العودة'):'';
  return '<div class="mj-screen ly-queue '+(starting||cancel?'ly-pending':'ly-preparing')+'"><section class="ly-search-body">'+art+
   '<h2 role="status">'+(R.error&&!starting&&!cancel?'تعذّر تحميل الحالة':title)+'</h2></section>'+(actions?'<div class="mj-action-area">'+actions+'</div>':'')+'</div>';
 }
 function render(){if(!R.open)return;mount();const root=$('mjRanked');root.hidden=false;
  root.classList.toggle('mjLockedMatch',!!R.data?.assignment?.locked&&!['cancelled','settling'].includes(R.data.assignment.status)&&!R.exit);
  root.classList.toggle('mjOpenDuel',R.data?.face?.matchRules===2);
  root.classList.toggle('mjFaceSadu',face(R.mode));root.classList.toggle('mjCupPage',R.mode==='cup');root.querySelector('.mj-app').classList.toggle('mj-cup',R.mode==='cup');$('mjSubtitle').textContent=face(R.mode)?'وجه لوجه':R.mode==='cup'?'كأس مجابيد':'اللعب التنافسي';$('mjGold').textContent=R.data?num(R.data.profile.gold):'—';
  const retry=retryPrompt(),message=R.error||(retry?'تعذّر الاتصال بالطاولة. حدّث الحالة لإعادة الاتصال.':'')||(!R.busy&&(window.uiNoticeDigits?.(R.data?.notice)??R.data?.notice))||'',host=$('mjMessage');host.hidden=!message||!!(R.error&&!R.data&&!R.exit&&!R.gate&&!R.unconfirmed&&!R.cancelling&&R.tab!=='leaders');host.innerHTML=esc(message)+(R.error||retry?button('refresh','تحديث الحالة',false,R.busy||R.loading):'');
  const content=R.exit?exitView():R.mode==='cup'&&R.tab==='leaders'?leadersView():R.gate||R.cancelling||R.unconfirmed||!R.data?pendingView():R.data.assignment?found(R.data):R.data.search?search(R.data):lobby(R.data);
  const intro=content.startsWith('<div class="mj-screen mj-found mi-intro"');
  root.classList.toggle('mi-show',intro);
  const body=$('mjBody'),a=R.data?.assignment;
  if(body._markup!==content||intro&&!sameSeat(body._intro,a)){const host=body,before=host.firstElementChild?.className;
   host.innerHTML=content;host._markup=content;
   if(R.mode==='cup'&&R.data?.profile?.uid===R.uid&&!Number.isSafeInteger(R.data.profile.titles)){
    const node=host.querySelector?.('.mpCup .mpTitles');
    if(node)window.MajabeedCup?.paintTitles?.(node,R.uid);
   }
   if(intro)mountIntro(host,a,Date.now()+R.offset);
   if(before!==host.firstElementChild?.className)host.scrollTop=0;}tick();window.MajabeedAdIndicators?.refresh();
 }
 async function join(){
  if(R.exit||R.busy||R.loading||R.error||!R.open||!R.data||!R.data.enabled||R.data.search||R.data.assignment||R.requestId||window.MajabeedEntryGate?.busy)return;
  const e=R.data.entry;
  if(R.mode==='cup'&&(!ticketReady(e)||!e.continuation&&(e.verifyPending||!e.remaining||e.renewAt<=Date.now()+R.offset)))return refresh();
  const cupTicket=R.mode==='cup'?(e.continuation?{action:'continue',attemptId:e.attemptId}:{action:'ticket',day:e.day,used:e.used,attemptId:e.attemptId}):null;
  if(on()?.active&&!['over','closed'].includes(on().status)){R.error='أكمل طاولتك الحالية قبل بدء البحث.';render();return;}
  clearTimeout(R.timer);const uid=R.uid,intent={controller:new AbortController()},price=R.data.entry.price,mode=R.mode,allowBots=R.data.botFillSupported===true&&R.allowBots;R.gate=intent;R.busy=true;R.error='';render();
  const current=()=>R.gate===intent&&R.open&&R.uid===uid&&user()?.uid===uid&&R.mode===mode&&game()==='majabeed'&&!(on()?.active&&!['over','closed'].includes(on().status));
  R.gateTimer=setTimeout(()=>{if(R.gate===intent){R.gate=null;intent.controller.abort();R.autoEnterRequest=null;R.busy=false;if(R.unconfirmed)recover(Error('admission interrupted'));else R.error='لم يكتمل البحث. حدّث الحالة.';render();schedule();}},90000);
  try{
   if(price>0&&window.uiWaitForWallet?.())return;
   if(!window.MajabeedEntryGate?.run)throw Error('entry gate unavailable');
   await window.MajabeedEntryGate.run(async()=>{
    if(!current()||document.hidden||intent.interrupted)return false;
    const requestId='rk-'+crypto.randomUUID();remember(requestId);unconfirmed(requestId,mode);R.autoEnterRequest=requestId;
    const d=await api('join',{requestId,maxEntryPrice:price,...(cupTicket?{cupTicket}:{}),...(R.data.botFillSupported===true?{allowBots}:{})},intent.controller.signal);
    if(!current())return false;
    if(!exitSnapshot(d))throw Error('incomplete admission');
    // A signed-in join returns the same ownership snapshot as the next poll.
    accept(d);autoEnter(d);return !!(d.search||d.assignment);
   },{isCurrent:current,showNotice:message=>{if(current()&&R.data)R.data.notice=message;},beforeStore:()=>{if(current())hide();}});
  }catch(e){
   if(current()){
    if(R.unconfirmed&&!e?.denied)recover(e);
    else {remember(null);R.error=explain(e);}
   }
  }
  finally{if(R.gate===intent){clearTimeout(R.gateTimer);R.gate=null;R.busy=false;render();schedule();}}
 }
 async function cancel(fence=false){
  if(R.cancelling||R.data?.assignment?.locked&&R.data.assignment.status!=='cancelled')return false;
  const gate=R.gate;R.gate=null;clearTimeout(R.gateTimer);R.autoEnterRequest=null;
  // Only the modern coordinator records an early cancellation by account and request.
  gate?.controller.abort();
  if(!R.requestId){
   if(gate){R.busy=false;render();schedule();return true;}
   await refresh();return false;
  }
  clearTimeout(R.timer);R.controller?.abort();R.controller=null;R.seq++;
  const uid=R.uid,id=R.requestId,owner={},a=R.data?.assignment,view=R.view;
  const current=()=>R.cancelling===owner&&view===R.view&&uid===R.uid&&uid===user()?.uid;
  R.cancelling=owner;R.loading=false;R.busy=true;R.error='';render();
  try{
   const d=await api('cancel',{requestId:id},null,null,R.unconfirmed?.mode||R.mode);if(!current())return false;
   if(!exitSnapshot(d))throw Error('incomplete cancellation');
   if(d.assignment?.requestId===id||d.search?.requestId===id){
    accept(d);R.error='ما زال الطلب قائمًا. حدّث الحالة.';return false;
   }
   const o=on();
   if(a&&a.requestId===id&&o?.active&&o.room===a.room&&
      (['lobby','waiting','closed'].includes(o.status)||(!o.status&&R.connecting===a.room&&o.assignmentPid?.pid===a.playerId)))leaveOnline();
   clearTimeout(R.connectTimer);R.connecting=null;
   if(fence&&!d.search&&!d.assignment&&!d.notice)d.notice='تعذّر بدء البحث. يمكنك المحاولة مجددًا.';
   accept(d);
   return !d.assignment&&!d.search;
  }catch(e){
   if(current()){
    // Only a definite refusal restores the auto-entry intent.
    if(e?.code==='MATCH_STARTED'&&e?.denied){if(R.data?.matchRules===2)R.autoEnterRequest=id;R.error=explain(e);R.retries=1;return false;}
    // A cancel whose reply went missing never implies permission to enter.
    R.error=e?.denied?explain(e):offline()?'انقطع الاتصال. سنعيد التحقق عند عودته.':'لم نتأكد من إلغاء البحث. نعيد التحقق من الحالة…';
    R.retries=Math.min(delays.length,R.retries+1);
   }
   return false;
  }finally{if(current()){R.cancelling=null;R.busy=false;render();schedule();}}
 }
 function enter(a,{freshMatch=false}={}){
  if(R.exit||document.hidden||!validSeat(a)||R.connecting===a.room)return;
  const o=on();if(!o)return;if(o.active&&o.room!==a.room&&!['over','closed'].includes(o.status)){R.error='أكمل طاولتك الحالية قبل العودة لهذه المباراة.';render();return;}
  R.match={room:a.room,mode:a.mode};
  if(!a.locked&&o.active&&o.room===a.room&&['playing','over'].includes(o.status)&&isNew()){hide(false);return;}
  if(a.locked&&o.active&&o.room===a.room&&o.pid){
   // enterOnline short-circuits on a matching room even when its socket is gone.
   if(!o.stateReady&&(o.joinTimer||o.reconnectTimer))return;
   returnSeat(a,true);return;
  }
  armSeat(a);
  try{if(o.active&&o.room!==a.room)leaveOnline();o.pendingTier=null;o.pendingMode='team';o.assignmentPid={room:a.room,pid:a.playerId};const url=new URL(location.href);url.searchParams.set('room',a.room);url.searchParams.delete('spectate');url.searchParams.delete('league');history.replaceState(null,'',url.pathname+url.search+url.hash);if(enterOnline({freshMatch:freshMatch===true})===false)throw Error('connection rejected');}catch(_){clearSeatAttempt();R.error='تعذّر فتح الطاولة. حدّث الحالة.';render();}
 }
 function open(mode='ranked',options={}){
  if(game()==='baloot')return;if(!user()){if(typeof toast2==='function')toast2('سجّل الدخول للعب');return;}account();if(R.cancelling||R.gate)return;clearSeatAttempt();attendance=null;R.controller?.abort();R.controller=null;R.seq++;R.loading=false;R.retries=0;resetCount();if(terminalCup(options.legacyResolved))R.legacyResolved=options.legacyResolved;stopLeaders();L.returnTo=null;R.tab='journey';R.mode=R.unconfirmed?.mode||(face(mode)?mode:mode==='cup'?'cup':'ranked');R.data=null;R.error='';R.focus=document.activeElement;R.open=true;R.view++;mount();document.documentElement.classList.add('mjRankedLocked');document.body.classList.add('mjRankedLocked');render();$('mjRanked').querySelector('[data-rk="close"]').focus({preventScroll:true});clearInterval(R.tick);R.tick=setInterval(tick,250);refresh();
 }
 function openChampions(returnTo=null){
  if(game()==='baloot'||!user())return;account();if(R.cancelling||R.gate)return;R.controller?.abort();R.controller=null;R.seq++;R.loading=false;clearTimeout(R.timer);stopLeaders();L.returnTo=typeof returnTo==='function'?returnTo:null;R.mode='cup';R.tab='leaders';R.data=null;R.error='';R.focus=document.activeElement;R.open=true;R.view++;mount();document.documentElement.classList.add('mjRankedLocked');document.body.classList.add('mjRankedLocked');render();$('mjRanked').querySelector('[data-rk="close"]').focus({preventScroll:true});loadLeaders();
 }
 function leaveLeaders(){const back=L.returnTo;L.returnTo=null;stopLeaders();if(back){hide(false);back();}else{R.tab='journey';render();}}
 async function action(name){
  if((name==='cancel'||name==='close')&&!R.exit&&R.data?.assignment?.locked&&
     !['cancelled','settling'].includes(R.data.assignment.status))return;
  if(R.unconfirmed&&!['close','cancel','refresh'].includes(name))return;
  if((name==='face-next'||name==='face-back')&&R.data?.face&&!R.data.search&&!R.data.assignment&&!R.busy){
   R.tab=name==='face-next'?'face-details':'journey';render();
   $('mjBody').querySelector(name==='face-next'?'[data-rk="join"]':'[aria-pressed="true"]')?.focus();
   return;
  }
  if(face(name)&&R.data?.face&&!R.data.search&&!R.data.assignment&&!R.busy&&!R.loading){
   const tier=R.data.faceTiers.find(t=>t.mode===name);
   if(tier){R.mode=name;R.data={...R.data,mode:name,face:tier,entry:{price:tier.fee}};render();$('mjBody').querySelector('[data-rk="'+name+'"]')?.focus({preventScroll:true});}
   return;
  }
  if((name==='close'||name==='journey')&&R.tab==='leaders'){leaveLeaders();return;}
  if(R.mode==='cup'&&!R.busy&&name==='leaders'&&!R.data?.assignment&&!R.data?.search){R.controller?.abort();R.controller=null;R.seq++;R.loading=false;R.error='';clearTimeout(R.timer);R.tab='leaders';L.returnTo=null;render();return loadLeaders();}
  if(name==='leaders-more')return loadLeaders(true);if(name==='leaders-refresh')return loadLeaders();
  if(R.cancelling)return;
  if(R.gate&&(name==='cancel'||name==='close')){
   const view=R.view;
   if(name==='cancel')return cancel();
   if(await cancel()&&view===R.view)hide();
   return;
  }
  if(name==='close'){if(R.exit){hide();return;}const view=R.view;if(R.data?.assignment&&['committing','starting','playing','settling'].includes(R.data.assignment.status)){hide();return;}if(R.requestId){if(R.busy)return;if(await cancel()&&view===R.view)hide();}else hide();return;}
  if(R.exit){if(name==='refresh')return confirmExit();return;}if(R.busy)return;if(name==='bots')return changeBots();if(name==='join')return join();if(name==='cancel')return cancel();if(name==='refresh'){
   if(retryPrompt())seatAttempt.tries=0;
   return refresh();
  }if(name==='resume'){
   const a=R.data?.assignment;
   if(!a||!['preparing','waiting'].includes(a.status)&&!tableReturnReady(a,Date.now()+R.offset))return;
   R.error='';
   if(a.locked){if(retryPrompt())seatAttempt.tries=0;if(returnSeat(a,true)){render();if(R.open&&!R.controller)refresh();}else refresh();return;}
   R.connecting=null;enter(a);render();
  }
 }
 function state(msg){
  if(msg.cup?.rankedProtocol!==1){clearResultRead();$('rankedResult')?.remove();return legacy.state?.(msg);}account();const o=on();if(R.exit&&R.exit.match===msg.cup.match||!o||!o.active||o.room!==msg.cup.room)return;if(watching()||msg.view?.viewerStatus==='spectator'){clearResultRead();$('rankedResult')?.remove();if(msg.status==='closed'&&o.active)leaveOnline();return;}
  $('onl')?.setAttribute('data-majabeed-cup','true');if($('uiOnlineTitle'))$('uiOnlineTitle').textContent=R.match?.mode==='cup'?'كأس مجابيد':'مجابيد';if($('uiOnlineMode'))$('uiOnlineMode').textContent=msg.cup.face?'وجه لوجه':R.match?.mode==='cup'?'طريق البطولة':'لعب تصنيف';
  if(R.open&&R.data?.assignment?.locked&&R.data.assignment.room!==o.room)return;
  if(R.connecting===o.room||currentAttempt(R.data?.assignment)&&seatAttempt.seat.room===o.room)clearSeatAttempt();
  if(R.open&&msg.status==='lobby'&&R.data?.assignment?.locked&&R.data.assignment.room===o.room)render();
  if(msg.status==='playing'||msg.status==='over'){
   if(R.open){
    const a=R.data?.assignment;
    const reveal=msg.status==='playing'&&a?.locked&&a.room===o.room&&a.playerId===o.pid&&
     R.autoEnterRequest===a.requestId&&$('onl')?.classList.contains('hidden');
    hide(false);
    if(reveal&&typeof show==='function')show('onl');
   }
   if(msg.status==='over'){
    if((R.match?.mode||R.mode)==='cup'&&R.result?.match!==o.room)window.MajabeedCup?.pendingResult?.(o.room);
    fetchResult();
   }
  }
  else if(msg.status==='closed'){
   const a=R.data?.assignment;
   if(R.open&&a?.locked&&a.room===o.room&&a.playerId===o.pid&&typeof uiFinishOnlineSession==='function'){
    uiFinishOnlineSession(true);refresh();return;
   }
   if(o.active)leaveOnline();open(R.match?.mode||R.mode);
  }
  else if(msg.cup.startAt&&R.data?.assignment?.room===o.room){R.data.assignment.startAt=msg.cup.startAt;R.data.assignment.status='starting';render();}
 }
 function resultView(){
  if(watching()||!isNew()||on().status!=='over'||window.MajabeedFinale?.presentation())return;const card=document.querySelector('#oOver #resCard')||$('oOver');if(!card)return;$('mcResult')?.remove();
  let host=$('rankedResult');if(!host){host=document.createElement('section');host.id='rankedResult';host.className='mcResult';card.appendChild(host);}
  const r=R.result,match=on().cup.match,ready=r?.match===match,mode=ready?r.mode:on().cup?.face?.mode||R.match?.mode||R.mode;
  if($('oMenu'))$('oMenu').textContent=face(mode)?'العودة إلى وجه لوجه':mode==='cup'?'متابعة الكأس':'متابعة التصنيف';
  if($('oResultKind'))$('oResultKind').textContent=face(mode)?'نتيجة وجه لوجه':mode==='cup'?'نتيجة كأس مجابيد':'نتيجة لعب التصنيف';
  if(window.MajabeedTicket){host.hidden=true;if(ready)window.MajabeedTicket.protocolResult(r);return;}
  if(face(mode)&&ready){host.innerHTML=MajabeedFace.prize(r);return;}
  host.innerHTML=ready?'<h3>'+esc(r.champion?'بطل كأس مجابيد':r.status==='lost'?'انتهت المحاولة':r.draw?'تعادل':r.won?'فوز مستحق':'فرصة للتعويض')+'</h3>'+(r.forfeited?'<p>احتُسبت المباراة انسحابًا على حسابك</p>':'')+(mode==='cup'?'<p>الفرص المتبقية: '+num(r.status==='lost'?0:3-r.losses)+' / 3</p>':'')+'<div class="mcResultAmounts"><span><bdi>'+delta(r.rankDelta)+'</bdi> تصنيف</span><span><bdi>'+delta(r.goldDelta)+'</bdi> ذهب</span></div>'+(mode==='cup'?(r.stageBonus?'<small>مكافأة اجتياز المرحلة</small>':'<small>نتيجة المباراة لا تغيّر نقاط التصنيف</small>'):'<small>رسوم الدخول '+num(r.entryFee)+' ذهب · الصافي '+delta(r.goldDelta-r.entryFee)+' ذهب</small>'):'<p>جارٍ تأكيد النتيجة…</p><button type="button" class="mcSecondary">تحديث النتيجة</button>';
  if(!ready)host.querySelector('button').onclick=fetchResult;
  if(ready)window.MajabeedTicket?.protocolResult(r);
 }
// The scoreboard and all available actions are independent of settlement.
 // A single reader per account and match, even under repeated final snapshots.
 let resultRead=null;
 function clearResultRead(){
  clearTimeout(R.resultTimer);R.resultTimer=0;
  if(resultRead){resultRead.controller?.abort();resultRead=null;}
  R.resultBusy=false;
 }
 function sameResult(job){
  return resultRead===job&&job.seq===R.resultSeq&&job.uid===user()?.uid&&job.uid===R.uid&&
   on()?.active&&on().status==='over'&&on().cup?.match===job.match&&on().room===job.room&&!watching()&&isNew();
 }
 async function fetchResult(){
  if(document.hidden||watching()||!isNew()||!on()?.active||on().status!=='over')return;
  const match=on().cup.match,uid=R.uid;
  if(!match||!uid||user()?.uid!==uid)return;
  if(R.result?.match===match){resultView();return;}
  if(!resultRead||!sameResult(resultRead)){
   clearResultRead();
   resultRead={match,uid,room:on().room,seq:R.resultSeq,tries:0,controller:null,next:0};
  }
  const job=resultRead;
  if(job.controller)return;
  function schedule(ms){
   if(!sameResult(job)||document.hidden)return;
   job.next=Date.now()+ms;
   clearTimeout(R.resultTimer);
   R.resultTimer=setTimeout(()=>{if(sameResult(job)){job.next=0;fetchResult();}},ms);
  }
  if(job.next>Date.now()){schedule(job.next-Date.now());return;}
  R.resultBusy=true;job.controller=new AbortController();
  let data;
  try{data=await api('state',null,job.controller.signal,null,on().cup.face?.mode||R.match?.mode||R.mode);}
  catch(_){/* keep the score and exit available on a slow or offline connection */}
  finally{job.controller=null;if(resultRead===job)R.resultBusy=false;}
  if(!sameResult(job))return;
  const r=data?.lastResult;
  if(r?.match===match&&(!r.uid||r.uid===uid)){
   R.result=r;clearResultRead();remember(null);resultView();
   if(r.mode==='cup')window.MajabeedCup?.acceptRanked?.(data);
   if(typeof pullServerStats==='function')pullServerStats(0);
   return;
  }
  const gaps=data?[450,900,1700,3000]:[1500,3000];
  schedule(gaps[job.tries++]??6000);
 }

 window.MajabeedRanked={entryFailed,beginExit,confirmExit,exitPending:()=>!!R.exit,searchCountScreen,refreshCount,legacyPresentation,open,openChampions,refresh,accountChanged:account,returnMode:()=>!watching()&&isNew()?(R.match?.mode||R.mode):null};
 if($('hFace'))$('hFace').onclick=()=>{open('face-500');};
 window.uiCupOpen=()=>open('cup');window.uiCupState=state;window.uiCupLobby=o=>{if(o.cup?.rankedProtocol!==1)return legacy.lobby?.(o);if($('onlWait'))$('onlWait').dataset.majabeedCup='true';};
 if(window.MajabeedCup){window.MajabeedCup.renderResult=()=>isNew()?resultView():legacy.result?.();window.MajabeedCup.accountChanged=uid=>{legacy.account?.(uid);account(uid);};}
 const oldRanked=$('hOnl')?.onclick;if($('hOnl'))$('hOnl').onclick=()=>game()==='baloot'?oldRanked?.():open('ranked');if($('hTournament'))$('hTournament').onclick=()=>open('cup');
 function suspendEntry(){
  rememberSeat();
  R.autoEnterRequest=null;
  // Native ad presentation can hide the WebView before any request is sent.
  if(R.gate&&!window.MajabeedAdSafety?.presenting)R.gate.interrupted=true;
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetCount();suspendEntry();stopLeaders();R.controller?.abort();R.controller=null;R.seq++;R.loading=false;clearTimeout(R.timer);clearTimeout(R.resultTimer);}else if(R.open){if(R.tab==='leaders'&&!L.rows)loadLeaders();else if(R.tab!=='leaders')foregroundSeat();}else fetchResult();});
 window.addEventListener('online',()=>{if(R.open){if(R.tab==='leaders'&&!L.rows)loadLeaders();else if(R.tab!=='leaders')foregroundSeat();}else fetchResult();});window.addEventListener('pagehide',()=>{suspendEntry();clearTimeout(R.timer);clearInterval(R.tick);clearTimeout(R.resultTimer);});account();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshCount();if(R.exit)confirmExit();}});
 window.addEventListener('online',()=>{if(R.exit)confirmExit();});
 if(R.exit)confirmExit();
 window.addEventListener('pagehide',resetCount);
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&R.open){clearInterval(R.tick);R.tick=setInterval(tick,250);tick();}
 });
 if($('home')&&!$('home').classList.contains('hidden')){
  // Home may have started the legacy count socket before this module loaded.
  // Install the modern observer first, close that socket, then permit ad preload.
  if(typeof quickScreen==='function')quickScreen('home',false);else searchCountScreen('home');
  window.MajabeedAds?.preload();
 }
})();
