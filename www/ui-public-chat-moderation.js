'use strict';
window.PublicChatModeration=(()=>{
 let profileSerial=0;
 function ids(snapshot){const value=snapshot.data()?.uids;return new Set(Array.isArray(value)?value:[]);}
 const roster=()=>FB.db.collection('config').doc('public_chat_moderators');
 function listen(redraw){
  return roster().onSnapshot(snapshot=>redraw(ids(snapshot)),()=>redraw(new Set()));
 }
 function badge(){
  const el=document.createElement('small');el.className='publicModBadge';el.textContent='مشرف';return el;
 }
 async function profile(uid){
  const run=++profileSerial,account=FB.user?.uid;
  document.getElementById('pfChatModerator')?.remove();
  if(!uid||!account||!FB.db)return;
  try{
   const roles=ids(await roster().get());
   if(run!==profileSerial||FB.user?.uid!==account||!roles.has(uid))return;
   const el=badge();el.id='pfChatModerator';document.getElementById('pfName')?.after(el);
  }catch(_){}
 }
 function decorate(row,msg,roles){
  if(!row||!roles)return;
  const head=row.querySelector('.uiChatMessageHead')||row.querySelector('.publicInviteAuthor');
  if(!head)return;
  if(roles.has(msg.uid))(row.querySelector('.uiChatIdentity')||head).append(badge());
  if(!roles.has(FB.user?.uid)||!msg.documentId)return;
  const btn=document.createElement('button');btn.type='button';btn.className='publicModHide';btn.textContent='حجب';btn.setAttribute('aria-label','حجب الرسالة من العام');
  btn.onclick=async()=>{
   const user=FB.user;
   if(!user||!confirm('حجب هذه الرسالة من الشات العام للجميع؟'))return;
   btn.disabled=true;
   try{
    const token=await user.getIdToken();
    if(FB.user?.uid!==user.uid)return;
    const r=await fetch('https://'+GAME_SRV+'/public-chat/hide',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({messageId:msg.documentId}),signal:AbortSignal.timeout(15000)});
    const data=await r.json();
    if(!r.ok||!data.ok)throw Error(data.error||'تعذّر حجب الرسالة');
    if(FB.user?.uid===user.uid)toast2('تم حجب الرسالة');
   }catch(error){if(FB.user?.uid===user.uid)toast2(/[\u0600-\u06ff]/.test(error.message)?error.message:'تعذّر حجب الرسالة الآن');}
   finally{btn.disabled=false;}
  };
  head.append(btn);
 }
 return {listen,decorate,profile};
})();
