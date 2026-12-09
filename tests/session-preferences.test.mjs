import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../www/ui-session-preferences.js',import.meta.url),'utf8');
const context=vm.createContext({});vm.runInContext(code,context);
const {createPreferences,sanitize}=context.MajabeedSessionPreferences;
const copy=v=>JSON.parse(JSON.stringify(v));
const ranks=[5,12,8,3,11,2,14,9,10,4,6,13,7];
function fixture(){let account='a',time=1000,sets=0;const db=new Map();const storage={getItem:k=>db.get(k)||null,setItem(k,v){sets++;db.set(k,v);}};const api=createPreferences({storage,account:()=>account,now:()=>time,themeAllowed:id=>['theme-persian','theme-midnight'].includes(id)});return {api,db,storage,account:v=>account=v,time:v=>time=v,sets:()=>sets};}
function state(room='one'){return {room,active:true,status:'lobby',you:'p-a',uids:{'p-a':'a'},seats:['p-a'],sessionTheme:'theme-persian',lobby:{creator:'p-a',mode:'solo',isPublic:false,handCards:9,deckOrder:{mode:'fixed',ranks:[...ranks],jokerCount:27,basraCount:10},hideScore:false,friendlyChatEnabled:true,handCardsEditable:true,deckOrderEditable:true,hideScoreEditable:true,friendlyChatEditable:true,sessionThemeEditable:true}};}
function accept(s,m){for(const [k,v]of Object.entries(m))if(!['type','sessionTheme'].includes(k))s.lobby[k]=copy(v);if(m.sessionTheme)s.sessionTheme=m.sessionTheme;}
test('only confirmed owner choices survive a new session and restart, isolated by account and game',()=>{
 const f=fixture(),s=state();f.api.beginMajabeed(s.room);f.api.syncMajabeed(s,()=>assert.fail('no saved config'));
 const chosen={type:'config',mode:'team',isPublic:true,handCards:15,hideScore:true,friendlyChatEnabled:false,deckOrder:{mode:'custom',ranks:[...ranks].reverse(),jokerCount:4,basraCount:12},sessionTheme:'theme-midnight'};
 f.api.noteMajabeed(s,chosen);f.api.syncMajabeed(s,()=>{});assert.equal(f.api.read('majabeed').mode,'solo');accept(s,chosen);f.api.syncMajabeed(s,()=>{});assert.equal(f.api.read('majabeed').mode,'team');
 const restarted=createPreferences({storage:f.storage,account:()=> 'a',themeAllowed:()=>true});let sent=[];const next=state('two');restarted.beginMajabeed(next.room);restarted.syncMajabeed(next,m=>sent.push(copy(m)));restarted.syncMajabeed(next,m=>sent.push(copy(m)));assert.equal(sent.length,1);assert.equal(sent[0].handCards,15);assert.equal(sent[0].tier,null);assert.equal(restarted.read('majabeed').hideScore,true);accept(next,sent[0]);restarted.syncMajabeed(next,()=>{});assert.equal(restarted.read('majabeed').mode,'team');
 assert.deepEqual(copy(f.api.read('baloot')),{});f.account('b');assert.deepEqual(copy(f.api.read('majabeed')),{});f.api.syncMajabeed(s,()=>assert.fail('account switch must not restore'));assert.deepEqual(copy(f.api.read('majabeed')),{});
 f.api.noteMajabeed(s,chosen);f.api.syncMajabeed(s,()=>assert.fail('old verified owner'));assert.deepEqual(copy(f.api.read('majabeed')),{});
});
test('visiting, watching, competitive play and reconnecting never restore a room',()=>{
 const f=fixture(),s=state();for(const v of [s,{...s,room:'cm-test'},{...s,status:'playing'},{...s,spectateOnly:true},{...s,lobby:{...s.lobby,creator:'other'}}])f.api.syncMajabeed(v,()=>assert.fail('not a fresh created room'));
 f.api.beginMajabeed(s.room);const visitor={...s,lobby:{...s.lobby,creator:'other'}};f.api.syncMajabeed(visitor,()=>assert.fail());assert.equal(f.sets(),0);
});
test('whitelist excludes money, room IDs, participants, microphone and consent',()=>{
 const dirty={mode:'team',fee:900,win:1000,tier:{fee:5},gold:123,room:'x',owner:'b',handCards:9,voiceAllowed:true,microphone:true,accepted:true,participants:['a'],sessionToken:'secret',rules:1};
 assert.deepEqual(copy(sanitize('majabeed',dirty)),{voiceAllowed:true,mode:'team',handCards:9});
});
test('malformed storage, invalid deck and inaccessible theme fall back safely; capability locks remain authoritative',()=>{
 const f=fixture();f.db.set('mj-session-preferences:v1:a:majabeed','bad json');assert.deepEqual(copy(f.api.read('majabeed')),{});
 const s=state('private-test');s.lobby.handCardsLocked=true;s.lobby.deckOrderLocked=true;s.lobby.sessionThemeEditable=true;
 assert.deepEqual(copy(f.api.buildMajabeed(s,{handCards:15,deckOrder:{mode:'fixed',ranks,jokerCount:0,basraCount:5},sessionTheme:'theme-flight'})),{});
 s.lobby.handCardsLocked=false;s.lobby.deckOrderLocked=false;const out=copy(f.api.buildMajabeed(s,{handCards:15,deckOrder:{mode:'fixed',ranks,jokerCount:0,basraCount:5}}));assert.equal(out.deckOrder,undefined);assert.equal(out.handCards,15);
 assert.equal(f.api.buildMajabeed(s,{mode:'solo'}).mode,'solo');
 assert.deepEqual(copy(sanitize('majabeed',{handCards:100,deckOrder:{mode:'custom',ranks:Array(13).fill(2),jokerCount:0,basraCount:5}})),{});
 const unavailable=createPreferences({account:()=> 'a',storage:{getItem(){throw Error('denied');},setItem(){throw Error('denied');}}});unavailable.beginMajabeed('x');assert.doesNotThrow(()=>unavailable.syncMajabeed(state('x'),()=>{}));
});
test('unchanged authoritative state does not keep writing localStorage',()=>{const f=fixture(),s=state();f.api.beginMajabeed(s.room);for(let i=0;i<20;i++)f.api.syncMajabeed(s,()=>{});assert.equal(f.sets(),1);});
test('top-level chat snapshot remains supported and stale account snapshots cannot change preferences',()=>{
 const f=fixture(),s=state();delete s.lobby.friendlyChatEnabled;s.friendlyChatEnabled=false;f.api.beginMajabeed(s.room);f.api.syncMajabeed(s,()=>{});assert.equal(f.api.read('majabeed').friendlyChatEnabled,false);
 f.account('b');f.api.noteMajabeed(s,{type:'config',mode:'team'});s.lobby.mode='team';f.api.syncMajabeed(s,()=>{});assert.deepEqual(copy(f.api.read('majabeed')),{});
});
test('Sakka creation restores chat and available theme but honors explicit public/private choice',()=>{
 const f=fixture();f.db.set('mj-session-preferences:v1:a:baloot',JSON.stringify({version:1,settings:{friendlyChatEnabled:false,sessionTheme:'theme-midnight',public:true,voiceAllowed:false}}));
 const m=f.api.prepareSakka({type:'create',public:false,sessionTheme:'theme-persian'});assert.equal(m.public,false);assert.equal(m.friendlyChatEnabled,false);assert.equal(m.sessionTheme,'theme-midnight');f.api.assignedSakka('B1234567');
 const s={room:'B1234567',mode:'friendly',me:0,seats:[{uid:'a'}],owner:'a',public:false,friendlyChatEnabled:false,sessionTheme:'theme-midnight'};f.api.syncSakka(s);assert.equal(f.api.read('baloot').public,false);
 f.api.noteSakka(s,{type:'roomSettings',friendlyChatEnabled:true});f.api.syncSakka(s);assert.equal(f.api.read('baloot').friendlyChatEnabled,false);s.friendlyChatEnabled=true;f.api.syncSakka(s);assert.equal(f.api.read('baloot').friendlyChatEnabled,true);
});
test('voice restores only the permission switch; it never consents, joins or opens the microphone and respects legacy fees',()=>{
 const f=fixture();f.db.set('mj-session-preferences:v1:a:majabeed',JSON.stringify({version:1,settings:{voiceAllowed:true}}));f.api.beginMajabeed('x');let actions=[];const s={context:{game:'majabeed',roomId:'x',accountId:'a'},canManage:true,capability:true,available:true,enabled:false,accepted:false,pending:false,voiceFee:null};
 f.api.syncVoice(s,enabled=>actions.push(enabled));f.api.syncVoice(s,enabled=>actions.push(enabled));assert.deepEqual(actions,[true]);assert.equal(s.accepted,false);assert.equal(s.microphone,undefined);s.enabled=true;f.api.syncVoice(s,()=>assert.fail());assert.equal(f.api.read('majabeed').voiceAllowed,true);
 f.api.beginMajabeed('paid');f.api.syncVoice({...s,enabled:false,context:{...s.context,roomId:'paid'},voiceFee:{paid:false,amount:300}},()=>assert.fail('no automatic paid confirmation'));
 f.api.noteVoice({...s,enabled:true},false);f.api.syncVoice({...s,enabled:true},()=>{});assert.equal(f.api.read('majabeed').voiceAllowed,true);f.api.syncVoice({...s,enabled:false},()=>{});assert.equal(f.api.read('majabeed').voiceAllowed,false);
});
test('voice status emits cannot recursively resubmit settings, and a stale account response is ignored',()=>{
 const f=fixture();f.db.set('mj-session-preferences:v1:a:majabeed',JSON.stringify({version:1,settings:{voiceAllowed:true}}));f.api.beginMajabeed('voice');const s={context:{game:'majabeed',roomId:'voice',accountId:'a'},canManage:true,capability:true,available:true,enabled:false,pending:false};let calls=0;
 function apply(){calls++;f.api.noteVoice(s,true);f.api.syncVoice({...s,pending:true},apply);f.api.syncVoice({...s,pending:false},apply);return Promise.resolve(true);}
 f.api.syncVoice(s,apply);assert.equal(calls,1);f.account('b');f.api.syncVoice({...s,enabled:true},apply);assert.deepEqual(copy(f.api.read('majabeed')),{});
});
