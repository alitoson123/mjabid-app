import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {webSource,webRoot} from './helpers/source.mjs';

function fixture({uid='old',storage=new Map(),brokenStorage=false}={}){
 const nodes=new Map(),events=new Map(),timers=new Set(),messages=[];
 let context;
 function node(id,hidden=false){
  if(nodes.has(id))return nodes.get(id);
  const classes=new Set(hidden?['hidden']:[]),n={id,tagName:'DIV',hidden:false,isConnected:true,inert:false,disabled:false,dataset:{},style:{},children:[],attrs:{},scrollTop:0,
   classList:{add(...a){a.forEach(x=>classes.add(x));},remove(...a){a.forEach(x=>classes.delete(x));},contains:x=>classes.has(x)},
   setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},addEventListener(k,f){this['on'+k]=f;},
   querySelector(q){if(q.startsWith('#'))return node(q.slice(1));return node(q==='[role="progressbar"]'?'progress':q==='i'?'progressFill':q==='h2'?'title':q);},
   querySelectorAll(){return [node('rulesX'),node('mjLessonPrevious'),node('rulesOk')].filter(x=>!x.disabled);},
   append(x){this.children.push(x);},focus(){context.document.activeElement=this;},matches(q){return q==='.navBtn.on'&&classes.has('on');},
   closest(){return this;},click(){const e={target:this,stopped:false,preventDefault(){},stopImmediatePropagation(){this.stopped=true;}};events.get('click')?.(e);if(!e.stopped)this.onclick?.();},innerHTML:''};
  nodes.set(id,n);return n;
 }
 for(const id of ['rules','game','onl','match','blGame','inviteBar'])node(id,true);
 const frame=node('frame'),body=node('body');body.children=[frame,node('otherOverlay'),node('script')];node('script').tagName='SCRIPT';
 const document={hidden:false,body,activeElement:node('trigger'),getElementById:id=>nodes.get(id)||null,addEventListener(k,f){events.set(k,f);}};
 const window={location:{search:''},localStorage:{getItem(k){if(brokenStorage)throw Error('blocked');return storage.get(k)??null;},setItem(k,v){if(brokenStorage)throw Error('blocked');storage.set(k,v);}},addEventListener(k,f){events.set(k,f);},MajabeedBaloot:{state:{selected:'majabeed'}}};
 context={document,window,FB:{user:{uid}},ONL:{active:false},MATCH:{on:false},INV:null,UI_NAV:{screen:'home'},toast2:m=>messages.push(m),setInterval(f){timers.add(f);return f;},clearInterval:f=>timers.delete(f)};
 vm.createContext(context);vm.runInContext(webSource('ui-rules-tutorial.js'),context);
 const api=window.MajabeedTutorial,complete=()=>{for(let i=0;i<12;i++)node('rulesOk').onclick();};
 return {api,context,node,nodes,events,storage,messages,complete,tick:()=>[...timers].forEach(f=>f()),opened:()=>!node('rules').classList.contains('hidden')};
}

test('existing account with empty storage, zero games or a new device is never automatically eligible',()=>{
 const f=fixture();f.context.FB.user.games=0;f.context.FB.user.profile=null;
 let entered=0;const button=f.node('hOnl');button.onclick=()=>entered++;
 button.click();assert.equal(entered,1);assert.equal(f.opened(),false);assert.equal(f.api.needsIntro(),false);
 const freshDevice=fixture();assert.equal(freshDevice.api.needsIntro(),false);
});
test('a marked new account sees the tutorial before entry and completion resumes exactly once',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');let entries=0;
 const button=f.node('hOnl');button.onclick=()=>entries++;button.click();
 assert.equal(entries,0);assert.equal(f.opened(),true);assert.equal(f.node('rules').dataset.automatic,'true');
 f.complete();assert.equal(entries,1);assert.equal(f.api.needsIntro(),false);assert.equal(f.opened(),false);
 f.node('rulesOk').onclick();assert.equal(entries,1);button.click();assert.equal(entries,2);
 f.api.markNewAccount('new');assert.equal(f.api.needsIntro(),false);
});
test('closing without completing preserves new-account eligibility and does not start play',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');let entries=0;
 f.node('hGroup').onclick=()=>entries++;f.node('hGroup').click();f.node('rulesX').onclick();
 assert.equal(entries,0);assert.equal(f.api.needsIntro(),true);assert.equal(f.opened(),false);
 f.node('hGroup').click();assert.equal(f.opened(),true);
});
test('completion is bound to the account and cannot continue an old account action after switching',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');let entries=0;
 f.node('hOnl').onclick=()=>entries++;f.node('hOnl').click();f.context.FB.user.uid='existing';f.tick();
 assert.equal(f.opened(),false);assert.equal(entries,0);assert.equal(f.api.needsIntro(),false);assert.equal(f.api.needsIntro('new'),true);
});
test('manual replay works for existing accounts and never calls a play action',()=>{
 const f=fixture();assert.equal(f.api.open(),true);f.complete();assert.equal(f.opened(),false);assert.equal(f.api.needsIntro(),false);
 assert.equal(f.api.open(),true);assert.equal(f.node('rules').dataset.stepIndex,'0');f.api.close();
});
test('actual play, matchmaking and Sakka prohibit the Majabeed lesson',()=>{
 for(const type of ['online','matchmaking','local','sakka','ad','entryGate','legacyQueue','signedOut']){
  const f=fixture();if(type==='online')f.context.ONL.active=true;if(type==='matchmaking')f.context.MATCH.on=true;
  if(type==='local')f.node('game').classList.remove('hidden');if(type==='sakka')f.context.window.MajabeedBaloot.state.selected='baloot';if(type==='ad')f.context.window.MajabeedAdSafety={presenting:true};
  if(type==='entryGate')f.context.window.MajabeedEntryGate={busy:true};if(type==='legacyQueue')f.context.QUICK_SEARCH={wanted:true};if(type==='signedOut')f.context.FB.auth={currentUser:null};
  assert.equal(f.api.open(),false,type);
 }
});
test('a pending lesson closes on game entry, backgrounding or route navigation',()=>{
 for(const change of ['game','background','route']){
  const f=fixture();f.api.open();if(change==='game'){f.context.ONL.active=true;f.tick();}else if(change==='background'){f.context.document.hidden=true;f.events.get('visibilitychange')();}else f.events.get('popstate')();assert.equal(f.opened(),false,change);
 }
});
test('lesson restores previous inert state and focus on close',()=>{
 const f=fixture();f.node('otherOverlay').inert=true;f.api.open();assert.equal(f.node('frame').inert,true);
 f.api.close();assert.equal(f.node('frame').inert,false);assert.equal(f.node('otherOverlay').inert,true);assert.equal(f.context.document.activeElement.id,'trigger');
});
test('invitation expiry while reading never acknowledges or joins an expired invitation',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');f.context.INV={room:'r1'};f.node('inviteBar').classList.remove('hidden');let acknowledgements=0;
 f.node('invYes').onclick=()=>acknowledgements++;f.node('invYes').click();assert.equal(acknowledgements,0);
 f.context.INV=null;f.node('inviteBar').classList.add('hidden');f.tick();assert.equal(f.opened(),true);f.complete();
 assert.equal(acknowledgements,0);assert.equal(f.api.needsIntro(),false);assert.equal(f.messages.length,1);
});
test('a replacement invite is never accepted by completion of the previous invitation lesson',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');f.context.INV={room:'r1'};f.node('inviteBar').classList.remove('hidden');let acknowledgements=0;
 f.node('invYes').onclick=()=>acknowledgements++;f.node('invYes').click();f.context.INV={room:'r2'};f.complete();assert.equal(acknowledgements,0);
});
test('a still-valid invitation can resume only after all steps complete',()=>{
 const f=fixture({uid:'new'});f.api.markNewAccount('new');f.context.INV={room:'r1'};f.node('inviteBar').classList.remove('hidden');let acknowledgements=0;
 f.node('invYes').onclick=()=>acknowledgements++;f.node('invYes').click();f.complete();assert.equal(acknowledgements,1);
});
test('navigation changes or removed buttons cannot trigger a stale entry after reading',()=>{
 for(const change of ['route','screen','removed']){
  const f=fixture({uid:'new'});f.api.markNewAccount('new');let entries=0;f.node('hOnl').onclick=()=>entries++;f.node('hOnl').click();
  if(change==='route')f.context.window.location.search='?room=elsewhere';if(change==='screen')f.context.UI_NAV.screen='profile';if(change==='removed')f.node('hOnl').isConnected=false;
  f.complete();assert.equal(entries,0,change);
 }
});
test('unavailable local storage uses session memory without treating another account as new',()=>{
 const f=fixture({uid:'new',brokenStorage:true});assert.equal(f.api.needsIntro(),false);f.api.markNewAccount('new');assert.equal(f.api.needsIntro(),true);
 f.api.open();f.complete();assert.equal(f.api.needsIntro(),false);f.context.FB.user.uid='existing';assert.equal(f.api.needsIntro(),false);
});
test('all 12 steps navigate in order, with bundled original artwork and a final completion',()=>{
 const f=fixture();f.api.open();const ids=[];
 for(let i=0;i<12;i++){
  ids.push(f.node('rules').dataset.step);assert.equal(f.node('rules').dataset.stepIndex,String(i));
  for(const [,asset]of f.node('rulesList').innerHTML.matchAll(/src="([^"]+)"/g)){
   const [file,version]=asset.split('?');
   const full=path.join(webRoot,file);
   assert.equal(fs.existsSync(full),true,asset);
   if(file==='court_JOKER_v352.png'||version!==undefined){
    const hash=createHash('sha256').update(fs.readFileSync(full)).digest('hex');
    assert.equal(asset,file+'?v='+hash.slice(0,12));
    if(file==='court_JOKER_v352.png')assert.equal(hash,'1e3dfe8212047a35f7347c59c4279c0436656ba00ae30bfe44f474a489def394');
   }
  }
  f.node('rulesOk').onclick();
 }
 assert.equal(new Set(ids).size,12);assert.equal(f.opened(),false);
});
