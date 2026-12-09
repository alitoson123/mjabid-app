import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const source=webSource('ui-deck-placement.js');
const start=source.indexOf(' function cornerDeckRect('),end=source.indexOf(' function place(',start);
assert.ok(start>=0&&end>start);
const c=vm.createContext({});vm.runInContext(source.slice(start,end),c);
const layout=(options={})=>c.cornerDeckRect({width:390,height:844,headerBottom:94,left:8,right:48,...options});
const plain=value=>JSON.parse(JSON.stringify(value));

test('the four-player stock stays below the score and outside the opposite player panel',()=>{
 const p=layout();assert.deepEqual(plain(p),{x:8,y:102,w:40,h:40*66/46,compact:true});
 assert.ok(p.x+p.w+4<=56-4);assert.ok(p.y>94);assert.ok(p.y+p.h+4<210);
});
test('the narrow four-player lane retains a usable face with reduced margins',()=>{
 const p=layout({width:320,height:568,left:4,right:27});assert.equal(p.w,23);assert.equal(p.x,4);assert.equal(p.y,102);assert.ok(p.x+p.w+4<=31);
});
test('local play uses its own header bottom with the same left margin and paper proportions',()=>{
 const p=layout({headerBottom:56});assert.equal(p.x,8);assert.equal(p.y,64);assert.equal(p.h/p.w,66/46);
});
test('hand, field, pile and bidding data cannot affect the deterministic corner',()=>{
 const expected=plain(layout());
 for(const handCount of [16,10,11,6,0,20])for(const phase of ['turn','waqf','settle']){
  assert.deepEqual(plain(layout({handCount,phase,field:[{x:8,y:102}],table:{x:10,y:600},piles:[{x:0,y:0}]})),expected);
 }
});
test('an unavailable corner never falls back to another screen edge',()=>{
 assert.equal(layout({right:7}),null);assert.equal(layout({height:120}),null);
});
test('content-height changes keep the existing match lock because its key uses the viewport',()=>{
 const identity='room|player|match',key='four|team|390|390|844',prior={identity,key,rect:layout()};
 for(const phase of ['turn','bid','outbid','settle','sparse','empty','redraw'])assert.equal(c.matchPlacement(prior,identity,key),prior,phase);
 assert.match(source,/const key=mode\+'\|'\+screen\.clientWidth\+'\|'\+innerWidth\+'\|'\+innerHeight/);
});
test('a different match, viewer, mode or actual viewport releases the old layout lock',()=>{
 const prior={identity:'room|player|match',key:'four|team|390|390|844',rect:layout()};
 for(const identity of ['room2|player|match','room|other|match','room|player|next'])assert.equal(c.matchPlacement(prior,identity,prior.key),null);
 for(const key of ['four|solo|390|390|844','four|team|320|320|568'])assert.equal(c.matchPlacement(prior,prior.identity,key),null);
 assert.equal(c.matchPlacement(undefined,prior.identity,prior.key),null);
});
test('local game object identity distinguishes a new table without reacting to phase changes',()=>{
 const identity={phase:'turn'},prior={identity,key:'local|390|390|844',rect:layout()};
 identity.phase='waqf';assert.equal(c.matchPlacement(prior,identity,prior.key),prior);
 assert.equal(c.matchPlacement(prior,{phase:'turn'},prior.key),null);
});
test('stock, travelling backs and opponent hands share the signature artwork',()=>{
 const css=webSource('ui-deck-placement.css');
 const rule=css.match(/([^{}]+)\{[^{}]*majlis-card-back-v460\.webp[^{}]*\}/);
 assert.ok(rule);
 for(const selector of ['.card.back','.oppHandFan .mb','.uiCardFlightLayer .card.back'])assert.ok(rule[1].includes(selector));
 assert.doesNotMatch(rule[1],/:not\(\.back\)/);
 assert.match(webSource('sw.js'),/ui-art\/majlis-card-back-v460[.]webp/);
});
