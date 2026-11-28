const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const web=process.env.MAJABEED_WEB_ROOT||path.resolve(__dirname,'../www'),source=fs.readFileSync(path.join(web,'game-core.js'),'utf8');
function cut(a,b){const start=source.indexOf(a),end=source.indexOf(b,start+a.length);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
function profileFixture({failRead=false,failWrite=false,missing=false,defer=false}={}){
 const saved=new Map([['wb-name','test'],['wb-avatar','avatars/avatar_1.png']]),writes=[];let cloud={name:'Cloud',avatar:'https://example.test/avatar.jpg'},resolveRead;
 const user={uid:'account',email:'a@example.test'},doc=()=>({exists:!missing,data:()=>({...cloud}),metadata:{fromCache:false}});
 const ref={get:async options=>{assert.equal(options.source,'server');if(defer)return new Promise(r=>resolveRead=r);if(failRead)throw Error('offline');return doc();},set:async data=>{writes.push({...data});if(failWrite)throw Error('denied');cloud={...cloud,...data};}};
 const context=vm.createContext({console:{warn(){}},setTimeout,clearTimeout,Map,Promise,Date,JSON,
 localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,String(v))},
 FB:{ready:true,user,auth:{currentUser:user},db:{collection:()=>({doc:()=>ref})}},UI_COST:{generation:1},UI_WALLET:{revision:1},uiWalletForAccount:()=>1,uiWalletRememberProfile(){}});
 vm.runInContext(cut('async function uiReadPlayerProfile(uid){','function uiProfileLoadFailed(user){')+cut('const CLOUD_KEYS=','/* v339: UI-only read budgets;'),context);
 return {context,saved,writes,cloud:()=>cloud,resolve:()=>resolveRead(doc())};
}
test('returning account loads its uploaded picture from server, and logout/login preserves it',async()=>{
 const f=profileFixture();await f.context.fbLoadProfile('account');assert.equal(f.saved.get('wb-avatar'),'https://example.test/avatar.jpg');
 f.saved.set('wb-avatar','https://example.test/new.jpg');assert.equal(await f.context.fbSaveProfile(true),true);
 f.saved.delete('wb-avatar');await f.context.fbLoadProfile('account');assert.equal(f.saved.get('wb-avatar'),'https://example.test/new.jpg');
 assert.ok(f.writes.every(w=>!['gold','rank','games','wins'].some(k=>k in w)));
});
test('network failure is distinct from a missing account and cannot save a fallback avatar',async()=>{
 const f=profileFixture({failRead:true});assert.equal(await f.context.fbLoadProfile('account'),undefined);
 assert.equal(await f.context.fbSaveProfile(true),false);assert.equal(f.writes.length,0);
 assert.equal(f.saved.get('wb-avatar'),'avatars/avatar_1.png');
});
test('only confirmed missing profile permits initial creation and retains selected avatar',async()=>{
 const f=profileFixture({missing:true});assert.equal(await f.context.fbLoadProfile('account'),null);
 f.saved.set('wb-avatar','https://example.test/chosen.jpg');assert.equal(await f.context.fbSaveProfile(true),true);
 assert.equal(f.cloud().avatar,'https://example.test/chosen.jpg');
});
test('failed writes are reported instead of silently claiming the avatar was saved',async()=>{
 const f=profileFixture({failWrite:true});await f.context.fbLoadProfile('account');f.saved.set('wb-avatar','new');
 assert.equal(await f.context.fbSaveProfile(true),false);assert.equal(f.writes.length,2);assert.notEqual(f.cloud().avatar,'new');
});
test('a delayed account read cannot replace the next account picture',async()=>{
 const f=profileFixture({defer:true});const task=f.context.fbLoadProfile('account');await flush();
 f.context.FB.user={uid:'other'};f.saved.set('wb-avatar','other-picture');f.resolve();
 assert.equal(await task,undefined);assert.equal(f.saved.get('wb-avatar'),'other-picture');
});
test('duplicate confirmed saves do not add writes',async()=>{
 const f=profileFixture();await f.context.fbLoadProfile('account');await f.context.fbSaveProfile(true);await f.context.fbSaveProfile(true);assert.equal(f.writes.length,1);
});
test('an older session read cannot overwrite a fresh session of the same account',async()=>{
 const f=profileFixture({defer:true});const task=f.context.fbLoadProfile('account');await flush();
 f.context.UI_COST.generation++;f.saved.set('wb-avatar','new-session');f.resolve();await task;
 assert.equal(f.saved.get('wb-avatar'),'new-session');assert.equal(f.context.FB.profileReadyUid,null);
});
for(const saved of [true,false])test(`logout ${saved?'finishes after confirmed save':'keeps the account and avatar when saving fails'}`,async()=>{
 const button={},removed=[],messages=[];let signouts=0;
 const ctx=vm.createContext({$:()=>button,confirm:()=>true,uiWaitForProfileSave:async()=>saved,
 FB:{ready:true,user:{uid:'account'},auth:{signOut:async()=>{signouts++;}}},CLOUD_KEYS:['avatar'],
 localStorage:{removeItem:k=>removed.push(k)},show(){},toast2:m=>messages.push(m)});
 vm.runInContext(cut("$('#pfOut').onclick=async()=>{","$('#pfDeleteAcc').onclick="),ctx);await button.onclick();
 assert.equal(signouts,saved?1:0);assert.equal(removed.includes('wb-avatar'),saved);
 if(!saved){assert.equal(ctx.FB.user.uid,'account');assert.match(messages[0],/تعذّر حفظ/);}
});
function friendsFixture({defer=false}={}){
 let resolves=[],reads=0,active=0,peak=0;const rows=new Map(),status={textContent:''},friends=Array.from({length:12},(_,i)=>({uid:'f'+i,pid:'p'+i,name:'قديم',ava:'old',username:'old'}));
 const c=vm.createContext({window:{},Date,Map,Set,Promise,JSON,CSS:{escape:x=>x},FB:{user:{uid:'account'}},UI_COST:{generation:1},ensureFB:async()=>true,friendGame:()=> 'majabeed',
 document:{querySelector:selector=>{if(!rows.has(selector))rows.set(selector,{outerHTML:''});return rows.get(selector);}},
 $:s=>s==='#friends'?{classList:{contains:()=>false}}:status,
 uiReadPlayerProfile:async uid=>{reads++;active++;peak=Math.max(peak,active);if(defer)await new Promise(r=>resolves.push(r));active--;return {exists:true,data:()=>({name:'جديد '+uid,avatar:'new.jpg',username:'new_'+uid,activeRoom:'room',activeSince:Date.now()})};},
 esc:s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),avatarHTML:()=>'',uiWatchIcon:()=>''});
 vm.runInContext(cut('const UI_FRIEND_PROFILES=new Map();','// ابدأ مزامنة الأصدقاء')+'\nlet friendStatusSerial=0;\n'+cut('async function refreshFriendsActiveStatus(fl,force=false){','const UI_FRIEND_REMOVALS=')+'\nglobalThis.setFriends=f=>FB_FRIENDS=f;globalThis.cache=UI_FRIEND_PROFILES;',c);
 c.setFriends(friends);return {c,friends,rows,status,reads:()=>reads,peak:()=>peak,resolve:()=>{const r=resolves;resolves=[];r.forEach(x=>x());}};
}
test('friend identities refresh from player profiles and newer names survive old friendship snapshots',async()=>{
 const f=friendsFixture();await f.c.refreshFriendsActiveStatus(f.friends);assert.equal(f.c.FR,undefined);
 assert.equal(f.c.uiFriendIdentity(f.friends[0]).name,'جديد f0');assert.equal(f.c.uiFriendIdentity(f.friends[0]).ava,'new.jpg');
 assert.match([...f.rows.values()][0].outerHTML,/جديد f0/);assert.match([...f.rows.values()][0].outerHTML,/data-friend-profile="f0"/);
 await f.c.refreshFriendsActiveStatus(f.friends);assert.equal(f.reads(),12);
 await f.c.refreshFriendsActiveStatus(f.friends,true);assert.equal(f.reads(),24);assert.ok(f.peak()<=6);
});
test('late identity responses are ignored after account switch',async()=>{
 const f=friendsFixture({defer:true});const task=f.c.refreshFriendsActiveStatus(f.friends);await flush();f.c.FB.user={uid:'other'};f.c.UI_COST.generation++;f.resolve();await task;
 assert.equal(f.c.cache.size,0);assert.equal(f.rows.size,0);
});
test('friend profile buttons and names escape markup; signed-out fallback is safe',()=>{
 const f=friendsFixture();assert.match(f.c.frRow({uid:'a"<',pid:'p',name:'<img onerror=x>',username:'x'},null),/&lt;img/);
 assert.doesNotMatch(f.c.frRow({uid:'a',name:'<img onerror=x>'},null),/<img onerror/);
 f.c.FB.user=null;assert.equal(f.c.uiFriendIdentity(f.friends[0]).name,'قديم');
});
