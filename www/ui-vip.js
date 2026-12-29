'use strict';
// This client only reads membership. All billing is handled by NativeShop.
window.VipClient=(()=>{
 const el=id=>document.getElementById(id),now=()=>Date.now()+offset;
 let current=null,userId=null,until=0,flight=null,epoch=0,statusSerial=0,profileEpoch=0,expiryTimer=null,offset=0;
 const active=()=>userId===FB.user?.uid&&current?.active===true&&(current.accessUntil??current.expiresAt)>now();
 function summary(data=current){return window.PlusPeriod.summary(data,now());}
 let homeConfirmed=false;
 function paintHomeSubscription(){
  const label=el('hSubscriptionStatus');if(!label)return;
  const confirmed=homeConfirmed&&FB.user?.uid===userId;
  const subscribed=confirmed&&active();
  label.textContent=confirmed?(subscribed?'بلس مفعّل':'غير مشترك'):'—';
  const trigger=el('hSubscriptionBtn');if(trigger)trigger.dataset.subscribed=confirmed?String(subscribed):'unknown';
 }
 function paintState(){
  paintHomeSubscription();
  document.body.classList.toggle('vipNoAds',active());
  const member=el('pfMembership');if(member&&!member.hidden&&current&&FB.user?.uid===userId){el('pfMemberStatus').textContent=summary();badge(active());}
  const note=el('uiPlusStoreStatus');if(note)note.textContent=active()?summary():'مزايا الاشتراك';
  clearTimeout(expiryTimer);
  const delay=window.PlusPeriod.nextUpdate(current,now());
  if(active()&&delay!=null)expiryTimer=setTimeout(()=>{
   const expired=!active();paintState();
   if(expired){until=0;refresh(true).catch(()=>{});}
  },Math.max(1,delay));
 }
 function apply(data,uid){
  if(FB.user?.uid!==uid)return false;
  current=data;userId=uid;homeConfirmed=data.active===false||(data.active===true&&Number.isFinite(data.expiresAt));if(Number.isFinite(data.serverTime))offset=data.serverTime-Date.now();until=Date.now()+45000;paintState();return true;
 }
 function reset(){const note=el('uiPlusStoreStatus');if(note)note.textContent='مزايا الاشتراك';homeConfirmed=false;paintHomeSubscription();epoch++;statusSerial++;profileEpoch++;current=null;userId=null;until=0;flight=null;offset=0;clearTimeout(expiryTimer);window.NativeShop?.close();el('pfAva')?.classList.remove('vipAvatar');for(const b of document.querySelectorAll('[data-vip-badge]'))b.remove();el('vipProfile')?.remove();const row=el('pfMembership');if(row)row.hidden=true;const label=el('pfMemberStatus');if(label)label.textContent='';document.body.classList.remove('vipNoAds');}
 async function api(path,body,user){
  const controller=new AbortController();let timer;
  const operation=(async()=>{const token=await user.getIdToken();if(controller.signal.aborted||FB.user?.uid!==user.uid)throw Error('تغيّر الحساب');
   const r=await fetch('https://'+GAME_SRV+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:controller.signal});
   const data=await r.json();if(!data||typeof data!=='object')throw Error('استجابة غير صالحة');return data;
  })();
  try{return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('تعذّر تأكيد الاتصال؛ أعد التحقق'));},18000);})]);}
  finally{clearTimeout(timer);}
 }
 async function refresh(force=false){
  const user=FB.user,uid=user?.uid;if(!uid){reset();return null;}if(uid!==userId){reset();userId=uid;window.NativeShop?.resume().catch(()=>{});}
  if(!force&&current&&Date.now()<until)return current;if(flight&&!force)return flight;
  const gen=epoch,serial=++statusSerial;
  const work=api('/ios-store/v1/vip-status',{},user).then(data=>{if(gen!==epoch||serial!==statusSerial||FB.user?.uid!==uid)return null;if(!data.ok||data.ready===false)throw Error(data.error||'تعذّر التحقق');apply(data,uid);return data;}).catch(error=>{if(gen===epoch&&serial===statusSerial&&user===FB.user){homeConfirmed=false;paintHomeSubscription();}throw error;}).finally(()=>{if(flight===work)flight=null;});
  flight=work;return work;
 }
 async function checkActive(){await refresh();return active();}
 function badge(value){const avatar=el('pfAva');if(!avatar)return;avatar.classList.toggle('vipAvatar',value);avatar.querySelector('[data-vip-badge]')?.remove();if(value){const b=document.createElement('span');b.dataset.vipBadge='';b.className='vipBadge';b.textContent='PLUS';avatar.append(b);}}
 async function profile(uid){
  el('vipProfile')?.remove();badge(false);
  const row=el('pfMembership'),user=FB.user,own=!!uid&&uid===user?.uid;
  row.hidden=!own;
  if(!user||!uid){profileEpoch++;return;}
  const lookup=own?refresh(true):api('/ios-store/v1/vip-status',{uid},user);
  const gen=++profileEpoch;
  let status=el('pfMemberStatus'),box=null;
  if(own){
   row.hidden=false;row.onclick=open;
  }else{
   box=document.createElement('section');box.id='vipProfile';box.className='vipProfile';
   box.innerHTML='<strong>مجابيد بلس</strong><p role="status"></p>';
   el('pfPanelOverview').append(box);status=box.querySelector('p');
  }
  status.textContent='جارٍ التحقق من الاشتراك…';
  try{
   const data=await lookup;
   if(gen!==profileEpoch||FB.user?.uid!==user.uid)return;
   if(!data?.ok)throw Error('unavailable');
   badge(own?active():data.active);
   if(own)status.textContent=summary(data);
   else{box.hidden=!data.active;status.textContent='عضو بلس';}
  }catch(_){if(gen===profileEpoch&&FB.user?.uid===user.uid)status.textContent='تعذّر التحقق من الاشتراك الآن';}
 }
 function showPlans(){
  const button=el('mjStorePlans')?.querySelector('button');if(!button)return;
  button.disabled=false;button.onclick=open;
 }
 async function open(){
  const user=FB.user;if(!user?.uid||user.isAnonymous||FB.auth?.currentUser?.uid!==user.uid){toast2('سجّل الدخول لعرض اشتراكات مجابيد بلس');return;}
  if(userId!==user.uid){reset();userId=user.uid;}
  try{await window.NativeShop.openVip();}catch{toast2('تعذّر عرض الاشتراكات الآن. أعد المحاولة.');}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(()=>{});});
 const homeBtn=el('hSubscriptionBtn');if(homeBtn)homeBtn.onclick=open;
 return {refresh,reset,active,checkActive,profile,open,showPlans,summary,now};
})();
