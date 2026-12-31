import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {coreSource,webSource} from './helpers/source.mjs';
const core=coreSource().replace(/\r/g,'');
function cut(source,start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return source.slice(a,b);}
const sfx=cut(core,'const SFX={','\n};')+'\n};';
const soft=[880,880,.075,'triangle',.028];
const plain=x=>JSON.parse(JSON.stringify(x));

test('the shared final-seconds warning retains the existing softer tone',()=>{
 const tones=[],c=vm.createContext({tone:(...args)=>tones.push(args)});vm.runInContext(sfx+'\nSFX.turnWarning();',c);assert.deepEqual(tones,[soft]);
});

test('local bidding keeps its 100ms clock and three warning boundaries with the softer sound',async()=>{
 const tones=[],intervals=[],players=[{i:0,isBot:false,name:'me',pile:[]}];let arrivals=0;
 const c=vm.createContext({tone:(...args)=>tones.push(args),G:{players,timers:[]},JOKER:99,
  isEndgame:()=>false,show(){},renderWaqf(){},renderWaqfTimer(){},closeChatPanels(){},render(){},
  refill(){},toast(){},toH:String,cardVal:()=>5,GameSoundManager:{playCardArrive(){arrivals++;}},
  setInterval:(fn,ms)=>{intervals.push({fn,ms});return 1;},clearInterval(){},setTimeout(){throw Error('unexpected bot timer');}});
 vm.runInContext(sfx+cut(core,'function runWaqf(','function humanBid('),c);
 const done=c.runWaqf([{id:1,rank:5}],5,0,'field');assert.equal(intervals.length,1);assert.equal(intervals[0].ms,100);
 for(let tick=0;tick<60&&c.G.waqf;tick++)intervals[0].fn();await done;
 const warnings=tones.filter(args=>args[0]===880);assert.deepEqual(warnings,[soft,soft,soft]);
 assert.equal(tones.some(args=>args[0]===1200),false);assert.equal(arrivals,1);assert.equal(c.G.phase,'turn');assert.equal(players[0].pile.length,1);
});

function onlineFixture(){
 let now=10000;const tones=[],actions=[],node={style:{},classList:{add(){},remove(){}},querySelector:()=>({style:{}})};
 const c=vm.createContext({tone:(...args)=>tones.push(args),document:{hidden:false},window:{},Date:{now:()=>now},
  ONL:{active:true,status:'playing',paymentPending:false,you:'p0',lastAuto:{},view:{seats:['p0','p1','p2','p3'],phase:'waqf',waqf:{holder:'p1',deadline:15000},turn:'p0',turnDeadline:20000}},
  $:()=>node,setAvaRing(){},uiConnectionPaint(){},oNow:()=>now,oAction:a=>actions.push(plain(a)),
  });
 vm.runInContext(sfx+cut(core,'function oTick(){',"$('#onlBtn').onclick="),c);
 return {c,tones,actions,tick(left){c.ONL.view.waqf.deadline=now+left;c.oTick();},turn(left){c.ONL.view.phase='turn';c.ONL.view.turnDeadline=now+left;c.oTick();}};
}

test('the transport only requests settlement after grace and only once',()=>{
 const f=onlineFixture();
 for(const left of [6000,3500,1500,0,-149])f.tick(left);
 assert.deepEqual(f.actions,[]);
 f.tick(-150);f.tick(-150);assert.deepEqual(f.actions,[{t:'settle'}]);
 f.turn(-249);assert.equal(f.actions.length,1);f.turn(-250);f.turn(-250);
 assert.deepEqual(f.actions,[{t:'settle'},{t:'timeout'}]);assert.deepEqual(f.tones,[]);
});
test('the one visible timer warns five or three times without repeating a second',()=>{
 const table=webSource('khatfa/table.js'),ticks=cut(table,'function tick(){','function unmount(){');
 const tones=[],node={style:{setProperty(){},getPropertyValue(){return ""}},classList:{toggle(){}},firstChild:{}};
 const c=vm.createContext({document:{hidden:false},tone:(...v)=>tones.push(v),$:()=>node,
 state:{member:true,ownTurn:true,ticket:1},lastTick:'',muted:false,remaining:()=>c.left,expired:true});
 vm.runInContext(sfx+ticks,c);
 for(const bid of [null,{passed:[]}]){
  c.state.ticket++;c.state.bid=bid;tones.length=0;
  for(let i=10000;i>=0;i-=50){c.left=i;c.tick()}
  assert.deepEqual(tones,Array(bid?3:5).fill(soft));assert.equal(node.firstChild.textContent,'…');
 }
});