import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const source=webSource('ui-friend-presence.js');
const start=Date.UTC(2026,11,7,12);
function fixture(){
 let time=start,fail=false,nextHold=null;const writes=[],events=new Map(),windowEvents=new Map();
 const user={uid:'friend-presence-test'},document={hidden:false,readyState:'loading',getElementById:()=>null,addEventListener:(type,fn)=>events.set(type,fn)};
 const db={collection:name=>({doc:uid=>({update:async payload=>{if(fail)throw Error('offline');const hold=nextHold;nextHold=null;if(hold)await hold;writes.push({name,uid,payload:JSON.parse(JSON.stringify(payload))});}})})};
 const context={console,document,Date:class extends Date{static now(){return time;}},FB:{ready:true,user,auth:{currentUser:user},db},ONL:{active:false,hbIv:null},window:{addEventListener:(type,fn)=>windowEvents.set(type,fn)}};
 vm.runInNewContext(source,context);const api=context.window.MajabeedFriendPresence;
 return {context,api,writes,events,windowEvents,advance:ms=>time+=ms,fail:value=>fail=value,holdNext:()=>{let release;nextHold=new Promise(resolve=>release=resolve);return release;}};
}
const plain=value=>JSON.parse(JSON.stringify(value));
const modern=(state,game='majabeed',at=start)=>({activeSince:at,activeGame:game,friendActivity:{v:1,state,game,at}});
test('new clients distinguish home, playing, watching, lobby and idle',()=>{
 const {api}=fixture();
 for(const [state,label] of [['home','في الرئيسية'],['playing','يلعب'],['watching','يشاهد مباراة'],['lobby','في اللوبي'],['idle','خامل']])assert.equal(api.classify(modern(state)).label,label);
});
test('stale activity is idle; old clients use neutral labels instead of claiming they play',()=>{
 const {api}=fixture();
 assert.equal(api.classify(modern('playing','majabeed',start-180001)).key,'idle');
 assert.equal(api.classify({activeRoom:'friend-room',activeSince:start}).label,'داخل طاولة');
 assert.equal(api.classify({activeSince:start}).label,'متصل');
 assert.equal(api.classify(null).key,'unknown');
});
test('a newer legacy heartbeat or another game invalidates stale modern metadata',()=>{
 const {api}=fixture();
 assert.equal(api.classify({...modern('watching','majabeed',start-15000),activeSince:start,activeRoom:'r'}).key,'table');
 assert.equal(api.classify({...modern('playing'),activeGame:'baloot'}).key,'online');
 assert.equal(api.classify({...modern('playing'),friendActivity:{v:2,state:'playing',game:'majabeed',at:start}}).key,'online');
});
test('playing and watching require an authoritative room state, never activeRoom alone',()=>{
 const {api}=fixture();
 assert.equal(api.derive({onl:{active:true,room:'r'}}).state,'online');
 assert.equal(api.derive({onl:{active:true,room:'r',status:'playing'}}).state,'online');
 const onl={active:true,room:'r',status:'playing',you:'a',view:{seats:['a','b']}};
 assert.equal(api.derive({onl}).state,'playing');
 assert.equal(api.derive({onl:{...onl,spectateOnly:true}}).state,'watching');
 assert.equal(api.derive({onl:{...onl,view:{seats:['b'],viewerStatus:'spectator'}}}).state,'watching');
 assert.equal(api.derive({onl:{...onl,status:'lobby',lobby:{}}}).state,'lobby');
 assert.equal(api.derive({hidden:true,onl}).state,'idle');
});
test('Sakka seat and spectator states come from the received game; end is lobby',()=>{
 const {api}=fixture(),baloot={selected:'baloot',room:{},state:{room:'AB123456',me:0,game:{phase:'play'}}};
 assert.equal(api.derive({baloot}).state,'playing');
 assert.equal(api.derive({baloot:{...baloot,state:{...baloot.state,me:-1}}}).state,'watching');
 assert.equal(api.derive({baloot:{...baloot,state:{...baloot.state,game:{phase:'matchEnd'}}}}).state,'lobby');
 assert.equal(api.derive({baloot:{...baloot,room:null}}).state,'home');
});
test('identical renders are deduplicated and an existing heartbeat refreshes the same update',async()=>{
 const f=fixture();await f.api.sync();assert.equal(f.writes.length,1);
 for(let i=0;i<20;i++)await f.api.sync();assert.equal(f.writes.length,1);
 f.advance(59000);await f.api.sync({refresh:true});assert.equal(f.writes.length,1);
 f.advance(1000);await f.api.sync({refresh:true});assert.equal(f.writes.length,2);
 assert.deepEqual(Object.keys(f.writes[1].payload).sort(),['activeGame','activeRoom','activeSince','friendActivity']);
 assert.equal(f.writes[1].payload.friendActivity.at,f.writes[1].payload.activeSince);
 assert.doesNotMatch(source,/\bsetInterval\s*\(/);
});
test('touching cards does not create an additional heartbeat write',async()=>{
 const f=fixture();await f.api.sync();f.context.ONL.hbIv=123;f.advance(120000);
 for(let i=0;i<25;i++)f.events.get('pointerdown')();
 await Promise.resolve();await Promise.resolve();assert.equal(f.writes.length,1);
});
test('background transition publishes idle once and does not keep refreshing',async()=>{
 const f=fixture();await f.api.sync();f.context.document.hidden=true;await f.api.sync();assert.equal(f.writes.at(-1).payload.friendActivity.state,'idle');
 f.advance(60000);await f.api.sync({refresh:true});assert.equal(f.writes.length,2);
 f.context.document.hidden=false;await f.api.sync({refresh:true});assert.equal(f.writes.at(-1).payload.friendActivity.state,'home');
});
test('a queued presence write cannot cross an account change or create a partial profile',async()=>{
 const f=fixture(),pending=f.api.sync();f.context.FB.user={uid:'another-account'};f.context.FB.auth.currentUser=f.context.FB.user;f.api.reset();await pending;
 assert.equal(f.writes.length,0);await f.api.sync();assert.equal(f.writes[0].uid,'another-account');
 assert.match(source,/\.update\(payload\)/);assert.doesNotMatch(source,/\.set\(payload/);
});
test('write failures do not block the app and a later event can retry',async()=>{
 const f=fixture();f.fail(true);assert.equal(await f.api.sync(),false);assert.equal(f.writes.length,0);
 f.fail(false);assert.equal(await f.api.sync(),true);assert.equal(f.writes.length,1);
});
test('badges escape text and invitation keeps the existing room',()=>{
 const {api}=fixture();assert.match(api.badge({key:'online',label:'<unsafe>'}),/&lt;unsafe&gt;/);
 assert.match(source,/WBMsg\.sendInvite\(f\.uid,room,'invite'\)/);
 assert.doesNotMatch(source,/fbSendInvite\(/);
 assert.deepEqual(plain(api.derive({route:'profile'})),{state:'online',game:'majabeed',room:null});
});
test('cached activity is aged again when rendered instead of keeping a stale playing label',()=>{
 const f=fixture(),activity=f.api.classify(modern('playing'));
 assert.match(f.api.badge(activity),/data-activity="playing"/);
 f.advance(180001);assert.match(f.api.badge(activity),/data-activity="idle"/);
 assert.match(f.api.badge(activity),/خامل/);assert.equal(f.writes.length,0);
});
test('an old participant or spectator room cannot be published under a switched account',async()=>{
 for(const spectateOnly of [false,true]){
  const f=fixture();Object.assign(f.context.ONL,{active:true,room:'old-room',generation:7,status:'playing',you:'a',spectateOnly,view:{seats:['a','b']}});
  f.api.bindMajabeed(f.context.FB.user.uid,'old-room',7);await f.api.acceptMajabeed();
  assert.equal(f.writes.at(-1).payload.friendActivity.state,spectateOnly?'watching':'playing');
  const newUser={uid:'new-account'};f.context.FB.user=newUser;f.context.FB.auth.currentUser=newUser;f.api.reset();await f.api.sync();
  assert.equal(f.writes.at(-1).uid,newUser.uid);assert.equal(f.writes.at(-1).payload.activeRoom,null);
  assert.equal(f.writes.at(-1).payload.friendActivity.state,'home');
  assert.equal(await f.api.acceptMajabeed(),false);
 }
});
test('Sakka requires the connection owner to match the current account',async()=>{
 const f=fixture();f.context.window.MajabeedBaloot={state:{selected:'baloot',room:{uid:'old-account'},state:{room:'AB123456',me:-1,game:{phase:'play'}}}};
 await f.api.sync();assert.equal(f.writes.at(-1).payload.friendActivity.state,'home');
 f.context.window.MajabeedBaloot.state.room.uid=f.context.FB.user.uid;await f.api.sync();assert.equal(f.writes.at(-1).payload.friendActivity.state,'watching');
});
test('home wins after a playing write was already sent and is still pending',async()=>{
 const f=fixture();await f.api.sync();const release=f.holdNext();
 Object.assign(f.context.ONL,{active:true,room:'r',generation:2,status:'playing',you:'a',view:{seats:['a','b']}});
 f.api.bindMajabeed(f.context.FB.user.uid,'r',2);const playing=f.api.acceptMajabeed();
 await Promise.resolve();await Promise.resolve();
 f.context.ONL.active=false;const home=f.api.sync();release();await Promise.all([playing,home]);
 assert.equal(f.writes.at(-1).payload.friendActivity.state,'home');assert.equal(f.writes.at(-1).payload.activeRoom,null);
 assert.deepEqual(f.writes.map(w=>w.payload.friendActivity.state),['home','playing','home']);
});
test('visible home wins after a background idle write is pending',async()=>{
 const f=fixture();await f.api.sync();const release=f.holdNext();f.context.document.hidden=true;const idle=f.api.sync();await Promise.resolve();await Promise.resolve();
 f.context.document.hidden=false;const home=f.api.sync();release();await Promise.all([idle,home]);
 assert.deepEqual(f.writes.map(w=>w.payload.friendActivity.state),['home','idle','home']);
});
