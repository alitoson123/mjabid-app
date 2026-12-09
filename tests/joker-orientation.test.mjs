import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {webSource,webRoot,coreSource} from './helpers/source.mjs';
const core=coreSource().replace(/\r/g,''),motion=webSource('ui-card-motion.js').replace(/\r/g,'');
const plain=v=>JSON.parse(JSON.stringify(v));
function cut(text,start,end){const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return text.slice(a,b);}
function poseFixture(){
 const context=vm.createContext({ONL:{room:'test-room',you:'self',sessionMatch:'test-match',view:null},G:{},window:{}});
 vm.runInContext(cut(core,'function uiBidPoseHash(','function renderBidStack('),context);return context;
}
const dirs=[{x:0,y:1},{x:1,y:0},{x:0,y:-1},{x:-1,y:0},{x:.87,y:.5},{x:.87,y:-.5},{x:-.87,y:-.5},{x:-.87,y:.5}];
test('only the opposite top Joker rests upright; bottom and side Jokers keep their prior angle and position',()=>{
 const c=poseFixture();
 for(const [i,dir]of dirs.entries()){
  const card={id:30+i,rank:99,by:'other'},cards=[{id:1,rank:8},card,{id:99,rank:5}];
  const before=c.uiBidCardPose(card,1,dir,cards,()=>dir),after=c.uiBidRestingPose({id:'oWaqfStack'},card,1,dir,cards,()=>dir);
  assert.equal(after.angle,dir.y<0&&Math.abs(dir.x)<=Math.abs(dir.y)?0:before.angle);assert.equal(after.x,before.x);assert.equal(after.y,before.y);
 }
});
test('regular cards retain their original angle through another bid',()=>{
 const c=poseFixture();
 for(const [i,dir]of dirs.entries()){
  const card={id:100+i,rank:5},container={id:'oWaqfStack'},before=c.uiBidCardPose(card,0,dir,[card],()=>dir);
  const first=c.uiBidRestingPose(container,card,0,dir,[card],()=>dir);assert.deepEqual(plain(first),plain(before));
  const second=c.uiBidRestingPose(container,card,0,{x:0,y:1},[card],()=>({x:0,y:1}));assert.equal(second.angle,first.angle);
 }
});
test('a Joker keeps its cached angle even when another bidder becomes the top player',()=>{
 const c=poseFixture(),container={id:'oWaqfStack'},card={id:77,rank:99};c.uiTableRestingAngles(container).set('77',-94);
 for(const dir of dirs)assert.equal(c.uiBidRestingPose(container,card,0,dir,[card],()=>dir).angle,-94);
 assert.equal(c.uiTableRestingAngles(container).get('77'),-94);
});

test('top Joker stays upright and a side Joker keeps its first angle across repeated bids and redraws',()=>{
 const c=poseFixture(),container={id:'oWaqfStack'};
 for(const [i,dir]of dirs.entries()){
  const card={id:200+i,rank:99},cards=[card],first=c.uiBidRestingPose(container,card,0,dir,cards,()=>dir);
  for(const next of dirs){const current=c.uiBidRestingPose(container,card,0,next,cards,()=>next);assert.equal(current.angle,first.angle);}
 }
});

test('captured field cards preserve the existing flat angle in a cold auction snapshot',()=>{
 const c=poseFixture(),container={id:'oWaqfStack'},field={id:401,rank:5},joker={id:402,rank:99},cards=[field,joker];
 c.ONL.view={waqf:{grabs:0}};
 assert.equal(c.uiBidRestingPose(container,field,0,{x:1,y:0},cards,()=>({x:1,y:0})).angle,0);
 const side=c.uiBidCardPose(joker,1,{x:1,y:0},cards,()=>({x:1,y:0}));
 assert.equal(c.uiBidRestingPose(container,joker,1,{x:1,y:0},cards,()=>({x:1,y:0})).angle,side.angle);
});
test('all flight phases and Joker skins preserve every keyframe including natural rotation',()=>{
 const c=vm.createContext({});vm.runInContext(cut(motion,'  function recordAngles(','  function source('),c);
 for(const kind of ['play','bid','capture','collect','impact','hold','settling'])for(const jokerSkin of ['default','burnt','torn','hand','predator','falcon','bisht','wolf']){
  const frames=[{transform:'translate3d(20px,30px,0) rotate(-94deg) scale(0.8,0.9)',opacity:1,offset:0},
   {transform:'translate3d(50px,60px,0) rotate(183deg) scale(1.025,1.025)',opacity:.82,filter:'brightness(1.08)',offset:.46,easing:'linear'},
   {transform:'translate3d(80px,90px,0) rotate(360deg) scale(1,1)',opacity:1,offset:1}];
  const before=plain(frames),f={card:{rank:99,jokerSkin},options:{kind},duration:480,delay:20};c.recordAngles(f,frames);
  assert.deepEqual(plain(frames),before);
  assert.deepEqual(plain(f.angles).map(x=>x.angle),[-94,183,360]);assert.equal(f.duration,480);assert.equal(f.delay,20);
 }
});
test('non-Joker flight keyframes remain byte-for-byte equivalent',()=>{
 const c=vm.createContext({});vm.runInContext(cut(motion,'  function recordAngles(','  function source('),c);
 const frames=[{transform:'translate3d(1px,2px,0) rotate(-94deg) scale(1,1)'},{transform:'translate3d(3px,4px,0) rotate(270deg) scale(.9,.9)'}],before=JSON.stringify(frames);
 c.recordAngles({card:{rank:5}},frames);assert.equal(JSON.stringify(frames),before);
});
test('legacy animation passes identical frames and timings for Joker and ordinary cards',()=>{
 const c=vm.createContext({UI_REDUCED_MOTION:{matches:false},document:{hidden:false},setTimeout(){}});vm.runInContext(cut(core,'function uiCardMotion(','function uiSoundButtons('),c);
 for(const jok of [true,false]){
  let received;const el={classList:{contains:x=>jok&&x==='jok'},animate:(frames,options)=>{received={frames,options};return {};}};
  const frames=[{transform:'translate(10px,-30px) rotate(12deg) scale(.9)',offset:0},{transform:'translate(0,0) rotate(180deg) scale(1)',offset:1}],options={duration:390,easing:'linear'},old=plain(frames);
  c.uiCardMotion(el,frames,options,false);assert.equal(received.options,options);assert.deepEqual(plain(frames),old);
  assert.equal(received.frames,frames);assert.deepEqual(plain(received.frames),old);
 }
});
test('the former inner layer, counterrotation and size compensation are completely removed',()=>{
 assert.doesNotMatch(core,/MajabeedJokerView|mjJokerArt|mjViewerJoker/);
 for(const file of ['ui-joker-view.js','ui-joker-view.css'])assert.equal(fs.existsSync(path.join(webRoot,file)),false,file);
 assert.match(core,/const tilt=Math\.max\(-10,Math\.min\(10,dx\/10\)\);/);
 const factory=cut(core,'function cardEl(','/* ================= الحالة');assert.doesNotMatch(factory,/createElement\('span'\)|scale\(|\.width\s*=|\.height\s*=/);
 assert.ok(factory.includes("d.style.backgroundImage=`url('${img}')`;"));
});

function flightFixture(){
 const calls=[],c=vm.createContext({document:{hidden:false},Element:{prototype:{animate(){}}},reduced:{matches:false},
  key:c=>String(c.id),number:n=>Number.isFinite(n)?n:0,source:(_ctx,_id,p)=>p,visible:()=>true,
  layerFor:()=>({appendChild(){}}),mask:(f,t)=>{f.target=t;},unmask(){},setTimeout:()=>1,clearTimeout(){},
  cardEl:()=>({style:{},dataset:{},classList:{add(){}},removeAttribute(){},setAttribute(){},remove(){},animate(frames,options){
   const animation={frames,options,currentTime:0,cancel(){},effect:{getComputedTiming:()=>({progress:null})}};calls.push(animation);return animation;
  }})});
 vm.runInContext(cut(motion,'  function transform(','  // v360:')+
  cut(motion,'  const unwrapAngle=','  function source(')+
  cut(motion,'  function actionFrames(','  function nudgeReceivers(')+
  'function nudgeReceivers(){}\n'+cut(motion,'  function fly(','  function origin('),c);
 const ctx={flights:new Map(),paint:0,geometry:{stack:new Map([['1',{x:200,y:300,w:54,h:77,angle:0,el:{}}]])}};
 return {c,calls,ctx};
}
const frameAngles=frames=>frames.map(f=>Number(f.transform.match(/rotate\(([-+\d.e]+)deg\)/)[1]));
const upright=a=>Math.abs(((a%360)+360)%360)<1e-8;
test('actual flight generator gives Joker the same movement and speed as an ordinary card with equal poses',()=>{
 for(const dir of dirs)for(const skin of ['default','burnt','torn','hand','predator','falcon','bisht','wolf']){
  const run=rank=>{
   const f=flightFixture(),from={x:40,y:70,w:46,h:66,angle:dir.x>0?12:dir.x<0?-12:0},to={x:200,y:300,w:54,h:77,angle:0};
   f.c.fly(f.ctx,{id:1,rank,jokerSkin:skin},from,to,{kind:'bid',area:'stack',spin:true,throwDir:dir,duration:480,delay:20,land:true,focus:true,landingDirection:{x:2,y:1,angle:.85}});
   const first=f.calls[0];first.onfinish();return {frames:plain(first.frames),options:plain(first.options),contact:f.calls[1]};
  };
  const joker=run(99),ordinary=run(5);assert.deepEqual(joker.frames,ordinary.frames);assert.deepEqual(joker.options,ordinary.options);
  const a=frameAngles(joker.frames);assert.ok(Math.abs(a.at(-1)-a[0])>=330);assert.ok(a.some(v=>!upright(v)));assert.ok(upright(a.at(-1)));
  assert.equal(joker.options.duration,480);assert.equal(joker.options.delay,20);
  assert.deepEqual(plain(joker.contact.frames),plain(ordinary.contact.frames));assert.equal(joker.contact.options.duration,190);assert.ok(frameAngles(joker.contact.frames).every(upright));
 }
});
test('atomic final bid keeps its ordinary 860ms path through the table and settles upright',()=>{
 const f=flightFixture(),from={x:360,y:100,w:44,h:62,angle:12},via={x:200,y:300,w:54,h:77,angle:-85},to={x:350,y:450,w:40,h:58,angle:0};
 f.c.fly(f.ctx,{id:1,rank:99},from,to,{kind:'collect',spin:true,throwDir:dirs[1],via,viaAt:.60,duration:860,delay:0});
 const a=f.calls[0],angles=frameAngles(a.frames);assert.equal(a.options.duration,860);assert.equal(a.options.delay,0);
 assert.ok(a.frames.some(frame=>frame.offset===.60));assert.ok(angles.some(v=>!upright(v)));assert.ok(upright(angles.at(-1)));
});
test('interrupted spin unwraps the measured angle and continues to the same complete turn',()=>{
 const f=flightFixture(),from={x:40,y:70,w:54,h:77,angle:0},to={x:200,y:300,w:54,h:77,angle:0};
 f.c.fly(f.ctx,{id:1,rank:99},from,to,{kind:'bid',area:'stack',spin:true,throwDir:dirs[0],duration:480});
 const flight=f.ctx.flights.get('1');
 f.c.rect=()=>({x:130,y:210,w:54,h:77,angle:-170});
 const linear={...flight,angles:[{offset:0,angle:0},{offset:1,angle:360}],animation:{effect:{getComputedTiming:()=>({progress:190/360})}}};
 const current=f.c.flightPosition(linear,to);assert.equal(current.angle,190);
 f.c.fly(f.ctx,{id:1,rank:99},current,{...to,x:220},{...flight.options,duration:230,delay:0});
 const next=f.calls.at(-1),angles=frameAngles(next.frames);assert.equal(angles[0],190);assert.equal(angles.at(-1),360);assert.ok(angles.every(a=>a>=190&&a<=360));assert.equal(next.options.duration,230);
});
