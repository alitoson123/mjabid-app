// Batches decoration lookups by account, independent of room protocol and hand state.
(()=>{
'use strict';
const owner=()=>typeof FB!=='undefined'?FB.user:null;
const id=k=>document.getElementById(k);
const labels=['مشهور','نجم اليوم','محبوب الجمهور'];
const pending=new Set(),known=new Map(),nodes=new Map();
let timer,newsOwner='',last=0,flight=null,currentDay='',batch=false;
const today=()=>new Date(Date.now()+10800000-3000).toISOString().slice(0,10);
const title=n=>labels.filter((_,i)=>n&(1<<i)).join(' • ');
const svg=n=>'<svg viewBox="0 0 36 36" width="100%" height="100%" aria-hidden="true"><path d="M3 7l5 2 3-5 7 1 7-1 3 5 5-2-1 16-14 11L4 23Z" fill="'+(n&2?'#743017':n&4?'#932449':'#12545c')+'" stroke="#291c19" stroke-width="2.6"/><path d="M4 7l5 2 3-5 6 1 6-1 3 5 5-2-1 15-13 10L5 22Z" stroke="#ffe098" stroke-width="1.8" fill="none"/><path d="'+(n&2?'M8 12l6 4 4-8 4 8 6-4-3 10H11z M12 24h12v2H12z':n&4?'M18 26L9 17C5 9 15 7 18 13 21 7 31 9 27 17Z':'M18 7l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z')+'" fill="#ffdc6d" stroke="#fff3c9" stroke-width="1.2" stroke-linejoin="round"/></svg>';
function draw(el,n){
 if(el.dataset.bits===String(n))return;
 el.dataset.bits=n;el.hidden=!n;
 el.title=title(n);el.setAttribute('aria-label',el.title);
 el.innerHTML=n?svg(n):'';
}
function update(uid,n){
 known.set(uid,{n,until:Date.now()+120000});
 if(known.size>300)known.delete(known.keys().next().value);
 for(const el of [...(nodes.get(uid)||[])]){
  if(!el.isConnected||el.dataset.fameUser!==uid)nodes.get(uid).delete(el);else draw(el,n);
 }
 if(!nodes.get(uid)?.size)nodes.delete(uid);
}
function need(uid){
 if(typeof uid!=='string'||!uid||uid.length>128||uid.startsWith('bot-')||pending.has(uid)||known.get(uid)?.until>Date.now())return;
 pending.add(uid);if(!batch){clearTimeout(timer);timer=setTimeout(flush,100)}
}
async function call(user,path,payload,check){
 const token=await uiBoundedIdToken(user,false,4200);
 if(user!==owner())throw Error('account');
 const headers={authorization:'Bearer '+token};
 if(path==='?scope=news'){check.signature=signature();check.channel=channel(user.uid);headers.accept='application/vnd.mjabid.'+check.channel+'+json'}
 if(payload)headers['content-type']='application/json';
 const abort=new AbortController(),clock=setTimeout(()=>abort.abort(),6000);
 try{
  const res=await fetch('https://'+GAME_SRV+'/trend'+path,{headers,method:payload?'POST':'GET',cache:'no-store',signal:abort.signal,body:payload?JSON.stringify(payload):undefined});
  if(!res.ok)throw Error('unavailable');return await res.json();
 }finally{clearTimeout(clock)}
}
async function flush(){
 const user=owner();if(!user||document.hidden||batch||!pending.size)return;
 const users=[...pending].slice(0,32);users.forEach(k=>pending.delete(k));
 const batchDay=today();batch=true;
 try{
  const data=await call(user,'',{action:'badges',users});
  if(batchDay===today()&&user===owner()&&Array.isArray(data.badges))users.forEach((key,i)=>update(key,data.badges[i]&7));
 }catch{for(const k of users)known.set(k,{n:known.get(k)?.n||0,until:Date.now()+30000})}
 finally{batch=false;if(pending.size)timer=setTimeout(flush,250)}
}
function attach(el,uid){
 if(!el)return;
 const old=el.dataset.fameUser;if(old&&old!==uid)nodes.get(old)?.delete(el);
 if(!uid){el.removeAttribute('data-fame-user');draw(el,0);return}
 el.dataset.fameUser=uid;
 const set=nodes.get(uid)||new Set();for(const item of set)if(!item.isConnected)set.delete(item);set.add(el);nodes.set(uid,set);
 draw(el,known.get(uid)?.n||0);need(uid);
}
function mark(parent,uid,kind=''){
 if(!parent)return;
 let el=parent.querySelector(':scope > .mjFame');
 if(!uid){el?.remove();return}
 if(!el){el=document.createElement('i');el.className='mjFame '+kind;parent.prepend(el)}
 attach(el,uid);
}
function html(uid){
 if(!uid||typeof uid!=='string')return '';
 const n=known.get(uid)?.n||0;
 return '<i class="mjFame" data-fame-user="'+esc(uid)+'" '+(n?'':'hidden')+' aria-label="'+title(n)+'">'+(n?svg(n):'')+'</i>';
}
function fixed(n){
 return n>0&&n<8?'<i class="mjFame" aria-label="'+title(n)+'">'+svg(n)+'</i>':'';
}
function scan(el){
 if(el.nodeType!==1||el.namespaceURI==='http://www.w3.org/2000/svg')return;
 if(el.matches('i[data-fame-user]'))attach(el,el.dataset.fameUser);
 if(!el.firstElementChild)return;
 for(const n of el.querySelectorAll('i[data-fame-user]'))attach(n,n.dataset.fameUser);
}
const observer=new MutationObserver(changes=>{
 for(const c of changes)for(const el of c.addedNodes)scan(el);
});
for(const k of ['chList','frBody','lboard','onl','oChatList','home','results','match','addfr']){
 const el=id(k);if(el)observer.observe(el,{childList:true,subtree:true});
}
const texts={
 first:['تصدّرت الترند','وصلت لقطتك للمركز الأول في جميع الأطوار'],
 crown:['👑 مبروك! أنت نجم مجابيد','تصدّرت ترند أمس، وحصلت على تاج نجم اليوم لمدة 24 ساعة.'],
 trending:['دخلت ترند مجابيد','أكلتك من أقوى لقطات اليوم'],
 appeared:['ظهرت في الترند','مزايدتك شاركت في لقطة مميزة'],
 famous:['صرت مشهور!','دخلت الترند خمس مرات وحصلت على شارة مشهور'],
 views:['ألف مشاهدة!','لقطتك وصلت إلى 1,000 مشاهدة']
};
function inbox(user,news,now=Date.now(),badges=0){
 if(typeof getInbox!=='function'||user!==owner()||!Array.isArray(news))return;
 const list=getInbox(),dismissed=uiInboxIds('wb-inbox-dismissed:'+user.uid);
 const current=t=>!!(badges&2)&&Number.isFinite(t)&&now>=t&&now-t<86400000;
 const day=t=>Math.floor((t+10800000)/86400000);
 const past=t=>({title:'تتويج سابق في مجابيد',body:'تصدّرت الترند وحصلت على التاج بتاريخ '+new Date(t).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Riyadh'})});
 const fresh=[];let revised=false;
 for(const m of list){
  if(m.type==='trend'&&m.id?.endsWith('-crown')&&!current(m.ts)&&m.title===texts.crown[0]){Object.assign(m,past(m.ts));revised=true}
 }
 for(const row of news){
  if(!texts[row.type]||!/^trend-[a-f0-9-]+-[a-z]+$/.test(row.id)||dismissed.has(row.id)||list.some(m=>m.id===row.id))continue;
  let [title,body]=texts[row.type];
  if(row.type==='crown'&&!current(row.at))({title,body}=past(row.at));
  if(row.type==='trending'&&day(row.clipAt||row.at)!==day(now))body='كانت أكلتك من أقوى لقطات '+new Date(row.clipAt||row.at).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',timeZone:'Asia/Riyadh'});
  const detail=row.type==='trending'?' بالمركز '+row.rank+' في '+({cup:'الكأس',ranked:'التنافسي',duel:'وجه لوجه',friendly:'الودي'})[row.mode]:'';
  fresh.push({id:row.id,type:'trend',title,body:row.type==='crown'?body:body+detail+' • '+row.bids+(row.bids<11?' مزايدات':' مزايدة'),ts:row.at,clipAt:row.clipAt||row.at,clip:row.clip,mode:row.mode});
 }
 if(!fresh.length&&!revised)return;
 const feed=[...fresh,...list.filter(m=>m.type==='trend')].sort((a,b)=>b.ts-a.ts);
 const award=feed.find(m=>m.id.endsWith('-crown')&&current(m.ts));
 const fame=feed.find(m=>m.id.endsWith('-famous'));
 const fixed=[award,fame].filter(Boolean);
 const messages=[...fixed,...feed.filter(m=>!fixed.includes(m)).slice(0,24-fixed.length)];
 if(!saveInbox([...list.filter(m=>m.type!=='trend'),...messages].sort((a,b)=>a.ts-b.ts)))return;
 refreshInboxBadge();
 if(!id('inboxModal')?.classList.contains('hidden'))renderInboxList();
 else if(id('home')&&!id('home').classList.contains('hidden')&&!id('mjTrend')&&typeof toast2==='function'){
  const alert=fresh.find(x=>x===award)||fresh.find(x=>x===fame)||fresh.find(x=>!x.id.endsWith('-crown')&&day(x.clipAt||x.ts)===day(now));
  if(alert)toast2(alert.title+' • شوف الوارد');
 }
}
const bannerTexts={joined:'اتصل باللعبة',sheikh:'ترقّى إلى شيخ المجابيد',master:'ترقّى إلى سيد اللعبة',cup:'حصد لقب كأس مجابيد',plus:'اشترك في مجابيد بلس'};
let greeted='',snapshot='',queued=[],eventTimer=0,awaySince=0,lastVerified=0;
let eventUid='',shown=null,paused=false,observing=false;
const signature=()=>[typeof ST==='undefined'?'':ST.n('rank'),+!!window.VipClient?.active?.()].join('/');
function channel(uid){
 if(greeted!==uid)return 'hello';
 return snapshot!==signature()||Date.now()-lastVerified>=205000?'refresh':'events';
}
const eventKey=uid=>'mj-celebration-v1:'+uid;
let readIds=new Set();
function resetEvent(){
 const uid=owner()?.uid||'';
 if(eventUid!==uid){
  greeted='';snapshot='';lastVerified=0;eventUid=uid;queued=[];shown=null;readIds.clear();
  if(uid)try{
   const stored=JSON.parse(localStorage.getItem(eventKey(uid))||'[]');
   if(Array.isArray(stored))readIds=new Set(stored.slice(-48))
  }catch{}
 }
 showEvent()
}
function celebrate(user,events,time){
 const uid=user?.uid;
 if(!uid||uid!==owner()?.uid||!Array.isArray(events)||!Number.isFinite(time))return;
 if(eventUid!==uid)resetEvent();
 for(const e of events.slice(0,16).reverse()){
  if(!e||!Object.hasOwn(bannerTexts,e.type)||!e.id||!Number.isFinite(e.at)||time-e.at>=300000||time<e.at||!e.name)continue;
  if(readIds.has(e.id)||e.id===shown?.id||queued.some(item=>item.id===e.id))continue;
  queued.push({...e,uid,until:Date.now()+300000-(time-e.at),remaining:3800})
 }
 queued=queued.slice(-6);showEvent()
}
const blockers='dialog[open],#mjTrend,#uiFriendlyEntry,#inviteBar,.gcOverlay,[aria-modal="true"],#toastGTxt.show,#khatfa-table:not([hidden])';
function eventPlace(){
 const home=id('home');
 if(paused||document.hidden||!home||home.classList.contains('hidden')||!home.getClientRects().length)return false;
 for(const node of document.querySelectorAll(blockers)){
  if(node.closest('[hidden],.hidden')||!node.getClientRects().length)continue;
  if(getComputedStyle(node).visibility!=='hidden')return false
 }
 return true
}
function moveBanner(){
 const b=id('mjCelebration');if(!b)return;
 const rect=k=>id(k)?.getBoundingClientRect();
 const bottom=Math.max(...['hProfBtn','rankCard','hGoldBtn'].map(k=>rect(k)?.bottom||0));
 const top=Math.ceil(bottom)+4;
 if(bottom)b.style.top=top+'px';
 const left=rect('hInbox'),right=rect('hRules');
 const margin=Math.max(10,left?.right||0,right?.width?innerWidth-right.left:0);
 const width=Math.max(110,Math.floor(innerWidth-2*margin-12));
 b.style.maxWidth=width+'px';
 b.classList.remove('mjWrap');
 if(b.scrollWidth>b.clientWidth||b.querySelector('bdi').scrollWidth>b.querySelector('bdi').clientWidth+1)b.classList.add('mjWrap')
}
const eventObserver=new MutationObserver(changes=>{
 if(changes.some(c=>c.target.id!=='mjCelebration'))showEvent()
});
const eventSize=typeof ResizeObserver==='function'?new ResizeObserver(moveBanner):null;
function watchEvents(enable){
 if(enable===observing)return;observing=enable;
 if(!enable){eventObserver.disconnect();eventSize?.disconnect();window.removeEventListener('resize',moveBanner);return}
 eventObserver.observe(document.body,{childList:true,attributes:true,subtree:true,attributeFilter:['open','class','hidden','aria-modal']});
 window.addEventListener('resize',moveBanner);
 for(const k of ['hProfBtn','rankCard','hGoldBtn','hRules','hInbox'])if(id(k))eventSize?.observe(id(k))
}
function hideBanner(){
 clearTimeout(eventTimer);eventTimer=0;
 const b=id('mjCelebration');
 if(b&&shown&&shown.started!=null){
  shown.remaining=Math.max(0,shown.remaining-performance.now()+shown.started);shown.started=null
 }
 b?.remove()
}
function finishEvent(){
 if(!shown||shown.uid!==owner()?.uid||!eventPlace()||!id('mjCelebration')){showEvent();return}
 readIds.add(shown.id);readIds=new Set([...readIds].slice(-48));
 try{localStorage.setItem(eventKey(shown.uid),JSON.stringify([...readIds]))}catch{}
 hideBanner();shown=null;showEvent()
}
function showEvent(){
 if(eventUid!==(owner()?.uid||''))return resetEvent();
 const now=Date.now();
 if(shown&&shown.until<=now){hideBanner();shown=null}
 queued=queued.filter(e=>e.until>now);
 if(!shown&&!queued.length){hideBanner();watchEvents(false);return}
 const home=id('home'),visible=!paused&&!document.hidden&&home&&!home.classList.contains('hidden');
 watchEvents(!!visible);
 if(!visible||!eventPlace()){
  hideBanner();
  if(visible)eventTimer=setTimeout(showEvent,Math.max(1,Math.min(shown?.until||Infinity,...queued.map(e=>e.until))-Date.now()));
  return
 }
 if(shown&&id('mjCelebration'))return;
 clearTimeout(eventTimer);
 const e=shown||(shown=queued.shift());
 const banner=document.createElement('div');banner.id='mjCelebration';banner.dir='rtl';banner.setAttribute('role','status');
 const name=document.createElement('bdi');name.textContent=e.name;
 if(e.type==='joined'){
  const prefix=document.createElement('span');prefix.className='mjWho';prefix.textContent='المشهور';banner.append(prefix,' ')
 }
 const label=document.createElement('span');label.textContent=bannerTexts[e.type];banner.append(name,' ',label);
 document.body.append(banner);moveBanner();
 e.started=performance.now();eventTimer=setTimeout(finishEvent,e.remaining)
}
function visibility(){
 if(paused||document.hidden){if(!awaySince)awaySince=Date.now()}
 else{
  if(awaySince&&Date.now()-awaySince>=1800000){greeted='';last=0}
  awaySince=0
 }
 resetEvent()
}
document.addEventListener('visibilitychange',visibility);
document.addEventListener('pause',()=>{paused=true;visibility()});
document.addEventListener('resume',()=>{paused=false;visibility();if(!document.hidden)refresh()});
function refresh(force=false){
 const user=owner();
 window.MjTrend?.accountChanged?.(user?.uid);if(newsOwner&&newsOwner!==user?.uid){resetEvent();window.MjTrend?.bindProfile(null)}
 if(newsOwner!==user?.uid||currentDay!==today()){
  flight=null;currentDay=today();newsOwner=user?.uid;last=0;known.clear();pending.clear();
  for(const [uid,refs] of nodes){for(const el of refs){if(!el.isConnected)refs.delete(el);else draw(el,0)}if(!refs.size)nodes.delete(uid)}
 }
 if(!user?.uid||document.hidden)return;
 for(const [uid,refs] of nodes){
  for(const el of refs)if(!el.isConnected)refs.delete(el);
  if(!refs.size)nodes.delete(uid);else need(uid);
 }
 if(flight?.user===user||Date.now()-last<(force?12000:120000))return;
 last=Date.now();const check=flight={user,date:today()};
 call(user,'?scope=news',null,check).then(data=>{
  if(user!==owner()||flight!==check||check.date!==today())return;
  if(check.channel!=='events'){lastVerified=Date.now();snapshot=check.signature}greeted=user.uid;update(user.uid,data.badges&7);celebrate(user,data.events,data.serverNow);inbox(user,data.news,data.serverNow||Date.now(),data.badges&7)
 }).catch(()=>{if(flight===check)last=0}).finally(()=>{if(flight===check)flight=null})
}
function dismissNotice(){
 const label=id('toastGTxt');
 if(label?.textContent.endsWith(' • شوف الوارد')&&typeof hideGameNotice==='function'){
  label.classList.remove('show');hideGameNotice();
 }
}
function profile(uid){
 mark(id('pfName'),uid,'mjFameProfile');
 window.MjTrend?.bindProfile(uid);
}
function home(){
 resetEvent();
 const name=id('hAvaContent');
 if(name)mark(name,owner()?.uid,'mjFameHome');
 if(!id('home')?.classList.contains('hidden'))refresh(true);
}
const main=id('home');
if(main)new MutationObserver(home).observe(main,{attributes:true,attributeFilter:['class']});
id('hInbox')?.addEventListener('click',()=>{dismissNotice();refresh(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();flush()}});
function scheduleRollover(){
 const delay=86400000-(Date.now()+10800000-3000)%86400000;
 setTimeout(()=>{currentDay='';refresh(true);scheduleRollover()},delay+80);
}
scheduleRollover();

setInterval(()=>{if(!document.hidden)refresh()},120000);
window.MjFame=Object.freeze({html,fixed,mark,refresh,profile,home,dismissNotice,applyAccount:(uid,bits)=>{if(uid===owner()?.uid)update(uid,bits&7)}});
if(main&&!main.classList.contains('hidden'))home();
})();
