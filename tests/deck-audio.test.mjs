import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {coreSource,webSource,webRoot} from './helpers/source.mjs';
const core=coreSource(),motion=webSource('ui-card-motion.js');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function fixture(){
 let now=1000,blocked=false,serial=0;const sources=[],timers=new Map();
 const timeout=(fn,ms)=>{const id=++serial;timers.set(id,{fn,at:now+ms});return id;};
 const tick=ms=>{const target=now+ms;while(true){const next=[...timers].filter(([,v])=>v.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=Math.max(now,next[1].at);timers.delete(next[0]);next[1].fn();}now=Math.max(now,target);};
 const audio={state:'running',get currentTime(){return 10+(now-1000)/1000;},destination:{},createBufferSource(){const s={playbackRate:{value:1},connect(){},disconnect(){s.disconnected=true;},start(at){s.at=at;s.wallAt=now;},stop(){s.stopped=true;}};sources.push(s);return s;}};
 const root={isConnected:true,closest:()=>null,getClientRects:()=>[{}]};
 const c=vm.createContext({window:{},document:{hidden:false,getElementById:()=>root},UI_AUDIO:{gestured:true,generation:0},uiAudioBlocked:()=>blocked,uiResumeAudioContext:async()=>true,Date:{now:()=>now},setInterval,clearInterval,setTimeout:timeout,clearTimeout:id=>timers.delete(id),key:c=>String(c.id),
  visible:el=>!!(el&&el.isConnected),ONL:{active:true,status:'playing',room:'r',generation:1,ws:{},sessionMatch:'r|1'},FB:{user:{uid:'a'}}});
 vm.runInContext(cut(core,'class SoundManager {','const _voiceCache=')+'\n'+cut(motion,'  const connection=','  function rememberDeal(')+'\n'+cut(motion,'  function clearDrawFaceCovers(','  function drawFlipPose(')+'\n'+cut(motion,'  function cancelDeckAudio(','  function around('),c);
 const manager=c.window.GameSoundManager;manager.ctx=audio;
 manager.buffers=Object.fromEntries(['deckSingle','deckRefill','deckDeal','joker','drop1','drop2','arrive'].map(key=>[key,{key,duration:key==='arrive'?.345:key==='drop1'?.135:key==='drop2'?.18:.1113}]));
 const ctx={flights:new Map()},model={id:'online',root:'onl',identity:'r|1'};
 const plan=n=>Array.from({length:n},()=>({back:true}));
 return {c,ctx,model,manager,sources,root,plan,timers,tick,advance:n=>now+=n,block:value=>blocked=value,
  play:async(n=1,initial=false)=>{c.presentDeckAudio(ctx,model,plan(n),initial);await flush();}};
}

test('selected fast masters retain their exact approved PCM bytes and no clipping',async()=>{
 const hashes={single:'681e63e27c78372a6083f490ffb5fae0035ab955fb1862e6a60afcb1668f42cc',refill:'14db412bb1458ea03213cae18735f97cbe555b76aca5c2c8b2c17802be8cfcc8',deal:'d90786b0dc14936edd970be80bc5842a9f9b4b67e9f88b32aa7a630586e91c77'};
 for(const [kind,hash] of Object.entries(hashes)){
  const data=fs.readFileSync(path.join(webRoot,`sfx/deck-fast-${kind}-v447.wav`));
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'),hash);
  assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.readUInt32LE(24),48000);assert.equal(data.readUInt16LE(34),16);
  let peak=0;for(let i=44;i<data.length;i+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(i)));
  assert.ok(peak>0&&peak<32767);assert.equal(data.readInt16LE(44),0);assert.equal(data.readInt16LE(data.length-2),0);
 }
});
test('deal and single use exact masters; two/three card refills play individual singles 110ms apart',async()=>{
 for(const count of [1,2,3,4]){
  const f=fixture();await f.play(count);assert.equal(f.sources.length,count<=3?count:1);
  assert.ok(f.sources.every(s=>s.buffer.key===(count>3?'deckRefill':'deckSingle')&&s.playbackRate.value===1));
  if(count>1&&count<=3)f.sources.forEach((s,i)=>assert.ok(Math.abs(s.at-(10+i*.110))<1e-8));
 }
 const f=fixture();await f.play(10,true);assert.equal(f.sources.length,1);assert.equal(f.sources[0].buffer.key,'deckDeal');
});
test('mute, missing trusted gesture, hidden root and background never enqueue deck audio',async()=>{
 for(const change of [f=>f.block(true),f=>f.c.UI_AUDIO.gestured=false,f=>f.c.document.hidden=true,f=>f.root.isConnected=false]){
  const f=fixture();change(f);await f.play(3);assert.equal(f.sources.length,0);assert.equal(Object.keys(f.manager._loading).length,0);
 }
});
test('a delayed deck decode expires after 200ms or stops when its table/account/round changes',async()=>{
 const changes=[f=>f.advance(201),f=>f.c.ONL.room='other',f=>f.c.ONL.generation++,f=>f.c.ONL.ws={},f=>f.c.FB.user={uid:'b'},f=>f.c.ONL.sessionMatch='r|2',f=>f.c.ONL.active=false,f=>f.c.document.hidden=true,f=>f.c.cancelDeckAudio(f.ctx)];
 for(const change of changes){
  const f=fixture();delete f.manager.buffers.deckSingle;let resolve;f.manager._load=()=>new Promise(r=>resolve=r);
  await f.play(3);change(f);f.manager.buffers.deckSingle={key:'deckSingle'};resolve({});await flush();assert.equal(f.sources.length,0);
 }
});
test('empty new-identity plan cancels prior scheduled sound, including delayed second and third sources',async()=>{
 const f=fixture();await f.play(3);const joker=f.manager._playSound('joker');
 f.c.presentDeckAudio(f.ctx,{...f.model,identity:'new'},[],false);
 assert.equal(f.ctx.deckAudio,null);assert.ok(f.sources.slice(0,3).every(s=>s.stopped&&s.disconnected));assert.ok(!joker.stopped);
});
test('clear invalidates pending deck load and stops all scheduled sources without touching Joker',async()=>{
 const f=fixture();vm.runInContext(cut(motion,'  function clear(ctx)','  function online()'),f.c);
 await f.play(3);const joker=f.manager._playSound('joker');f.c.clear(f.ctx);
 assert.ok(f.sources.slice(0,3).every(s=>s.stopped));assert.ok(!joker.stopped);
 delete f.manager.buffers.deckSingle;let resolve;f.manager._load=()=>new Promise(r=>resolve=r);await f.play();f.c.clear(f.ctx);
 f.manager.buffers.deckSingle={};resolve({});await flush();assert.equal(f.sources.length,4);
});
test('pending deck and Joker/action decode channels do not supersede one another',async()=>{
 const f=fixture(),resolvers={};delete f.manager.buffers.deckSingle;delete f.manager.buffers.joker;
 f.manager._load=key=>new Promise(r=>resolvers[key]=r);await f.play(2);f.manager._playSound('joker');f.manager.playActionSound();
 f.manager.buffers.deckSingle={key:'deckSingle'};f.manager.buffers.joker={key:'joker'};resolvers.deckSingle({});resolvers.joker({});await flush();
 assert.deepEqual(f.sources.map(s=>s.buffer.key).sort(),['deckSingle','deckSingle','drop1','joker']);
 f.manager.stopAll();assert.ok(f.sources.every(s=>s.stopped));
});
test('local identity changes invalidate old pending deck decode',async()=>{
 const f=fixture();f.model.id='local';f.c.G=f.model.identity={};delete f.manager.buffers.deckSingle;let resolve;
 f.manager._load=()=>new Promise(r=>resolve=r);await f.play();f.c.G={};f.manager.buffers.deckSingle={};resolve({});await flush();assert.equal(f.sources.length,0);
});
test('reduced motion still sounds the real event once, with silence on redraw and restored full hand',async()=>{
 const f=fixture(),ctx=f.ctx,flags={online:false};let current={...f.model,owner:'p0',seats:['p0','p1','p2','p3'],hand:[{id:1,rank:7}],handCounts:{p0:1,p1:1,p2:1,p3:1},deckCount:100,field:[],waqf:null};
 Object.assign(f.c,{key:c=>String(c.id),context:()=>ctx,geometry:()=>({stack:new Map()}),dealOnRender:flags,reduced:{matches:true},Element:{prototype:{}},at:()=>null});
 vm.runInContext(cut(motion,'  function initialDealView(','  function settleDeckTargets(')+'\n'+cut(motion,'  function clear(ctx)','  function online()')+'\n'+cut(motion,'  function around(','  // Render pipeline hook:'),f.c);
 const render=async()=>{f.c.ONL.view={myHand:current.hand,handCounts:current.handCounts};f.c.around('online',()=>current,()=>{},null,[]);await flush();};
 await render();assert.equal(f.sources.length,0);
 current={...current,deckCount:99,hand:[...current.hand,{id:2,rank:5}],handCounts:{...current.handCounts,p0:2}};
 await render();assert.equal(f.sources.length,1);await render();assert.equal(f.sources.length,1);
 f.c.clear(ctx);await render();assert.equal(f.sources.length,1);
 flags.online=true;await render();assert.equal(f.sources.at(-1).buffer.key,'deckDeal');assert.equal(f.sources.length,2);
 await render();assert.equal(f.sources.length,2);
});
test('capture and draw in either call order play sequentially, without cutting Joker',async()=>{
 for(const capture of ['arrive','action'])for(const captureFirst of [true,false]){
  const f=fixture(),cue=()=>capture==='arrive'?f.manager.playCardArrive():f.manager.playActionSound({capture:true});
  const joker=f.manager._playSound('joker');
  if(captureFirst)cue();f.c.presentDeckAudio(f.ctx,f.model,f.plan(3),false);if(!captureFirst)cue();
  await flush();assert.equal(f.sources.length,2);assert.equal(f.timers.size,1);assert.ok(!joker.stopped);
  const action=f.sources.find(source=>source!==joker),until=f.manager.captureSoundDelay();
  f.tick(until-1);assert.equal(f.sources.length,2);f.tick(1);
  const cards=f.sources.filter(source=>source.buffer.key==='deckSingle');assert.equal(cards.length,3);
  assert.ok(cards[0].wallAt>=action.wallAt+action.buffer.duration*1000/action.playbackRate.value);
  assert.ok(!joker.stopped);assert.ok(!action.stopped);
 }
});
test('ordinary draw has no intentional wait and capture sequencing does not consume decode freshness',async()=>{
 const plain=fixture();await plain.play();assert.equal(plain.sources[0].wallAt,1000);assert.equal(plain.timers.size,0);
 const fresh=fixture();fresh.manager.playCardArrive();await fresh.play();fresh.tick(369);
 assert.equal(fresh.sources.length,2);assert.equal(fresh.sources[1].buffer.key,'deckSingle');
 const late=fixture();late.manager.playCardArrive();delete late.manager.buffers.deckSingle;
 let resolve;late.manager._load=()=>new Promise(r=>resolve=r);await late.play();late.tick(369);
 late.advance(201);late.manager.buffers.deckSingle={key:'deckSingle'};resolve({});await flush();assert.equal(late.sources.length,1);
});
test('a capture buffer arriving during the short reservation extends the wait to its actual end',async()=>{
 const f=fixture();delete f.manager.buffers.arrive;let resolve;
 f.manager._load=()=>new Promise(r=>resolve=r);f.manager.playCardArrive();await f.play();
 f.tick(100);f.manager.buffers.arrive={key:'arrive',duration:.345};resolve({});await flush();
 assert.equal(f.sources.length,1);f.tick(124);assert.equal(f.sources.length,1);
 f.tick(244);assert.equal(f.sources.length,1);f.tick(1);assert.equal(f.sources.length,2);
 assert.ok(f.sources[1].wallAt>=f.sources[0].wallAt+345);
});
test('delayed capture refill is discarded on reset, background, account, connection, mute epoch or stale timer',async()=>{
 const changes=[f=>f.c.cancelDeckAudio(f.ctx),f=>f.c.document.hidden=true,f=>f.c.ONL.generation++,f=>f.c.FB.user={uid:'other'},f=>f.manager.stopAll(),f=>f.c.UI_AUDIO.generation++,f=>f.advance(900)];
 for(const change of changes){
  const f=fixture();f.manager.playCardArrive();await f.play(3);assert.equal(f.sources.length,1);change(f);f.tick(500);await flush();assert.equal(f.sources.length,1);assert.equal(f.timers.size,0);
 }
});
test('playing the newly drawn owner card or changing observer hand count cancels the queued sound',async()=>{
 for(const owner of [true,false]){
  const f=fixture();f.model.owner=owner?'p0':null;f.model.handCounts={p1:4};f.c.ONL.view={myHand:[{id:42}],handCounts:{p1:4}};
  const plan=owner?[{area:'hand',card:{id:42}}]:[{back:true,pid:'p1'}];
  f.manager.playCardArrive();f.c.presentDeckAudio(f.ctx,f.model,plan,false);await flush();
  if(owner)f.c.ONL.view.myHand=[];else f.c.ONL.view.handCounts.p1--;
  f.tick(400);assert.equal(f.sources.length,1);
 }
});
test('local settlement reserves its arrival sound before rendering the refill',()=>{
 const calls=[],c=vm.createContext({G:{players:[{pile:[],name:'me'}]},st:{holder:0,contested:[],endgame:false},JOKER:99,
  refill:()=>calls.push('refill'),show(){},render:()=>calls.push('render'),GameSoundManager:{playCardArrive:()=>calls.push('arrive')},toast(){},toH(){},resolve(){}});
 vm.runInContext(cut(core,'    function finish(){','    function settle(){'),c);c.finish();
 assert.deepEqual(calls,['refill','arrive','render']);
});
test('legacy local draw/refill and online log sounds remain fallback only',async()=>{
 for(const owned of [false,true]){
  const calls=[],c=vm.createContext({window:{UICardFlow:owned?{ownsDeckAudio:true}:undefined},SFX:{draw:n=>calls.push(n)},G:{deck:[1,2,3,4],players:[{hand:[]}]},HAND:3,
   $:()=>({classList:{remove(){},add(){}},offsetWidth:0}),ONL:{lastLog:''},oToastFromLog(){},GameSoundManager:{playActionSound(){}},showEatFx(){}});
  vm.runInContext(cut(core,'function drawFromDeck(','function refillAll(')+'\n'+cut(core,'function oSfxFromLog(','const CardDrag='),c);
  c.drawFromDeck(0);c.refill(0);c.oSfxFromLog('سحب 3 أوراق');assert.deepEqual(calls,owned?[]:[1,2,3]);
  c.oSfxFromLog('انقلبت ورقة');assert.equal(calls.at(-1),1);
 }
});
