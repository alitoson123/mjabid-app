import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {coreSource,webSource} from './helpers/source.mjs';
const motion=webSource('ui-card-motion.js'),css=webSource('ui-card-motion.css'),core=coreSource();
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const point=(x,y,el)=>({x,y,w:44,h:62,angle:0,el});
function fixture({images=false}={}){
 const animations=[],elements=[],layer={children:[],appendChild(el){this.children.push(el);el.atAppend=el.children?.[0]?.style.transform;}};
 let serial=0;const timers=new Map(),loads=[];
 function element(){
  const classes=new Set(),attrs={};
  const el={style:{setProperty(k,v){this[k]=v;}},dataset:{},children:[],isConnected:true,
   get className(){return [...classes].join(' ');},set className(v){classes.clear();v.split(/\s+/).filter(Boolean).forEach(c=>classes.add(c));},
   classList:{add:(...v)=>v.forEach(c=>classes.add(c)),remove:(...v)=>v.forEach(c=>classes.delete(c)),contains:v=>classes.has(v)},
   appendChild(child){el.children.push(child);},setAttribute(k,v){attrs[k]=v;},removeAttribute(k){delete attrs[k];if(k==='data-id')delete el.dataset.id;if(k==='data-rank')delete el.dataset.rank;},
   remove(){el.removed=true;el.isConnected=false;},animate(frames,options){const a={frames,options,currentTime:0,effect:{getComputedTiming:()=>({progress:null})},cancel(){a.cancelled=true;a.oncancel?.();}};animations.push(a);return a;}};
  elements.push(el);return el;
 }
 class FaceImage {constructor(){this.complete=false;this.naturalWidth=0;loads.push(this);}decode(){return new Promise((resolve,reject)=>{this.finishDecode=resolve;this.failDecode=reject;});}load(){this.complete=true;this.naturalWidth=1040;this.onload?.();}fail(){this.onerror?.();}}
 const c=vm.createContext({...(images?{Image:FaceImage}:{}),document:{hidden:false,createElement:element},window:{MajabeedJokers:{face:card=>`skins/${card.jokerSkin||'original'}.webp`}},JOKER:99,rankAr:String,rankTxt:String,
  key:c=>String(c.id),number:n=>Number.isFinite(n)?n:0,Element:{prototype:{animate(){}}},reduced:{matches:false},masks:new WeakMap(),
  rect:el=>el.testRect||null,visible:el=>el.isConnected,layerFor:()=>layer,setTimeout:(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),cancelDeckAudio(){}});
 vm.runInContext(cut(core,'const SUIT_CODE=','/* ================= الحالة')+
  cut(motion,'  function transform(','  // v361:')+cut(motion,'  function actionFrames(','  function nudgeReceivers(')+
  'function nudgeReceivers(){}\n'+cut(motion,'  // The owner alone reveals','  function origin(')+
  cut(motion,'  function rebind(','  // Deck motion planning:')+cut(motion,'  function handFlowFrames(','  function around(')+cut(motion,'  function clear(ctx)','  function online()'),c);
 const ctx={flights:new Map(),paint:0,geometry:{hand:new Map()},capture:null};
 const target=element(),from=point(30,90),to=point(180,550,target),card={id:7,rank:99,suit:'♠',jokerSkin:'wolf'};
 const start=(opts={})=>{c.fly(ctx,card,from,to,{kind:'draw',area:'hand',target,duration:620,delay:110,...opts});return ctx.flights.get('7');};
 return {c,ctx,target,from,to,card,start,element,animations,layer,timers,loads};
}
test('owner draw is back before first paint and reveals the exact rented Joker during flight before arrival',()=>{
 const f=fixture(),flight=f.start();assert.equal(f.animations.length,2);
 assert.ok(flight.el.classList.contains('uiDrawCardFlight'));assert.equal(flight.el.style.backgroundImage,undefined);
 const rotor=flight.el.children[0],[front,back]=rotor.children;
 assert.equal(flight.el.atAppend,'translateY(-100%) rotateX(180deg)');
 assert.ok(front.classList.contains('uiDrawCardFront'));assert.equal(front.style.backgroundImage,"url('skins/wolf.webp')");
 assert.ok(back.classList.contains('back'));assert.ok(back.classList.contains('uiDrawCardBack'));assert.equal(back.style.backgroundImage,undefined);
 assert.equal(front.dataset.id,undefined);assert.equal(back.dataset.id,undefined);
 const flip=f.animations[1];assert.equal(flip.options.duration,620);assert.equal(flip.options.delay,110);assert.equal(flip.options.easing,'linear');
 assert.equal(f.c.drawFlipPose(.36),'translateY(-100%) rotateX(180deg)');
 assert.ok(parseFloat(f.c.drawFlipPose(.54).match(/rotateX\(([^)]+)/)[1])>90);
 assert.ok(parseFloat(f.c.drawFlipPose(.56).match(/rotateX\(([^)]+)/)[1])<90);
 assert.equal(f.c.drawFlipPose(.74),'translateY(0%) rotateX(0deg)');
 assert.equal(f.c.drawFlipPose(.8),'translateY(0%) rotateX(0deg)');
 assert.equal(f.c.drawFlipPose(1),'translateY(0%) rotateX(0deg)');
 assert.ok(f.target.classList.contains('uiCardFlightTarget'));
});
test('bottom-axis compensation keeps full-size beginning/end silhouettes in the measured card box',()=>{
 const f=fixture(),h=62;
 for(const progress of [0,.36,.74,1]){
  const pose=f.c.drawFlipPose(progress),y=Number(pose.match(/translateY\(([^%]+)/)[1])/100*h,angle=parseFloat(pose.match(/rotateX\(([^)]+)/)[1])*Math.PI/180;
  const corners=[0,h].map(value=>h+(value-h)*Math.cos(angle)+y).sort((a,b)=>a-b);
  assert.ok(Math.abs(corners[0])<1e-8);assert.ok(Math.abs(corners[1]-h)<1e-8);
 }
 assert.match(css,/transform-origin:50% 100%/);assert.match(css,/-webkit-backface-visibility:hidden/);assert.match(css,/transform-style:preserve-3d/);
});
test('opponents and spectators retain only a back; deals and ordinary play never acquire a flip',()=>{
 for(const opts of [{back:true,area:null},{kind:'deal'},{kind:'play'},{kind:'bid',area:'stack',spin:true,duration:480}]){
  const f=fixture(),flight=f.start(opts);assert.equal(f.animations.length,1);assert.equal(flight.flipAnimation,null);
  assert.ok(!flight.el.classList.contains('uiDrawCardFlight'));assert.equal(flight.el.children.length,0);
  if(opts.back){assert.equal(flight.el.style.backgroundImage,undefined);assert.ok(flight.el.classList.contains('back'));}
  else assert.equal(flight.el.style.backgroundImage,"url('skins/wolf.webp')");
 }
});
test('retarget preserves an already revealed face and moves mask ownership without replaying the back',()=>{
 const f=fixture(),first=f.start({delay:0});first.animation.currentTime=first.flipAnimation.currentTime=620*.84;first.el.testRect=point(150,460);
 const next=f.element();f.c.rebind(f.ctx,{hand:new Map([['7',point(230,560,next)]])});
 const second=f.ctx.flights.get('7');assert.notEqual(second,first);assert.equal(second.flipStart,.84);
 assert.equal(second.el.children[0].style.transform,f.c.drawFlipPose(.84));
 assert.ok(first.animation.cancelled&&first.flipAnimation.cancelled);assert.ok(first.el.removed);
 assert.ok(!f.target.classList.contains('uiCardFlightTarget'));assert.ok(next.classList.contains('uiCardFlightTarget'));
 second.animation.currentTime=second.flipAnimation.currentTime=second.duration/2;second.el.testRect=point(200,520);
 f.c.rebind(f.ctx,{hand:new Map([['7',point(270,570,next)]])});
 const third=f.ctx.flights.get('7');assert.ok(Math.abs(third.flipStart-.92)<1e-8);
 third.animation.onfinish();assert.ok(!next.classList.contains('uiCardFlightTarget'));assert.equal(f.ctx.flights.size,0);assert.equal(f.timers.size,0);
});
test('retarget during a capture delay preserves the remaining delay and never exposes a face',()=>{
 const f=fixture(),first=f.start({delay:300});first.animation.currentTime=first.flipAnimation.currentTime=100;first.el.testRect=f.from;
 f.c.rebind(f.ctx,{hand:new Map([['7',point(230,560,f.target)]])});
 const second=f.ctx.flights.get('7');assert.equal(second.delay,200);assert.equal(second.duration,620);assert.equal(second.flipStart,0);
 assert.equal(second.el.atAppend,'translateY(-100%) rotateX(180deg)');assert.equal(second.flipAnimation.options.delay,200);
});
test('a repeated flight source retains flip progress; removal/reset cancel both animations and release the hand',()=>{
 for(const action of ['source','remove','reset','cancel']){
  const f=fixture(),first=f.start({delay:0});first.animation.currentTime=first.flipAnimation.currentTime=620*.86;first.el.testRect=point(160,490);
  if(action==='source'){
   f.c.fly(f.ctx,f.card,f.from,{...f.to,x:230},{...first.options,duration:150,delay:0});const next=f.ctx.flights.get('7');assert.ok(Math.abs(next.flipStart-.86)<1e-8);next.stop();
  }else if(action==='remove')f.c.rebind(f.ctx,{hand:new Map()});
  else if(action==='reset')f.c.clear(f.ctx);
  else first.flipAnimation.cancel();
  assert.ok(first.animation.cancelled&&first.flipAnimation.cancelled);assert.ok(first.el.removed);
  assert.ok(!f.target.classList.contains('uiCardFlightTarget'));assert.equal(f.ctx.flights.size,0);assert.equal(f.timers.size,0);
 }
});
test('reduced motion and background produce no extra flip or hidden hand mask',()=>{
 for(const hidden of [true,false]){
  const f=fixture();if(hidden)f.c.document.hidden=true;else f.c.reduced.matches=true;
  assert.equal(f.start(),undefined);assert.equal(f.animations.length,0);assert.ok(!f.target.classList.contains('uiCardFlightTarget'));
 }
});

const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
test('the exact selected face decodes behind an opaque back before reveal, and shares only a bounded URL cache',async()=>{
 const f=fixture({images:true}),flight=f.start({delay:0});assert.equal(f.loads.length,1);assert.equal(f.loads[0].src,'skins/wolf.webp');
 assert.ok(flight.el.classList.contains('uiDrawFacePending'));assert.equal(f.ctx.drawFaceCovers.size,1);
 const cover=f.target.children.at(-1);assert.ok(cover.classList.contains('back'));assert.ok(cover.classList.contains('uiHandFaceCover'));
 f.c.drawFaceResource(flight.el.children[0].children[0]);assert.equal(f.loads.length,1);
 f.loads[0].load();await flush();assert.ok(flight.el.classList.contains('uiDrawFacePending'),'load alone must await decode');
 f.loads[0].finishDecode();await flush();assert.ok(!flight.el.classList.contains('uiDrawFacePending'));assert.ok(!flight.flipAnimation.cancelled);
 assert.ok(cover.removed);assert.equal(f.ctx.drawFaceCovers.size,0);flight.stop();
 for(let i=0;i<20;i++)f.c.drawFaceResource({style:{backgroundImage:`url('skin-${i}.webp')`}});
 assert.equal(vm.runInContext('drawFaceCache.size',f.c),16);assert.equal(vm.runInContext('[...drawFaceCache.values()].some(r=>Object.values(r).some(v=>v instanceof Image))',f.c),false);
});
test('a late decoded face appears whole while travelling and stays upright across retarget, without restarting a wipe',async()=>{
 const f=fixture({images:true}),flight=f.start({delay:0});flight.animation.currentTime=flight.flipAnimation.currentTime=620*.7;flight.el.testRect=point(150,460);
 f.loads[0].load();f.loads[0].finishDecode();await flush();
 assert.ok(flight.faceRevealed);assert.ok(flight.flipAnimation.cancelled);assert.ok(!flight.el.removed);assert.equal(flight.el.children[0].style.transform,'translateY(0%) rotateX(0deg)');
 const next=f.element();f.c.rebind(f.ctx,{hand:new Map([['7',point(230,560,next)]])});
 const rebound=f.ctx.flights.get('7');assert.equal(rebound.flipStart,1);assert.equal(rebound.el.children[0].style.transform,'translateY(0%) rotateX(0deg)');assert.equal(f.loads.length,1);rebound.stop();
});
test('a hand face that is still decoding stays covered after landing and across redraw without blocking its real input',async()=>{
 const f=fixture({images:true}),flight=f.start();let taps=0;f.target.onclick=()=>taps++;
 flight.animation.onfinish();assert.ok(!f.target.classList.contains('uiCardFlightTarget'));assert.equal(f.ctx.drawFaceCovers.size,1);
 f.target.onclick();assert.equal(taps,1);assert.match(css,/uiHandFaceCover[^}]*pointer-events:none!important/);
 const next=f.element();f.target.isConnected=false;f.c.pruneDrawFaceCovers(f.ctx,{owner:'p0',hand:[f.card]},{hand:new Map([['7',point(230,560,next)]])});
 assert.equal(f.ctx.drawFaceCovers.size,1);assert.ok(f.ctx.drawFaceCovers.has(next));
 f.loads[0].load();f.loads[0].finishDecode();await flush();assert.equal(f.ctx.drawFaceCovers.size,0);assert.ok(next.children.at(-1).removed);assert.equal(f.animations.length,2,'decoding after landing must not introduce another animation');
});
test('reset, card removal and identity cleanup cannot resurrect a cover after delayed decoding',async()=>{
 for(const action of ['reset','remove','identity']){
  const f=fixture({images:true}),flight=f.start(),cover=f.target.children.at(-1);
  if(action==='reset')f.c.clear(f.ctx);
  else if(action==='identity'){f.c.clearDrawFaceCovers(f.ctx);flight.stop();}
  else {f.c.pruneDrawFaceCovers(f.ctx,{owner:'p0',hand:[]},{hand:new Map()});flight.stop();}
  assert.ok(cover.removed);assert.equal(f.ctx.drawFaceCovers.size,0);
  f.loads[0].load();f.loads[0].finishDecode();await flush();assert.equal(f.ctx.drawFaceCovers.size,0);assert.ok(flight.el.removed);assert.equal(f.ctx.flights.size,0);
 }
});
test('failed or stalled image work never leaves an indefinite hand cover, and hidden opponents never load a face',async()=>{
 for(const timeout of [false,true]){
  const f=fixture({images:true}),flight=f.start(),cover=f.target.children.at(-1);
  if(timeout)[...f.timers.values()].find(t=>t.ms===4000).fn();else f.loads[0].fail();
  await flush();assert.ok(cover.removed);assert.equal(f.ctx.drawFaceCovers.size,0);assert.equal(f.loads[0].src,'skins/wolf.webp');flight.stop();
 }
 const f=fixture({images:true}),flight=f.start({back:true,area:null});assert.equal(f.loads.length,0);assert.equal(f.ctx.drawFaceCovers,undefined);flight.stop();
});
