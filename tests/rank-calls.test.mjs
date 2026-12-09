import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {coreSource,webRoot,webSource} from './helpers/source.mjs';

const core=coreSource();
function section(start,end){
  const a=core.indexOf(start),b=core.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,start);
  return core.slice(a,b);
}
const pick=vm.runInNewContext('('+section('function uiNewCaptureCard(','function oHandle(')+')');
const card=(id,rank,by='a')=>({id,rank,by});
const state=(field=[],waqf=null,lastSettle=null)=>({field,waqf,lastSettle,seats:['a','b']});
const old=card(1,11),played=card(2,11,'b'),response=card(3,11),cards=[old,played];
const open=state([],{contested:cards,grabs:0});

test('only the opening capture is announced for both field and pile captures',()=>{
  for(const before of [state([old]),{...state(),piles:{a:{top:old}}}]){
    assert.equal(pick(before,open),played);
    assert.equal(pick(open,open),null);
    assert.equal(pick(open,state([],null,{cards,grabs:0,seq:1})),null);
    assert.equal(pick(before,state([],null,{cards,grabs:0,seq:1})),played);
  }
  assert.equal(pick(null,open),null);
  assert.equal(pick({...state(),now:5},{...open,now:4}),null);
  assert.equal(pick(state(),state([played])),null);
  assert.equal(pick(state(),state([{id:4,rank:7}])),null);
});

test('bids, missed bid snapshots, atomic final bids and repeated settlements stay silent',()=>{
  const bid=state([],{contested:[...cards,response],grabs:1});
  const settle=state([],null,{cards:[...cards,response],seq:1,grabs:1});
  for(const before of [state(),open,bid]){
    assert.equal(pick(before,bid),null);
    assert.equal(pick(before,settle),null);
  }
  assert.equal(pick(settle,settle),null);
  assert.equal(pick(open,state([],{contested:[...cards,response]})),null);
  assert.doesNotMatch(webSource('ui-majabeed-finale.js'),/playRankCall/);
  assert.doesNotMatch(core,/_prevFieldCount/);
});

test('all ordinary ranks remain available offline, with versioned Studio audio and independent Joker',()=>{
  const c=vm.createContext({window:{}});
  vm.runInContext(section('class SoundManager {','const _voiceCache='),c);
  const manager=c.window.GameSoundManager,calls=[];
  manager._playSound=(key,options)=>calls.push([key,options.channel]);
  for(let rank=2;rank<=14;rank++){
    manager.playRankCall(rank);
    assert.deepEqual(calls.at(-1),['rank'+rank,'rank']);
    const url=manager.sounds['rank'+rank];
    assert.equal(url,'sfx/rank-calls/'+rank+'.mp3?v=471');
    assert.ok(webSource('sw.js').includes(JSON.stringify(url)));
    assert.ok(fs.statSync(path.join(webRoot,url.split('?')[0])).size>1000);
  }
  for(const rank of [99,0,null,15])manager.playRankCall(rank);
  assert.equal(calls.length,13);
  assert.equal(manager.sounds.rank99,undefined);
  assert.equal(manager.sounds.joker,'sfx/joker.wav');
});

test('local accepted actions announce captures once, preserve Joker and ordinary bid effects, and discard silently',async()=>{
  const voices=[],rankCalls=[],effects=[];
  const G={players:[{hand:[played]}],field:[]};
  const c=vm.createContext({G,GameSoundManager:{playRankCall:r=>rankCalls.push(r),playActionSound:()=>effects.push(1)},
    JOKER:99,playVoice:v=>voices.push(v),st:{},stopTurnTimer(){},afterMove(){}});
  vm.runInContext(section('function doThrow(','function passTurn('),c);
  c.doThrow(0,played);
  assert.equal(G.field.at(-1).rank,11);
  assert.deepEqual([effects,voices,rankCalls],[[],[],[]]);
  vm.runInContext(section('async function doEat(','  let taken=[]')+'}',c);
  vm.runInContext(section('function placeBid(qi,card)','      card.by=qi;')+'}',c);
  for(const rank of [11,12,13,99]){
    const c1=card(rank,rank);
    G.players[0].hand=[c1];await c.doEat(0,c1,rank,null);
    G.players[0].hand=[c1];c.st.holder=0;c.placeBid(0,c1);
  }
  assert.deepEqual(rankCalls,[11,12,13]);
  assert.equal(voices.filter(v=>v==='joker').length,2);
  assert.equal(effects.length,8);
  assert.doesNotMatch(section('function passTurn(','function scheduleTurn('),/playRankCall/);
});
