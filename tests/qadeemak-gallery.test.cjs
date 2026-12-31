'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const gallery=fs.readFileSync(path.join(__dirname,'../www/khatfa/gallery.js'),'utf8');
const old='Sun, 27 Dec 2026 20:59:59 GMT';
const cutoff='2026-12-28T00:00:00+03:00';
const account=(uid='alice',creationTime=old)=>({uid,isAnonymous:false,metadata:{creationTime}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function setup(t,user=account(),prefs={}){
 const dom=new JSDOM('<section id="uiThemesPanel"></section>',{url:'https://local.invalid/',runScripts:'outside-only'});
 const w=dom.window;
 t.after(()=>w.close());
 Object.assign(w.localStorage,prefs);
 const $=selector=>w.document.querySelector(selector);
 const calls=[],events=[],wallets=[],toasts=[];
 let schedules=0;
 const server={equipped:'mashab',rented:new Set(),offline:false};
 Object.assign(w,{
   FB:{user},GAME_SRV:'mock.invalid',ST:{n:()=>0},uiWalletForAccount:()=>1,
   uiReceiveWallet:wallet=>wallets.push(wallet),uiBoundedIdToken:async()=> 'mock-token',
   toast2:msg=>toasts.push(msg),matchMedia:()=>({matches:true}),MJKhatfa:{schedule(){schedules++}},
   fetch:async(url,options)=>{
     const req=JSON.parse(options.body);
     calls.push(req);
     if(server.offline)throw Error('offline');
     if(req.action==='rent')server.rented.add(req.sceneId);
     if(req.action!=='status')server.equipped=req.sceneId;
     const serverNow=Date.now();
     const scenes=w.KhatfaScenes.items.map(x=>({
       id:x.key,permanent:x.id===9,expiresAt:server.rented.has(x.key)?serverNow+604800000:0
     }));
     if(server.extra)scenes.push({id:'qadeemak',permanent:true,expiresAt:0});
     const reply={ok:true,uid:w.FB.user.uid,serverNow,price:1500,durationMs:604800000,
       selected:server.equipped,scenes,wallet:req.action==='rent'?{gold:500}:null};
     return {ok:true,json:async()=>reply};
   }
 });
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.addEventListener('mj-qadeemak-change',()=>events.push(w.KhatfaScenes.qadeemak()));
 w.eval(gallery);
 const api=w.KhatfaScenes;
 api.render();
 return {w,api,$,calls,wallets,toasts,events,server,schedules:()=>schedules,
   apply:()=>$('.khEquip').click(),preview:n=>$('[data-preview="'+n+'"]').click()};
}

test('Riyadh cutoff, UTC metadata, missing or invalid values, and anonymous accounts',t=>{
 const {api,w,$}=setup(t);
 for(const stamp of [old,'2026-12-27T23:59:59.999+03:00','2026-12-27T20:59:59.999Z']){
   w.FB.user=account('alice',stamp);
   assert.equal(api.access(0),true,stamp);
 }
 for(const stamp of [cutoff,'2026-12-27T21:00:00.000Z','Sun, 27 Dec 2026 21:00:00 GMT',
   '2026-12-28T06:00:00+03:00','',null,'unknown',0,'0','2026','2026-01-01',
   '2026-01-01T05:00:00','2026-02-30T00:00:00Z',{},1234567890]){
   w.FB.user=account('alice',stamp);
   assert.equal(api.access(0),false,String(stamp));
 }
 for(const u of [{...account(),isAnonymous:true},{...account(),metadata:{}},
   {uid:'alice',isAnonymous:false},account(''),null]){
   w.FB.user=u;
   api.render();
   assert.equal(api.equip(0),false);
   assert.equal(api.qadeemak(),false);
   assert.equal($('[data-preview="0"]'),null);
   assert.equal($('.khTitle bdi').textContent,'17');
   assert.equal($('.khPicks').children.length,17);
   assert.equal(w.document.body.textContent.includes('قديمك نديمك'),false);
 }
});

test('first gift preview, swipe and arrows wrap, activation and free fallback are local',t=>{
 const {api,$,calls,wallets,events,schedules,preview,apply}=setup(t);
 assert.equal(api.items.length,17);
 assert.equal(api.freeId,7);
 assert.equal(api.current(),7);
 assert.equal(api.access(7),true);
 assert.equal(api.access(9),true);
 assert.equal(api.qadeemak(),false);
 assert.equal($('.khPicks').firstElementChild.dataset.preview,'0');
 assert.equal($('.khTitle bdi').textContent,'18');
 assert.equal($('.khScene').getAttribute('src'),'qadeemak/preview.webp');
 assert.equal($('figcaption').textContent,'قديمك نديمك');
 assert.match($('.khTitle span').textContent,/هدية دائمة/);
 $('[data-step="-1"]').click();
 assert.equal($('[aria-pressed=true]').dataset.preview,'17');
 const figure=$('figure');
 figure.setPointerCapture=()=>{};
 figure.onpointerdown({isPrimary:true,pointerId:1,clientX:10,clientY:30});
 figure.onpointerup({pointerId:1,clientX:70,clientY:30});
 assert.equal($('[aria-pressed=true]').dataset.preview,'0');
 apply();
 assert.equal($('[aria-current=true]').dataset.preview,'0');
 assert.equal(api.qadeemak(),true);
 assert.equal(api.current(),7);
 assert.equal($('.khEquip').disabled,true);
 preview(9);apply();
 assert.equal(api.qadeemak(),false);
 assert.equal($('[aria-current=true]').dataset.preview,'9');
 assert.equal(api.current(),9);
 assert.deepEqual(events,[true,false]);
 assert.equal(schedules(),2);
 assert.deepEqual(calls,[]);
 assert.deepEqual(wallets,[]);
});

test('selection persists per UID on relaunch and is rechecked after sign-out and changed metadata',t=>{
 const {api,w,$}=setup(t);
 api.equip(0);
 const prefs={...w.localStorage};
 assert.equal(setup(t,account(),prefs).api.qadeemak(),true);
 assert.equal(setup(t,account('alice',cutoff),prefs).api.qadeemak(),false);
 w.FB.user=account('bob');
 api.render();
 assert.equal(api.qadeemak(),false);
 api.equip(0);
 api.equip(9);
 w.FB.user=account('alice');
 assert.equal(api.qadeemak(),true);
 w.FB.user.metadata={};
 api.render();
 assert.equal(api.qadeemak(),false);
 assert.equal($('[data-preview="0"]'),null);
 w.FB.user.metadata.creationTime=old;
 api.render();
 assert.equal(api.qadeemak(),true);
 w.FB.user=null;
 api.render();
 assert.equal(api.qadeemak(),false);
 assert.equal(api.current(),7);
 assert.equal($('[data-preview="0"]'),null);
 w.FB.user=account('bob');
 assert.equal(api.current(),9);
 assert.equal(api.qadeemak(),false);
});

test('gift and Mashab can be selected during status refresh and offline',async t=>{
 const {api,server,calls,preview,apply,$}=setup(t);
 server.offline=true;
 const pending=api.sync();
 assert.equal($('.khEquip').disabled,false);
 apply();
 assert.equal(await pending,false);
 assert.equal(api.qadeemak(),true);
 assert.equal($('.khProblem').textContent,'');
 preview(9);apply();
 assert.equal(api.qadeemak(),false);
 preview(0);apply();
 server.offline=false;
 assert.equal(await api.sync(true),true);
 assert.equal(api.qadeemak(),true);
 assert.equal(api.equip(9),true);
 assert.equal(api.qadeemak(),false);
 assert.deepEqual(calls,[{action:'status'},{action:'status'}]);
});

test('both free scenes switch locally after a failed fetch and emit exactly once per change',async t=>{
 const {api,server,calls,preview,apply,$,events,schedules,wallets}=setup(t);
 server.offline=true;
 assert.equal(await api.sync(),false);
 const start=schedules();
 for(const id of [0,7,0,9,7,9]){
   preview(id);
   assert.equal($('.khEquip').disabled,false);
   assert.equal($('.khEquip').textContent,id?'استخدم هذه الجلسة':'استخدم هديتك');
   apply();
   assert.equal($('[aria-current=true]').dataset.preview,String(id));
   assert.equal(api.qadeemak(),id===0);
   if(id)assert.equal(api.current(),id);
 }
 assert.equal(schedules()-start,6);
 assert.deepEqual(events,[true,false,true,false,false,false]);
 assert.deepEqual(calls,[{action:'status'}]);
 assert.deepEqual(wallets,[]);
 assert.equal(api.access(2),false);
 assert.equal(api.equip(2),false);
});

test('changing a server-equipped rental to either free scene still requires a successful equip',async t=>{
 for(const id of [7,9]){
   const {api,server,calls,preview,apply,wallets}=setup(t);
   server.equipped='camp';server.rented.add('camp');
   assert.equal(await api.sync(),true);
   assert.equal(api.current(),2);
   api.equip(0);server.offline=true;preview(id);apply();await flush();
   assert.equal(api.current(),2);
   assert.equal(api.qadeemak(),true);
   assert.deepEqual(calls.at(-1),{action:'equip',sceneId:'mashab'});
   server.offline=false;apply();await flush();
   assert.equal(api.current(),id);
   assert.equal(api.qadeemak(),false);
   assert.equal(calls.filter(r=>r.action==='equip').length,2);
   assert.deepEqual(wallets,[]);
 }
});

test('existing rental remains server-owned, offline failures preserve the gift, expiry and renewal require confirmation',async t=>{
 const {api,server,$,preview,apply,wallets,calls}=setup(t);
 server.rented.add('camp');
 await api.sync();
 api.equip(0);
 server.offline=true;
 assert.equal(await api.equip(2),false);
 assert.equal(api.qadeemak(),true);
 server.offline=false;
 assert.equal(await api.equip(2),true);
 assert.equal(api.qadeemak(),false);
 assert.equal(api.current(),2);
 assert.deepEqual(calls.at(-1),{action:'equip',sceneId:'camp'});
 api.equip(0);
 assert.equal(api.current(),2);
 const before=calls.length;
 assert.equal(api.equip(2),true);
 assert.equal(calls.length,before);
 api.equip(0);
 server.rented.clear();
 await api.sync(true);
 assert.equal(api.qadeemak(),true);
 assert.equal(api.current(),7);
 assert.equal(api.equip(2),false);
 preview(2);apply();
 assert.equal($('#khRentConfirm').open,true);
 $('[data-back]').click();
 assert.deepEqual(wallets,[]);
 assert.equal(api.qadeemak(),true);
 apply();
 $('[data-approve]').click();
 await flush();
 assert.equal(api.qadeemak(),false);
 assert.equal(api.current(),2);
 assert.equal(wallets.length,1);
 assert.equal(calls.filter(c=>c.action==='rent').length,1);
 assert.match(calls.at(-1).requestId,/^[\w-]{16,80}$/);
 assert.deepEqual(calls.at(-1),{action:'rent',sceneId:'camp',requestId:calls.at(-1).requestId,maxPrice:1500,durationMs:604800000});
});

test('stale confirmations cannot cross accounts and the 17-item response contract is unchanged',async t=>{
 const {api,w,server,$,calls,preview,apply}=setup(t);
 await api.sync();
 preview(1);apply();
 assert.equal($('#khRentConfirm').open,true);
 w.FB.user=account('new',cutoff);
 $('[data-approve]').click();
 await flush();
 assert.equal(calls.some(c=>c.action==='rent'),false);
 assert.equal($('[data-preview="0"]'),null);
 server.extra=true;
 assert.equal(await api.sync(true),false);
 assert.equal(api.current(),7);
 assert.equal(api.access(0),false);
});
