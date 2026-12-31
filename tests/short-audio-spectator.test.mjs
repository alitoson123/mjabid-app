import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {coreSource} from './helpers/source.mjs';

const source=coreSource();
const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
function between(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
function element(){const classes=new Set();return {hidden:false,disabled:false,textContent:'',value:'',style:{},dataset:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},setAttribute(){},removeAttribute(){},appendChild(){},remove(){}};}
function audioFixture(){
  let now=1000,blocked=false;const played=[],instances=[],nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
  class Audio {
    constructor(src){this.src=src;this.time=0;this.rewinds=0;this.pauses=0;instances.push(this);}
    set currentTime(value){this.time=value;this.rewinds++;}get currentTime(){return this.time;}
    play(){played.push(this.src);return Promise.resolve();}pause(){this.pauses++;}
    end(){this.onended?.();}
  }
  const context=vm.createContext({Map,Audio,Promise,Date:{now:()=>now},setTimeout:()=>1,clearTimeout(){},
    window:{MajabeedSessionChat:{maySendMajabeed:()=>true,dispatch:()=>({id:"test"}),confirm:()=>true,allows:()=>true}},VOICE_FILES:{salam:'salam.wav',janb:'janb.wav'},uiAudioBlocked:()=>blocked,
    ONL:{active:true,room:'room',you:'me',view:{seats:['me','other','third','bot']}},
    $:node,uiOnlineCanPlay:()=>true,appendChatHistory(){},myAvatar:()=>'',localStorage:{getItem:()=>''},oSend(){},SFX:{tick(){}},uiChatReportIdentity:()=>null});
  vm.runInContext("const _voiceCache={};const _voicePlayback=new Map(),_voiceEvents=new Map();\n"+
    between('function uiStopVoices(){','// عبارات الدردشة السريعة')+
    "\nconst QUICK_PHRASES=[{v:'salam',t:'hello'},{v:'janb',t:'behind'}];\n"+
    between('function sendQuickPhrase(','function toggleChatPanel(')+
    between('function oReceiveChat(','// نظام التفاعلات'),context);
  return {context,played,instances,set blocked(v){blocked=v;},advance(ms){now+=ms;},voice:(key,eventId)=>context.playVoice(key,{eventId}),receive:msg=>context.oReceiveChat({type:'chat',from:'other',phraseId:'salam',ts:now,...msg})};
}

test('local phrase plus prompt and delayed server echoes plays once without rewinding',()=>{
  const f=audioFixture();f.context.sendQuickPhrase({v:'salam',t:'hello'},'oChatBubble','oChatPanel');
  f.advance(200);f.receive({from:'me'});f.advance(4000);f.receive({from:'me'});
  assert.deepEqual(f.played,['salam.wav']);assert.equal(f.instances[0].rewinds,1);
});
test('duplicate network delivery is ignored and distinct same-phrase sends finish in order',()=>{
  const f=audioFixture();f.receive({ts:10});f.receive({ts:10});f.receive({ts:11});
  assert.equal(f.played.length,1);assert.equal(f.instances[0].rewinds,1);
  f.instances[0].end();assert.deepEqual(f.played,['salam.wav','salam.wav']);
  f.instances[0].end();assert.equal(f.played.length,2);
  f.receive({ts:11,from:'third'});assert.equal(f.played.length,3);
});
test('explicit event ids beat timestamps and missing ids never dedupe distinct sends by phrase',()=>{
  const f=audioFixture();f.receive({id:'one',ts:1});f.receive({id:'one',ts:2});f.receive({id:'two',ts:2});
  f.instances[0].end();assert.equal(f.played.length,2);f.instances[0].end();
  f.receive({ts:undefined});f.receive({ts:undefined});f.instances[0].end();assert.equal(f.played.length,4);
});
test('mute/background clear current and queued audio, and stale callbacks do not replay it',()=>{
  const f=audioFixture();f.voice('salam','one');f.voice('salam','two');const stale=f.instances[0].onended;
  f.context.uiStopVoices();f.blocked=true;f.voice('salam','muted');stale();assert.equal(f.played.length,1);
  f.blocked=false;f.voice('salam','muted');assert.equal(f.played.length,1);
  f.voice('salam','new');stale();assert.equal(f.played.length,2);assert.equal(f.instances[0].pauses,1);
});
test('queue is bounded, expired speech is discarded and no playback retry timer exists',()=>{
  const f=audioFixture();for(let i=0;i<20;i++)f.voice('salam','event-'+i);
  for(let i=0;i<20;i++)f.instances[0].end();assert.equal(f.played.length,9);
  f.voice('janb','fresh');f.voice('janb','old-queued');f.advance(8001);f.instances[1].end();assert.equal(f.played.length,10);
});
test('rejected media play does not retry or remain permanently busy',async()=>{
  const f=audioFixture();f.voice('salam','first');f.instances[0].end();f.instances[0].play=()=>Promise.reject(Error('blocked'));
  f.voice('salam','rejected');await flush();
  f.instances[0].play=()=>{f.played.push('restored');return Promise.resolve();};f.voice('salam','later');assert.equal(f.played.at(-1),'restored');
});

function spectatorFixture({amount=100,deferToken=false}={}){
  const nodes=new Map(),sent=[],toasts=[],timers=new Map();let serial=0,resumeToken;
  const node=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
  const location={pathname:'/index.html',search:'?room=room&spectate=1',hash:'#table'};
  const document={hidden:false,getElementById:id=>nodes.get(id)||null,querySelector:selector=>node(selector),addEventListener(){},
    createElement(){const e=element();Object.defineProperty(e,'innerHTML',{set(html){e.html=html;for(const m of html.matchAll(/id="([^"]+)"/g))node(m[1]);},get(){return e.html;}});e.remove=()=>nodes.delete(e.id);return e;},
    body:{appendChild:e=>nodes.set(e.id,e)}};
  for(const id of ['uiSpectatorJoin','specNotice','lobbyName','nameIn'])node(id);
  const ONL={active:true,room:'room',generation:7,spectateOnly:true,status:'playing',you:'me',pid:'me',transport:'ws',ws:{readyState:1},sessionToken:'token',seats:['p1','p2','p3','bot'],
    view:{isFriendlySession:true,isFriendly:true,phase:'turn',viewerStatus:'spectator',seats:['p1','p2','p3','bot'],humans:['p1','p2','p3']}};
  const context=vm.createContext({URLSearchParams,AbortController,Promise,document,location,ONL,FB:{user:{uid:'alice',getIdToken:async()=> 'id-token'}},MATCH:{on:false},
    UI_FRIENDLY_ENTRY:{serial:0,controller:null,approval:null,room:null,viewerReturn:null},
    window:{addEventListener(){}},history:{replaceState(_a,_b,url){const parsed=new URL(url,'https://example.test');location.search=parsed.search;location.hash=parsed.hash;}},
    setTimeout:(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),
    localStorage:{getItem:()=> 'me',setItem(){}},sessionStorage:{getItem:()=>null},myAvatar:()=>'',
    withIdToken:payload=>deferToken?new Promise(resolve=>{resumeToken=()=>resolve({...payload,idToken:'token'});}):Promise.resolve({...payload,idToken:'token'}),
    oSend:message=>sent.push(message),oToast:message=>toasts.push(message),toast2:message=>toasts.push(message),
    show(){},goHome(){throw Error('unexpected navigation');},enterOnline(){throw Error('unexpected remount');},uiRememberRoom(){},
    uiWaitForWallet:()=>false,uiFriendlyEconomy:policy=>policy,toH:x=>String(x),GAME_SRV:'test',
    UI_WALLET:{lastSnapshot:null},UI_HOME_WALLET:{items:[]},ST:{n:()=>0},uiHomeWalletValid:()=>true,uiHomeWalletAccount(){},uiHomeWalletSave(){},uiHomeWalletRender(){},
    fetch:async()=>({ok:true,json:async()=>({ok:true,exists:true,room:'room',status:'playing',entryAmount:amount,friendlyEconomy:{version:369,winGold:250},friendlyMatchId:'match-1',friendlyParticipationId:'visit-1'})}),
    $:selector=>node(selector.slice(1))});
  vm.runInContext(between('function uiFriendlyEntryCancel(','const ONL=')+
    between('function uiHomeWalletTrackLeave(){','function uiHomeWalletResume(')+
    between('function uiOnlineLeaveMessage(){','function leaveOnline(){')+
    between('function uiSpectatorAdmissionContext(){','function showSpectatorNotice('),context);
  context.showSpectatorNotice=()=>{throw Error('unexpected spectator modal');};
  const approval={room:'room',uid:'alice',version:369,matchId:'match-1',participationId:'visit-1',policy:{version:369}};
  return {context,ONL,sent,toasts,nodes,timers,location,approval,resumeToken:()=>resumeToken(),node,
    async quote(){await context.uiFriendlyEntryOpen('room',{fromSpectator:true});},
    render(){context.uiRenderSpectatorStatus(ONL.view,false);},
    sync(){context.uiSyncSpectatorJoin();this.render();}};
}

test('quoted spectator entry keeps the existing view, socket and route until an actual seat arrives',async()=>{
  const f=spectatorFixture(),view=f.ONL.view,ws=f.ONL.ws;await f.quote();f.node('uiFriendlyEntryPlay').onclick();await flush();
  assert.equal(f.sent.length,1,JSON.stringify({pending:f.ONL.spectatorJoin,toasts:f.toasts,entry:f.context.UI_FRIENDLY_ENTRY,route:f.location}));assert.equal(f.sent[0].spectate,false);assert.equal(f.sent[0].friendlyParticipationId,'visit-1');
  assert.equal(f.ONL.view,view);assert.equal(f.ONL.ws,ws);assert.equal(f.ONL.generation,7);assert.equal(f.ONL.spectateOnly,true);assert.match(f.location.search,/spectate=1/);
  assert.equal(f.context.uiJoinSpectatorSeat(),false);f.ONL.view.viewerStatus='waiting';f.sync();f.sync();
  assert.equal(f.node('uiSpectatorJoin').disabled,true);assert.equal(f.node('uiSpectatorJoin').hidden,false);
  assert.equal(f.sent.length,1);assert.equal(f.ONL.spectateOnly,true);
  f.ONL.view={...view,viewerStatus:'seated',seats:['p1','p2','p3','me'],humans:['p1','p2','p3','me']};f.sync();
  assert.equal(f.ONL.spectateOnly,false);assert.doesNotMatch(f.location.search,/spectate/);assert.equal(f.ONL.ws,ws);assert.equal(f.ONL.spectatorJoin,null);
});
test('a generic seated label without the actual human seat cannot promote a spectator',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);f.ONL.view.viewerStatus='seated';f.sync();
  assert.equal(f.ONL.spectateOnly,true);assert.equal(f.context.uiSpectatorJoinPending(),true);
});
test('full-seat race cancels waiting once, remains watching and only offers a new eligible vacancy',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);
  f.ONL.view={...f.ONL.view,seats:['p1','p2','p3','p4'],humans:['p1','p2','p3','p4']};f.sync();f.sync();
  assert.equal(f.sent.length,2);assert.equal(f.sent[1].spectate,true);assert.equal(f.toasts.length,1);assert.equal(f.ONL.spectateOnly,true);
  assert.equal(f.node('uiSpectatorJoin').hidden,true);assert.match(f.location.search,/spectate=1/);
  f.ONL.view.humans=['p1','p2','p3'];f.sync();assert.equal(f.node('uiSpectatorJoin').hidden,false);assert.equal(f.node('uiSpectatorJoin').disabled,false);
});
test('payment and bidding updates preserve one inline pending join without a waiting modal',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);
  f.ONL.paymentPending=true;f.ONL.view.viewerStatus='waiting';f.ONL.view.phase='waqf';f.sync();f.sync();
  assert.equal(f.context.uiSpectatorJoinPending(),true);assert.equal(f.sent.length,1);assert.equal(f.node('uiSpectatorJoin').disabled,true);
});
test('late token after leaving or account change cannot send a join for the old spectator',async()=>{
  for(const change of [f=>{f.ONL.generation++;},f=>{f.context.FB.user={uid:'bob'};}]){
    const f=spectatorFixture({deferToken:true}),request=f.context.uiRequestSpectatorSeat(f.approval);change(f);f.resumeToken();await request;assert.equal(f.sent.length,0);
  }
});
test('server error or timeout cancels a pending join once without reopening consent',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);
  const timeout=[...f.timers.values()].find(job=>job.ms===20000);timeout.fn();timeout.fn();
  assert.equal(f.sent.length,2);assert.equal(f.sent[1].spectate,true);assert.equal(f.toasts.length,1);assert.equal(f.nodes.has('uiFriendlyEntry'),false);
  assert.equal(f.ONL.spectateOnly,true);assert.equal(f.node('uiSpectatorJoin').disabled,false);
});
test('free choice displays server-authoritative free text and still uses consent and authentication',async()=>{
  const f=spectatorFixture({amount:0});await f.quote();
  assert.match(f.node('uiFriendlyEntryText').innerHTML,/الانضمام مجاني/);assert.equal(f.node('uiFriendlyEntryPlay').textContent,'الانضمام مجانًا');
  assert.equal(f.sent.length,0);f.node('uiFriendlyEntryPlay').onclick();await flush();assert.equal(f.sent[0].idToken,'token');assert.equal(f.sent[0].friendlyEconomyVersion,369);
});
test('choosing to keep watching closes consent without navigation or a join request',async()=>{
  const f=spectatorFixture();await f.quote();f.node('uiFriendlyEntryWatch').onclick();
  assert.equal(f.sent.length,0);assert.equal(f.ONL.spectateOnly,true);assert.equal(f.nodes.has('uiFriendlyEntry'),false);
});
test('leaving during sent admission preserves wallet reconciliation without treating passive viewers as payers',async()=>{
  const f=spectatorFixture();assert.equal(f.context.uiHomeWalletTrackLeave(),false);
  await f.context.uiRequestSpectatorSeat(f.approval);assert.equal(f.ONL.spectateOnly,true);
  assert.equal(f.context.uiHomeWalletTrackLeave(),true);const item=f.context.UI_HOME_WALLET.items[0];
  assert.equal(item.matchId,'match-1');assert.equal(item.participationId,'visit-1');assert.equal(item.kind,'friendly');
});
test('timeout then leave keeps the sent admission identity for refund reconciliation',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);
  [...f.timers.values()].find(job=>job.ms===20000).fn();assert.equal(f.ONL.spectatorJoin,null);
  assert.equal(f.context.uiHomeWalletTrackLeave(),true);
  const message=f.context.uiOnlineLeaveMessage(),item=f.context.UI_HOME_WALLET.items[0];
  assert.equal(message.friendlyParticipationId,'visit-1');assert.equal(message.friendlyMatchId,'match-1');
  assert.equal(item.participationId,'visit-1');assert.equal(item.matchId,'match-1');
});
test('stale pre-join spectator snapshot cannot erase identity before timeout and leave',async()=>{
  const f=spectatorFixture();await f.context.uiRequestSpectatorSeat(f.approval);
  f.context.uiFriendlyStateContext({friendlyParticipationId:null,friendlyMatchId:'older-round',view:{viewerStatus:'spectator'}});
  f.context.uiFinishSpectatorJoin('error');f.context.uiFriendlyStateContext({friendlyParticipationId:null});
  assert.equal(f.ONL.friendlyParticipationId,'visit-1');assert.equal(f.ONL.friendlyMatchId,'match-1');
  assert.equal(f.context.uiHomeWalletTrackLeave(),true);assert.equal(f.context.uiOnlineLeaveMessage().friendlyParticipationId,'visit-1');
  f.context.uiFriendlyStateContext({friendlyParticipationId:'visit-1',friendlyMatchId:'match-2'});
  assert.equal(f.context.uiOnlineLeaveMessage().friendlyMatchId,'match-2');
});
