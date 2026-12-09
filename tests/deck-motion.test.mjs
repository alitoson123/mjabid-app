import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';

const source=webSource('ui-card-motion.js').split('/* v344')[0].replace("return {reset,ownsDeckAudio:typeof window.GameSoundManager?.playDeckSound==='function'};",'return {reset,testing:{initialDealView,deckMotionPlan,settleDeckTargets,dealOnRender,contexts}};');
const card=(id,rank=7,by)=>({id,rank,suit:'♠',...(by==null?{}:{by})});
const opening=(n=4)=>{
 const seats=Array.from({length:n},(_,i)=>'p'+i);
 return {phase:'turn',turn:seats[0],seats,field:Array.from({length:13},(_,i)=>card(100+i,i+2)),handCards:9,
   piles:Object.fromEntries(seats.map(p=>[p,{count:0}])),handCounts:Object.fromEntries(seats.map((p,i)=>[p,i===0?10:9])),waqf:null,lastSettle:null,lastEater:null};
};
function fixture(){
 const calls=[],events=new Map(),onl={active:true,room:'pub-test',generation:1,ws:{},stateReady:false,status:null,sessionMatch:null,spectateOnly:false};
 const context={console,Date,setTimeout,clearTimeout,Element:{prototype:{animate(){}}},ONL:onl,FB:{user:{uid:'account-a'}},
  document:{hidden:false,getElementById:()=>null,querySelectorAll:()=>[],addEventListener:(event,fn)=>events.set(event,fn)},
  window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener:(event,fn)=>events.set(event,fn),MajabeedRenderPipeline:{registerOnline(){}}},
  render(){},renderWaqf(){},enterOnline(options){if(options.reject)return false;if(options.reuse)return true;onl.generation++;onl.ws={};onl.stateReady=false;onl.status=null;onl.sessionMatch=null;return true;},
  oHandle(msg){calls.push({initial:context.window.UICardFlow.testing.dealOnRender.online,view:msg.view});onl.status=msg.status;onl.stateReady=true;onl.sessionMatch=msg.sessionMatch;},
  newGame(){calls.push({local:context.window.UICardFlow.testing.dealOnRender.local});}
 };
 vm.runInNewContext(source,context);
 return {context,api:context.window.UICardFlow,onl,calls,events,state:(view=opening(),sessionMatch='round-1')=>context.oHandle({type:'state',status:'playing',view,sessionMatch})};
}
const model=()=>({identity:'round',owner:'p0',seats:['p0','p1','p2','p3'],hand:[card(1),card(2)],handCounts:{p0:2,p1:2,p2:2,p3:2},deckCount:100,field:[],waqf:null,settle:null});

test('opening proof accepts four seats and rejects progressed states',()=>{
 const {api}=fixture(),isOpening=api.testing.initialDealView;
 assert.equal(isOpening(opening()),true);assert.equal(isOpening(opening(6)),false);
 for(const changed of [{lastEater:'p0'},{lastSettle:{seq:1}},{waqf:{}},{phase:'waqf'},{handCards:undefined}])assert.equal(isOpening({...opening(),...changed}),false);
 const played=opening();played.field[0].by='p1';assert.equal(isOpening(played),false);
 const wrongCount=opening();wrongCount.handCounts.p1=10;assert.equal(isOpening(wrongCount),false);
});
test('fresh ranked/cup search may deal on its first pristine playing snapshot exactly once',()=>{
 const f=fixture();f.context.enterOnline({freshMatch:true});f.state();assert.equal(f.calls.at(-1).initial,true);
 f.state();assert.equal(f.calls.at(-1).initial,false);
 f.api.reset();f.context.enterOnline({freshMatch:true});f.state();assert.equal(f.calls.at(-1).initial,false);
});
test('normal first snapshot, resume and late spectator never invent an initial deal',()=>{
 for(const options of [{},{freshMatch:false},{freshMatch:true,restore:true}]){
  const f=fixture();f.context.enterOnline(options);f.state();assert.equal(f.calls.at(-1).initial,false);
 }
 const f=fixture();f.onl.spectateOnly=true;f.context.enterOnline({freshMatch:true});f.state();assert.equal(f.calls.at(-1).initial,false);
});
test('lobby to playing is a real start, including a spectator present before the start',()=>{
 for(const spectateOnly of [false,true]){
  const f=fixture();f.onl.spectateOnly=spectateOnly;f.context.oHandle({type:'state',status:'lobby',sessionMatch:'round-1'});f.state();assert.equal(f.calls.at(-1).initial,true);
 }
});
test('reconnection to an opening-looking table remains silent and resets draw baseline',()=>{
 const f=fixture();f.context.enterOnline({freshMatch:true});f.context.oHandle({type:'state',status:'lobby'});
 f.onl.ws={};f.onl.stateReady=false;f.state();assert.equal(f.calls.at(-1).initial,false);
});
test('hidden/resize reset and account changes invalidate a pending initial deal',()=>{
 for(const event of ['visibilitychange','resize','pagehide']){
  const f=fixture();f.context.enterOnline({freshMatch:true});f.events.get(event)();f.state();assert.equal(f.calls.at(-1).initial,false);
 }
 const f=fixture();f.context.enterOnline({freshMatch:true});f.context.FB.user={uid:'account-b'};f.state();assert.equal(f.calls.at(-1).initial,false);
});
test('failed or reused entry cannot arm a fresh deal; local newGame arms only its own render',()=>{
 for(const options of [{freshMatch:true,reject:true},{freshMatch:true,reuse:true}]){
  const f=fixture();f.context.enterOnline(options);f.state();assert.equal(f.calls.at(-1).initial,false);
 }
 const f=fixture();f.context.newGame();assert.equal(f.calls.at(-1).local,true);assert.equal(f.api.testing.dealOnRender.local,false);
});
test('initial flight count is bounded, uses all sixteen owner cards and only opponent backs',()=>{
 const {api}=fixture(),m=model();m.seats=['p0','p1','p2','p3','p4','p5'];m.hand=Array.from({length:16},(_,i)=>card(i));
 m.handCounts=Object.fromEntries(m.seats.map(pid=>[pid,16]));m.field=opening().field;
 const plan=api.testing.deckMotionPlan(null,m,true);
 assert.equal(plan.length,32);assert.equal(plan.filter(x=>x.area==='hand').length,16);
 const opponents=plan.filter(x=>x.pid&&x.pid!==m.owner);assert.equal(opponents.length,10);
 assert.ok(opponents.every(x=>x.back&&x.card.rank===undefined));
 const spectator={...m,owner:null,hand:[]};assert.ok(api.testing.deckMotionPlan(null,spectator,true).filter(x=>x.pid).every(x=>x.back));
});
test('own new card requires a real deck decrease, retains its Joker skin and supports the last card',()=>{
 const {api}=fixture(),a=model(),b=structuredClone(a);b.hand.push({...card(3,99),jokerSkin:'wolf'});b.handCounts.p0++;b.deckCount--;
 const plan=api.testing.deckMotionPlan(a,b,false);assert.equal(plan.length,1);assert.equal(plan[0].card.jokerSkin,'wolf');assert.equal(plan[0].back,false);
 b.deckCount=a.deckCount;assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
 a.deckCount=1;b.deckCount=0;assert.equal(api.testing.deckMotionPlan(a,b,false).length,1);
});
test('opponent refill displays backs, including an atomic play/refill with equal hand counts',()=>{
 const {api}=fixture(),a=model(),b=structuredClone(a);b.deckCount--;b.field=[card(44,8,'p1')];
 const plan=api.testing.deckMotionPlan(a,b,false);assert.equal(plan.length,1);assert.equal(plan[0].pid,'p1');assert.equal(plan[0].back,true);
 const c=structuredClone(a);c.deckCount-=4;c.handCounts.p2+=4;
 const burst=api.testing.deckMotionPlan(a,c,false);assert.equal(burst.length,4);assert.ok(burst.every(x=>x.back&&x.packetCount===undefined));
});
test('redraw, a new round, unsupported snapshots and hand changes without drawing create no flight',()=>{
 const {api}=fixture(),a=model(),b=structuredClone(a);assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
 b.deckCount--;b.hand.push(card(3));b.identity='another-round';assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
 b.identity=a.identity;a.deckCount=undefined;assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
});
test('captured public cards and missing hand decreases cannot produce an opponent draw',()=>{
 const {api}=fixture(),a=model(),b=structuredClone(a);a.field=[card(44,8)];b.deckCount--;b.waqf={cards:[{...card(44,8),by:'p1'}]};
 assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
 b.waqf=null;b.handCounts.p1+=3;assert.equal(api.testing.deckMotionPlan(a,b,false).length,0);
});
test('overlapping back packets use separate visual IDs and always originate at the deck',()=>{
 const calls=[],context={key:c=>String(c.id),fly:(_ctx,c,from,to,opts)=>calls.push({c,from,to,opts})};
 vm.runInNewContext(source.slice(source.indexOf('  function initialDealView('),source.indexOf('  function present(ctx,')),context);
 const before=model(),after=structuredClone(before);after.deckCount--;after.handCounts.p1++;
 const deck={x:20,y:20},hand={x:200,y:60},geometry={deck,hands:new Map([['p1',hand]])},ctx={};
 context.presentDeck(ctx,before,after,geometry,geometry,false);
 const next=structuredClone(after);next.deckCount--;next.handCounts.p1++;
 context.presentDeck(ctx,after,next,geometry,geometry,false);
 assert.equal(calls.length,2);assert.notEqual(calls[0].c.id,calls[1].c.id);assert.ok(calls.every(c=>c.from===deck&&c.to===hand&&c.opts.back));
});
test('observers see each of two/three actual draws, including atomic play/refill, as separate private backs',()=>{
 for(const count of [2,3])for(const spectator of [false,true])for(const atomic of [false,true])for(const n of [4]){
  const calls=[],context={key:c=>String(c.id),fly:(_ctx,c,from,to,opts)=>calls.push({c,from,to,opts})};
  vm.runInNewContext(source.slice(source.indexOf('  function initialDealView('),source.indexOf('  function present(ctx,')),context);
  const before=model();before.seats=Array.from({length:n},(_,i)=>'p'+i);before.handCounts=Object.fromEntries(before.seats.map(pid=>[pid,4]));
  if(spectator){before.owner=null;before.hand=[];}
  const after=structuredClone(before);after.deckCount-=count;after.handCounts.p1+=count-(atomic?1:0);
  if(atomic)after.field=[card(44,8,'p1')];
  const plan=context.deckMotionPlan(before,after,false);assert.equal(plan.length,count);
  assert.ok(plan.every(item=>item.back&&item.pid==='p1'&&Object.keys(item.card).join(',')==='id'&&item.packetCount===undefined));
  const deck={x:20,y:20,w:62,h:87},hand={x:200,y:60},geo={deck,hands:new Map([['p1',hand]])};
  context.presentDeck({},before,after,geo,geo,false);
  assert.equal(calls.length,count);assert.equal(new Set(calls.map(c=>c.c.id)).size,count);
  calls.forEach((c,i)=>{assert.equal(c.from,deck);assert.equal(c.to,hand);assert.equal(c.opts.delay,i*110);assert.equal(c.opts.packetCount,undefined);assert.equal(c.opts.back,true);});
 }
});
test('owner draws last 620ms with 110ms spacing after capture, while the initial deal stays unchanged',()=>{
 for(const wait of [0,369]){
  const calls=[],context={key:c=>String(c.id),GameSoundManager:{captureSoundDelay:()=>wait},fly:(_ctx,c,from,to,opts)=>calls.push({c,from,to,opts})};
  vm.runInNewContext(source.slice(source.indexOf('  function initialDealView('),source.indexOf('  function present(ctx,')),context);
  const before=model(),after=structuredClone(before);after.hand.push(card(3),card(4),card(5));after.handCounts.p0+=3;after.deckCount-=3;
  const deck={x:20,y:20},geo={deck,hand:new Map(after.hand.map(c=>[String(c.id),{x:100+c.id*20,y:500,el:{}}])),hands:new Map()};
  context.presentDeck({},before,after,geo,geo,false);assert.equal(calls.length,3);
  calls.forEach((c,i)=>{assert.equal(c.opts.duration,620);assert.equal(c.opts.delay,wait+i*110);assert.equal(c.opts.easing,'cubic-bezier(.25,.1,.25,1)');assert.equal(c.opts.area,'hand');assert.equal(c.opts.target,c.to.el);});
  calls.length=0;context.presentDeck({},null,{...after,seats:['p0']},null,geo,true);assert.equal(calls.length,5);
  calls.forEach((c,i)=>{assert.equal(c.opts.duration,280);assert.equal(c.opts.delay,i*9);assert.equal(c.opts.easing,undefined);});
 }
});
test('rebind stops a removed owner hand target so no invisible card mask is retained',()=>{
 let stopped=0;
 const target={},flight={area:'hand',card:card(9),target,options:{},stop(){stopped++;}};
 const context={key:c=>String(c.id)};
 vm.runInNewContext(source.slice(source.indexOf('  function rebind('),source.indexOf('  // Deck motion planning:')),context);
 context.rebind({flights:new Map([['9',flight]])},{hand:new Map()});assert.equal(stopped,1);
});
test('deck-owned cards cancel only their legacy arrival before measuring the resting target',()=>{
 const {context,api}=fixture(),cancelled=[];
 const animation=(name,transform)=>({effect:{getKeyframes:()=>[{transform}]},cancel:()=>cancelled.push(name)});
 const targets=[
  {dataset:{id:'new'},getAnimations:()=>[animation('legacy-new','translate(36px, -90px) rotate(12deg) scale(0.78)'),animation('selection-new','translateY(-18px)')]},
  {dataset:{id:'existing'},getAnimations:()=>[animation('legacy-existing','translate(36px,-90px) rotate(12deg) scale(.78)')]},
  {dataset:{id:'new2'},getAnimations:()=>[animation('legacy-new2','translate(36px,-90px) rotate(12deg) scale(.78)')]}
 ];
 context.document.getElementById=()=>({querySelectorAll:()=>targets});
 api.testing.settleDeckTargets([{area:'hand',card:{id:'new'}},{area:'hand',card:{id:'new2'}}],{id:'online'});
 assert.deepEqual(cancelled,['legacy-new','legacy-new2']);
});
