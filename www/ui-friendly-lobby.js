/* Lobby controls only. Admission, fees and room bans are authoritative on the server. */
(function(){
 const $=id=>document.getElementById(id);
 let pending=null;
 function current(room,uid){return ONL.active&&ONL.room===room&&FB.user?.uid===uid&&ONL.status==='lobby';}
 function render(){
  const lb=ONL.lobby||{},host=$('onlWait');if(!host||ONL.status!=='lobby')return;
  const friendly=!ONL.cup&&!ONL.league&&!ONL.tournament&&!lb.tier?.fee&&!ONL.room?.startsWith('pub-');
  const owner=friendly&&ONL.you===lb.creator&&!ONL.spectateOnly;
  host.classList.toggle('mjLobbyGuest',friendly&&!owner);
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
  if(pending||!target||!uid||ONL.lobby?.canKick!==true||ONL.you!==ONL.lobby.creator)return;
  if(!confirm('طرد هذا اللاعب ومنعه من العودة إلى هذه الجلسة؟'))return;
  const mark={room,owner};pending=mark;render();
  try{const msg=await withIdToken({type:'friendly-kick',targetPid:target,targetUid:uid});
   if(pending!==mark||!current(room,owner)||ONL.lobby?.canKick!==true||ONL.uids?.[target]!==uid)return;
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
 window.MajabeedFriendlyLobby={render,receive};
})();
