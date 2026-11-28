import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const source=webSource('ui-baloot.js');
const watcher=source.slice(source.indexOf(' function watchSeatAvailable(){'),source.indexOf(' async function join(id,'));
const choices=source.slice(source.indexOf(' function bidChoices('),source.indexOf(' function render(){'));
function fixture(){
 let uid='viewer',serial=0;const timers=new Map(),sent=[],toasts=[],renders=[],root={hidden:false};
 const B={selected:'baloot',state:{room:'TEST1234',seq:1,me:-1,mode:'friendly',seats:[{uid:'p0'},{uid:'p1'},{uid:null,bot:true,vacant:true},{uid:'p3'}],game:{phase:'play'}},room:{ready:true,closed:false,uid,path:'/baloot/room/TEST1234',options:{spectate:true,sessionToken:'watcher_session_token_1234'},ws:{readyState:1,send:raw=>sent.push(JSON.parse(raw))}}};
 const c={B,document:{hidden:false},user:()=>uid?{uid}:null,$:()=>root,crypto:{randomUUID:()=>'request-'+(++serial)},setTimeout:(fn,ms)=>{const key=++serial;timers.set(key,{fn,ms});return key;},clearTimeout:key=>timers.delete(key),toast:text=>toasts.push(text),render:()=>renders.push(c.watchSeatHTML()),btn:(text,action,cls,attrs='')=>'<button '+attrs+'>'+text+'</button>',sendRoom:m=>{if(!B.room?.ready)return false;sent.push(m);return true;},connect:()=>{throw Error('must retain the spectator socket');},goHome:()=>{throw Error('must retain table view');},leaveLocal:()=>{throw Error('must retain table view');}};
 vm.createContext(c);vm.runInContext(watcher+choices,c);
 return {B,c,sent,toasts,renders,timers,root,set uid(v){uid=v;},message(m){const handled=c.receiveWatchSeat(m);if(!handled&&m.type==='state'&&m.seq>=B.state.seq){B.state=m;c.render();}return handled;},state(extra={}){return {...structuredClone(B.state),type:'state',seq:B.state.seq+1,...extra};},timeout(){for(const [key,timer]of [...timers]){timers.delete(key);timer.fn();}}};
}

test('click preserves spectator/table/socket and continuous progress until accepted state',()=>{
 const f=fixture(),link=f.B.room,state=f.B.state;assert.equal(f.c.joinFromWatch(),true);
 assert.equal(f.B.room,link);assert.equal(f.B.state,state);assert.equal(f.B.state.me,-1);assert.equal(f.root.hidden,false);
 assert.match(f.c.watchSeatHTML(),/جارٍ الانضمام/);assert.match(f.c.watchSeatHTML(),/disabled aria-busy="true"/);
 assert.equal(f.sent.length,1);assert.equal(f.sent[0].type,'joinSeat');assert.equal(f.c.joinFromWatch(),false);
 for(let n=0;n<3;n++)f.message(f.state());assert.equal(f.sent.length,1);assert.ok(f.B.watchSeatAttempt);assert.match(f.c.watchSeatHTML(),/جارٍ الانضمام/);
 f.message({type:'joinSeatResult',requestId:f.sent[0].requestId,accepted:true});assert.ok(f.B.watchSeatAttempt,'ack waits for authoritative seat view');assert.equal(f.B.state.me,-1);
 f.message(f.state({type:'state',me:2}));assert.equal(f.B.watchSeatAttempt,null);assert.equal(f.B.room,link);assert.equal(f.B.room.options.spectate,false);assert.equal(f.B.state.me,2);assert.equal(f.timers.size,0);assert.equal(f.c.watchSeatHTML(),'');
});

test('full/raced seat returns to watching and suppresses stale vacancy invitation',()=>{
 const f=fixture();f.c.joinFromWatch();f.message({type:'joinSeatResult',requestId:f.sent[0].requestId,accepted:false,error:'المقعد غير متاح الآن؛ نواصل المشاهدة'});
 assert.equal(f.B.watchSeatAttempt,null);assert.equal(f.B.state.me,-1);assert.equal(f.B.room.options.spectate,true);assert.equal(f.c.watchSeatHTML(),'');assert.equal(f.c.joinFromWatch(),false);assert.equal(f.sent.length,1);
 const full=f.state({type:'state'});full.seats[2]={uid:'winner',bot:false};f.message(full);assert.equal(f.c.watchSeatAvailable(),false);
 const open=f.state({type:'state'});open.seats[1]={uid:null,bot:true,vacant:true};f.message(open);assert.equal(f.c.watchSeatAvailable(),true);
});

for(const outcome of ['old-server-error','timeout'])test(`${outcome} finishes progress locally without reconnecting or resending admission`,()=>{
 const f=fixture(),link=f.B.room;f.c.joinFromWatch();
 if(outcome==='timeout')f.timeout();else f.message({type:'error',error:'طلب غير معروف'});
 assert.equal(f.B.watchSeatAttempt,null);assert.equal(f.B.room,link);assert.equal(f.B.state.me,-1);assert.equal(f.c.watchSeatHTML(),'');assert.equal(f.sent.filter(m=>m.type==='joinSeat').length,1);assert.equal(f.toasts.length,1);
 if(outcome==='timeout')assert.equal(f.sent.at(-1).type,'sync');
});

test('transport reconnect retries the same pending request once on new socket',()=>{
 const f=fixture();f.c.joinFromWatch();const id=f.sent[0].requestId;f.B.room.ws={readyState:1};f.message(f.state({type:'state'}));f.message(f.state({type:'state'}));
 assert.equal(f.sent.length,2);assert.equal(f.sent[1].requestId,id);assert.equal(f.B.state.me,-1);assert.match(f.c.watchSeatHTML(),/جارٍ الانضمام/);
});

test('stale results, stale states and changed identity cannot accept the pending request',()=>{
 const f=fixture();f.c.joinFromWatch();f.message({type:'joinSeatResult',requestId:'old-request',accepted:true});assert.equal(f.B.room.options.spectate,true);assert.ok(f.B.watchSeatAttempt);
 f.message(f.state({type:'state',me:2,seq:0}));assert.equal(f.B.state.me,-1);assert.ok(f.B.watchSeatAttempt);
 f.uid='different-account';f.message({type:'joinSeatResult',requestId:f.sent[0].requestId,accepted:true});assert.equal(f.B.room.options.spectate,true);
});

test('late accepted state after timeout still uses authoritative player view',()=>{
 const f=fixture();f.c.joinFromWatch();f.timeout();f.message(f.state({type:'state',me:2}));assert.equal(f.B.state.me,2);assert.equal(f.B.room.options.spectate,false);assert.equal(f.c.watchSeatHTML(),'');
});

test('explicit cancellation sends one leave on the original socket and destroys progress timer',()=>{
 const f=fixture();f.c.joinFromWatch();f.c.cancelWatchSeatAttempt();f.c.cancelWatchSeatAttempt();
 assert.equal(f.B.watchSeatAttempt,null);assert.equal(f.timers.size,0);assert.deepEqual(f.sent.map(m=>m.type),['joinSeat','leave']);
});

test('Hokum response UI suppresses only pass-only no-ops and preserves direct Sun, Ashkal and confirmation',()=>{
 const {c}=fixture();const g={bidStage:'overcall',offer:{kind:'hokum'},bidOptions:['pass']};assert.deepEqual([...c.bidChoices(g)],[]);
 for(const opts of [['pass','sun'],['sun'],['pass','ashkal']])assert.deepEqual([...c.bidChoices({...g,bidOptions:opts})],opts);
 assert.deepEqual([...c.bidChoices({...g,bidStage:'confirm',bidOptions:['hokum']})],['hokum']);assert.deepEqual([...c.bidChoices({...g,bidStage:'offer'})],['pass']);
 assert.match(source,/if\(kind==='room'&&receiveWatchSeat\(m\)\)return/);assert.match(source,/<strong>العب أون لاين<\/strong>/);assert.doesNotMatch(source,/<strong>العب الآن<\/strong>/);
});
