import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

import {webSource} from './helpers/source.mjs';
const source=webSource('ui-entry-ads.js');
const key=uid=>'mj-entry-ads-v398:'+uid;
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function fixture(overrides={}){
 const values=new Map(),state={uid:'alice',native:true,member:false,checks:0,ads:0,changes:0,adResult:true};
 const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const context=vm.createContext({window:{}});vm.runInContext(source,context);
 const options={getUser:()=>state.uid,isNative:()=>state.native,isExempt:async()=>{state.checks++;return state.member;},exempt:()=>state.member,showAd:async()=>{state.ads++;return state.adResult;},storage:()=>store,onChange:()=>{state.changes++;},...overrides};
 const create=extra=>context.window.MajabeedEntryAds.create({...options,...extra});
 return {state,values,store,create,gate:create()};
}

test('all entry choices share two free uses then an ad and two renewed uses',async()=>{
 const {gate,state,values}=fixture(),destinations=[];
 assert.equal(gate.snapshot().remaining,2);
 assert.equal(await gate.run(()=>destinations.push('competitive')),true);
 assert.equal(gate.snapshot().remaining,1);
 assert.equal(await gate.run(()=>destinations.push('sessions')),true);
 assert.equal(gate.snapshot().remaining,0);assert.equal(gate.snapshot().due,true);assert.equal(state.ads,0);
 assert.equal(await gate.run(()=>destinations.push('gather')),true);
 assert.equal(state.ads,1);assert.equal(gate.snapshot().remaining,2);assert.equal(gate.snapshot().due,false);
 await gate.run(()=>destinations.push('sakka'));await gate.run(()=>destinations.push('sakka-sessions'));
 assert.equal(state.ads,1);assert.equal(gate.snapshot().remaining,0);assert.equal(values.get(key('alice')),'0');
 assert.deepEqual(destinations,['competitive','sessions','gather','sakka','sakka-sessions']);
});

test('remaining allowance persists across a new controller and is independent per account',async()=>{
 const f=fixture();await f.gate.run(()=>true);assert.equal(f.create().snapshot().remaining,1);
 f.state.uid='bob';assert.equal(f.gate.snapshot().remaining,2);await f.gate.run(()=>true);
 f.state.uid='alice';assert.equal(f.gate.snapshot().remaining,1);await f.gate.run(()=>true);
 f.state.uid='bob';assert.equal(f.gate.snapshot().remaining,1);assert.equal(f.values.get(key('alice')),'0');
});

test('invalid stored values start at two and old per-destination counters are ignored',()=>{
 for(const invalid of ['-1','3','NaN','1.5','true','01','',null]){
  const f=fixture();f.values.set(key('alice'),invalid);f.values.set('mj-baloot-ad-v397:alice:quick','1');
  assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.gate.snapshot().due,false);
 }
});

test('no account cannot enter or consume the shared allowance',async()=>{
 const f=fixture();f.state.uid=null;let opened=0;
 assert.equal(await f.gate.run(()=>opened++),false);assert.equal(opened,0);assert.equal(f.state.checks,0);assert.equal(f.values.size,0);assert.equal(f.gate.snapshot().due,false);
});

test('opening or cancelling a choice without entering does not consume',async()=>{
 const f=fixture();assert.equal(await f.gate.run(()=>false),false);assert.equal(f.gate.snapshot().remaining,2);
 assert.equal(await f.gate.run(()=>{throw Error('destination rejected');}).catch(e=>e.message),'destination rejected');
 assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.gate.busy,false);
});

test('undefined return is an accepted entry while false explicitly rejects it',async()=>{
 const f=fixture();assert.equal(await f.gate.run(()=>{}),true);assert.equal(f.gate.snapshot().remaining,1);
 assert.equal(await f.gate.run(()=>false),false);assert.equal(f.gate.snapshot().remaining,1);
});

test('rapid taps through different destinations cannot consume or open twice',async()=>{
 const pending=deferred(),f=fixture({isExempt:()=>pending.promise});let opened=0;
 const first=f.gate.run(()=>opened++);assert.equal(f.gate.busy,true);assert.equal(f.gate.snapshot().busy,true);
 assert.equal(await f.gate.run(()=>opened++),false);pending.resolve(false);assert.equal(await first,true);
 assert.equal(opened,1);assert.equal(f.gate.snapshot().remaining,1);assert.equal(f.gate.busy,false);
});

test('the busy guard remains held until an asynchronous destination settles',async()=>{
 const pending=deferred(),f=fixture();let called=0;
 const first=f.gate.run(()=>{called++;return pending.promise;});await Promise.resolve();
 assert.equal(await f.gate.run(()=>called++),false);pending.resolve(true);assert.equal(await first,true);
 assert.equal(called,1);assert.equal(f.gate.snapshot().remaining,1);
});

test('a native Plus member enters without ads or allowance changes',async()=>{
 const f=fixture();f.values.set(key('alice'),'0');f.state.member=true;let opened=0;
 assert.equal(f.gate.snapshot().exempt,true);assert.equal(f.gate.snapshot().due,false);
 await f.gate.run(()=>opened++);await f.gate.run(()=>opened++);
 assert.equal(opened,2);assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,0);
 f.state.member=false;assert.equal(f.gate.snapshot().due,true);
});

test('a browser entry neither checks entitlement nor shows ads nor spends allowance',async()=>{
 const f=fixture();f.values.set(key('alice'),'0');f.state.native=false;let opened=0;
 assert.equal(await f.gate.run(()=>opened++),true);assert.equal(opened,1);
 assert.equal(f.state.checks,0);assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,0);assert.equal(f.gate.snapshot().due,false);
});

test('unknown membership preserves unused allowance and never bypasses a due ad',async()=>{
 const f=fixture({isExempt:async()=>{throw Error('offline entitlement');}});let opened=0;
 await f.gate.run(()=>opened++);assert.equal(f.gate.snapshot().remaining,2);
 f.values.set(key('alice'),'0');assert.equal(await f.gate.run(()=>opened++),false);
 assert.equal(opened,1);assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,0);
});

test('failed ad loading refuses entry and does not renew or consume the allowance',async()=>{
 const f=fixture();f.values.set(key('alice'),'0');f.state.adResult=false;let opened=0;
 assert.equal(await f.gate.run(()=>opened++),false);assert.equal(opened,0);assert.equal(f.state.ads,1);assert.equal(f.gate.snapshot().remaining,0);assert.equal(f.gate.snapshot().due,true);
 await f.gate.run(()=>opened++);assert.equal(f.state.ads,2);assert.equal(opened,0);
});

test('a rejected ad bridge refuses entry without renewal and releases the guard',async()=>{
 const f=fixture({showAd:async()=>{throw Error('ad unavailable');}});f.values.set(key('alice'),'0');let opened=0;
 assert.equal(await f.gate.run(()=>opened++),false);assert.equal(opened,0);assert.equal(f.gate.snapshot().remaining,0);assert.equal(f.gate.busy,false);
});

test('the due destination waits for ad dismissal before opening or renewing',async()=>{
 const pending=deferred(),started=deferred(),f=fixture({showAd:()=>{started.resolve();return pending.promise;}});f.values.set(key('alice'),'0');let opened=0;
 const run=f.gate.run(()=>opened++);await started.promise;assert.equal(opened,0);assert.equal(f.gate.snapshot().remaining,0);assert.equal(f.gate.busy,true);
 pending.resolve(true);assert.equal(await run,true);assert.equal(opened,1);assert.equal(f.gate.snapshot().remaining,2);
});

test('a completed ad still earns the two future entries if its destination rejects',async()=>{
 const f=fixture();f.values.set(key('alice'),'0');assert.equal(await f.gate.run(()=>false),false);
 assert.equal(f.state.ads,1);assert.equal(f.gate.snapshot().remaining,2);
});

test('a cancelled intent before checking membership cannot trigger work or ad',async()=>{
 const f=fixture();f.values.set(key('alice'),'0');let opened=0;
 assert.equal(await f.gate.run(()=>opened++,{isCurrent:()=>false}),false);
 assert.equal(opened,0);assert.equal(f.state.ads,0);assert.equal(f.state.checks,0);assert.equal(f.state.changes,0);
});

test('cancellation while checking membership preserves allowance and skips ad',async()=>{
 const pending=deferred(),f=fixture({isExempt:()=>pending.promise});f.values.set(key('alice'),'0');let current=true,opened=0;
 const run=f.gate.run(()=>opened++,{isCurrent:()=>current});current=false;pending.resolve(false);
 assert.equal(await run,false);assert.equal(opened,0);assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,0);
});

test('cancellation during a completed ad cancels navigation but retains earned entries',async()=>{
 const pending=deferred(),started=deferred(),f=fixture({showAd:()=>{started.resolve();return pending.promise;}});f.values.set(key('alice'),'0');let current=true,opened=0;
 const run=f.gate.run(()=>opened++,{isCurrent:()=>current});await started.promise;current=false;pending.resolve(true);
 assert.equal(await run,false);assert.equal(opened,0);assert.equal(f.gate.snapshot().remaining,2);
});

test('account changes during membership or ad waits never open the prior destination',async()=>{
 for(const stage of ['membership','ad']){
  const pending=deferred(),started=deferred(),f=fixture(stage==='membership'?{isExempt:()=>{started.resolve();return pending.promise;}}:{showAd:()=>{started.resolve();return pending.promise;}});f.values.set(key('alice'),'0');let opened=0;
  const run=f.gate.run(()=>opened++);await started.promise;f.state.uid='bob';pending.resolve(stage==='ad');
  assert.equal(await run,false);assert.equal(opened,0);assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.values.get(key('alice')),'0');assert.equal(f.values.has(key('bob')),false);
 }
});

test('account changes during destination work cannot consume the new account',async()=>{
 const f=fixture();assert.equal(await f.gate.run(()=>{f.state.uid='bob';return true;}),false);
 assert.equal(f.values.size,0);assert.equal(f.gate.snapshot().remaining,2);
});

test('successful work may change its own entry guard without losing acceptance',async()=>{
 const f=fixture();let outsideGame=true;
 assert.equal(await f.gate.run(()=>{outsideGame=false;},{isCurrent:()=>outsideGame}),true);
 assert.equal(f.gate.snapshot().remaining,1);
});

test('unavailable storage retains the allowance in memory for the current session',async()=>{
 const f=fixture({storage:()=>{throw Error('storage unavailable');}});
 await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,1);await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,0);
 await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.state.ads,1);
});

test('a storage write failure cannot restore allowance from an older readable value',async()=>{
 const f=fixture({storage:()=>({getItem:()=>null,setItem:()=>{throw Error('quota exceeded');}})});
 await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,1);await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,0);
 await f.gate.run(()=>{});assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.state.ads,1);
});

test('change callbacks cannot break navigation and observe busy and persisted balances',async()=>{
 const observed=[],f=fixture(),gate=f.create({onChange:()=>{observed.push(gate.snapshot());throw Error('observer error');}});
 assert.equal(await gate.run(()=>{}),true);assert.equal(gate.busy,false);
 assert.equal(observed[0].busy,true);assert.equal(observed.at(-1).busy,false);assert.equal(observed.at(-1).remaining,1);
});

test('an invalid guard or invalid callback is rejected without consuming',async()=>{
 const f=fixture();assert.equal(await f.gate.run(null),false);
 assert.equal(await f.gate.run(()=>{}, {isCurrent:()=>{throw Error('stale');}}),false);
 assert.equal(f.gate.snapshot().remaining,2);assert.equal(f.state.changes,0);
});

test('a temporary membership failure still requests the due ad before joining',async()=>{
 const calls=[];
 const f=fixture({isExempt:async()=>{calls.push('check');if(calls.length===1)throw Error();return false},showAd:async()=>{calls.push('ad');return true}});
 f.values.set(key('alice'),'0');
 assert.equal(await f.gate.run(()=>calls.push('join')),true);
 assert.deepEqual(calls,['check','check','ad','join']);assert.equal(f.gate.snapshot().remaining,2);
});
test('unavailable membership cannot reserve a seat or consume a credit at zero',async()=>{
 let messages=0,checks=0;
 const f=fixture({isExempt:async()=>{checks++;throw Error()},onCheckUnavailable:()=>messages++});
 f.values.set(key('alice'),'0');
 assert.equal(await f.gate.run(()=>assert.fail('joined')),false);
 assert.equal(checks,2);assert.equal(messages,1);assert.equal(f.state.ads,0);assert.equal(f.gate.busy,false);
 assert.equal(f.gate.snapshot().remaining,0);
});
test('confirmed Plus remains exempt if refresh is temporarily unavailable',async()=>{
 const f=fixture({isExempt:async()=>{throw Error()}});f.state.member=true;f.values.set(key('alice'),'0');
 assert.equal(await f.gate.run(()=>true),true);assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,0);
});
test('a different account cannot inherit an in-flight membership retry',async()=>{
 const d=deferred();let checks=0;
 const f=fixture({isExempt:async()=>{if(++checks===1)throw Error();return d.promise}});
 f.values.set(key('alice'),'0');const wait=f.gate.run(()=>assert.fail('joined'));
 while(checks<2)await new Promise(resolve=>setImmediate(resolve));
 f.state.uid='bob';d.resolve(false);assert.equal(await wait,false);
 assert.equal(f.state.ads,0);assert.equal(f.gate.snapshot().remaining,2);
});
