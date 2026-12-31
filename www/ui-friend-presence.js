/* Friend activity is descriptive only. It never authorizes a seat or a payment. */
(function(){
 'use strict';
 const STALE_MS=180000,REFRESH_MS=60000;
 const LABELS={home:'في الرئيسية',playing:'يلعب',watching:'يشاهد مباراة',lobby:'في اللوبي',idle:'خامل',online:'متصل'};
 let routeName='home',generation=0,session=null,popupSerial=0,expiryTimer=null,expiryQueued=false,majabeedBinding=null;
 const now=()=>Date.now();
 const auth=()=>typeof FB==='undefined'?null:FB;
 const online=()=>typeof ONL==='undefined'?null:ONL;
 const sakka=()=>window.MajabeedBaloot?.state||null;
 const safeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function classify(profile,time=now()){
  if(!profile||typeof profile!=='object')return {key:'unknown',label:'الحالة غير متاحة',fresh:false};
  const stamp=Number(profile.activeSince),recent=Number.isFinite(stamp)&&stamp>0&&time-stamp>=-30000&&time-stamp<STALE_MS;
  const a=profile.friendActivity,at=Number(a?.at),valid=a?.v===1&&Object.prototype.hasOwnProperty.call(LABELS,a.state)&&['majabeed','baloot'].includes(a.game)&&Number.isFinite(at)&&at>0&&time-at>=-30000&&time-at<STALE_MS&&(!Number.isFinite(stamp)||stamp-at<=5000)&&(!profile.activeGame||profile.activeGame===a.game);
  if(valid)return {key:a.state,label:LABELS[a.state],game:a.game,fresh:a.state!=='idle',at};
  if(!recent)return {key:'idle',label:LABELS.idle,fresh:false,at:Number.isFinite(stamp)?stamp:null};
  // Older apps never distinguish a spectator from a seated player.
  return profile.activeRoom?{key:'table',label:'داخل طاولة',fresh:true,at:stamp}:{key:'online',label:LABELS.online,fresh:true,at:stamp};
 }
 function derive({hidden=false,route='home',onl=null,baloot=null,uid=null,binding=null}={}){
  const game=baloot?.selected==='baloot'?'baloot':'majabeed';
  if(hidden)return {state:'idle',game,room:null};
  if(onl?.active&&(!uid||binding?.uid===uid&&binding.confirmed===true&&binding.room===onl.room&&binding.generation===onl.generation)){
   if(onl.status==='playing'&&onl.view){
    const seated=onl.view.seats?.includes(onl.you)&&!onl.spectateOnly&&!['spectator','waiting'].includes(onl.view.viewerStatus);
    return {state:seated?'playing':'watching',game:'majabeed',room:seated&&onl.view.publicWatch===true?onl.room||null:null};
   }
   if(onl.status==='lobby'&&onl.lobby)return {state:'lobby',game:'majabeed',room:null};
   return {state:'online',game:'majabeed',room:null};
  }
  if(baloot?.room&&!baloot.leaving&&baloot.state?.room&&(!uid||baloot.room.uid===uid)){
   const d=baloot.state;
   if(d.game&&d.game.phase!=='matchEnd')return {state:d.me>=0?'playing':'watching',game:'baloot',room:d.room};
   return {state:'lobby',game:'baloot',room:d.room};
  }
  return {state:route==='home'?'home':'online',game,room:null};
 }
 // Old clients can post room numbers for any session. Only offer their
 // rooms after checking the public directory. Recheck all entries on tap.
 async function watchRoom(profile,recheck=false){
  const room=profile?.activeRoom,a=classify(profile);
  if(!room||profile.activeGame==='baloot'||!a.fresh||!['playing','table'].includes(a.key)||
     typeof room!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(room))return null;
  const info=profile.friendActivity;
  if(!recheck&&info?.listed===true&&info.at===profile.activeSince&&a.key==='playing')return room;
  try{
   const d=await auth().db.collection('active_rooms').doc(room).get({source:'server'});
   const row=d.exists&&!d.metadata?.fromCache?{...d.data(),id:room}:null;
   return row?.isPublic===true&&row.status==='playing'&&uiActiveSessionVisible(row)?room:null;
  }catch(_){return null;}
 }
 function current(s){const f=auth();return !!s&&session===s&&generation===s.generation&&f?.ready&&f.user===s.user&&f.user?.uid===s.uid&&f.db===s.db&&(!f.auth||f.auth.currentUser?.uid===s.uid);}
 function reset(){generation++;session=null;majabeedBinding=null;popupSerial++;if(expiryTimer!==null)clearTimeout(expiryTimer);expiryTimer=null;document.getElementById('onlineFriendsModal')?.remove();}
 function bindMajabeed(uid,room,roomGeneration){
  if(!uid||auth()?.user?.uid!==uid||!room){majabeedBinding=null;return false;}
  majabeedBinding={uid,room,generation:roomGeneration,confirmed:false};return true;
 }
 function acceptMajabeed(){
  const o=online(),b=majabeedBinding;
  if(!b||auth()?.user?.uid!==b.uid||!o?.active||o.room!==b.room||o.generation!==b.generation)return Promise.resolve(false);
  b.confirmed=true;return sync();
 }
 function sync(options={}){
  const f=auth();
  if(!f?.ready||!f.user?.uid||!f.db||f.auth&&f.auth.currentUser?.uid!==f.user.uid)return Promise.resolve(false);
  if(!current(session))session={uid:f.user.uid,user:f.user,db:f.db,generation,key:null,at:0,tail:Promise.resolve(),pending:null,serial:0,source:window.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)};
  const s=session,time=now(),activity=derive({hidden:document.hidden||options.hidden===true,route:routeName,onl:online(),baloot:sakka(),uid:s.uid,binding:majabeedBinding}),key=JSON.stringify(activity);
  if(s.pending?.key===key)return s.pending.task;
  // A different in-flight intent may still commit. Queue the newest intent even
  // when it returns to the last confirmed state (home -> playing -> home).
  if(!s.pending&&s.key===key&&(!options.refresh||time-s.at<REFRESH_MS||activity.state==='idle'))return Promise.resolve(false);
  const payload={activeSince:time,activeGame:activity.game,activeRoom:activity.game==='majabeed'?activity.room:null,friendActivity:{v:1,state:activity.state,game:activity.game,at:time,...(activity.game==='majabeed'&&activity.room?{listed:true}:{})}};
  const serial=++s.serial;
  const task=s.tail.catch(()=>{}).then(async()=>{
   if(!current(s)||serial!==s.serial)return false;
   try{
    // update() cannot accidentally create a partial player before signup finishes.
    const ref=s.db.collection('players').doc(s.uid);
    // A random per-login source distinguishes two phones without storing any
    // device identifier. Home or idle updates may only clear their own seat.
    payload.friendActivity.source=s.source;
    if(typeof s.db.runTransaction==='function'&&activity.state!=='playing'){
     await s.db.runTransaction(async tx=>{
      const snapshot=await tx.get(ref);
      if(!current(s)||serial!==s.serial||!snapshot.exists)return;
      const profile=snapshot.data(),old=profile?.friendActivity;
      if(old?.source&&old.source!==s.source&&classify(profile).key==='playing')return;
      tx.update(ref,payload);
     });
    }else await ref.update(payload);
    if(current(s)&&serial===s.serial){s.key=key;s.at=time;return true;}
   }catch(_){/* Presence is optional and cannot block playing or signing in. */}
   return false;
  });
  s.tail=task;s.pending={key,task};task.finally(()=>{if(s.pending?.task===task)s.pending=null;});return task;
 }
 function route(id,overlay){if(!overlay){routeName=id;sync();}}
 function activityAtDisplay(value,time=now()){
  const a=value?.label?value:classify(value,time),at=Number(a.at);
  return a.key!=='unknown'&&Number.isFinite(at)&&at>0&&time-at>=STALE_MS?{...a,key:'idle',label:LABELS.idle,fresh:false}:a;
 }
 function refreshBadges(){
  if(expiryTimer!==null)clearTimeout(expiryTimer);expiryTimer=null;
  let next=Infinity;const time=now();
  for(const el of document.querySelectorAll?.('.mjFriendActivity[data-activity-at]')||[]){
   if(['idle','unknown'].includes(el.dataset.activity))continue;
   const at=Number(el.dataset.activityAt);if(!Number.isFinite(at)||at<=0)continue;
   if(time-at>=STALE_MS){el.dataset.activity='idle';el.innerHTML='<i aria-hidden="true"></i>'+LABELS.idle;}
   else next=Math.min(next,at+STALE_MS-time+1);
  }
  // One local expiry, no Firestore reads or heartbeat writes.
  if(Number.isFinite(next))expiryTimer=setTimeout(refreshBadges,next);
 }
 function badge(value){
  const a=activityAtDisplay(value),at=Number(a.at);
  if(!expiryQueued){expiryQueued=true;Promise.resolve().then(()=>{expiryQueued=false;refreshBadges();});}
  return '<span class="mjFriendActivity" data-activity="'+safeText(a.key)+'"'+(Number.isFinite(at)&&at>0?' data-activity-at="'+at+'"':'')+'><i aria-hidden="true"></i>'+safeText(a.label)+'</span>';
 }
 async function readFriends(friends){
  const result=new Array(friends.length);let cursor=0;
  await Promise.all(Array.from({length:Math.min(4,friends.length)},async()=>{
   while(cursor<friends.length){const i=cursor++,f=friends[i];try{const doc=await uiCostDoc('players/'+f.uid),p=doc.exists?doc.data():null;result[i]={...f,name:p?.name||f.name,ava:p?.avatar||f.ava,activity:classify(p)};}catch(_){result[i]={...f,activity:{key:'unknown',label:'تعذّر تحديث الحالة',fresh:false}};}}
  }));return result;
 }
 async function showFriends(){
  const user=auth()?.user,room=window.MajabeedFriendlyLobby?.inviteRoom(),visit=online()?.generation;if(!user||!room)return;
  document.getElementById('onlineFriendsModal')?.remove();const serial=++popupSerial;
  const overlay=document.createElement('div');overlay.id='onlineFriendsModal';overlay.className='mjFriendInviteOverlay';
  overlay.innerHTML='<section class="mjFriendInviteCard" role="dialog" aria-modal="true" aria-labelledby="mjFriendInviteTitle"><header><div><h2 id="mjFriendInviteTitle">دعوة الأصدقاء</h2><p>حالة كل صديق قبل الدعوة</p></div><button type="button" data-close aria-label="إغلاق">×</button></header><div class="mjFriendInviteRows" role="status">جارٍ تحديث الأصدقاء…</div></section>';
  const close=()=>{if(serial===popupSerial)popupSerial++;overlay.remove();};
  overlay.onclick=e=>{if(e.target===overlay||e.target.closest('[data-close]'))close();};
  overlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();}};
  document.body.appendChild(overlay);overlay.querySelector('[data-close]').focus();
  const current=()=>serial===popupSerial&&overlay.isConnected&&auth()?.user===user&&online()?.generation===visit&&window.MajabeedFriendlyLobby?.inviteRoom()===room;
  const friends=typeof FR==='undefined'?[]:[...new Map(FR.list().filter(f=>f.uid&&f.uid!==user.uid).map(f=>[f.uid,f])).values()];
  const body=overlay.querySelector('.mjFriendInviteRows');
  if(!friends.length){body.textContent='ما عندك أصدقاء مضافين بعد';return;}
  const rows=await readFriends(friends);if(!current())return;
  const order={home:0,lobby:1,online:2,watching:3,playing:4,table:5,idle:6,unknown:7};rows.sort((a,b)=>(order[a.activity.key]??7)-(order[b.activity.key]??7));
  body.removeAttribute('role');body.innerHTML='';
  for(const f of rows){
   const row=document.createElement('article');row.className='mjFriendInviteRow';
   row.innerHTML='<span class="mjFriendInviteAvatar">'+avatarHTML(f.ava||'🎭',42)+'</span><div class="mjFriendInviteIdentity"><b>'+safeText(f.name||'لاعب')+'</b>'+badge(f.activity)+'</div><button type="button" class="mjFriendInviteSend">دعوة</button>';
   const button=row.querySelector('button');button.onclick=async()=>{if(button.disabled||!current()||!FR.list().some(p=>p.uid===f.uid))return;button.disabled=true;try{const ok=await WBMsg.sendInvite(f.uid,room,'invite');if(!ok)throw Error('invite-unconfirmed');if(current())button.textContent='أُرسلت ✓';}catch(_){if(current()){button.disabled=false;button.textContent='إعادة الدعوة';}}};body.appendChild(row);
  }
 }
 function interaction(){
  // The existing table heartbeat carries activity; never add a second heartbeat.
  // Outside a Majabeed table, a real interaction may refresh an expired observation.
  if(!document.hidden&&!online()?.hbIv)sync({refresh:true});
 }
 window.MajabeedFriendPresence=Object.freeze({classify,derive,watchRoom,sync,reset,bindMajabeed,acceptMajabeed,route,badge,refreshBadges,readFriends,showFriends,STALE_MS});
 document.addEventListener('pointerdown',interaction,{passive:true,capture:true});
 document.addEventListener('keydown',interaction,{capture:true});
 document.addEventListener('visibilitychange',()=>sync({refresh:!document.hidden}));
 window.addEventListener('pagehide',()=>sync({hidden:true}));
 window.addEventListener('pageshow',()=>sync({refresh:true}));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>sync(),{once:true});else sync();
})();
