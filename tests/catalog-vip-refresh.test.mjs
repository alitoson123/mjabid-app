import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
const source=webSource('ui-sessions-catalog.js');
function fixture({active=false,clientLoaded=true}={}){
 let uid='alice',now=1000,status={uid:'alice',active,expiresAt:5000},scans=0,replacements=0;const observers=[];
 const classList=()=>{const names=new Set();return {add:k=>names.add(k),contains:k=>names.has(k),remove:k=>names.delete(k)};};
 const panel={dataset:{},classList:classList()},list={children:[],querySelectorAll:()=>{scans++;return [...list.children];},insertBefore(node,before){const old=list.children.indexOf(node);if(old>=0)list.children.splice(old,1);const at=before?list.children.indexOf(before):-1;if(at<0)list.children.push(node);else list.children.splice(at,0,node);node.parent=list;}};
 function article(html){return {html,dataset:{sessionId:html.match(/data-session-id="([^"]+)"/)[1]},replaceWith(next){const at=list.children.indexOf(this);list.children[at]=next;next.parent=list;replacements++;},remove(){const at=list.children.indexOf(this);if(at>=0)list.children.splice(at,1);}};}
 const document={body:{},getElementById:id=>id==='sessionsModal'?panel:id==='sessionsList'?list:null,querySelectorAll:()=>[],createElement:tag=>{assert.equal(tag,'template');return {content:{},set innerHTML(html){this.content.firstElementChild=article(html);}};}};
 const vip={active:()=>status.uid===uid&&status.active&&status.expiresAt>now};
 const c={document,URL,MutationObserver:class{constructor(callback){this.callback=callback;observers.push(this);}observe(target,options){this.target=target;this.options=options;}},fetch:()=>{throw Error('VIP repaint must not fetch');},setInterval:()=>{throw Error('VIP repaint must not poll');}};c.window=c;if(clientLoaded)c.VipClient=vip;
 vm.runInNewContext(source,c);
 const rows=[{id:'paid-room',mode:'team',status:'playing',seats:[{uid:'p0',name:'P0'},null,null,null],friendlyEconomy:{entryFee:100}},{id:'free-room',mode:'team',status:'playing',seats:[{uid:'p0',name:'P0'},null,null,null],friendlyEconomy:{entryFee:0}}];
 const render=()=>c.MajabeedSessionsCatalog.render({game:'majabeed',uid,rows,onRefresh(){throw Error('VIP repaint must reuse current directory rows');}});
 const signal=()=>observers.filter(o=>o.target===document.body).forEach(o=>o.callback([{attributeName:'class'}]));
 return {c,panel,list,render,signal,get scans(){return scans;},get replacements(){return replacements;},html:id=>list.children.find(n=>n.dataset.sessionId===id)?.html,resolveVip(){c.VipClient=vip;status={uid,active:true,expiresAt:now+4000};signal();},switchAccount(next){uid=next;signal();},expire(){now=status.expiresAt;signal();}};
}

test('late VIP verification preserves the server fee without fetch or polling',()=>{
 const f=fixture({clientLoaded:false});f.render();assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);const free=f.list.children[1];
 f.resolveVip();assert.doesNotMatch(f.html('paid-room'),/الانضمام مجاني/);assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);assert.match(f.html('free-room'),/الانضمام مجاني/);assert.equal(f.list.children[1],free,'unchanged free row is retained');assert.equal(f.replacements,0);
});

test('VIP expiry preserves paid and free server-listed entry fees',()=>{
 const f=fixture({active:true});f.render();assert.doesNotMatch(f.html('paid-room'),/الانضمام مجاني/);assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);f.expire();assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);assert.match(f.html('free-room'),/الانضمام مجاني/);
});

test('account changes do not override server-listed fees',()=>{
 const f=fixture({active:true});f.render();f.switchAccount('bob');assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);
 f.resolveVip();assert.doesNotMatch(f.html('paid-room'),/الانضمام مجاني/);assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);f.switchAccount(null);assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);
});

test('unrelated body class mutations and repeated VIP notification do not repaint',()=>{
 const f=fixture();f.render();const scans=f.scans;for(let i=0;i<5;i++)f.signal();assert.equal(f.scans,scans);
 f.resolveVip();const changed=f.scans;f.signal();f.signal();assert.equal(f.scans,changed);
});

test('hidden or unopened catalog waits until normal render and uses current membership',()=>{
 const f=fixture();f.resolveVip();assert.equal(f.scans,0);f.render();const scans=f.scans;f.panel.classList.add('hidden');f.expire();assert.equal(f.scans,scans);
 f.panel.classList.remove('hidden');f.render();assert.match(f.html('paid-room'),/المشاركة 100 ذهب/);
});
