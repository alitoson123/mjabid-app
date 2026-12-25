import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webSource,coreSource} from './helpers/source.mjs';
const code=webSource('ui-session-return.js');
function fixture(){
 let now=100000,serial=0,ready=false,eligible=true;const jobs=new Map(),calls={away:[],returned:[],suspended:0,connected:0,resumed:0,expired:[],invalidated:0,hidden:0,prompt:null,deadline:null};
 let identity={uid:'alice',room:'table',match:'table|1',token:'entry-token-123456789'};
 const c={document:{hidden:false},Date:{now:()=>now},crypto:{randomUUID:()=>('random_'+(++serial)).padEnd(24,'0')},setTimeout:(fn,ms)=>{const id=++serial;jobs.set(id,{at:now+ms,fn});return id;},clearTimeout:id=>jobs.delete(id),UIConnectionQuality:{showReturnPrompt:o=>{calls.prompt=o;calls.deadline=o.deadline;},hideReturnPrompt:()=>{calls.hidden++;calls.prompt=null;},setReturnPending:(pending,message)=>{calls.pending=pending;calls.message=message;},updateReturnDeadline:d=>calls.deadline=Math.min(calls.deadline,d)}};c.window=c;vm.runInNewContext(code,c);
 const api=c.UISessionReturn;api.configure('test',{identity:()=>identity,eligible:()=>eligible,away:m=>calls.away.push(m),suspend:()=>{calls.suspended++;ready=false;},reconnect:()=>calls.connected++,sendReturn:m=>{if(!ready)return false;calls.returned.push(m);return true;},resumed:()=>calls.resumed++,expire:reason=>calls.expired.push(reason),invalidated:()=>calls.invalidated++});
 return {api,c,calls,get identity(){return identity;},set identity(v){identity=v;},set ready(v){ready=v;},set eligible(v){eligible=v;},get now(){return now;},advance(ms,run=true){now+=ms;if(run)for(const [id,job] of [...jobs])if(job.at<=now){jobs.delete(id);job.fn();}},away(){c.document.hidden=true;return api.background('test');},foreground(){c.document.hidden=false;return api.foreground('test');},lease(extra={}){return {type:'state',now,sessionReturn:{...identity,awayId:calls.away.at(-1)?.awayId||'server_fallback_12345',until:160000,serverNow:now,...extra}};},ack(){const m=calls.returned.at(-1);api.handle('test',{...m,type:'sessionReturned'});}};
}
test('cold start contains no restoration and has no timer or room entry',()=>{const f=fixture();assert.equal(f.api.foreground('test'),false);assert.equal(f.calls.connected,0);assert.equal(f.api.blocked('test'),false);});
test('lobby, queue and spectator do not acquire active-game grace',()=>{const f=fixture();f.eligible=false;assert.equal(f.away(),false);assert.equal(f.calls.away.length,0);});
test('first departure keeps a fixed sixty-second deadline; duplicate lifecycle events never extend it',()=>{const f=fixture();f.away();f.advance(12000);f.away();f.foreground();assert.equal(f.calls.away.length,1);assert.equal(f.calls.deadline,160000);assert.equal(f.api.resumeFields('test',f.identity.token,f.identity.match).remainingMs,48000);});
test('Return waits for authenticated state, lease and explicit acknowledgement',()=>{const f=fixture();f.away();f.advance(15000);f.foreground();f.calls.prompt.onReturn();assert.equal(f.calls.returned.length,0);assert.equal(f.api.blocked('test'),true);f.ready=true;f.api.handle('test',f.lease());assert.equal(f.calls.returned.length,1);assert.equal(f.api.blocked('test'),true);f.ack();assert.equal(f.calls.resumed,1);assert.equal(f.api.blocked('test'),false);});
test('stale token, match or lease acknowledgements cannot restore a seat',()=>{const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();const m=f.calls.returned[0];for(const bad of [{token:'wrong'},{match:'other'},{awayId:'old'}])f.api.handle('test',{...m,...bad,type:'sessionReturned'});assert.equal(f.calls.resumed,0);f.ack();assert.equal(f.calls.resumed,1);});
test('another background while Return acknowledgement is pending resets send guard without extending time',()=>{const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();assert.equal(f.calls.returned.length,1);f.advance(10000);assert.equal(f.calls.returned.length,2);assert.deepEqual(f.calls.returned[0],f.calls.returned[1]);f.away();f.advance(6000);assert.equal(f.calls.returned.length,2);f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();assert.equal(f.calls.returned.length,3);assert.equal(f.calls.deadline,160000);});
test('expired hidden timer relinquishes once and no subsequent foreground rejoins',()=>{const f=fixture();f.away();f.advance(60000);assert.equal(f.calls.expired.length,1);assert.equal(f.foreground(),false);assert.equal(f.calls.connected,0);});
test('OS timer suspension is resolved from wall clock before any reconnect',()=>{const f=fixture();f.away();f.advance(70000,false);assert.equal(f.foreground(),true);assert.equal(f.calls.expired.length,1);assert.equal(f.calls.connected,0);});
test('remaining lease only shortens deadline and updates visible countdown',()=>{const f=fixture();f.away();f.foreground();f.api.handle('test',f.lease({until:145000}));assert.equal(f.calls.deadline,145000);f.api.handle('test',f.lease({until:999999}));assert.equal(f.calls.deadline,145000);f.advance(45000);assert.equal(f.calls.expired.length,1);});
test('explicit home choice relinquishes and destroys pending restoration',()=>{const f=fixture();f.away();f.foreground();f.calls.prompt.onLeave();assert.equal(f.calls.expired[0],'غادرت الجلسة');assert.equal(f.api.foreground('test'),false);});
test('account or room change discards old intent without sending on new identity',()=>{const f=fixture();f.away();f.identity={...f.identity,uid:'bob'};f.foreground();assert.equal(f.calls.returned.length,0);assert.equal(f.calls.invalidated,1);assert.equal(f.calls.expired.length,0);});
test('authoritative new match cannot silently unlock an old table with stopped timers',()=>{const f=fixture();f.away();f.identity={...f.identity,match:'table|2'};assert.equal(f.api.handle('test',{type:'state'}),true);assert.equal(f.calls.invalidated,1);assert.equal(f.api.blocked('test'),false);});
test('foreground transient disconnect is restored without unnecessary departure dialog',()=>{const f=fixture();f.ready=true;const msg=f.lease();f.api.handle('test',msg);f.api.handle('test',msg);assert.equal(f.calls.returned.length,1);assert.equal(f.calls.prompt,null);f.ack();assert.equal(f.calls.resumed,1);});
test('hidden state does not auto-confirm departure',()=>{const f=fixture();f.c.document.hidden=true;f.ready=true;f.api.handle('test',f.lease());assert.equal(f.calls.returned.length,0);});
test('reconnect failure permits retransmission without extending deadline',()=>{const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();f.api.disconnected('test');assert.equal(f.calls.pending,false);f.calls.prompt.onReturn();assert.equal(f.calls.returned.length,2);assert.equal(f.calls.deadline,160000);});
test('server expiry must match same current token, match and departure id',()=>{const f=fixture();f.away();const lease=f.lease().sessionReturn;f.api.handle('test',{...lease,awayId:'stale',type:'sessionReturnExpired'});assert.equal(f.calls.expired.length,0);f.api.handle('test',{...lease,type:'sessionReturnExpired'});assert.equal(f.calls.expired.length,1);});
test('server rejection reports server reason and stops retries',()=>{const f=fixture();f.away();f.api.handle('test',{...f.identity,type:'sessionReturnRejected',error:'انتهت الجلسة'});assert.deepEqual(f.calls.expired,['انتهت الجلسة']);assert.equal(f.foreground(),false);});
test('missing lease preserves intended awayId and remaining time for safe reconnect fallback',()=>{const f=fixture();f.away();f.advance(32000);const resume=f.api.resumeFields('test',f.identity.token,f.identity.match);assert.equal(resume.awayId,f.calls.away[0].awayId);assert.equal(resume.remainingMs,28000);f.foreground();f.calls.prompt.onReturn();assert.equal(f.calls.returned.length,0);});
test('successful return allows a later distinct sixty-second departure',()=>{const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();f.ack();f.advance(20000);f.away();f.foreground();assert.equal(f.calls.deadline,180000);assert.notEqual(f.calls.away[0].awayId,f.calls.away[1].awayId);});


test('leaving while WebSocket is disconnected sends an authenticated departure for the old room',async()=>{
 const source=coreSource(),start=source.indexOf('function uiOnlineLeaveFallback('),end=source.indexOf('function leaveOnline(){',start),requests=[];
 let release;const token=new Promise(r=>release=r),alice={uid:'alice'},ctx={ONL:{active:true,transport:'ws',ws:{readyState:3},pid:'old-seat',room:'cm-old'},FB:{user:alice},oBase:()=> 'https://fixture/ws/cm-old',oWatchQuery:()=>'',uiBoundedIdToken:user=>{assert.equal(user,alice);return token;},fetch:async(url,options)=>{requests.push({url,options});},JSON,encodeURIComponent};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
 const pending=ctx.uiOnlineLeaveFallback({type:'leave'});ctx.ONL={active:true,room:'cm-new',pid:'new-seat'};ctx.FB.user={uid:'bob'};release('alice-token');await pending;
 assert.equal(requests.length,1);assert.equal(requests[0].url,'https://fixture/ws/cm-old?send=1&pid=old-seat');assert.equal(requests[0].options.headers.authorization,'Bearer alice-token');assert.equal(JSON.parse(requests[0].options.body).idToken,'alice-token');
});
test('a healthy WebSocket leave needs no duplicate HTTP departure',()=>{
 const source=coreSource(),start=source.indexOf('function uiOnlineLeaveFallback('),end=source.indexOf('function leaveOnline(){',start);
 const ctx={ONL:{active:true,transport:'ws',ws:{readyState:1}},FB:{user:{uid:'alice'}},uiBoundedIdToken:()=>{throw Error('unnecessary token fetch');}};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);assert.equal(ctx.uiOnlineLeaveFallback({type:'leave'}),undefined);
});

test('one explicit return retransmits the same authenticated departure until confirmation',()=>{
 const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();
 f.advance(3100);assert.equal(f.calls.returned.length,2);assert.deepEqual(f.calls.returned[0],f.calls.returned[1]);
 f.ack();f.ack();f.advance(60000);assert.equal(f.calls.resumed,1);assert.equal(f.calls.expired.length,0);assert.equal(f.calls.returned.length,2);
});
test('no acknowledgement restores the manual retry button without releasing control or prolonging the lease',()=>{
 const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();
 f.advance(3000);f.advance(5000);f.advance(7500);assert.equal(f.calls.pending,false);assert.equal(f.calls.resumed,0);
 assert.equal(f.calls.deadline,160000);assert.equal(f.calls.returned.length,3);assert.equal(f.api.blocked('test'),true);
 f.calls.prompt.onReturn();f.ack();assert.equal(f.calls.resumed,1);
});
test('return timers never send into another account or room',()=>{
 const f=fixture();f.away();f.foreground();f.ready=true;f.api.handle('test',f.lease());f.calls.prompt.onReturn();
 f.identity={...f.identity,room:'other'};f.advance(5000);assert.equal(f.calls.returned.length,1);
});
test('an authoritative result dismisses a pending return for the same match only',()=>{
 const f=fixture();f.away();f.foreground();f.calls.prompt.onReturn();
 const over={type:'state',status:'over',result:{winnerTeam:0},sessionMatch:'another'};
 f.api.handle('test',over);assert.equal(f.api.blocked('test'),true);
 assert.equal(f.api.handle('test',{...over,sessionMatch:f.identity.match}),false);
 assert.equal(f.api.blocked('test'),false);f.advance(70000);assert.equal(f.calls.expired.length,0);assert.equal(f.calls.resumed,0);
});
