/* A suspended visit requires a current server lease and the player’s consent. */
(function(root){
 'use strict';
 const adapters=new Map(),records=new Map(),automatic=new Map(),GRACE_MS=60000;
 const ui=()=>root.UIConnectionQuality;
 const random=()=>root.crypto.randomUUID().replace(/-/g,'');
 let sequence=0;
 function departureId(kind){
  if(kind!=='majabeed')return random();
  sequence=Math.max(Date.now(),sequence+1);
  return 'v2_'+sequence+'_'+random();
 }
 const hidden=()=>document.hidden;
 function same(a,b){return !!a&&!!b&&a.uid===b.uid&&a.room===b.room&&a.match===b.match&&a.token===b.token;}
 function current(kind,record){return same(record,adapters.get(kind)?.identity());}
 function reset(kind){const r=records.get(kind);if(r){clearTimeout(r.timer);stopRetry(r);adapters.get(kind)?.forget?.(r);}records.delete(kind);automatic.delete(kind);if(r?.shown)ui()?.hideReturnPrompt();}
 function expire(kind,reason){const r=records.get(kind),adapter=adapters.get(kind);if(!r)return;const valid=current(kind,r);reset(kind);if(valid)adapter.expire(reason||'انتهت مهلة العودة');}
 function arm(kind,r){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(records.get(kind)!==r)return;if(Date.now()<r.deadline){arm(kind,r);return;}expire(kind);},Math.max(0,r.deadline-Date.now()));}
 function background(kind){
  const adapter=adapters.get(kind),old=records.get(kind);
  if(old){if(current(kind,old)){stopRetry(old);old.shown=false;old.sent=false;old.requested=false;ui()?.hideReturnPrompt();adapter.suspend();return true;}reset(kind);}
  const identity=adapter?.identity();if(!identity?.uid||!identity.room||!identity.match||!identity.token||!adapter.eligible())return false;
  const r={...identity,awayId:departureId(kind),deadline:Date.now()+GRACE_MS,lease:null,requested:false,sent:false,shown:false,timer:null};
  records.set(kind,r);automatic.delete(kind);arm(kind,r);
  adapter.remember?.(r);
  adapter.away({type:'sessionAway',token:r.token,match:r.match,awayId:r.awayId});adapter.suspend();return true;
 }
 function sendConfirmation(kind,r){
  if(!r.requested||!r.lease||r.sent||hidden()||!current(kind,r))return;
  if(Date.now()>=r.deadline){expire(kind);return;}
  try{r.sent=adapters.get(kind).sendReturn({type:'sessionReturn',token:r.token,match:r.match,awayId:r.lease.awayId})===true;}catch(_){r.sent=false;}
  ui()?.setReturnPending(r.sent,r.sent?'جارٍ تأكيد عودتك إلى الطاولة…':'ننتظر الاتصال بالطاولة؛ المهلة مستمرة.');
 }
 // Only retry an explicit return. A repeated sessionReturn for the same lease
 // is acknowledged by the server even if its first reply went missing.
 function stopRetry(r){clearTimeout(r.retryTimer);r.retryTimer=null;}
 function watchReturn(kind,r,step=0){
  stopRetry(r);
  const delay=[3000,5000,7500][step];
  if(!r.requested||hidden()||Date.now()+delay>=r.deadline){
   if(r.requested&&r.shown&&Date.now()<r.deadline)ui()?.setReturnPending(false,'تأخّر الاتصال. حاول العودة قبل انتهاء المهلة.');
   return;
  }
  r.retryTimer=setTimeout(()=>{
   r.retryTimer=null;
   if(records.get(kind)!==r||!r.requested||hidden()||!current(kind,r))return;
   if(Date.now()>=r.deadline){expire(kind);return;}
   if(step===2){
    r.sent=false;r.requested=false;
    if(r.shown)ui()?.setReturnPending(false,'تعذّر تأكيد العودة. اضغط للعودة من جديد.');
    return;
   }
   const adapter=adapters.get(kind);
   r.sent=false;
   // Reopen a stalled connection at most once. Do not change the match,
   // entry, departure identifier, or original sixty-second deadline.
   try{
    if(step===1)adapter.retryReturn?.();
    adapter.reconnect();sendConfirmation(kind,r);
   }catch(_){r.sent=false;}
   if(records.get(kind)===r&&r.requested)watchReturn(kind,r,step+1);
  },delay);
 }
 function request(kind){
  const r=records.get(kind);if(!r)return;
  if(!current(kind,r)){reset(kind);return;}
  if(Date.now()>=r.deadline){expire(kind);return;}
  r.requested=true;ui()?.setReturnPending(true,'جارٍ الاتصال بالطاولة…');
  watchReturn(kind,r);
  try{adapters.get(kind).reconnect();sendConfirmation(kind,r);}
  catch(_){disconnected(kind);}
 }
 function show(kind,r){
  if(hidden())return;r.shown=true;
  ui()?.showReturnPrompt({deadline:r.deadline,onReturn:()=>request(kind),onLeave:()=>expire(kind,'غادرت الجلسة'),onExpire:()=>expire(kind)});
  if(r.requested)ui()?.setReturnPending(true,'جارٍ تأكيد عودتك إلى الطاولة…');
 }
 function foreground(kind,accepted=false){
  const r=records.get(kind);if(!r)return false;
  if(!current(kind,r)){reset(kind);adapters.get(kind)?.invalidated?.();return true;}
  if(hidden())return true;
  if(Date.now()>=r.deadline){expire(kind);return true;}
  if(!r.shown)show(kind,r);if(accepted===true){request(kind);return true;}adapters.get(kind).reconnect();sendConfirmation(kind,r);return true;
 }
 function handle(kind,msg){
  const adapter=adapters.get(kind),identity=adapter?.identity();if(!identity)return false;
  const r=records.get(kind);
  if(msg.type==='sessionReturnRejected'||msg.type==='sessionReturnExpired'){
   if(msg.token!==identity.token||msg.match!==identity.match)return true;
   const departure=r?(r.lease?.awayId||r.awayId):automatic.get(kind);
   if(msg.awayId&&msg.awayId!==departure)return true;
   // A late rejection may arrive after a successful return. With no active
   // departure it must never send 'leave' on a healthy, seated connection.
   if(!r&&!departure){if(msg.type==='sessionReturnRejected')adapter.retryJoin?.();return true;}
   if(r&&!current(kind,r))return true;
   if(msg.type==='sessionReturnRejected'&&r&&adapter.retryReturn&&Date.now()<r.deadline){
    // A rejected handshake is not proof of expiry. Keep the original timer,
    // discard the rejected transport, require a new authenticated lease + ack.
    stopRetry(r);r.requested=false;r.sent=false;r.lease=null;
    adapter.retryReturn();
    if(r.shown)ui()?.setReturnPending(false,'تعذّر تأكيد العودة. اضغط العودة للمحاولة من جديد.');
    return true;
   }
   const reason=msg.error||msg.reason||'انتهت مهلة العودة';
   if(r)expire(kind,reason);
   else{automatic.delete(kind);adapter.expire(reason);}
   return true;
  }
  if(msg.type==='sessionReturned'){
   if(msg.token!==identity.token||msg.match!==identity.match)return true;
   if(r){if(!r.requested||!r.lease||msg.awayId!==r.lease.awayId)return true;reset(kind);adapter.resumed();}
   else if(automatic.get(kind)===msg.awayId){automatic.delete(kind);adapter.resumed();}
   return true;
  }
  if(msg.type!=='state')return false;
  const lease=msg.sessionReturn;
  if(r&&!current(kind,r)){reset(kind);adapter.invalidated?.();return true;}
  // A finished match no longer needs permission to resume a seat.
  if(r&&msg.status==='over'&&msg.result&&msg.sessionMatch===r.match){reset(kind);return false;}
  if(!lease||lease.token!==identity.token||lease.match!==identity.match||typeof lease.awayId!=='string')return false;
  if(r){
   const remaining=Number(lease.until)-Number(lease.serverNow||msg.now);
   if(Number.isFinite(remaining))r.deadline=Math.min(r.deadline,Date.now()+Math.max(0,remaining));
   if(r.shown)ui()?.updateReturnDeadline?.(r.deadline);
   const changed=r.lease?.awayId!==lease.awayId;r.lease=lease;if(changed)r.sent=false;
   if(Date.now()>=r.deadline){expire(kind);return true;}
   arm(kind,r);sendConfirmation(kind,r);
  }else if(!hidden()&&automatic.get(kind)!==lease.awayId){
   if(adapter.sendReturn({type:'sessionReturn',token:identity.token,match:identity.match,awayId:lease.awayId})===true)automatic.set(kind,lease.awayId);
  }
  return false;
 }
 function disconnected(kind){const r=records.get(kind);if(r){r.sent=false;if(r.shown)ui()?.setReturnPending(false,'تعذّر الاتصال. حاول مجددًا.');}automatic.delete(kind);}
 function resumeFields(kind,token,match){if(!token||!match)return undefined;const r=records.get(kind);return {token,match,...(r&&r.token===token&&r.match===match?{awayId:r.lease?.awayId||r.awayId,remainingMs:Math.max(0,r.deadline-Date.now())}:{})};}
 // Drop the UI and every retry when auth is lost. Only the original
 // account may restore the original deadline, never a fresh grace period.
 function detach(kind){
  const r=records.get(kind);
  if(!r||!current(kind,r))return null;
  const {uid,room,match,token,deadline}=r,awayId=r.lease?.awayId||r.awayId;
  reset(kind);
  return {uid,room,match,token,deadline,awayId};
 }
 function attach(kind,claim){
  if(!claim||records.has(kind)||Date.now()>=claim.deadline)return false;
  const order=Number(claim.order||/^v2_(\d+)_/.exec(claim.awayId)?.[1]);
  if(kind==='majabeed'&&Number.isSafeInteger(order)&&order>sequence&&order<Number.MAX_SAFE_INTEGER-1)sequence=order;
  const r={...claim,lease:null,requested:false,sent:false,shown:false,timer:null};
  records.set(kind,r);
  if(!current(kind,r)){reset(kind);return false;}
  arm(kind,r);return true;
 }
 root.UISessionReturn={detach,attach,configure:(kind,adapter)=>adapters.set(kind,adapter),background,foreground,handle,disconnected,reset,resumeFields,blocked:kind=>records.has(kind),token:random,GRACE_MS};
})(window);
