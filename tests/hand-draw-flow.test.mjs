import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const source=webSource('ui-card-motion.js');
function cut(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return source.slice(i,j);}
function fixture(count=10,draw=1,delay=0){
 let clock=1000,serial=0;const timers=new Map(),events=new Map(),windowEvents=new Map();
 function node(id,w=62,h=87){
  const props=new Map([['z-index',{value:String(30-id),priority:''}]]),listeners=new Map(),classes=new Set();
  const el={dataset:{id:String(id)},isConnected:true,offsetWidth:Math.round(w),offsetHeight:Math.round(h),animations:[],onclick(){return id;},listeners,
   style:{translate:'',scale:'',getPropertyValue:k=>props.get(k)?.value||'',getPropertyPriority:k=>props.get(k)?.priority||'',setProperty(k,value,priority=''){props.set(k,{value,priority});},removeProperty:k=>props.delete(k)},
   classList:{add:(...names)=>names.forEach(x=>classes.add(x)),remove:(...names)=>names.forEach(x=>classes.delete(x)),contains:x=>classes.has(x)},
   addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);},setPointerCapture(id){el.captured=id;},
   animate(frames,options){const a={frames,options,currentTime:0,cancel(){a.cancelled=true;a.oncancel?.();}};el.animations.push(a);return a;},
   computed:{width:String(w),height:String(h),transform:'none',transformOrigin:w/2+'px 0px'}};
  return el;
 }
 const c=vm.createContext({Date:{now:()=>clock},Math,Map,Set,Number,key:card=>String(card.id),Element:{prototype:{animate(){}}},reduced:{matches:false},
  document:{hidden:false,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:(name,fn)=>{if(events.get(name)===fn)events.delete(name);}},
  window:{addEventListener:(name,fn)=>windowEvents.set(name,fn),removeEventListener:(name,fn)=>{if(windowEvents.get(name)===fn)windowEvents.delete(name);}},
  DOMMatrixReadOnly:class{constructor(){this.a=this.d=1;this.e=this.f=0;}},getComputedStyle:el=>el.computed,
  rect:el=>el.animations.some(a=>!a.cancelled)?el.old:el.final,
  setTimeout:(fn,ms)=>{const id=++serial;timers.set(id,{fn,at:clock+ms});return id;},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(cut('  function handFlowFrames(','  function around('),c);
 const hand=Array.from({length:count},(_,id)=>({id})),fresh=Array.from({length:draw},(_,i)=>({id:count+i}));
 const before={identity:'r',owner:'me',hand},model={...before,hand:[...hand,...fresh]},ctx={flights:new Map()},geo={hand:new Map()},now={hand:new Map()};
 for(const card of model.hand){const el=node(card.id),old={x:40+card.id*24,y:600,w:72,h:101,paint:count-card.id},final={x:300-card.id*24,y:card.id<6?490:581,w:62,h:87,el};el.old=old;el.final=final;now.hand.set(String(card.id),final);if(card.id<count)geo.hand.set(String(card.id),old);}
 const plan=fresh.map(card=>({card,area:'hand',back:false}));
 fresh.forEach((card,i)=>ctx.flights.set(String(card.id),{card,area:'hand',options:{kind:'draw'},startedAt:clock,delay:delay+i*110,duration:620}));
 const run=(cards=plan)=>c.presentHandFlow(ctx,before,model,geo,now,cards,false);
 const tick=ms=>{clock+=ms;for(const [id,timer]of [...timers])if(timer.at<=clock){timers.delete(id);timer.fn();}};
 return {c,ctx,before,model,geo,now,plan,run,node,tick,timers,events,windowEvents,time:()=>clock};
}
function firstPose(record,target){
 const f=record.animation.frames[0].transform,m=f.match(/translate\(([-\d.e]+)px,([-\d.e]+)px\) scale\(([-\d.e]+),([-\d.e]+)\)/);
 const dx=Number(m[1]),dy=Number(m[2]),sx=Number(m[3]),sy=Number(m[4]);
 return {x:target.x+dx,y:target.y+dy+(sy-1)*target.h/2,w:target.w*sx,h:target.h*sy};
}
test('9→10, 10→11 and 13→16 hold existing cards and paint order before making space once',()=>{
 for(const [count,draw]of [[9,1],[10,1],[13,3]]){
  const f=fixture(count,draw);f.run();const flow=f.ctx.handFlow;assert.equal(flow.records.size,count);
  assert.equal(flow.endAt,1000+620+(draw-1)*110);assert.equal(flow.openAt,flow.endAt-220);
  for(const [id,record]of flow.records){
   const old=f.geo.hand.get(id),pose=firstPose(record,f.now.hand.get(id));
   for(const key of ['x','y','w','h'])assert.ok(Math.abs(pose[key]-old[key])<1e-8,id+' '+key);
   assert.equal(record.el.style.getPropertyValue('z-index'),String(old.paint));assert.equal(record.el.style.getPropertyPriority('z-index'),'important');
   assert.equal(record.el.dataset.id,id);assert.equal(record.el.onclick(),Number(id));assert.ok(record.el.classList.contains('uiHandDrawStable'));
  }
  assert.ok(f.plan.every(item=>!flow.records.has(String(item.card.id))));
  f.tick(1000);assert.equal(f.ctx.handFlow,null);assert.equal(f.timers.size,0);
  assert.ok([...f.now.hand.values()].every(p=>!p.el.classList.contains('uiHandDrawStable')));
 }
});
test('atomic settle/refill uses the actual delayed owner flight deadline, not an early estimate',()=>{
 const f=fixture(13,3,369);f.run();assert.equal(f.ctx.handFlow.endAt,1000+369+620+220);assert.equal(f.ctx.handFlow.openAt,1000+369+620);
 assert.equal([...f.ctx.handFlow.records.values()][0].animation.options.duration,1209);
});
test('silent redraw rebinds real elements to the same timeline without replay or accumulating animations',()=>{
 const f=fixture();f.run();const flow=f.ctx.handFlow,prior=[...flow.records.values()];f.tick(200);f.c.suspendHandFlow(f.ctx);
 for(const [id,pose]of f.now.hand){const el=f.node(Number(id));el.old=f.geo.hand.get(id);el.final={...pose,el};f.now.hand.set(id,el.final);}
 f.run([]);assert.equal(f.ctx.handFlow,flow);assert.equal(flow.endAt,1620);
 assert.ok(prior.every(record=>record.animation.cancelled));assert.ok([...flow.records.values()].every(record=>record.animation.currentTime===200));
});
test('successive refill snapshots extend one holding batch and continue from current poses after movement starts',()=>{
 const f=fixture();f.run();const flow=f.ctx.handFlow,origin=flow.from.get('0');f.tick(150);f.c.suspendHandFlow(f.ctx);
 const added={id:99};f.model.hand.push(added);f.ctx.flights.set('99',{card:added,area:'hand',options:{kind:'draw'},startedAt:f.time(),delay:110,duration:620});
 f.run([{card:added,area:'hand'}]);assert.equal(f.ctx.handFlow,flow);assert.equal(flow.from.get('0'),origin);assert.equal(flow.endAt,1880);assert.equal(flow.openAt,1660);
 f.tick(560);f.c.suspendHandFlow(f.ctx);const progressed={...origin,x:origin.x+20};f.geo.hand.set('0',progressed);
 const last={id:100};f.model.hand.push(last);f.ctx.flights.set('100',{card:last,area:'hand',options:{kind:'draw'},startedAt:f.time(),delay:0,duration:620});
 f.run([{card:last,area:'hand'}]);assert.equal(flow.from.get('0'),progressed);assert.equal(flow.segmentAt,f.time());assert.equal(flow.openAt,f.time());
});
test('compact fractional hand dimensions are preserved independently of rounded offset sizes',()=>{
 const f=fixture(),el=f.node(2,43.4,60.9),old={x:80,y:400,w:43.4,h:60.9},target={x:150,y:480,w:43.4,h:60.9};
 const frames=f.c.handFlowFrames(old,target,el.computed,el,400,620),pose=firstPose({animation:{frames}},target);
 for(const key of ['x','y','w','h'])assert.ok(Math.abs(pose[key]-old[key])<1e-8,key);
});
test('pointer down pins the selected real card through click/drag and cleans on up, capture loss or blur',()=>{
 for(const ending of ['pointerup','pointercancel','lostpointercapture','blur']){
  const f=fixture();f.run();const el=f.now.hand.get('0').el,handler=el.onclick;
  el.listeners.get('pointerdown')({button:0,pointerId:7});assert.equal(f.ctx.handFlow,null);assert.equal(el.captured,7);
  assert.ok(el.style.translate);assert.ok(el.style.scale);assert.equal(el.onclick,handler);assert.equal(el.style.getPropertyValue('z-index'),'9999');
  el.style.transform='translate3d(10px,20px,0) scale(1.12)';assert.ok(el.style.translate,'core drag transform remains independent of the pinned pose');
  const finish=ending==='blur'?f.windowEvents.get(ending):ending==='lostpointercapture'?el.listeners.get(ending):f.events.get(ending);
  finish({type:ending,pointerId:7});assert.ok(f.ctx.handGesture,'pin survives the synchronous pointerup/click dispatch');
  f.tick(0);assert.equal(f.ctx.handGesture,null);assert.equal(el.style.translate,'');assert.equal(el.style.scale,'');assert.equal(el.listeners.has('lostpointercapture'),false);assert.equal(f.events.size,0);assert.equal(f.windowEvents.size,0);
 }
});
test('identity/removal, no flight, spectator, reduced motion and background release all temporary hand effects',()=>{
 for(const cause of ['identity','removed','no-flight','spectator','reduced','hidden']){
  const f=fixture();f.run();const original=[...f.ctx.handFlow.records.values()];f.c.suspendHandFlow(f.ctx);
  if(cause==='identity')f.model.identity='other';if(cause==='removed')f.model.hand=[];if(cause==='no-flight')f.ctx.flights.clear();if(cause==='spectator')f.model.owner=null;if(cause==='reduced')f.c.reduced.matches=true;if(cause==='hidden')f.c.document.hidden=true;
  f.run(cause==='removed'?[]:f.plan);f.tick(2000);
  assert.equal(f.ctx.handFlow,null);assert.ok(original.every(record=>record.animation.cancelled&&!record.el.classList.contains('uiHandDrawStable')));
 }
});
