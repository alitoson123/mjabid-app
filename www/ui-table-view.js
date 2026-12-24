/* v365 — presentation only: spectator tools and measured draw-stock placement.
 * No game-state fields, network calls, periodic timers, or server alarms. */
'use strict';
function uiOnlineCanPlay(){
  if(typeof ONL==='undefined'||!ONL.active||ONL.status!=='playing')return false;
  const v=ONL.view,pid=ONL.you;
  return !!(v&&pid&&v.me===pid&&Array.isArray(v.seats)&&v.seats.includes(pid)&&
    Array.isArray(v.humans)&&v.humans.includes(pid)&&
    (v.viewerStatus==null||v.viewerStatus==='seated'));
}
function uiSyncOnlineAudience(){
  const root=document.getElementById('onl');if(!root)return;
  const canPlay=uiOnlineCanPlay();
  const finale=window.MajabeedFinale?.presentation();
  const finalePlayer=!!(finale?.view?.me&&finale.view.me===ONL.you&&finale.view.seats?.includes(ONL.you));
  root.classList.toggle('uiSpectating',!(canPlay||finalePlayer));
  const live=typeof ONL!=='undefined'&&ONL.active&&ONL.status==='playing'&&!!ONL.view;
  const bar=document.getElementById('uiSpectatorBar');if(bar)bar.hidden=!live||canPlay;
  if(canPlay)return;
  if(typeof ONL!=='undefined')ONL.sel=null;
  for(const id of ['oChatPanel','oChatBubble'])document.getElementById(id)?.classList.add('hidden');
  document.getElementById('reactBackdrop')?.remove();
}

