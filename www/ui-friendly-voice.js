/* Friendly voice. Explicit runtime configuration and confirmed server capability.
 * Native capture is opt-in; game and wallet state are never mutated here. */
(function(root){
 'use strict';
 const ERROR='تعذّر الاتصال بالصوت؛ يمكنك مواصلة اللعب والمحاولة مجددًا.';
 const clone=x=>JSON.parse(JSON.stringify(x));
 const uuid=()=>root.crypto.randomUUID();
 const key=c=>c?[c.game,c.roomId,c.accountId,c.playerId].join('|'):'';
 const allowed=c=>!!c&&['majabeed','sakka'].includes(c.game)&&!!c.roomId&&!!c.accountId&&!!c.playerId&&c.eligible===true&&c.connected===true&&!c.returnBlocked;
 function readRuntimeConfig(value){
  if(!value||value.enabled!==true||typeof value.endpoint!=='string'||!value.endpoint.trim())return null;
  try{
   const url=new URL(value.endpoint),local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
   if(url.username||url.password||url.search||url.hash||!['','/'].includes(url.pathname))return null;
   if(url.protocol!=='https:'&&!(url.protocol==='http:'&&local&&value.allowLocalhost===true))return null;
   return Object.freeze({endpoint:url.origin});
  }catch(_){return null;}
 }
 function validCapability(data){return !!data&&data.ok===true&&data.available===true&&typeof data.enabled==='boolean'&&typeof data.sessionId==='string'&&data.sessionId.length>0&&data.sessionId.length<=128&&typeof data.canManage==='boolean'&&Array.isArray(data.participants)&&data.participants.length<=4;}
 const visible=state=>!!state?.context&&state.available===true&&state.capability===true;
 const unavailableError=e=>[404,410].includes(e?.status)||['VOICE_DISABLED','VOICE_NOT_CONFIGURED','VOICE_NOT_FOUND'].includes(e?.code);
  function readVoiceFee(value){
   if(value==null)return null;
   if(value.version!==1||typeof value.quoteId!=='string'||!value.quoteId||value.quoteId.length>240||!['amount','total'].every(k=>Number.isSafeInteger(value[k])&&value[k]>=0&&value[k]<=100000)||value.amount>value.total||typeof value.paid!=='boolean'||typeof value.canConfirm!=='boolean'||!['ready','pending','paid'].includes(value.status)||value.paid!==(value.status==='paid')||value.paid&&value.amount!==0)return {invalid:true};
   return {version:1,quoteId:value.quoteId,amount:value.amount,total:value.total,paid:value.paid,status:value.status,canConfirm:value.canConfirm};
  }
  const feeError=code=>({VOICE_FEE_CONFIRMATION_REQUIRED:'راجع رسوم المجموعة الصوتية وأكّد التفعيل أولًا.',VOICE_FEE_QUOTE_CHANGED:'تغيّرت رسوم التفعيل؛ راجع السعر الجديد قبل التأكيد.',VOICE_FEE_INSUFFICIENT_GOLD:'رصيدك لا يكفي لتفعيل المجموعة الصوتية. لم تُخصم رسوم جديدة.',VOICE_FEE_PENDING:'جارٍ تأكيد العملية السابقة؛ أعد التحقق قبل المحاولة.'})[code];
 function createController(options){
  const bridge=options.bridge,request=options.request,changed=options.onChange||(()=>{}),clock=options.now||Date.now;
  const later=options.setTimer||setTimeout,cancel=options.clearTimer||clearTimeout,random=options.randomId||uuid;
  let context=null,epoch=0,queue=Promise.resolve(),poll=null,renewal=null,listener=null,destroyed=false,refreshing=false;
  let speakerTimer=null,speakerSeen=new Map(),reconnectTimer=null,muteTimer=null;
  let listenerPending=null,permissionQuery=null;
  const reportRetries=new Map();
  let retryCount=0,joinScope='',joinOwner='',joinOrder=0,focusPause='';
  let lease=null,acceptedFor='',micRequest=0,micPending=false,permissionGate=null,subscribed=new Set(),state=initial();
 // V2 presence is sent only by a live native lease. No audio, names or account
  // identifiers are included. A remote mute never changes the other phone.
  let roomSound=null,lastRoom='',suspended=false,manualKey='',pauseForRoom='',autoRetryAt=0;
  let notifyTimer=null,queuedRefresh=false,writeConsent=null,ptt=null,levelSeq=0;
  const peers=new Set(),localMutes=new Set();
  function prefs(){
   const p=options.readPrefs?.(context?.accountId,context?.game)||{};
   return {sound:p.auto!==false&&p.sound!==false,hold:p.hold===true,volume:Number.isInteger(p.volume)?Math.min(100,Math.max(0,p.volume)):100};
  }
  function updateSoon(){
   if(!state.modern||!allowed(context)||destroyed||suspended)return;
   cancel(notifyTimer);
   notifyTimer=later(()=>{notifyTimer=null;if(refreshing)queuedRefresh=true;else refresh();},180);
  }
  function presence(){
   if(!state.modern||!lease||!['joined','reconnecting'].includes(state.phase))return null;
   const ready=state.phase==='joined'&&!suspended&&!options.isHidden?.();
   const playback=ready&&state.playback&&state.prefs.volume>0;
   return {seq:++lease.seq,playback,mic:ready&&state.microphone,
    receiving:playback?[...subscribed].filter(uid=>peers.has(uid)).slice(0,3):[]};
  }
  function saveRules(){
   if(!state.modern||!state.accepted||state.cloudAccepted||!state.enabled||!state.sessionId||writeConsent||!current(epoch,context))return;
   const n=epoch,c={...context},op={};writeConsent=op;
   api('consent',c,null,{sessionId:state.sessionId,acceptVersion:1}).then(r=>{
    if(current(n,c)&&r?.accepted===true)state.cloudAccepted=true;
   }).catch(()=>{}).finally(()=>{if(writeConsent===op)writeConsent=null;});
  }
  function setPreference(name,value){
   if(!context||!['sound','hold','volume'].includes(name))return;
   if(name==='volume'){
    if(!Number.isInteger(value)||value<0||value>100)return;
   }else if(typeof value!=='boolean')return;
   state.prefs[name]=value;options.savePref?.(context.accountId,name,value);
   if(name==='sound'&&!lease)roomSound=null;
   if(name==='hold'){releaseHold();if(state.microphone||micPending)cutMic();}
   if(name==='volume'&&lease&&state.phase==='joined'){
    const n=epoch,c={...context},l=lease,seq=++levelSeq;
    serial(async()=>{
     if(!current(n,c)||l!==lease||seq!==levelSeq)return;
     await bridge.setPlayback({enabled:state.playback,volume:value,sessionId:l.nativeSessionId});
     if(current(n,c)&&l===lease)updateSoon();
    }).catch(()=>{if(current(n,c)&&l===lease)stop('تعذّر ضبط مستوى الصوت.');});
   }
   emit();
  }
  // Never queue an explicit mute behind a report, roster change or permission dialog.
  // Keep unrelated requests pending until their own response arrives.
  function cutMic(){
   if(!lease||state.stoppingMic)return Promise.resolve(false);
   const l=lease,n=epoch,c={...context},m=++micRequest;
   const valid=()=>current(n,c)&&lease===l&&m===micRequest;
   if(micPending)state.pending=false;
   permissionQuery?.abort();
   micPending=false;state.stoppingMic=true;ptt=null;
   state.notice='جارٍ إغلاق المايك…';emit();
   return new Promise(resolve=>{
    const done=ok=>{
     if(!valid()){resolve(false);return;}
     cancel(muteTimer?.id);muteTimer=null;
     state.stoppingMic=false;
     if(!ok){
      pauseForRoom=key(context);
      stop('تعذّر تأكيد كتم المايك. تم فصل المحادثة الصوتية.');
     }else{
      state.microphone=false;state.notice='المايك مكتوم.';emit();updateSoon();
     }
     resolve(ok);
    };
    const handle={finish:()=>resolve(false)};
    muteTimer=handle;
    handle.id=later(()=>done(false),2200);
    try{Promise.resolve(bridge.setMicrophone({enabled:false,sessionId:l.nativeSessionId})).then(()=>done(true),()=>done(false));}
    catch(_){done(false);}
   });
  }
  function releaseHold(){
   if(!ptt)return;
   ptt=null;
   if(micPending||state.microphone)cutMic();
  }
  async function press(){
   if(ptt||!lease||!state.prefs.hold||state.stoppingMic||state.pending||state.phase!=='joined'||suspended||options.isHidden?.())return;
   const ticket={};ptt=ticket;
   const ok=await microphone(true);
   if(!ok&&ptt===ticket)ptt=null;
  }
  function leave(){
   if(context)manualKey=key(context);
   return stop('غادرت المحادثة الصوتية.');
  }
  function suspend(){
   if(suspended&&!lease&&!permissionGate)return Promise.resolve();
   suspended=true;
   return stop('توقف الصوت مؤقتًا.');
  }
  function resumeVoice(){
   if(!suspended||options.isHidden?.())return;
   suspended=false;
   if(focusPause&&pauseForRoom===focusPause)pauseForRoom='';
   focusPause='';
   if(context){autoRetryAt=0;if(state.modern||options.voiceVersion===2&&context.game==='majabeed')refresh();else schedule();}
  }
  function shouldListen(){
   if(!state.accepted||!state.enabled||!state.available||state.phase!=='idle'||lease||state.pending||!options.autoConnect||options.isHidden?.()||suspended)return false;
   if(!state.modern)return !state.notice;
   const k=key(context);
   return manualKey!==k&&pauseForRoom!==k&&clock()>=autoRetryAt;
  }

  function initial(){return {prefs:prefs(),modern:false,unknown:0,listeners:0,phase:'idle',capability:false,available:false,enabled:false,microphone:false,playback:true,canManage:false,voiceFee:null,participants:[],speaking:[],error:'',notice:'',accepted:false,pending:false};}
  function emit(){try{changed(clone({...state,context:context?{game:context.game,roomId:context.roomId,accountId:context.accountId,playerId:context.playerId}:null}));}catch(_){}}
  function current(n,c){return !destroyed&&n===epoch&&allowed(context)&&key(c)===key(context);}
  function serial(fn){const next=queue.catch(()=>{}).then(fn);queue=next.catch(()=>{});return next;}
  function clearTimers(){cancel(reconnectTimer);reconnectTimer=null;cancel(muteTimer?.id);muteTimer?.finish();muteTimer=null;cancel(poll);cancel(renewal);cancel(speakerTimer);speakerTimer=null;speakerSeen.clear();poll=renewal=null;}
  function payload(c,l,extra){return {game:c.game,roomId:c.roomId,...(l?{sessionId:l.sessionId,clientId:l.clientId}:{}),...extra};}
  async function api(path,c,l,extra,validBlock){
   // An explicit price confirmation must still belong to this room when its
   // auth token resolves. Remote leave deliberately remains valid after exit.
   const n=epoch,guard=path==='block'&&validBlock?()=>current(n,c)&&validBlock():
    path==='join'?()=>current(n,c)&&state.phase==='connecting'&&!suspended&&!options.isHidden?.():
    path==='settings'&&extra?.enabled===true&&extra?.feeConfirmation?()=>current(n,c):undefined;
   const modern=options.voiceVersion===2&&c.game==='majabeed'&&['status','consent','join','renew'].includes(path);
   return request(path,payload(c,l,modern?{...extra,voiceVersion:2}:extra),c.accountId,guard);
  }
  function safeLeaveRemote(c,l){
   if(!c||!l?.sessionId||l.left)return;
   l.left=true;Promise.resolve(api('leave',c,l)).catch(()=>{});
  }
  // Only a native permission prompt can defer pause/hidden. Explicit exits and
  // pagehide always stop; native onStop/didEnterBackground forces game cleanup.
  function deferLifecycle(source){
   const g=permissionGate;if(!['pause','hidden'].includes(source)||!g||g.epoch!==epoch||g.request!==micRequest||g.lease!==lease)return false;
   g.deferred=true;g.resumed=false;return true;
  }
  function settlePermission(g){if(permissionGate===g&&g?.settled&&(!g.deferred||g.resumed))permissionGate=null;}
  function resumeLifecycle(){const g=permissionGate;if(g){g.resumed=true;settlePermission(g);}resumeVoice();}
  async function stop(reason='',remote=true,forceBackground=false){
   const oldContext=context,oldLease=lease,relayBackground=forceBackground||!!(permissionGate?.deferred&&!permissionGate.resumed);
   cancel(notifyTimer);notifyTimer=null;queuedRefresh=false;writeConsent=null;ptt=null;peers.clear();
   ++epoch;++micRequest;lease=null;micPending=false;permissionGate=null;subscribed=new Set();refreshing=false;clearTimers();
   permissionQuery?.abort();
   // Never queue cancellation behind an OS permission dialog. Native cancel
   // tombstones this session, including a join that has not reached native yet.
   if(oldLease?.nativeSessionId){
    try{Promise.resolve(bridge.cancel({sessionId:oldLease.nativeSessionId})).catch(()=>bridge.leave({sessionId:oldLease.nativeSessionId})).catch(()=>{});}catch(_){try{Promise.resolve(bridge.leave({sessionId:oldLease.nativeSessionId})).catch(()=>{});}catch(_) {}}
   }
    state={...initial(),modern:state.modern,sessionId:state.sessionId,cloudAccepted:state.cloudAccepted,capability:state.capability,available:state.available,enabled:state.enabled,canManage:state.canManage,voiceFee:state.voiceFee,participants:state.participants,accepted:acceptedFor===context?.accountId||options.hasConsent?.(context?.accountId)===true,notice:reason};emit();
   // Cancellation can erase the native session before a later background event.
   // Replay any deferred game cleanup now, with its old identity and gate cleared
   // first, so the handler can safely call suspend/disconnect without recursion.
   if(relayBackground&&oldContext)try{options.onBackground?.({game:oldContext.game,roomId:oldContext.roomId,accountId:oldContext.accountId});}catch(_){}
   // Native calls are serialized so a pending join cannot re-enable audio after leave.
   // A controller without a lease must never stop another controller's session.
   const cleanup=oldLease?.nativeSessionId
    ?serial(()=>bridge.leave({sessionId:oldLease.nativeSessionId})).catch(()=>{})
    :Promise.resolve();
   if(remote)safeLeaveRemote(oldContext,oldLease);
   const stoppedEpoch=epoch;
   await cleanup;
   if(state.modern&&oldContext?.game==='majabeed'&&current(stoppedEpoch,oldContext)&&
      !lease&&!poll&&!refreshing&&!suspended&&!options.isHidden?.()&&
      manualKey!==key(context)&&pauseForRoom!==key(context))schedule();
  }
  function schedule(){
   cancel(poll);if(!allowed(context)||destroyed||suspended)return;
   const delay=retryCount?Math.min(15000,2000*2**(retryCount-1)):state.modern&&state.enabled?5000:state.capability?15000:60000;
   poll=later(()=>{poll=null;refresh();},delay);
  }
  function setContext(next){
   if(!allowed(next))next=null;
   if(key(next)!==key(context)){
    if(next&&key(next)!==lastRoom){
     lastRoom=key(next);roomSound=null;localMutes.clear();manualKey='';pauseForRoom='';autoRetryAt=0;
    }
    retryCount=0;focusPause='';stop();context=next?{...next}:null;state=initial();state.accepted=acceptedFor===context?.accountId||options.hasConsent?.(context?.accountId)===true;emit();
    if(context&&!suspended)refresh();return;
   }
   context=next?{...next}:null;if(context?.manageAllowed===false)state.canManage=false;
   if(context&&!suspended&&!poll&&!refreshing)refresh();
  }
  function applyStatus(data){
   if(context?.game==='majabeed'&&options.voiceVersion===2&&data.voiceV2){
    state.modern=true;state.sessionId=data.sessionId;
    state.cloudAccepted=data.voiceV2.accepted===true;
    if(state.cloudAccepted&&!state.accepted){
     state.accepted=true;acceptedFor=context.accountId;options.saveConsent?.(context.accountId);
    }
    state.listeners=Math.min(3,Math.max(0,Number(data.voiceV2.listeners)||0));
    state.unknown=Math.min(3,Math.max(0,Number(data.voiceV2.unknown)||0));
   }
   state.available=data.available===true;state.enabled=data.enabled===true;state.canManage=data.canManage===true&&context?.manageAllowed!==false;
    state.voiceFee=context?.game==='majabeed'?readVoiceFee(data.voiceFee):null;
   state.participants=Array.isArray(data.participants)?data.participants.filter(p=>typeof p.playerId==='string').map(p=>({uid:Number.isSafeInteger(p.uid)&&p.uid>0?p.uid:null,playerId:p.playerId,name:String(p.name||'لاعب').slice(0,80),joined:p.joined===true,blocked:p.blocked===true,muted:localMutes.has(p.playerId),playback:typeof p.playback==='boolean'?p.playback:null,mic:p.mic===true})):[];
   if(lease&&['joined','reconnecting'].includes(state.phase)){
    const l=lease,n=epoch,c={...context},wanted=authorizedSpeakers(c);
    // Revoked audio cannot wait for an unanswered microphone permission prompt.
    if(micPending&&[...subscribed].some(uid=>!wanted.has(uid))){stop('تغيّر المشاركون؛ توقف الصوت لحماية خصوصيتك.');return;}
    serial(()=>syncSubscriptions(l,n,c)).catch(()=>{if(current(n,c)&&lease===l)stop('تعذّر تطبيق كتم الصوت؛ أُغلق الاتصال لحماية خصوصيتك.');});
   }
  }
  function authorizedSpeakers(c){return new Set(state.participants.filter(p=>p.uid&&p.playerId!==c.playerId&&!p.blocked&&!p.muted).map(p=>p.uid));}
  async function syncSubscriptions(l,n,c){
   const valid=()=>current(n,c)&&lease===l;if(!valid())return false;
   const wanted=authorizedSpeakers(c),before=[...subscribed].join(',');
   // First unsubscribe UIDs removed, rotated, blocked or muted by the roster.
   for(const uid of [...subscribed])if(!wanted.has(uid)){
    if(!valid())return false;await bridge.muteParticipant({uid,muted:true,sessionId:l.nativeSessionId});if(!valid())return false;subscribed.delete(uid);
   }
   for(const uid of wanted)if(!subscribed.has(uid)){
    if(!valid())return false;await bridge.muteParticipant({uid,muted:false,sessionId:l.nativeSessionId});if(!valid())return false;subscribed.add(uid);
   }
   if(valid()&&before!==[...subscribed].join(','))updateSoon();
   return valid();
  }
  async function refresh(){
   if(!allowed(context)||destroyed||suspended||refreshing)return false;const n=epoch,c={...context};refreshing=true;
   try{
    const requested=lease,report=presence();
    const data=await api('status',c,requested,report?{voicePresence:report}:undefined);if(!current(n,c))return false;
    if(requested!==lease){queuedRefresh=true;return false;}
    retryCount=0;
    if(!validCapability(data)){state.capability=false;state.available=false;state.enabled=false;if(lease)await stop('الصوت غير متاح لهذه الجلسة.');emit();return false;}
    if(lease&&data.sessionId!==lease.sessionId){pauseForRoom=key(context);await stop('انتهت المحادثة السابقة؛ انضم مجددًا.');return false;}
    if(lease&&data.participants.some(p=>p.blocked===true&&p.playerId!==c.playerId)){
     applyStatus(data);manualKey=key(context);
     await stop('توقف الصوت لأن في الجلسة لاعبًا حظرته.');return false;
    }
    if(lease&&!data.participants?.some(p=>p.playerId===c.playerId&&p.uid===lease.uid)){pauseForRoom=key(context);await stop('انتهى تصريحك لهذه المحادثة الصوتية.');return false;}
    state.capability=true;applyStatus(data);state.error='';emit();
    if(lease&&(!data.enabled||!data.available)){await stop('أُغلقت المحادثة الصوتية لهذه الجلسة.');return false;}
    saveRules();if(shouldListen())await join();
    return true;
   }catch(e){
    if(current(n,c)){
     // An unknown or explicitly denied capability stays hidden. Previously confirmed
     // sessions can retry a transient failure without waiting for a discovery poll.
     const retry=state.capability&&state.enabled&&!unavailableError(e)&&(!e?.status||e.status>=500||e.status===408);
     retryCount=retry?Math.min(4,retryCount+1):0;
     if(!retry){state.capability=false;state.available=false;state.enabled=false;}
     if(lease){
      const after=n+1;
      await stop(ERROR);
      if(!current(after,c))return false;
      if(retry&&!poll)schedule();
     }
     state.error=e?.code==='VOICE_DISABLED'?'الصوت غير متاح حاليًا.':ERROR;emit();
    }return false;
   }finally{
    if(n===epoch){refreshing=false;if(queuedRefresh){queuedRefresh=false;updateSoon();}schedule();}
   }
  }
  function acceptRules(){if(context){acceptedFor=context.accountId;state.accepted=true;options.saveConsent?.(context.accountId);saveRules();emit();}}
  async function join(){
   if(!allowed(context)||!state.capability||!state.available||!state.enabled||!state.accepted||state.pending||lease||destroyed)return false;
   if(suspended||options.isHidden?.())return false;
   if(state.modern&&state.participants.some(p=>p.blocked)){manualKey=key(context);state.notice='يوجد لاعب حظرته في هذه الجلسة.';emit();return false;}
   manualKey='';pauseForRoom='';focusPause='';peers.clear();
   const n=epoch,c={...context},listenEnabled=state.modern?(roomSound??state.prefs.sound):options.readPlayback?.(context.accountId)!==false,candidate={seq:0,clientId:random(),sessionId:null,nativeSessionId:null};
   state.phase='connecting';state.pending=true;state.error='';state.notice='';emit();
   try{
    if(!listener)await requireListener();
    if(!current(n,c))return false;
    if(suspended||options.isHidden?.()){await suspend();return false;}
    if(!joinScope||joinOwner!==c.accountId){joinOwner=c.accountId;joinScope=random();joinOrder=0;}
    const order=c.game==='majabeed'?{joinScope,joinOrder:++joinOrder}:undefined;
    const data=await api('join',c,candidate,order);
    candidate.sessionId=data.sessionId;candidate.nativeSessionId=data.sessionId+':'+candidate.clientId;candidate.uid=data.uid;
    if(!current(n,c)){safeLeaveRemote(c,candidate);return false;}
    if(suspended||options.isHidden?.()){safeLeaveRemote(c,candidate);await suspend();return false;}
    if(!data.enabled||!data.appId||!data.channel||!data.token||!Number.isSafeInteger(data.uid)||!data.sessionId||!Number.isFinite(data.expiresAt)||data.expiresAt<=clock())throw Error('Invalid voice lease');
    lease=candidate;applyStatus(data);
    await serial(async()=>{
     if(!current(n,c)||lease!==candidate)return;
     const joined=await bridge.join({appId:data.appId,channel:data.channel,uid:data.uid,token:data.token,sessionId:candidate.nativeSessionId,playbackEnabled:false});
     if(!current(n,c)||lease!==candidate)return;
     candidate.mediaReady=true;
     if(joined?.connected===false&&!candidate.confirmed)reconnecting(candidate);
     if(!await syncSubscriptions(candidate,n,c))return;
     if(current(n,c)&&lease===candidate)await bridge.setPlayback({enabled:listenEnabled,...(state.modern?{volume:state.prefs.volume}:{}),sessionId:candidate.nativeSessionId});
    });
    if(!current(n,c)||lease!==candidate)return false;
    candidate.configured=true;
    const waiting=state.phase==='reconnecting';
    retryCount=0;
    state.phase=waiting?'reconnecting':'joined';state.pending=false;state.microphone=false;state.playback=listenEnabled;
    state.notice=waiting?'إعادة الاتصال بالصوت…':listenEnabled?'تسمع اللاعبين الآن، ومايكك مكتوم.':'السماعة والمايك مغلقان.';
    state.error='';emit();armRenew(data.expiresAt,n,c);schedule();updateSoon();return !waiting;
   }catch(e){
    if(current(n,c)){
     autoRetryAt=clock()+15000;
     if(['VOICE_KICKED','VOICE_BLOCK_CONFLICT','ACCOUNT_BANNED'].includes(e?.code))pauseForRoom=key(context);
     if(unavailableError(e)){state.capability=false;state.available=false;state.enabled=false;}await stop();if(!current(n+1,c))return false;state.error=e?.code==='VOICE_DISABLED'?'المحادثة مغلقة حاليًا.':e?.code==='VOICE_REVOCATION_PENDING'?'جارٍ إنهاء الاتصال السابق؛ انتظر قليلًا ثم أعد الانضمام.':ERROR;emit();}
    else safeLeaveRemote(c,candidate);return false;
   }
  }
  function armRenew(expiresAt,n,c){cancel(renewal);renewal=later(()=>{renewal=null;if(current(n,c))renew();},Math.max(1000,expiresAt-clock()-60000));}
  async function renew(){
   if(!lease||lease.renewing||!allowed(context))return false;const n=epoch,c={...context},l=lease;l.renewing=true;
   try{
    const data=await api('renew',c,l);if(!current(n,c)||lease!==l)return false;
    if(data.sessionId!==l.sessionId||data.uid!==l.uid||!data.token||data.expiresAt<=clock())throw Error('Lease changed');
    await serial(()=>current(n,c)&&lease===l?bridge.renewToken({token:data.token,sessionId:l.nativeSessionId}):undefined);
    if(!current(n,c)||lease!==l)return false;
    // Only status owns membership after join. A delayed token may carry an obsolete roster.
    armRenew(data.expiresAt,n,c);updateSoon();return true;
   }catch(e){if(current(n,c)&&lease===l){if(unavailableError(e)){state.capability=false;state.available=false;state.enabled=false;}await stop(state.modern?'نعيد الاتصال بالصوت والمايك مكتوم.':'انتهى اتصال الصوت؛ انضم مجددًا والمايك مغلق.');}return false;}
   finally{l.renewing=false;}
  }
  // Bound the read-only permission check, never the user's Android prompt.
  // Cancelling this wait also releases the serial queue on backgrounding.
  function queryPermission(){
   let rejectWait;
   const cancelled=new Promise((_,reject)=>{rejectWait=reject;});
   const wait={abort:()=>rejectWait(Error('Permission query interrupted'))};
   permissionQuery=wait;
   const timeout=later(wait.abort,4000);
   return Promise.race([Promise.resolve().then(()=>bridge.getMicrophonePermission()),cancelled])
    .finally(()=>{cancel(timeout);if(permissionQuery===wait)permissionQuery=null;});
  }
  async function microphone(enabled){
   if(enabled===false&&lease&&state.phase==='joined')return cutMic();
   if(state.phase!=='joined'||state.stoppingMic||state.pending||permissionGate||!lease||typeof enabled!=='boolean'||enabled&&(suspended||options.isHidden?.()||state.prefs.hold&&!ptt))return false;
   const n=epoch,c={...context},l=lease,m=++micRequest;let gate=null;micPending=true;state.pending=true;state.error='';emit();
   const valid=()=>current(n,c)&&lease===l&&m===micRequest&&state.phase==='joined';
   try{
    await serial(async()=>{
     if(!valid())return;
     if(enabled){
      const permission=await queryPermission();if(!valid())return;
      if(permission?.granted!==true){gate={epoch:n,request:m,lease:l,deferred:false,resumed:false,settled:false};permissionGate=gate;}
     }
     if(valid())await bridge.setMicrophone({enabled,sessionId:l.nativeSessionId});
    });
    if(!valid())return false;state.microphone=enabled;state.notice=enabled?'المايك يعمل.':'المايك مكتوم.';updateSoon();return true;
   }catch(e){if(valid()){state.microphone=false;state.error=e?.code==='E_MIC_PERMISSION'?'إذن المايك غير متاح؛ يمكنك الاستماع ومواصلة اللعب.':'تعذّر تشغيل المايك؛ حاول مجددًا.';}return false;}
   finally{if(gate){gate.settled=true;settlePermission(gate);}if(current(n,c)&&m===micRequest){micPending=false;state.pending=false;emit();}}
  }
  async function playback(enabled){
   if(state.phase!=='joined'||!lease||typeof enabled!=='boolean')return false;const n=epoch,c={...context},l=lease;
   try{await serial(()=>current(n,c)&&lease===l?bridge.setPlayback({enabled,...(state.modern?{volume:state.prefs.volume}:{}),sessionId:l.nativeSessionId}):undefined);if(!current(n,c)||lease!==l)return false;state.playback=enabled;state.notice=enabled?'السماعة تعمل.':'أصوات اللاعبين مكتومة لديك.';if(state.modern)roomSound=enabled;else options.savePlayback?.(c.accountId,enabled);emit();updateSoon();return true;}catch(_){if(current(n,c)){state.error='تعذّر تغيير صوت اللاعبين.';emit();}return false;}
  }
  async function mute(playerId,muted){
   const p=state.participants.find(p=>p.playerId===playerId);if(!p?.uid||p.playerId===context?.playerId||!lease||typeof muted!=='boolean')return false;
   const n=epoch,c={...context},l=lease;p.muted=muted;if(muted)localMutes.add(playerId);else localMutes.delete(playerId);emit();
   if(muted&&micPending){await stop('توقف الصوت لتطبيق الكتم بأمان أثناء طلب إذن المايك.');return true;}
   try{await serial(()=>syncSubscriptions(l,n,c));if(!current(n,c)||lease!==l)return false;emit();return true;}catch(_){if(current(n,c)&&lease===l)await stop('تعذّر كتم اللاعب؛ أُغلق الصوت لحماية خصوصيتك.');return false;}
  }
  async function action(type,extra={},validBlock){
   if(!allowed(context)||!state.capability||state.pending||!['settings','block','report','kick'].includes(type))return false;
   if(['settings','kick'].includes(type)&&!state.canManage)return false;
   if(type!=='settings'&&!state.participants.some(p=>p.playerId===extra.targetPlayerId&&p.playerId!==context.playerId))return false;
    const fee=type==='settings'&&extra.enabled===true?state.voiceFee:null,confirm=extra.feeConfirmation;
    if(fee&&!fee.paid){
     if(fee.invalid){state.error='تعذّر التحقق من رسوم المجموعة الصوتية؛ أعد التحقق.';emit();return false;}
     if(!fee.canConfirm){state.error=feeError('VOICE_FEE_PENDING');emit();return false;}
     if(confirm?.version!==1||confirm.quoteId!==fee.quoteId||confirm.amount!==fee.amount){state.error=feeError('VOICE_FEE_CONFIRMATION_REQUIRED');emit();return false;}
    }
   let reportKey;
   if(type==='report'&&options.voiceVersion===2){
    const at=clock();
    for(const [k,entry]of reportRetries)if(at-entry.at>=600000)reportRetries.delete(k);
    reportKey=JSON.stringify([key(context),state.sessionId,extra.targetPlayerId,extra.reason]);
    if(!reportRetries.has(reportKey)){
     if(reportRetries.size>=12)reportRetries.delete(reportRetries.keys().next().value);
     reportRetries.set(reportKey,{at,id:random()});
    }
    extra={...extra,reportAttempt:reportRetries.get(reportKey).id};
   }
   const blocking=type==='block'&&extra.blocked===true;
   if(blocking){
    if(validBlock&&!validBlock())return false;
    // Cancel native capture synchronously before waiting for authentication
    // or the account write. A failed block must never re-open the microphone.
    manualKey=key(context);
    const before=epoch,owner=key(context),guard=validBlock;
    stop('توقف الصوت. جارٍ حفظ الحظر…');
    if(epoch!==before+1||!owner||key(context)!==owner)return false;
    if(guard)validBlock=()=>guard(before+1);
   }
   if(type==='settings')root.MajabeedSessionPreferences?.noteVoice({...state,context},extra.enabled);const n=epoch,c={...context};state.pending=true;state.error='';emit();
   try{
    const result=await api(type,c,lease,extra,validBlock);if(!current(n,c))return false;
    if(reportKey)reportRetries.delete(reportKey);
    if(result.left&&lease){pauseForRoom=key(context);await stop('حُظر اللاعب وغادرت الصوت لمنع التواصل معه.',false);await refresh();return true;}
    state.notice=type==='report'?'تم تسجيل البلاغ.':type==='block'?(extra.blocked?'حُظر اللاعب وغادرت الصوت لمنع التواصل معه.':'أُلغي حظر صوت اللاعب.'):type==='kick'&&result.enforced===false?'سُجل المنع؛ تعذّر تأكيد الفصل الفوري، ويجري إيقاف الوصول للصوت.':'تم حفظ إعداد الصوت.';await refresh();return true;
   }
    catch(e){if(current(n,c)){if(blocking){
      await refresh();if(!current(n,c))return false;
      if(state.participants.some(p=>p.playerId===extra.targetPlayerId&&p.blocked)){state.notice='حُظر صوت هذا اللاعب.';emit();return true;}
      state.notice='توقف الصوت.';state.error='تعذّر تأكيد الحظر. أعد المحاولة.';emit();return false;
     }if(feeError(e?.code)||fee&&!fee.paid)await refresh();if(!current(n,c))return false;if(unavailableError(e)){state.capability=false;state.available=false;state.enabled=false;if(lease)await stop();}state.error=(e?.code==='VOICE_SETTINGS_LOCKED'?'إعداد المجموعة ثابت بعد بدء المباراة.':null)||feeError(e?.code)||(fee&&!fee.paid?'تعذّر تأكيد النتيجة؛ أعد التحقق من العملية قبل المحاولة.':'تعذّر تنفيذ الطلب؛ حاول مجددًا.');emit();}return false;}
   finally{if(current(n,c)){state.pending=false;emit();if(type==='settings'&&extra.enabled&&state.modern&&shouldListen())updateSoon();}}
  }
  function updateSpeakers(){
   cancel(speakerTimer);speakerTimer=null;
   for(const [uid,at] of speakerSeen)if(clock()-at>=850)speakerSeen.delete(uid);
   state.speaking=[...speakerSeen.keys()];emit();
   if(speakerSeen.size)speakerTimer=later(updateSpeakers,200);
  }
  function reconnecting(l){
   if(!l||l!==lease||state.phase==='reconnecting')return;
   if(micPending||state.stoppingMic){stop('انقطع الاتصال أثناء تغيير حالة المايك.');return;}
   l.confirmed=false;++micRequest;state.phase='reconnecting';state.microphone=false;ptt=null;
   state.notice='إعادة الاتصال بالصوت…';cancel(speakerTimer);speakerSeen.clear();state.speaking=[];
   cancel(reconnectTimer);
   reconnectTimer=later(()=>{
    reconnectTimer=null;
    if(lease!==l||state.phase!=='reconnecting')return;
    autoRetryAt=clock()+4000;
    stop(state.modern?'تعذّر استعادة الصوت. نحاول الاتصال والمايك مكتوم.':'تعذّر استعادة الصوت. أعد المحاولة.');
   },12000);
   emit();updateSoon();
   if(l.mediaReady)serial(()=>lease===l?bridge.setMicrophone({enabled:false,sessionId:l.nativeSessionId}):undefined)
    .catch(()=>{if(lease===l)stop(ERROR);});
  }
  function nativeEvent(e){
   if(!lease||e?.sessionId!==lease.nativeSessionId)return;
   if(e.type==='speaking'){
    // Agora emits local and remote volume independently. Never let the local
    // silence callback erase a remote speaker. Expire each UID on its own.
    for(const uid of Array.isArray(e.uids)?e.uids:[])if(Number.isSafeInteger(uid)&&uid>0)speakerSeen.set(uid,clock());
    updateSpeakers();
   }
   else if(e.type==='microphone'&&e.enabled===false){
    if(micPending){++micRequest;micPending=false;state.pending=false;ptt=null;permissionQuery?.abort();}
    state.microphone=false;state.notice='المايك مكتوم.';emit();updateSoon();
   }
   else if(e.type==='capture-failed'){
    if(micPending){++micRequest;micPending=false;state.pending=false;}
    ptt=null;state.microphone=false;state.notice='';
    state.notice=state.error=e.reason===2?'إذن المايك غير متاح؛ يمكنك الاستماع.':'تعذّر التسجيل. تأكد من المايك وأعد تشغيله.';
    emit();updateSoon();
   }
   else if(e.type==='audio-route'){
    const labels={0:'سماعة سلكية',1:'سماعة الأذن',2:'سماعة سلكية',3:'مكبّر الجوال',4:'مكبّر الجوال',5:'بلوتوث',6:'USB',7:'HDMI',8:'سماعة USB',10:'بلوتوث'};
    state.route=e.fallback?'مخرج الصوت حسب إعدادات الجهاز':labels[e.route]||'';
    emit();
   }
   else if(e.type==='left'&&['mute-failed','cleanup-failed'].includes(e.reason)){
    pauseForRoom=key(context);stop('تعذّر تأكيد إيقاف المايك. أعد التحقق من الصوت قبل الانضمام.');
   }
   else if(e.type==='token-expiring')renew();
   else if(['participant-joined','participant-left'].includes(e.type)){
    if(state.modern){
     if(e.type==='participant-joined'){
      peers.add(e.uid);
      // A pre-join subscription can succeed before the remote track exists.
      // Apply it again when that UID arrives, before advertising playback.
      if(subscribed.delete(e.uid)){
       const n=epoch,c={...context},l=lease;
       serial(()=>syncSubscriptions(l,n,c)).catch(()=>{if(current(n,c)&&lease===l)stop(ERROR);});
      }
     }
     else peers.delete(e.uid);
     updateSoon();
    }else refresh();
   }
   else if(e.type==='interrupted'){if(state.modern&&e.reason!=='background'){pauseForRoom=key(context);if(e.reason==='audio-focus')focusPause=pauseForRoom;}stop('توقف الصوت بسبب مقاطعة؛ انضم مجددًا عند العودة.',true,e.reason==='background');}
   else if(e.type==='left'||e.type==='error'||e.type==='connection'&&['failed','disconnected'].includes(e.state)){autoRetryAt=clock()+4000;stop(state.modern?'انقطع الصوت، نحاول إعادة الاتصال تلقائيًا.':'انقطع الصوت؛ يمكنك إعادة الانضمام.');}
   else if(e.type==='connection'&&(e.state==='reconnecting'||e.state==='connecting'&&lease.mediaReady)){
    reconnecting(lease);
   }else if(e.type==='connection'&&e.state==='connected'){
    lease.confirmed=true;
    if(state.phase!=='reconnecting')return;
    cancel(reconnectTimer);reconnectTimer=null;
    state.phase=lease.configured?'joined':'connecting';state.microphone=false;
    state.notice=lease.configured?'عاد اتصال الصوت؛ المايك مغلق.':'جارٍ إعداد الصوت…';emit();if(lease.configured){renew();updateSoon();}
   }
  }
  // One registration per controller. Retry a rejection once, but never start
  // an extra subscription when a previous registration has not yet returned.
  async function requireListener(){
   if(!listenerPending){
    listenerPending=(async()=>{
     for(let attempt=0;attempt<2&&!destroyed;attempt++){
      try{
       const handle=await bridge.addListener('voiceEvent',nativeEvent);
       if(!handle||typeof handle.remove!=='function')throw Error('Voice listener missing');
       if(destroyed){await handle.remove();return;}
       listener=handle;return;
      }catch(error){if(attempt)throw error;}
     }
    })().finally(()=>{listenerPending=null;});
   }
   let timeout;
   try{
    await Promise.race([listenerPending,new Promise((_,reject)=>{
     timeout=later(()=>reject(Error('Voice listener unavailable')),4000);
    })]);
    if(!listener)throw Error('Voice listener unavailable');
   }finally{cancel(timeout);}
  }
  async function destroy(){
   if(destroyed)return;
   destroyed=true;
   await stop();context=null;clearTimers();await listener?.remove?.();listener=null;
  }
  return Object.freeze({setContext,refresh,acceptRules,join,leave,press,releaseHold,setPreference,microphone,playback,mute,action,renew,nativeEvent,destroy,deferLifecycle,resumeLifecycle,snapshot:()=>clone(context?.game==='majabeed'?{...state,context,epoch}:{...state,context}),suspend});
 }

  root.MajabeedVoiceCore=Object.freeze({createController,allowed,readRuntimeConfig,validCapability,visible,readVoiceFee});
 if(typeof module==='object'&&module.exports)module.exports=root.MajabeedVoiceCore;
 if(!root.document)return;
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icons={mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',off:'<path d="m3 3 18 18M9 9v3a3 3 0 0 0 5 2M9 5V4a3 3 0 0 1 6 0v7M5 10v2a7 7 0 0 0 12 5M19 10v2M12 19v3M8 22h8"/>',sound:'<path d="M11 4 6 8H2v8h4l5 4V4ZM15 8a6 6 0 0 1 0 8M18 4a11 11 0 0 1 0 16"/>',people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-3-5"/>'};
 icons.soundOff='<path d="M11 4 6 8H2v8h4l5 4V4ZM16 9l6 6m0-6-6 6"/>';
 icons.group='<path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="11" width="4" height="8" rx="2"/><rect x="17.5" y="11" width="4" height="8" rx="2"/><path d="M9 13v4m3-7v10m3-7v4"/>';
 const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
 const reportReasons=Object.freeze({abuse:'إساءة أو ألفاظ غير لائقة',harassment:'مضايقة',hate:'خطاب كراهية',sexual:'محتوى جنسي',threat:'تهديد',spam:'إزعاج أو تكرار',privacy:'كشف معلومات خاصة',other:'مخالفة أخرى'});
  let controller=null,last=null,toolbar=null,panel=null,opened=false,lastFocus=null,bound=false,panelModel='',toolbarModel='',activeEndpoint='',reportDraft=null,feeDraft=null;
 const views={majabeed:null,sakka:null};
 let selectedPlayer=null,consentAction=null,profileActions=null;
 const pref=(uid,k,value)=>{try{const name='mj-voice-v2:'+uid+':'+k;if(value!==undefined)root.localStorage.setItem(name,String(value));return root.localStorage.getItem(name);}catch(_){return null;}};
 const lobbyState=s=>s.context?.game==='majabeed'?views.majabeed?.status==='lobby':!views.sakka?.game;
 const profileUid=p=>last?.context?.game==='sakka'?p.playerId:views.majabeed?.uids?.[p.playerId]||views.majabeed?.view?.uids?.[p.playerId];
 function openCompactPlayer(p,s){
  const uid=profileUid(p);if(!uid||typeof MiniProfile==='undefined')return false;
  const v=views[s.context.game],ava=s.context.game==='sakka'?v?.seats?.find(x=>x?.uid===uid)?.avatar:v?.view?.avatars?.[p.playerId]||v?.avatars?.[p.playerId]||v?.lobby?.avatars?.[p.playerId];
  closePanel();MiniProfile.open(uid,p.name,ava,s.context.game);return true;
 }
 function mountPlayerActions(uid,container){
  if(!container)return;profileActions={uid,container,contextKey:key(last?.context)};
  container.addEventListener('click',handle);container.addEventListener('change',changeReport);paintPlayerActions(last);
 }
 function paintPlayerActions(s){
  const a=profileActions;if(!a)return;
  const p=s?.participants?.find(p=>profileUid(p)===a.uid&&p.playerId!==s.context?.playerId);
  if(!visible(s)||a.contextKey!==key(s.context)||!p){a.container.innerHTML='';a.model='';return;}
  const joined=['joined','reconnecting'].includes(s.phase),html='<nav aria-label="خيارات اللاعب الصوتية">'+personButton(p,'mute',p.muted?'إلغاء الكتم':'كتم الصوت',s.pending||!joined||!p.uid||p.blocked,p.muted)+personButton(p,'block',p.blocked?'إلغاء الحظر':'حظر التواصل الصوتي',s.pending,p.blocked)+personButton(p,'report','إبلاغ',s.pending)+'</nav>'+reportHTML(s,p);
  // Avoid replacing a focused reason select on audio-level notifications.
  if(a.model!==html){a.model=html;a.container.innerHTML=html;}
 }
 async function enableAudio(action){
  if(!controller)return;const c=controller,s=c.snapshot(),identity=key(s.context);
  if(action==='mic'&&s.microphone){await c.microphone(false);return;}
  if(!s.enabled||s.pending||s.stoppingMic)return;
  if(!s.accepted){consentAction={identity,action};opened=true;paint(s);return;}
  if(s.phase!=='joined'&&!await c.join()){if(c===controller&&key(c.snapshot().context)===identity){opened=true;paint(c.snapshot());}return;}
  if(c!==controller||key(c.snapshot().context)!==identity)return;
  if(action==='sound'&&s.modern&&s.prefs.volume===0)c.setPreference('volume',70);
  const ok=action==='mic'?await c.microphone(!s.microphone):await c.playback(s.phase==='joined'?(!s.playback||!!s.modern&&s.prefs.volume===0):true);if(!ok&&c===controller&&key(c.snapshot().context)===identity){opened=true;paint(c.snapshot());}
 }

 const account=()=>typeof FB!=='undefined'?FB.user:null;
 const runtime=()=>readRuntimeConfig(root.MJ_FRIENDLY_VOICE_CONFIG);
 function plugin(){try{if(root.Capacitor?.isPluginAvailable?.('FriendlyVoice')!==true)return null;const bridge=root.Capacitor?.Plugins?.FriendlyVoice||(root.Capacitor?.registerPlugin?root.Capacitor.registerPlugin('FriendlyVoice'):null);return bridge&&['join','leave','cancel','getMicrophonePermission','setMicrophone','setPlayback','muteParticipant','renewToken','addListener'].every(method=>typeof bridge[method]==='function')?bridge:null;}catch(_){return null;}}
 function resetController(){const previous=controller;controller=null;activeEndpoint='';if(previous)Promise.resolve(previous.destroy()).catch(()=>{});paint({context:null,participants:[]});}
 function ensure(){
  const config=runtime();if(!config){if(controller)resetController();return null;}
  const bridge=plugin();if(!bridge){if(controller)resetController();return null;}
  if(controller&&activeEndpoint!==config.endpoint)resetController();
  if(controller)return controller;
  activeEndpoint=config.endpoint;let created;
  created=createController({bridge,autoConnect:true,voiceVersion:2,
   readPrefs:(uid,game)=>({auto:pref(uid,'auto')!=='false',sound:(pref(uid,'sound')??pref(uid,'playback'))!=='false',hold:game!=='majabeed'&&pref(uid,'hold')==='true',volume:Number(pref(uid,'volume')??100)}),
   savePref:(uid,k,v)=>{pref(uid,k,v);if(k==='sound'){pref(uid,'playback',v);if(pref(uid,'auto')==='false')pref(uid,'auto',true);}},isHidden:()=>document.hidden,hasConsent:uid=>!!uid&&pref(uid,'rules')==='1',saveConsent:uid=>pref(uid,'rules',1),readPlayback:uid=>pref(uid,'playback')!=='false',savePlayback:(uid,v)=>pref(uid,'playback',v),request:async(action,body,accountId,isCurrent=()=>true)=>{
   if(runtime()?.endpoint!==config.endpoint||!plugin())throw Error('Voice unavailable');
   const user=account();if(!user||user.uid!==accountId)throw Error('Account changed');
   const abort=new AbortController();let timeout;
   const valid=()=>!abort.signal.aborted&&isCurrent()&&account()?.uid===accountId&&runtime()?.endpoint===config.endpoint&&!!plugin();
   try{return await Promise.race([new Promise((_,reject)=>{timeout=setTimeout(()=>{abort.abort();reject(Error(ERROR));},10000);}),(async()=>{
    if(!valid())throw Error('Voice context changed');const token=await user.getIdToken();if(!valid())throw Error('Voice context changed');
    // No GAME_SRV fallback; credentials are sent only to the explicitly configured origin.
    const result=await fetch(config.endpoint+'/voice/'+action,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:abort.signal,cache:'no-store'});let data;try{data=await result.json();}catch(_){const error=Error(ERROR);error.status=result.status;throw error;}if(!result.ok||data?.ok!==true){const error=Error(ERROR);error.code=data?.code;error.status=result.status;throw error;}return data;
   })()]);}finally{clearTimeout(timeout);}
  },onChange:state=>{if(controller===created)paint(state);},onBackground:detail=>root.dispatchEvent(new root.CustomEvent('mj-voice-background',{detail}))});controller=created;
  if(!bound){bound=true;document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!controller?.deferLifecycle('hidden'))controller?.suspend();}else controller?.resumeLifecycle();});document.addEventListener('pause',()=>{if(!controller?.deferLifecycle('pause'))controller?.suspend();});document.addEventListener('resume',()=>controller?.resumeLifecycle());root.addEventListener('pagehide',()=>controller?.suspend());
   // Authentication changes also happen outside the room render lifecycle.
   setInterval(()=>{if(controller&&(!runtime()||runtime().endpoint!==activeEndpoint||!plugin()))resetController();else if(last?.context&&account()?.uid!==last.context.accountId)controller?.setContext(null);},1000);
  }return controller;
 }
 function syncMajabeed(s){
  const table=document.getElementById('onl');if(!table||table.hidden||table.classList.contains?.('hidden')){if(controller?.snapshot().context?.game==='majabeed')controller.setContext(null);return;}
  const c=ensure();if(!c)return;views.majabeed=s;const user=account(),friendly=!!s?.room&&s.active===true&&!/^(pub-|cm-|lg-|tourn)/.test(s.room)&&!s.cup&&!s.league&&!s.tournament&&!s.pendingTier&&!s.lobby?.tier?.fee&&s.view?.isFriendlySession!==false&&s.view?.isFriendly!==false;
  const seated=!!s?.you&&Array.isArray(s.seats)&&s.seats.includes(s.you)&&!s.spectateOnly;
  c.setContext({game:'majabeed',roomId:s?.room,accountId:user?.uid,playerId:s?.you,eligible:friendly&&seated&&!['over','closed'].includes(s.status),manageAllowed:s.status==='lobby',connected:s?.stateReady===true,returnBlocked:root.UISessionReturn?.blocked('majabeed')===true});paint(c.snapshot());
 }
 function syncSakka(s,connected=true){
  const table=document.getElementById('blGame');if(!table||table.hidden||table.classList.contains?.('hidden')){if(controller?.snapshot().context?.game==='sakka')controller.setContext(null);return;}
  const c=ensure();if(!c)return;views.sakka=s;const user=account(),seat=s?.seats?.[s?.me];
  c.setContext({game:'sakka',roomId:s?.room,accountId:user?.uid,playerId:seat?.uid,manageAllowed:!s?.game,eligible:s?.mode==='friendly'&&s.me>=0&&seat?.uid===user?.uid&&!seat?.bot&&!seat?.vacant,connected:connected===true,returnBlocked:root.UISessionReturn?.blocked('baloot')===true});paint(c.snapshot());
 }
// All controls dispatch to the same controller in both presentations.
 icons.mix='<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>';
 function audience(s){
  if(!s?.enabled)return '';
  if(s.phase==='reconnecting')return 'إعادة اتصال الصوت…';
  if(s.phase==='connecting')return 'جارٍ الاتصال بالصوت…';
  if(!s.accepted)return 'تفعيل الاستماع';
  if(s.phase!=='joined')return 'الصوت غير متصل';
  if(!s.modern)return s.microphone?'المايك يعمل':'متصل بالصوت';
  if(!s.listeners)return s.unknown?'الاستماع غير مؤكّد':'لا يوجد مستمعون حاليًا';
  return s.listeners+' '+(s.listeners===1?'مستمع':'مستمعين')+(s.unknown?' · قد يزيد':'');
 }
 function seatState(s,p){
  if(!s?.enabled||!p)return '';
  if(p.playerId===s.context?.playerId){
   if(s.phase!=='joined')return 'away';
   return s.microphone?'mic':s.playback&&s.prefs.volume?'sound':'soundOff';
  }
  if(p.muted||p.blocked)return 'muted';
  if(!p.joined)return 'away';
  return p.mic?'mic':p.playback===true?'sound':p.playback===false?'soundOff':'unknown';
 }
 const states={mic:'المايك مفتوح',sound:'السماعة تعمل',soundOff:'السماعة مغلقة',away:'غير متصل بالصوت',muted:'مكتوم لديك',unknown:'اتصال دون تأكيد الاستماع'};
 function badge(s,p){
  const kind=seatState(s,p);
  if(!kind)return '';
  return '<span class="mjVoiceBadge" data-status="'+kind+'" role="img" aria-label="'+states[kind]+'">'+
    (kind==='away'||kind==='unknown'?'':icon(kind==='muted'?'off':kind))+'</span>';
 }
 function mark(el,html){
  if(!el?.querySelector||!el?.insertAdjacentHTML)return;
  const existing=el.querySelector('.mjVoiceBadge');
  if(existing&&existing._mark===html)return;
  existing?.remove();
  if(html){el.insertAdjacentHTML('beforeend',html);const b=el.querySelector('.mjVoiceBadge');if(b)b._mark=html;}
 }
 let topHint=null,hintExpiry=null,wasLive=false;
 function headerHint(s){
  if(!s.modern||!s.enabled||!s.context||toolbar?.dataset.inline!=='true'||!toolbar?.isConnected){
   topHint?.remove();topHint=null;clearTimeout(hintExpiry);wasLive=false;return;
  }
  const header=document.getElementById('uiOnlineTitle')?.closest('.uiMatchWords');
  if(!header)return;
  if(!topHint){
   topHint=document.createElement('button');topHint.type='button';topHint.hidden=true;
   topHint.className='mjAudience';topHint.setAttribute('aria-live','polite');
   topHint.onclick=()=>{if(controller&&!controller.snapshot().accepted)direct('sound',topHint);};
  }
  if(topHint.parentElement!==header)header.append(topHint);
  const text=audience(s),different=topHint.textContent!==text;
  if(different)topHint.textContent=text;
  if(!s.accepted){topHint.hidden=false;topHint.disabled=false;clearTimeout(hintExpiry);}
  else if(!s.microphone){topHint.hidden=true;clearTimeout(hintExpiry);}
  else if(!wasLive||different){
   topHint.hidden=false;topHint.disabled=true;clearTimeout(hintExpiry);
   hintExpiry=setTimeout(()=>{if(topHint)topHint.hidden=true;},4400);
  }
  wasLive=!!s.microphone;
 }
 function paintBadges(s){
  const keep=new Set();
  if(s.modern&&s.enabled&&s.context?.game==='majabeed'){
   const v=views.majabeed,seats=v?.view?.seats||v?.seats||[],base=Math.max(0,seats.indexOf(v?.you));
   for(const p of s.participants||[]){
    const i=seats.indexOf(p.playerId);if(i<0)continue;
    const offset=(i-base+seats.length)%seats.length,pos=seats.length===2?offset*2:offset;
    const face=document.getElementById(['oIdent','oSeatR','oSeat','oSeatL'][pos])?.querySelector('.avaWrap,.ava');
    const row=document.querySelector('#lobbyPlayers .lobbyRow[data-seat="'+i+'"] .lr-ava');
    for(const el of [face,row])if(el){mark(el,badge(s,p));keep.add(el);}
   }
  }
  document.querySelectorAll('#onl .mjVoiceBadge').forEach(el=>{if(!keep.has(el.parentNode))el.remove();});
 }
 function preferencesHTML(s){
  if(!s.modern||consentAction&&!s.accepted)return '';
  const row=(id,label)=>'<label><span>'+label+'</span><input type="checkbox" data-pref="'+id+'" '+(s.prefs[id]?'checked':'')+'></label>';
  return '<section class="mjListenPrefs" aria-label="إعدادات الصوت">'+
   (s.route?'<small>'+E(s.route)+'</small>':'')+row('sound','تشغيل السماعة عند دخول الجلسة')+(s.context.game==='majabeed'?'':row('hold','اضغط باستمرار للتحدث'))+
   '<label class="mjVolume"><span>صوت اللاعبين</span><input dir="ltr" aria-label="مستوى صوت اللاعبين" data-pref="volume" type="range" min="0" max="100" step="1" value="'+s.prefs.volume+'"><output>'+s.prefs.volume+'%</output></label></section>';
 }
 function prefChanged(e){
  const id=e.target.dataset?.pref;
  if(id)controller?.setPreference(id,id==='volume'?Number(e.target.value):e.target.checked);
 }
 function volumePreview(e){
  if(e.target.dataset?.pref==='volume')e.target.nextElementSibling.textContent=e.target.value+'%';
 }
 let pressed=null;
 function release(e){
  if(!pressed||e?.pointerId!=null&&e.pointerId!==pressed.id)return;
  const c=pressed.controller;pressed=null;c.releaseHold();
 }
 function holdStart(e){
  const b=e.composedPath?.().find(n=>n?.dataset?.voice==='mic');
  if(!b||b.disabled||pressed||!controller||e.button!==0)return;
  const s=controller.snapshot();
  if(!s.modern||!s.enabled||!s.prefs.hold||!s.accepted||s.phase!=='joined')return;
  e.preventDefault();e.stopPropagation();
  pressed={id:e.pointerId,controller};
  controller.press();
 }
 function direct(action,anchor){
  if(!controller)return;
  const s=controller.snapshot();lastFocus=anchor||lastFocus;
  if(action==='mic'&&s.modern&&s.prefs.hold){
   if(!s.accepted||s.phase!=='joined')enableAudio('sound');
   return;
  }
  enableAudio(action);
 }
 function listenEvents(){
  if(!root.addEventListener)return;
  root.addEventListener('pointerdown',holdStart,true);
  for(const type of ['pointerup','pointercancel','blur','pagehide'])root.addEventListener(type,release,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();},true);
 }
 listenEvents();

 function button(label,action,svg='',disabled=false,pressed){return '<button type="button" data-voice="'+action+'"'+(disabled?' disabled':'')+(typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+' aria-label="'+E(label)+'">'+(svg?icon(svg):'')+'<span>'+E(label)+'</span></button>';}
 function closePanel(){release();opened=false;selectedPlayer=null;consentAction=null;reportDraft=null;feeDraft=null;panel?.remove();panel=null;panelModel='';lastFocus?.focus?.({preventScroll:true});lastFocus=null;}
 function reportTarget(s,id){return s.participants?.find(p=>p.playerId===id&&p.playerId!==s.context?.playerId);}
 function validReport(s,draft=reportDraft){return !!draft&&draft.contextKey===key(s.context)&&!!reportTarget(s,draft.playerId);}
  function pricedVoice(s){return s.context?.game==='majabeed'&&!!s.voiceFee;}
  function captureFee(s){const f=s.voiceFee;feeDraft=pricedVoice(s)&&s.canManage&&!s.enabled&&f&&!f.invalid&&!f.paid?{contextKey:key(s.context),quoteId:f.quoteId,amount:f.amount,total:f.total,submitting:false}:null;}
  function validFeeDraft(s,draft=feeDraft){const f=s.voiceFee;return !!draft&&pricedVoice(s)&&s.canManage&&!s.enabled&&!f.invalid&&!f.paid&&draft.contextKey===key(s.context)&&draft.quoteId===f.quoteId&&draft.amount===f.amount&&draft.total===f.total;}
  async function refreshFee(s){await controller.refresh();const next=controller.snapshot();if(opened&&key(next.context)===key(s.context)){captureFee(next);paint(next);}}
  async function confirmFee(s){
   const draft=feeDraft;if(!validFeeDraft(s,draft)||draft.submitting||s.pending||!s.voiceFee.canConfirm){paint(s);return;}
   const owner=controller,dialog=panel;
   draft.submitting=true;paint(s);
   const ok=await owner.action('settings',{enabled:true,feeConfirmation:{version:1,quoteId:draft.quoteId,amount:draft.amount}});
   if(owner!==controller||!opened||panel!==dialog)return;
   const next=owner.snapshot();
   if(ok&&next.modern&&key(next.context)===draft.contextKey&&next.enabled&&next.voiceFee?.paid){closePanel();return;}
   if(feeDraft===draft){draft.submitting=false;paint(next);}
  }
  function feeHTML(s){
   const f=s.voiceFee;if(!s.canManage||!pricedVoice(s)||f.paid)return '';
   if(f.invalid)return '<section class="mjVoiceFee"><b>رسوم المجموعة الصوتية</b><p>تعذّر التحقق من السعر. لن يتم التفعيل قبل تأكيد الرسوم.</p>'+button('إعادة التحقق','fee-refresh','',s.pending)+'</section>';
   const matches=validFeeDraft(s),pending=f.status==='pending',label=s.pending||feeDraft?.submitting?'جارٍ تأكيد التفعيل…':pending?'إعادة تأكيد العملية':f.amount===0?'تفعيل دون رسوم إضافية':'تأكيد التفعيل مقابل '+f.amount+' ذهب';
   return '<section class="mjVoiceFee" aria-label="تأكيد رسوم المجموعة الصوتية"><small>للمنشئ فقط · مرة واحدة للجلسة</small><h3>تفعيل المجموعة الصوتية</h3><div class="mjVoiceFeeAmount"><bdi dir="ltr">'+f.amount+'</bdi><span>ذهب'+(pending?' · قيد التأكيد':' · يُخصم عند التأكيد')+'</span></div><p>رسوم إنشاء الجلسة مع الصوت <bdi dir="ltr">'+f.total+'</bdi> ذهب، وتشمل مقعدك.'+(f.amount<f.total?' رسوم الإنشاء المدفوعة محسوبة؛ المطلوب الآن هو الفرق فقط.':'')+' لا تُخصم رسوم الإنشاء مرة أخرى عند بدء اللعب، ولا عند إيقاف الصوت وإعادته.</p>'+(pending?'<p class="mjVoiceFeePending">نتحقق من العملية السابقة؛ إعادة تأكيد الطلب نفسه لا تكرر الخصم.</p>':'')+(!matches?'<p class="mjVoiceFeePending">راجع السعر المعروض قبل تأكيد التفعيل.</p>'+button('مراجعة السعر الحالي','fee-review','',s.pending):button(label,'fee-confirm','',s.pending||feeDraft?.submitting||!f.canConfirm))+button('إعادة التحقق','fee-refresh','',s.pending)+'</section>';
  }
 function changeReport(e){
  if(!e.target?.matches?.('[data-voice-reason]')||!controller)return;
  const s=controller.snapshot();if(!validReport(s)||reportDraft.submitting)return;
  reportDraft.reason=Object.hasOwn(reportReasons,e.target.value)?e.target.value:'';reportDraft.error='';paint(s);
 }
 async function submitReport(s){
  const draft=reportDraft;if(!validReport(s,draft)||draft.submitting||s.pending||!Object.hasOwn(reportReasons,draft.reason))return;
  draft.submitting=true;draft.error='';paint(s);
  const ok=await controller.action('report',{targetPlayerId:draft.playerId,reason:draft.reason});
  if(reportDraft!==draft||!validReport(controller.snapshot(),draft))return;
  if(ok)reportDraft=null;else{draft.submitting=false;draft.error='تعذّر إرسال البلاغ؛ احتفظنا بالسبب لتعيد المحاولة.';}
  paint(controller.snapshot());
 }
 function voiceButtons(s,joined){
 if(!s.enabled||!s.accepted&&consentAction)return '';
 const lock=s.pending||s.phase==='reconnecting';
 return '<nav class="mjTableVoiceActions">'+button(s.modern&&s.prefs.hold?'اضغط باستمرار للتحدث':s.microphone?'إغلاق المايك':'تشغيل المايك','mic',s.microphone?'mic':'off',s.stoppingMic||(!s.microphone&&lock),s.microphone)+
   button(joined&&s.playback&&(!s.modern||s.prefs.volume)?'كتم السماعة':'تشغيل السماعة','sound',joined&&s.playback&&(!s.modern||s.prefs.volume)?'sound':'soundOff',lock,!!(joined&&s.playback&&(!s.modern||s.prefs.volume)))+'</nav>';
}
 let askingBlock=false;
 async function changeBlock(s,targetPlayerId,blocked,question){
  const c=controller;
  const person=reportTarget(s,targetPlayerId),uid=person&&profileUid(person),identity=key(s.context);
  const generation=views.majabeed?.generation;
  const valid=(expectedEpoch=s.epoch)=>{
   if(!person||!identity||controller!==c||account()?.uid!==s.context.accountId||document.hidden)return false;
   const live=c.snapshot(),target=reportTarget(live,targetPlayerId);
   return visible(live)&&key(live.context)===identity&&live.epoch===expectedEpoch&&live.sessionId===s.sessionId&&
    views.majabeed?.generation===generation&&target&&target.uid===person.uid&&profileUid(target)===uid&&target.blocked===!blocked;
  };
  if(askingBlock||s.pending||!valid())return;
  if(blocked){
   askingBlock=true;
   try{
    const ok=typeof root.MajlisUI?.ask==='function'?await root.MajlisUI.ask('حظر التواصل الصوتي',question,'حظر الصوت'):root.confirm?.(question);
    if(ok!==true||!valid())return;
   }catch(_){return;}finally{askingBlock=false;}
  }
  return c.action('block',{targetPlayerId,blocked},valid);
 }
 function handle(e){
  const b=e.target.closest('[data-voice]');if(!b||b.disabled||!controller)return;e.preventDefault();e.stopPropagation();
  const s=controller.snapshot(),action=b.dataset.voice;
   if(action==='panel'){selectedPlayer=null;opened=true;lastFocus=b;captureFee(s);paint(s);panel?.querySelector('button')?.focus();}
  else if(action==='close')closePanel();
  else if(action==='mic-off'){if(s.microphone)controller.microphone(false);}
  else if(action==='mic'||action==='sound')direct(action,b);
   else if(action==='accept'){
    const wanted=consentAction;controller.acceptRules();closePanel();
    if(wanted&&wanted.identity===key(controller.snapshot().context))enableAudio(wanted.action);
   }
   else if(action==='person'){selectedPlayer=b.dataset.player;paint(s);}
   else if(action==='profile'){
    const p=reportTarget(s,b.dataset.player),uid=p&&profileUid(p);
    if(uid)openCompactPlayer(p,s);
   }
   else if(action==='settings'){
    if(!s.enabled&&pricedVoice(s)&&!s.voiceFee.paid){opened=true;lastFocus=b;captureFee(s);paint(s);panel?.querySelector('[data-voice="fee-confirm"]')?.focus();}
    else controller.action('settings',{enabled:!s.enabled});
   }
   else if(action==='fee-confirm')confirmFee(s);
   else if(action==='fee-review'){captureFee(s);paint(s);}
   else if(action==='fee-refresh')refreshFee(s);
  else if(action==='mute')controller.mute(b.dataset.player,b.dataset.muted!=='true');
  else if(action==='block'){
   const blocked=b.dataset.blocked!=='true',question='حظر التواصل الصوتي يمنع سماع بعضكما. ستغادر أنت الصوت في هذه الجلسة المشتركة، ويبقى اللاعب في المباراة. هل تريد المتابعة؟';
   if(s.context?.game==='majabeed')return changeBlock(s,b.dataset.player,blocked,question);
   if(!blocked||root.confirm?.(question)===true)controller.action('block',{targetPlayerId:b.dataset.player,blocked});
  }
  else if(action==='report'&&reportTarget(s,b.dataset.player)){
   reportDraft={contextKey:key(s.context),playerId:b.dataset.player,reason:'',submitting:false,error:''};paint(s);panel?.querySelector('[data-voice-reason]')?.focus();
  }else if(action==='report-cancel'){reportDraft=null;paint(s);}
  else if(action==='report-submit')submitReport(s);
  else if(action==='kick')controller.action('kick',{targetPlayerId:b.dataset.player});
 }
 const shown=el=>!!el&&!el.hidden&&!el.closest?.('[hidden],.hidden')&&!!el.getClientRects().length;
 function placeToolbar(s){
  const majabeed=s.context.game==='majabeed',lobby=majabeed?document.querySelector('#onlWait:not(.hidden) .uiLobbyShell'):document.querySelector('#blGame[data-phase="lobby"] .blLobbyFooter');
  let host=null,anchor=null,lobbyRow=false;
  if(shown(lobby)){host=lobby;anchor=lobby.querySelector(majabeed?'.uiLobbyFooter':'.blLobbyStart');lobbyRow=true;}
  else{
   // Gameplay controls may still have a layout box behind the lobby overlay.
   const lobbyVisible=majabeed?shown(document.getElementById('onlWait')):shown(document.querySelector('#blGame[data-phase="lobby"]'));
   if(!lobbyVisible)host=majabeed?document.querySelector('#onl:not(.hidden) #oActions'):document.querySelector('#blGame:not([hidden]) .blActions');
   if(!shown(host))host=null;
  }
  if(toolbar.parentElement!==host)toolbar.parentElement?.classList.remove('mjVoiceHost');
  if(!host){toolbar.remove();closePanel();return false;}
  if(toolbar.parentElement!==host){if(anchor&&host.insertBefore)host.insertBefore(toolbar,anchor);else host.append(toolbar);}
  if(!lobbyRow)host.classList.add('mjVoiceHost');
  toolbar.dataset.inline=lobbyRow?'lobby':'true';return true;
 }
 function isSpeaking(s,p){const mine=p.playerId===s.context?.playerId;return (mine?s.microphone:s.playback!==false)&&p.uid>0&&!p.blocked&&!p.muted&&(s.speaking||[]).includes(p.uid);}
 function personButton(p,action,label,disabled=false,pressed){
  return '<button type="button" data-voice="'+action+'" data-player="'+E(p.playerId)+'" data-muted="'+(p.muted===true)+'" data-blocked="'+(p.blocked===true)+'"'+(disabled?' disabled':'')+(typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+' aria-label="'+E(label+' · '+p.name)+'">'+(action==='mute'?icon('sound'):'')+'<span>'+E(label)+'</span></button>';
 }
 function reportHTML(s,p){
  if(!validReport(s)||reportDraft.playerId!==p.playerId)return '';
  const d=reportDraft;
  return '<div class="mjVoiceReport" role="group" aria-label="بلاغ عن '+E(p.name)+'"><label for="mjVoiceReportReason">سبب البلاغ عن '+E(p.name)+'</label><select id="mjVoiceReportReason" data-voice-reason'+(d.submitting?' disabled':'')+'><option value="">اختر سبب البلاغ</option>'+Object.entries(reportReasons).map(([value,label])=>'<option value="'+value+'"'+(value===d.reason?' selected':'')+'>'+label+'</option>').join('')+'</select>'+(s.microphone?button(s.stoppingMic?'جارٍ إغلاق المايك…':'إغلاق المايك','mic-off','',s.stoppingMic):'')+'<p class="mjVoiceReportHint">اختر السبب ثم اضغط إرسال البلاغ.</p>'+(d.error?'<p role="status" class="mjVoiceReportError">'+E(d.error)+'</p>':'')+'<div>'+button(d.submitting?'جارٍ الإرسال…':'إرسال البلاغ','report-submit','',d.submitting||s.pending||!Object.hasOwn(reportReasons,d.reason))+button('إلغاء','report-cancel','',d.submitting)+'</div></div>';
 }
 function personHTML(s,p,joined){
  const mine=p.playerId===s.context.playerId,status=s.modern&&s.enabled?(mine?'أنت · ':'')+(p.blocked?'محظور صوتيًا':states[seatState(s,p)]):mine?'أنت':p.blocked?'محظور صوتيًا':p.muted?'صوته مكتوم لديك':p.joined?'متصل بالصوت':'الصوت غير متصل';
  const expanded=selectedPlayer===p.playerId;
  return '<article data-voice-user="'+(p.uid||'')+'"><button class="mjVoicePersonHead" data-voice="person" data-player="'+E(p.playerId)+'" aria-expanded="'+expanded+'"><span class="mjVoicePersonAvatar'+(isSpeaking(s,p)?' speaking':'')+'" aria-hidden="true">'+E(Array.from(p.name||'لاعب')[0])+'</span><span class="mjVoicePersonName"><b>'+E(p.name)+'</b><small>'+E(status)+'</small></span><span aria-hidden="true">⌄</span></button>'+(!mine&&expanded?'<nav aria-label="خيارات '+E(p.name)+'">'+personButton(p,'profile','الملف الشخصي',!profileUid(p))+personButton(p,'mute',p.muted?'إلغاء الكتم':'كتم الصوت',s.pending||!joined||!p.uid||p.blocked,p.muted)+personButton(p,'block',p.blocked?'إلغاء الحظر':'حظر التواصل الصوتي',s.pending,p.blocked)+personButton(p,'report','إبلاغ',s.pending)+'</nav>':'')+reportHTML(s,p)+'</article>';
 }
 function paint(s){
  root.MajabeedSessionPreferences?.syncVoice(s,enabled=>controller.action('settings',{enabled}));
  last=s;paintBadges(s);if(reportDraft&&!validReport(s))reportDraft=null;paintPlayerActions(s);
   if(feeDraft&&(feeDraft.contextKey!==key(s.context)||!s.canManage||s.enabled||!s.voiceFee||s.voiceFee.paid))feeDraft=null;
  if(!visible(s)||!runtime()||!plugin()){headerHint({});toolbar?.parentElement?.classList.remove('mjVoiceHost');toolbar?.remove();toolbar=null;toolbarModel='';closePanel();paintSpeakers({participants:[]});return;}
  if(!toolbar){toolbar=document.createElement('aside');toolbar.id='mjFriendlyVoice';toolbar.setAttribute('aria-label','المجموعة الصوتية');toolbar.addEventListener('click',handle);}
  toolbar.dataset.game=s.context.game;
  if(!placeToolbar(s)){headerHint({});paintSpeakers({participants:[]});return;}
  const joined=['joined','reconnecting'].includes(s.phase),lobby=toolbar.dataset.inline==='lobby';
   const nextToolbar=JSON.stringify([s.modern,s.modern&&s.accepted,s.modern&&s.prefs.hold,s.modern&&!s.prefs.volume,joined,s.microphone,s.playback,s.canManage,s.enabled,s.pending,s.stoppingMic,lobby,s.voiceFee,s.error,s.phase]);
  if(toolbarModel!==nextToolbar||!toolbar.firstChild){
   toolbarModel=nextToolbar;
   toolbar.innerHTML=button(s.modern&&s.prefs.hold?'اضغط باستمرار للتحدث':s.microphone?'إغلاق المايك':'تشغيل المايك','mic',s.microphone?'mic':'off',s.stoppingMic||(!s.microphone&&(!s.enabled||s.pending||s.phase==='reconnecting')),s.microphone)+button(joined&&s.playback&&(!s.modern||s.prefs.volume)?'كتم السماعة':'تشغيل السماعة','sound',joined&&s.playback&&(!s.modern||s.prefs.volume)?'sound':'soundOff',!s.enabled||s.pending||s.phase==='reconnecting',!!(joined&&s.playback&&(!s.modern||s.prefs.volume)))+(lobby?'<div class="mjVoiceLobbyLabel"><b>'+(s.modern?'صوت الجلسة':'المجموعة الصوتية')+'</b><small>'+(s.error?'تعذّر الاتصال · أعد المحاولة':s.phase==='connecting'?'جارٍ الاتصال…':s.enabled?(joined?'المايك والسماعة تحت تحكمك':'شغّل السماعة أو المايك'): 'غير مفعّلة')+'</small></div>':'')+(lobby&&s.canManage?button(s.modern?(s.enabled?'تعطيل صوت الجلسة للجميع':'تفعيل صوت الجلسة للجميع'):s.enabled?'إيقاف المجموعة الصوتية':'تفعيل المجموعة الصوتية','settings','',s.pending,s.enabled).replace('type="button"','type="button" role="switch" aria-checked="'+s.enabled+'"'):'');
   if(s.modern){
    toolbar.dataset.listen='true';
    toolbar.insertAdjacentHTML('beforeend',button('إعدادات الصوت','panel','mix'));
    if(lobby&&s.enabled&&!s.accepted){
     const label=toolbar.querySelector('.mjVoiceLobbyLabel');
     if(label)label.innerHTML='<button type="button" class="mjListenJoin" data-voice="sound">تفعيل الاستماع</button>';
    }
   }else delete toolbar.dataset.listen;
   if(!lobby&&s.error)toolbar.setAttribute('aria-label',s.error);else toolbar.setAttribute('aria-label',s.context.game==='majabeed'?'صوت الجلسة':'المجموعة الصوتية');
  }
  headerHint(s);
  if(s.modern){
   const hint=toolbar.querySelector('.mjVoiceLobbyLabel small');
   if(hint&&s.microphone)hint.textContent=audience(s);
   else if(hint&&s.enabled&&s.accepted&&!s.error)
    hint.textContent=s.phase==='joined'?(s.playback&&s.prefs.volume?'متصل · المايك مكتوم':'السماعة والمايك مكتومان'):
     s.phase==='reconnecting'?'نعيد الاتصال…':s.notice||'جارٍ الاتصال…';
  }
  toolbar.dataset.live=String(s.microphone);toolbar.dataset.connected=String(joined);
  toolbar.dataset.enabled=String(s.enabled);
  toolbar.dataset.manager=String(s.canManage);
  toolbar.dataset.phase=s.phase;
  toolbar.dataset.hold=String(!!s.modern&&s.prefs.hold);
  paintSpeakers(s);
  if(!opened)return;
  if(!panel?.isConnected){
   panel=document.createElement('section');panel.id='mjVoicePanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','mjVoiceTitle');panel.addEventListener('click',handle);panel.addEventListener('change',changeReport);panel.addEventListener('change',prefChanged);panel.addEventListener('input',volumePreview);(document.getElementById('frame')||document.body).append(panel);
   panel.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel();if(e.key==='Tab'){const list=[...panel.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled)')],first=list[0],end=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();end?.focus();}else if(!e.shiftKey&&document.activeElement===end){e.preventDefault();first?.focus();}}});
  }
   const nextPanel=JSON.stringify({...s,speaking:[],context:key(s.context),reportDraft,feeDraft,selectedPlayer,consentAction});
  if(panelModel===nextPanel){for(const el of panel.querySelectorAll('[data-voice-user]')){const p=s.participants.find(p=>p.uid===Number(el.dataset.voiceUser));el.querySelector('.mjVoicePersonAvatar')?.classList.toggle('speaking',!!p&&isSpeaking(s,p));}return;}panelModel=nextPanel;
  const active=document.activeElement,focus=active&&panel.contains(active)?{action:active.dataset.voice,player:active.dataset.player,reason:active.matches?.('[data-voice-reason]')}:null,scroll=panel.querySelector('.mjVoiceCard')?.scrollTop||0;
  panel.innerHTML='<div class="mjVoiceCard"><header><div><small>مع لاعبي طاولتك</small><h2 id="mjVoiceTitle">'+(s.context.game==='majabeed'?'إعدادات صوت اللاعبين':'المجموعة الصوتية')+'</h2></div>'+button('إغلاق','close')+'</header><p class="mjVoiceHelp">اضغط على اللاعب لملفه وخيارات الكتم والحظر والإبلاغ. الكتم يغيّر ما تسمعه أنت فقط.</p>'+(s.canManage&&(!pricedVoice(s)||s.voiceFee.paid)?'<div class="mjVoiceSetting"><div><b>السماح بالمحادثة الصوتية</b><small>'+(s.voiceFee?.paid?'رسوم الجلسة الصوتية مدفوعة · دون رسوم إضافية':'أنت منشئ الجلسة')+'</small></div>'+button(s.enabled?'إيقاف':'السماح','settings','',s.pending,s.enabled)+'</div>':feeHTML(s))+
   (!s.accepted&&consentAction?'<div class="mjVoiceConsent"><p>'+(s.context.game==='majabeed'&&s.modern?'بعد الموافقة، تتصل تلقائيًا بصوت الجلسات المفعّل فيها الصوت. تقدر تكتم السماعة وتفتحها في أي وقت. ':'')+'تسري سياسة مجابيد على المحادثة الصوتية: تُمنع الإساءة والتهديد والكراهية وكشف المعلومات الخاصة. يمكنك كتم أي لاعب وحظر التواصل الصوتي معه والإبلاغ بسبب محدد. يبدأ المايك مكتومًا ولا يفتح إلا باختيارك. <a href="terms.html" target="_blank" rel="noopener">شروط الاستخدام</a></p>'+button('أوافق وأتابع','accept')+'</div>':'')+
   (s.modern?voiceButtons(s,joined):'')+preferencesHTML(s)+'<p class="mjVoiceStatus" role="status">'+E(s.error||(s.microphone?audience(s):'')||s.notice||(s.phase==='reconnecting'?'إعادة الاتصال بالصوت…':!s.enabled?'المجموعة الصوتية غير مفعّلة.':joined?(s.microphone?'المايك يعمل.':'المايك مكتوم.'):s.modern&&s.accepted?'جارٍ الاتصال بالصوت…':'شغّل السماعة أو المايك من الأزرار.'))+'</p><div class="mjVoicePeople">'+s.participants.map(p=>personHTML(s,p,joined)).join('')+'</div></div>';

  if(focus?.reason)panel.querySelector('[data-voice-reason]')?.focus({preventScroll:true});
  else if(focus?.action)for(const el of panel.querySelectorAll('[data-voice]'))if(el.dataset.voice===focus.action&&el.dataset.player===focus.player){el.focus({preventScroll:true});break;}
  const card=panel.querySelector('.mjVoiceCard');if(card)card.scrollTop=scroll;
 }
 function avatarPlayer(el,s){
  const lobbyRow=el.closest?.('#lobbyPlayers .lobbyRow[data-seat]');
  const v=views.majabeed,seats=v?.view?.seats||v?.seats||[];
  if(s.context?.game==='majabeed'){
   if(lobbyRow)return seats[Number(lobbyRow.dataset.seat)];
   if(!el.closest?.('.avaWrap,.ava'))return null;
   const ids=['oIdent','oSeatR','oSeat','oSeatL'];
   const i=ids.findIndex(id=>el.closest?.('#'+id)),offset=seats.length===2?i/2:i;
   return i<0||!Number.isInteger(offset)?null:seats[(Math.max(0,seats.indexOf(v?.you))+offset)%seats.length];
  }
  const seat=el.closest?.('.blSeat[data-seat],.blLobbySeat[data-seat]');
  return seat&&el.closest?.('.blAvatarFrame,.blAvatar')?views.sakka?.seats?.[Number(seat.dataset.seat)]?.uid:null;
 }
 document.addEventListener('click',e=>{
  const s=controller?.snapshot();if(!visible(s))return;
  const pid=avatarPlayer(e.target,s);if(!pid||pid===s.context.playerId||!s.participants.some(p=>p.playerId===pid))return;
  const p=s.participants.find(p=>p.playerId===pid);
   if(openCompactPlayer(p,s)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 function paintSpeakers(s){
  document.querySelectorAll('[data-mj-voice-speaking]').forEach(el=>el.removeAttribute('data-mj-voice-speaking'));
  for(const p of s.participants||[]){if(!isSpeaking(s,p))continue;
   if(s.context?.game==='majabeed'){
    const v=views.majabeed,seats=v?.view?.seats||v?.seats||[],seat=seats.indexOf(p.playerId),count=seats.length,base=Math.max(0,seats.indexOf(v?.you)),index=(seat-base+count)%count;
    const ids=['oIdent','oSeatR','oSeat','oSeatL'];
    if(seat>=0){
     document.getElementById(ids[count===2?index*2:index])?.querySelector('.avaWrap,.ava')?.setAttribute('data-mj-voice-speaking','true');
     document.querySelector('#lobbyPlayers .lobbyRow[data-seat="'+seat+'"] .lr-ava')?.setAttribute('data-mj-voice-speaking','true');
    }
   }else if(s.context?.game==='sakka'){
    const seat=views.sakka?.seats?.findIndex(p2=>p2?.uid===p.playerId);
    if(seat>=0)for(const selector of ['.blSeat[data-seat="'+seat+'"] .blAvatarFrame','.blLobbySeat[data-seat="'+seat+'"] .blAvatar'])document.querySelector('#blGame '+selector)?.setAttribute('data-mj-voice-speaking','true');
   }
  }
 }
 root.MajabeedFriendlyVoice=Object.freeze({direct,icon,badge,mark,audience,syncMajabeed,syncSakka,mountPlayerActions,disconnect:game=>{if(!controller)return;const s=controller.snapshot();if(!game||s.context?.game===game)controller.setContext(null);},suspend:()=>controller?.suspend(),deferLifecycle:source=>controller?.deferLifecycle(source)===true,resumeLifecycle:()=>controller?.resumeLifecycle(),getController:()=>controller});
})(typeof window==='object'?window:globalThis);
