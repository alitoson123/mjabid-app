import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const table=webSource('khatfa/table.js');
const from=table.indexOf('const suitsByMark='),end=table.indexOf('return event;',from);
assert.ok(from>0&&end>from);
const source=table.slice(from,table.indexOf('}',end)+1);
const card=(id,rank=2)=>({id,rank,suit:'♠'});
function model(patch={},member=true,flags={}){
 const v={seats:['a','b','c','d'],names:{},me:'a',mode:'team',turn:'a',phase:'turn',
 turnDeadline:10001,piles:{},field:[],myHand:[card(1)],deckCount:50,...patch};
 const c=vm.createContext({window:{},ONL:{you:'a',view:v,...flags},uiOnlineCanPlay:()=>true,sortHandPriority:x=>x,
 uiPlayerName:(v,id)=>id,oNow:()=>1,pending:null});
 vm.runInContext(source,c);
 return {m:c.project({online:true,member,v}),c};
}
const types=m=>Array.from(m.actions,a=>a.type);
test('only the Khatfa table starts and the home switch is absent',()=>{
 const html=webSource('index.html');
 assert.doesNotMatch(html,/real-v12|data-mode="(?:real|classic)"|mjModeDialog|n-switch|khatfa\/classic\.js/);
 assert.equal(html.match(/src="khatfa\/table\.js/g)?.length,1);
 assert.ok(html.indexOf('khatfa/gallery.js')<html.indexOf('game-core.js'));
 assert.doesNotMatch(table,/window\.MJReal\b/);
});
function gallery(data=new Map()){
 const c=vm.createContext({clearTimeout,window:{},FB:{user:{uid:'a'}},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
 vm.runInContext(webSource('khatfa/gallery.js'),c);
 return {api:c.window.KhatfaScenes,fb:c.FB};
}
for(let i=1;i<=17;i++)test('backdrop '+i+' ignores legacy free flags and requires account access',()=>{
 const data=new Map([['wb-gold','180'],['wb-owned','paid-joker'],['mj.khatfa.backdrop.v2.a',String(i)]]);
 const {api,fb}=gallery(data);
 const main=7;assert.equal(api.items.length,17);assert.equal(api.equip(i),i===main||i===9);
 fb.user.uid='b';assert.equal(api.current(),main);assert.equal(api.access(i),i===main||i===9);
 assert.equal(gallery(data).api.current(),i===9?9:main);
 assert.deepEqual([...data.keys()],['wb-gold','wb-owned','mj.khatfa.backdrop.v2.a',...(i===9?['mj.khatfa.freeScene.a']:[])]);
 assert.equal(data.get('wb-gold'),'180');assert.equal(data.get('wb-owned'),'paid-joker');
});
test('unsupported prior account skin falls back to the free scene',()=>{
 const {api}=gallery(new Map([['mj.khatfa.scene.v1.a.theme-persian','11']]));
 for(const invalid of [0,18,3.5,'2',NaN])assert.equal(api.equip(invalid),false);
 assert.equal(api.current(),7);
});
for(const seats of [['a','b'],['a','b','c','d']]){
 for(let n=1;n<=16;n++)test('hand '+n+' with '+seats.length+' players keeps card identities and hides opponent faces',()=>{
  const myHand=Array.from({length:n},(_,i)=>card(i+40,2+i%13)),h=structuredClone(myHand);
  const {m}=model({seats,myHand,handCounts:{b:n}});
  assert.deepEqual(myHand,h);
  assert.deepEqual(Array.from(m.players[0].hand,c=>c.id),h.map(c=>c.id).reverse());
  assert.equal(m.players[seats.length===2?2:1].hand.length,n);
  assert.equal(m.players[seats.length===2?2:1].hand[0],undefined);
  assert.equal(m.left,50);
  assert.equal(m.actions.length,n);assert.ok(m.actions.every(a=>a.type==='throw'));
 });
}
for(const count of [1,9,10,19,20,29,30,39,40,41,80,100,101])test('pile top stays bound to original card, including paid joker at '+count,()=>{
 const top={...card(201,99),jokerSkin:'bisht'};
 const {m}=model({piles:{b:{count,points:430,top}}});
 assert.equal(m.players[1].count,count);
 assert.equal(m.players[1].top.raw,top);assert.equal(m.players[1].top.raw.jokerSkin,'bisht');
 assert.equal(m.players[1].top.suit,'X');assert.equal(m.players[1].points,430);
});
for(const suit of ['♠','♥','♦','♣'])test('field and hand identity with '+suit,()=>{
 const {m}=model({field:[{...card(290),suit}],myHand:[{...card(301),suit}]});
 assert.equal(m.field[0].raw.suit,suit);assert.deepEqual(types(m),['take']);assert.ok(m.lift.has(301));
});
for(const flags of [{paymentPending:true},{spectateOnly:true},{stateReady:false}])test('blocked by '+Object.keys(flags)[0],()=>{
 assert.deepEqual(types(model({},true,flags).m),[]);
});
test('viewers never inherit cards or actions',()=>{
 const {m}=model({},false);assert.deepEqual(types(m),[]);assert.equal(m.players[0].hand.length,0);
});
test('joker cannot become a discard and the demo never takes priority over the server',()=>{
 const myHand=[card(12,99)];
 assert.deepEqual(types(model({myHand}).m),[]);
 const {m}=model({myHand,field:[card(9,12)],piles:{b:{top:card(18)}}});
 assert.deepEqual(types(m),['take','take']);
});
test('field play and draws use physical card IDs once',()=>{
 const {m,c}=model();
 const next=model({field:[card(1)],myHand:[card(2)]}).m;
 const e=c.changes(m,next);assert.equal(e.type,'throw');assert.equal(e.card.id,1);
 assert.equal(e.drawn.length,1);assert.equal(e.drawn[0].id,2);
 assert.equal(c.changes(next,next).drawn.length,0);
});
for(const n of [1,4,10,40,100])test('bidding shows contested cards and stops before server grace at '+n,()=>{
 const waqf={holder:'b',rank:2,contested:Array.from({length:n},(_,i)=>card(i+7)),deadline:6001,passed:[]};
 const {m,c}=model({phase:'waqf',waqf,canBid:true});
 assert.equal(m.bid.entries.length,n);assert.equal(m.bid.entries.at(-1).card.id,n+6);
 assert.deepEqual(types(m),['bid']);assert.ok(m.canVote);
 assert.deepEqual(types(model({phase:'waqf',waqf:{...waqf,deadline:1001},canBid:true}).m),[]);
 assert.equal(model({seats:['a','b'],phase:'waqf',waqf}).m.canVote,false);
 assert.equal(model({phase:'waqf',waqf:{...waqf,passed:['a']}}).m.canVote,false);
 const next=model({lastSettle:{seq:2,holder:'b',cards:waqf.contested}}).m;
 const e=c.changes(m,next);assert.equal(e.type,'settle');assert.equal(e.won.length,n);
 assert.equal(e.seat,1);assert.notEqual(c.changes(next,next).type,'settle');
});
