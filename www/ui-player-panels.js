/* Keep the signed-in player's rank available to the profile. */
'use strict';
const UI_PLAYER_PANELS={account:null,profileUid:null};
function uiPlayerPanelUid(value){
  return typeof value==='string'&&value.length>0&&value.length<=128&&!value.includes('/')?value:null;
}
function uiPlayerPanelRank(value){
  if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))return null;
  const rank=Number(value);return Number.isSafeInteger(rank)&&rank>=0?rank:null;
}
function uiPlayerPanelsAccount(){
  try{return uiPlayerPanelUid(FB.user&&FB.user.uid);}catch(e){return null;}
}

function uiPlayerPanelsReset(uid=null){
 UI_PLAYER_PANELS.account=uiPlayerPanelUid(uid);
 UI_PLAYER_PANELS.profileUid=null;
}
function uiPlayerPanelsProfileLoaded(uid,data){
  if(uid!==uiPlayerPanelsAccount())return;
  const state=UI_PLAYER_PANELS;
  if(state.account!==uid)uiPlayerPanelsReset(uid);
  const rank=uiPlayerPanelRank(data&&data.rank);
  state.profileUid=rank===null?null:uid;
}
function uiPlayerPanelsSelfRank(uid){
  const state=UI_PLAYER_PANELS;
  if(uid!==state.account||uid!==state.profileUid||uid!==uiPlayerPanelsAccount())return null;
  try{
    // Validate the raw value first: ST.n defaults absent data to 0 and accepts
    // partial strings. Neither is evidence of a real competitive rank.
    const raw=localStorage.getItem('wb-rank'),rank=uiPlayerPanelRank(raw);
    return rank!==null&&uiPlayerPanelRank(ST.n('rank'))===rank?rank:null;
  }catch(e){return null;}
}
