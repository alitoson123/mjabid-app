/* Lobby controls only. Admission, fees and room bans are authoritative on the server. */
(function(){
 const $=id=>document.getElementById(id);
 let pending=null,askingKick=false;
 function current(room,uid){return ONL.active&&ONL.room===room&&FB.user?.uid===uid&&ONL.status==='lobby';}
 // One trip to the messenger belongs to one authenticated lobby, never to a match.
 let sharing=null;
 // Explicit invitations do not change whether the room is listed in the directory.
 function inviteRoom(){
  const {active,status,room,you,lobby,seats,uids}=ONL,uid=FB.user?.uid;
  if(!active||status!=='lobby'||!room||!lobby||!ONL.stateReady||!FB.ready||!uid||
     !you||ONL.spectateOnly||!seats?.includes(you)||uids?.[you]!==uid||
     ONL.cup||ONL.league||ONL.tournament||ONL.pendingTier||lobby.tier?.fee||
     /^(?:pub-|lg-|cup-|cm-|f6-|inb-|iv-|ranked-|league-|tourn)/i.test(room)||
     ONL.paymentPending||UI_SESSION_START.pending||window.UISessionReturn?.blocked('majabeed'))return null;
  return room;
 }
 function shareable(){
  if(window.MajabeedGameEnvironment?.sandbox)return false; // Public room links cannot resolve isolated room IDs.
  const lb=ONL.lobby;
  return !!(ONL.active&&FB.user?.uid&&ONL.status==='lobby'&&ONL.you&&lb?.creator===ONL.you&&
   !ONL.cup&&!ONL.league&&!ONL.tournament&&!ONL.spectateOnly&&!lb.tier?.fee&&
   ONL.room&&!/^(pub|lg|cup|cm|f6)-/.test(ONL.room));
 }
 function invitation(){
  const host=String(ONL.lobby.names?.[ONL.you]||localStorage.getItem('wb-name')||'صديقك')
   .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,40);
  const mode=ONL.lobby.tableFormat==='duel'?'1 ضد 1':ONL.lobby.mode==='team'?'2 ضد 2':'فردي';
  return ['حيّاك في جلسة «'+host+'» في مجابيد 🃏 '+mode,'رمز الجلسة',ONL.room,'',
   'عندك مجابيد؟ افتح «الجلسات النشطة» ثم «دخول بالرمز» والصق الرمز أو الرابط.',
   'ما ظهر لك الخيار؟ افتح رابط الجلسة بالمتصفح وسجّل دخولك.',
   'https://www.mjabid.com/?room='+encodeURIComponent(ONL.room),'',
   'ما عندك اللعبة؟ حمّلها من المتجر وسجّل دخولك، ثم اتبع خطوات الانضمام بالأعلى.',
   'أندرويد','https://play.google.com/store/apps/details?id=com.mjabid.mygame',
   'آيفون','https://apps.apple.com/app/id6806367656'].join('\n');
 }
 function validShare(){
  const m=sharing;
  if(!m)return false;
  if(!current(m.room,m.uid)||ONL.generation!==m.generation||ONL.you!==m.player||(!m.away&&Date.now()>m.until)){
   sharing=null;return false;
  }
  return true;
 }
 function shareBackground(){
  if(!validShare())return false;
  sharing.away=true;return true;
 }
 function shareForeground(){
  if(document.hidden||!validShare()||!sharing.away)return false;
  sharing=null;
  // Keep the live channel and tab. Resume only a failed transport using its own join path.
  if(ONL.transport==='ws'&&(!ONL.ws||ONL.ws.readyState>1)){
   oReconnectClear();oConnect();
  }else if(ONL.transport==='poll'&&!ONL.stateReady&&!ONL.reconnectTimer){
   oReconnectClear();oPollLoop();
  }
  window.MajabeedFriendlyVoice?.syncMajabeed?.(ONL);
  return true;
 }
 async function shareWhatsApp(){
  if(!shareable()||!ONL.stateReady||validShare())return;
  const text=invitation(),m={generation:ONL.generation,room:ONL.room,uid:FB.user.uid,player:ONL.you,until:Date.now()+12000,away:false};
  sharing=m;
  try{
   const plugin=window.Capacitor?.Plugins?.LobbyShare;
   if(!plugin?.whatsapp)throw Error('unavailable');
   await plugin.whatsapp({text});
  }catch(_){
   if(sharing!==m)return;
   sharing=null;
   if(!current(m.room,m.uid))return;
   try{await navigator.clipboard.writeText(text);oToast('تعذّر فتح واتساب، نسخنا الدعوة لمشاركتها');}
   catch(_){oToast('تعذّر فتح واتساب. تأكد من تثبيته وحاول مجددًا');}
  }
 }

 function render(){
  const lb=ONL.lobby||{},host=$('onlWait');if(!host)return;
  const canInvite=!!inviteRoom();
  host.classList.toggle('mjLobbyCanInvite',canInvite);
  if(!canInvite)$('onlineFriendsModal')?.remove();
  if(ONL.status!=='lobby')return;
  const friendly=!ONL.cup&&!ONL.league&&!ONL.tournament&&!lb.tier?.fee&&!ONL.room?.startsWith('pub-');
  const owner=friendly&&ONL.you===lb.creator&&!ONL.spectateOnly;
  // Start already quotes the ticket or gold. Keep guest status and legacy prize details.
  const summary=$('uiFriendlyLobbyEconomy'),hint=$('lobbyHint');
  if(summary&&friendly&&(lb.ios344||(lb.friendlyEconomy||ONL.friendlyEconomy)?.ios344))summary.hidden=true;
  if(hint)hint.hidden=!!ONL.you&&owner;
  host.classList.toggle('mjLobbyGuest',friendly&&!owner);
  const wa=$('lobbyWhatsApp');
  if(wa){wa.hidden=!owner||!shareable();wa.disabled=!ONL.stateReady;wa.onclick=shareWhatsApp;}
  if(friendly&&!owner)uiLobbySetTab('seats');
  let join=$('mjLobbyJoin');
  if(!join){join=document.createElement('button');join.id='mjLobbyJoin';join.type='button';join.textContent='الانضمام للعب';join.onclick=uiJoinSpectatorSeat;$('lobbyStart').insertAdjacentElement('afterend',join);}
  const waiting=uiSpectatorJoinPending()||!!UI_FRIENDLY_ENTRY.viewerReturn;
  join.hidden=!friendly||!ONL.spectateOnly;join.disabled=waiting||!uiSpectatorCanJoin();
  join.textContent=waiting?'جارٍ تأكيد الانضمام…':'الانضمام للعب';
  if(friendly&&ONL.spectateOnly)$('lobbyHint').textContent=waiting?'تبقى مشاهدًا حتى تأكيد مقعدك':uiSpectatorCanJoin()?'أنت تشاهد اللوبي؛ انضم للعب عند جاهزيتك':'الطاولة ممتلئة؛ يمكنك متابعة المشاهدة';
  let tools=$('mjLobbyKick');
  if(!tools){tools=document.createElement('div');tools.id='mjLobbyKick';tools.innerHTML='<select aria-label="اللاعب المراد طرده"></select><button type="button">طرد اللاعب</button>';$('uiLobbySeatHelp').insertAdjacentElement('afterend',tools);tools.querySelector('button').onclick=kick;}
  const targets=(ONL.seats||[]).filter(pid=>pid!==ONL.you&&!pid.startsWith('bot-')&&ONL.uids?.[pid]);
  tools.hidden=!owner||lb.canKick!==true||!targets.length;
  const select=tools.querySelector('select'),old=select.value;select.replaceChildren();
  for(const pid of targets){const option=document.createElement('option');option.value=pid;option.textContent=lb.names?.[pid]||'لاعب';select.appendChild(option);}if(targets.includes(old))select.value=old;
  tools.querySelector('button').disabled=!!pending;
 }
 async function kick(){
  const target=$('mjLobbyKick')?.querySelector('select').value,uid=ONL.uids?.[target],room=ONL.room,owner=FB.user?.uid;
  const generation=ONL.generation,player=ONL.you;
  const valid=()=>current(room,owner)&&shareable()&&ONL.stateReady&&ONL.generation===generation&&ONL.you===player&&
   ONL.lobby.canKick===true&&uid&&uid!==owner&&target&&target!==player&&!target.startsWith('bot-')&&
   ONL.seats?.includes(target)&&ONL.uids?.[target]===uid&&$('mjLobbyKick')?.querySelector('select')?.value===target;
  if(pending||askingKick||!valid())return;
  askingKick=true;
  try{
   const question='طرد هذا اللاعب ومنعه من العودة إلى هذه الجلسة؟';
   const ok=typeof window.MajlisUI?.ask==='function'?await window.MajlisUI.ask('طرد اللاعب',question,'طرد اللاعب'):window.confirm?.(question);
   if(ok!==true||pending||!valid())return;
  }catch(_){return;}finally{askingKick=false;}
  const mark={room,owner};pending=mark;render();
  try{const msg=await withIdToken({type:'friendly-kick',targetPid:target,targetUid:uid});
   if(pending!==mark||!valid())return;
   if(!msg.idToken)throw Error();oSend(msg);
  }catch(_){if(current(room,owner))oToast('تعذّر إرسال الطرد؛ حاول مجددًا');}
  finally{setTimeout(()=>{if(pending===mark){pending=null;if(current(room,owner))render();}},2000);}
 }
 function receive(msg){
  if(msg.code==='FRIENDLY_KICKED'){
   if(ONL.active){leaveOnline();toast2('تم طردك من هذه الجلسة، ولا يمكنك الانضمام إليها مجددًا');}return true;
  }
  if(msg.type==='friendly-kick-confirmed'){pending=null;oToast('تم طرد اللاعب من الجلسة');if(ONL.status==='lobby')render();return true;}
  return false;
 }
// Use the directory's existing code action. Only a friendly room identifier goes
 // into the normal admission flow. Pasted URLs never navigate the WebView.
 function invitationRoom(text){
  let id=text.trim();
  if(id.includes('://')){
   let url;
   try{url=new URL(id);}catch(_){return null;}
   if(!['https://www.mjabid.com','https://mjabid.com'].includes(url.origin)||url.username||url.password||url.pathname!=='/'||url.hash||[...url.searchParams].length!==1)return null;
   id=url.searchParams.get('room')||'';
  }
  if(/^(pub|lg|cup|cm|f6|inb|iv|ranked|league)-/i.test(id))return null;
  if(/^[a-z0-9]{6}$/.test(id)||/^d1-[a-z0-9]{8,32}$/.test(id)||/^[a-zA-Z0-9_.\u0621-\u064a]{3,32}-[a-z0-9]{4}$/.test(id))return id;
  return null;
 }
 function openCode(){
  const uid=FB.user?.uid,dir=$('sessionsModal');
  if(!uid||ONL.active||dir.classList.contains('hidden')||$('mjJoinCode'))return;
  const dialog=document.createElement('dialog');
  dialog.id='mjJoinCode';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','mjCodeTitle');
  dialog.innerHTML='<form><h2 id="mjCodeTitle">دخول بالرمز</h2><label for="mjCodeInput">الصق رمز الجلسة أو رابط الدعوة</label>'+
   '<input id="mjCodeInput" dir="ltr" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="256" required>'+
   '<div role="alert"></div><footer><button type="submit">انضم للجلسة</button><button type="button">إلغاء</button></footer></form>';
  document.body.append(dialog);
  dialog.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('form').onsubmit=event=>{
   event.preventDefault();
   if(!dialog.open||ONL.active||FB.user?.uid!==uid||dir.classList.contains('hidden')||document.hidden){dialog.close();return;}
   const room=invitationRoom($('mjCodeInput').value);
   if(!room){dialog.querySelector('[role=alert]').textContent='تأكد من رمز الجلسة أو انسخ رابط مجابيد كاملًا';return;}
   dialog.close();joinActiveSession(room,false);
  };
  dialog.showModal();
 }

 window.MajabeedFriendlyLobby={inviteRoom,render,receive,shareBackground,shareForeground,openCode};
})();
