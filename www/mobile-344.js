// Shared mobile policy. The server chooses the price, checks membership and owns every grant.
window.Mj344=(()=>{
 'use strict';
 let cached=null,offset=0,epoch=0,flight=null,activeRoom=null,choice=null;
 const user=()=>typeof FB==='undefined'?null:FB.user;
 const now=()=>Date.now()+offset;
 const current=()=>cached&&cached.uid===user()?.uid&&cached.data.friendly.resetAt>now()&&cached.expires>now()?cached.data:null;
 function reset(){epoch++;flight=null;cached=null;activeRoom=null;choice=null;offset=0;}
 async function request(kind,who){
  if(!who?.uid||who.uid!==user()?.uid)throw Error('يلزم تسجيل الدخول');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);
  try{
   const token=await who.getIdToken();
   if(!token||who.uid!==user()?.uid)throw Error('تغيّر الحساب');
   const res=await fetch('https://'+GAME_SRV+'/mobile/v344/'+kind,{method:'POST',
     headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{}',signal:controller.signal});
   const value=await res.json();
   if(user()?.uid!==who.uid)throw Error('تغيّر الحساب');
   if(!res.ok||value?.ok!==true)throw Object.assign(Error('تعذّر التأكيد'),{code:value?.error,claimedDay:value?.claimedDay});
   return value;
  }finally{clearTimeout(timer);}
 }
 function refresh(){
  const who=user(),uid=who?.uid;
  if(!uid)return Promise.reject(Error('يلزم تسجيل الدخول'));
  if(flight?.uid===uid)return flight.promise;
  const id=++epoch;
  const promise=request('state',who).then(d=>{
   const f=d.friendly;
   if(id!==epoch||uid!==user()?.uid||d.version!==344||typeof d.plus!=='boolean'||
    f?.limit!==(d.plus?3:0)||!Number.isSafeInteger(f.remaining)||f.remaining<0||f.remaining>f.limit||
    f.creatorFee!==1000||f.entryFee!==0||f.winGold!==0||!Number.isSafeInteger(d.serverTime)||
    !Number.isSafeInteger(f.resetAt)||f.resetAt<=d.serverTime)throw Error('تعذّر تأكيد بيانات الجلسة');
   offset=d.serverTime-Date.now();
   cached={uid,data:d,expires:d.serverTime+120000};
   return d;
  }).catch(e=>{if(id===epoch)cached=null;throw e;}).finally(()=>{if(id===epoch)flight=null;});
  flight={uid,promise};return promise;
 }
 function rememberRoom(id,terms){
  if(!user()?.uid||!id||!terms?.ios344||!['ticket','gold'].includes(terms.friendlyPayment))return false;
  activeRoom={id,uid:user().uid,payment:terms.friendlyPayment};choice=null;return true;
 }
 function roomTerms(id){
  if(activeRoom?.id!==id||!activeRoom||activeRoom.uid!==user()?.uid)return {};
  return {ios344:true,friendlyPayment:activeRoom.payment,friendlyEconomyVersion:369};
 }
 function payment(room,lb){
  if(!lb?.ios344)return;
  if(choice?.room===room&&choice?.uid===user()?.uid)return choice.payment;
  return lb.friendlyPayment||lb.friendlyEconomy?.friendlyPayment||roomTerms(room).friendlyPayment;
 }
 function reconcile(code,room){
  if(!['FRIENDLY_PLUS_REQUIRED','FRIENDLY_TICKET_EMPTY','FRIENDLY_TICKET_AVAILABLE','FRIENDLY_PAYMENT_REQUIRED'].includes(code))return;
  const uid=user()?.uid;
  // A failed ticket never starts a paid room. Refresh the label and require another tap.
  refresh().then(d=>{
   if(user()?.uid!==uid||ONL.room!==room||ONL.status!=='lobby'||ONL.you!==ONL.lobby?.creator)return;
   choice={room,uid,payment:d.friendly.remaining?'ticket':'gold'};
   uiSessionRenderStart(ONL.lobby);
   const summary=document.getElementById('uiFriendlyLobbyEconomy');
   if(summary)summary.innerHTML=uiFriendlyLobbyFeeText(ONL.lobby,ONL.lobby.friendlyEconomy||ONL.friendlyEconomy);
  }).catch(()=>{});
 }
 return {now,current,refresh,reset,rememberRoom,roomTerms,payment,reconcile,
   claim:()=>request('claim-daily',user())};
})();
