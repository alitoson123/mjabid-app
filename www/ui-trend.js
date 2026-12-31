/* Majabeed highlights. Read-only playback with isolated controls and no hand/room references. */
(()=>{
'use strict';
const modes={all:'الكل',ranked:'التنافسي',cup:'كأس مجابيد',duel:'وجه لوجه',friendly:'الودي'};
const scenes=['night','mashab','rooftop','balad','wadi','camp'];
const ranks={'2':'الاثنين','3':'الثلاثة','4':'الأربعة','5':'الخمسة','6':'الستة','7':'السبعة','8':'الثمانية','9':'التسعة','10':'العشرة',J:'الولد',Q:'البنت',K:'الشايب',A:'الأكة'};
const rankNum=x=>({J:11,Q:12,K:13,A:14})[x]||Number(x);
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const safe=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const urls={logo:'ui-art/majlis-signature-v455.webp'};
const account=()=>typeof FB!=='undefined'?FB.user:null;
const count=x=>x.toLocaleString('en-US');
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const btxt=c=>c.n===1?'مزايدة واحدة':c.n===2?'مزايدتان':c.n+(c.n<11?' مزايدات':' مزايدة');
const jtxt=c=>['بدون جوكر','جوكر واحد','جوكران'][c.j]||c.j+(c.j<11?' جواكر':' جوكر');
const labelMode=v=>modes[v];
const seatsFor=(c,i)=>{
 const base=Number.isInteger(c.mine)&&c.mine>=0&&c.mine<c.seats?c.mine:0;
 return ((i+c.seats-base)%c.seats)*(c.seats===2?2:1);
};
function score(cards){return cards.reduce((x,c)=>x+(c==='J'?50:rankNum(c.slice(0,-1))>=10?10:0),0)}
function parseClip(v){
 if(!v||typeof v.id!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(v.id)||![2,4].includes(v.seats)||
   !Object.prototype.hasOwnProperty.call(modes,v.mode)||v.mode==='all'||!Array.isArray(v.cards)||!Array.isArray(v.owners))return null;
 const {id,cards,owners,mode,seats,points,views=0,likes=0}=v,n=owners.length-1,first=cards.length-owners.length;
 if(n<1||n>64||first<1||cards.length>132||!Number.isSafeInteger(points)||
   ![likes,views].every(x=>Number.isSafeInteger(x)&&x>=0)||
   owners.some((x,i)=>!Number.isInteger(x)||x<0||x>=seats||x===owners[i-1])||
   cards.some(x=>typeof x!=='string'||!/^(?:J|(?:[2-9]|10|J|Q|K|A)[SHDC])$/.test(x))||score(cards)!==points)return null;
 const rank=cards.find(x=>x!=='J')?.slice(0,-1);
 if(!rank||cards.some(x=>x!=='J'&&x.slice(0,-1)!==rank))return null;
 const seed=[...id].reduce((x,ch)=>(31*x+ch.charCodeAt(0))>>>0,0);
 const j=cards.filter(x=>x==='J').length;
 const title='مزايدة على '+ranks[rank];
 const step=Math.min(1.5,Math.max(.56,24/(n+2)));
 const cfg=v.settings;
 const deck=Number.isInteger(cfg?.packs)&&cfg.packs>=5&&cfg.packs<=32&&Number.isInteger(cfg?.jokers)&&cfg.jokers>=0&&cfg.jokers<=100?cfg:null;
 return {id,cards,owners,first,mode,seats,points,views,likes,brief:v.brief===true,deck,liked:v.liked===true,n,j,rank,title,step,
   seconds:(n+1)*step+1.5,scene:scenes[seed%scenes.length],
   count:Number.isInteger(v.count)&&v.count>1?v.count:1,mixed:v.mixed===true,
   notes:Array.isArray(v.phrases)?v.phrases.slice(0,24).filter(row=>Array.isArray(row)&&Number.isInteger(row[0])&&row[0]>=0&&row[0]<=n&&Number.isInteger(row[1])&&row[1]>=0&&row[1]<seats&&typeof row[2]==='string'):[],
   createdAt:v.createdAt,favorite:v.favorite===true,players:v.players||[],mine:v.mine,
   who:Array.from({length:seats},(_,i)=>{
    if(Array.isArray(v.bots)&&v.bots.includes(i))return 'بوت '+(i+1);
    const name=v.players?.[i]?.name;
    return typeof name==='string'&&name.trim()?Array.from(name.trim()).slice(0,40).join(''):i===v.mine?'أنت':'لاعب '+(i+1);
   })};
}
const icons={
share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10.5 6.5-4M9 13.5l6.5 4"/>',
play:'<path fill="currentColor" stroke-width="1" d="M5.5 4.4c0-1.6 1.1-2.3 2.6-1.4l12 7.6q2.1 1.4 0 2.8L8.1 21c-1.5.9-2.6.2-2.6-1.4Z"/>',
pause:'<path stroke-width="4.6" d="M7 5v14M17 5v14"/>',
rewind:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
up:'<path d="m5 17 7-7 7 7m-14-7 7-7 7 7"/>',
right:'<path d="m9 5 7 7-7 7"/>',
left:'<path d="m15 5-7 7 7 7"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
cup:'<path d="M5 3h14l-1 7a6 6 0 0 1-12 0L5 3Zm7 13v5m-5 0h10M5 5H2v2q0 5 5 5m12-7h3v2q0 5-5 5"/>',
crown:'<path fill="currentColor" stroke-width="1.1" d="m3 6 5 5 4-8 4 8 5-5-2 11H5Z"/><path d="M6 20h12"/>',
heart:'<path d="M12 21S2 15 2 8.6C2 3 8 1 12 6c4-5 10-3 10 2.6C22 15 12 21 12 21Z"/>',
eye:'<path d="M1.5 12Q5 4.8 12 4.8T22.5 12Q19 19.2 12 19.2T1.5 12Z"/><circle cx="12" cy="12" r="3.2"/>',
flame:'<path fill="currentColor" stroke-width="1.15" d="M12 2c1 6-5 7-4 11-1.8-.9-2.1-3-2.1-4C.7 15.7 6 22 12 22c7 0 10.9-6.9 6.8-12 .1 2.7-1.4 3-1.4 3C19 7 13 3 12 2Z"/><path fill="#d5772d" stroke="none" d="M12 12c2 4 5 5 2 8-1 1-4 1-5-1-1-3 3-4 3-7Z"/>',
spark:'<path d="M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9Zm7 0v4m-2-2h4M5 17v4m-2-2h4"/>',
cards:'<rect x="10" y="3" width="11" height="16" rx="1.7" transform="rotate(12 15 11)"/><path d="m8 5-4 1q-2 .5-1.5 2.5l3 12q.3 1.4 2 .9l5-1.3m1-9.1 1.9-2.2 1.2 2.8-2 2.1Z"/>'
}
const ic=(n,c='')=>'<svg class="'+c+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'
const img=(n,c='')=>'<img alt="" draggable="false" class="'+c+'" src="'+urls[n]+'">'
const brand='<div class="brand">ترند '+img('logo','logo')+'</div>'

function avatar(c,i){
 const src=c.players[i]?.avatar,handle=c.players[i]?.photo;
 const initial=c.players[i]?.name?Array.from(c.who[i])[0]:i===c.mine?'أ':i+1;
 if(typeof handle==='string'&&/^[a-f0-9]{64}$/.test(handle))
   return '<span aria-hidden="true" class="face monogram" data-photo="" data-thumb="'+handle+'">'+safe(initial)+'</span>';
 if(typeof src==='string'&&/^avatars\/avatar_(?:[1-9]|1[0-2])\.png$/.test(src))
  return '<img draggable="false" alt="" class="face" src="'+safe(src)+'">';
 if(typeof src==='string'&&window.MajabeedImages?.storageURL(src))
  return '<span aria-hidden="true" class="face monogram" data-photo="'+safe(src)+'">'+safe(initial)+'</span>';
 const pro=typeof AV_PRO!=='undefined'&&AV_PRO.find(x=>x.id===src);
 if(pro&&typeof avatarSVG==='function')return '<span aria-hidden="true" class="face monogram">'+avatarSVG(pro,52)+'</span>';
 const icon=typeof AV_FREE!=='undefined'&&AV_FREE.includes(src)?src:initial;
 return '<span aria-hidden="true" class="face monogram">'+safe(icon)+'</span>';
}
function forgetPhotos(s){
  for(const v of s.photos.values())if(v.url)URL.revokeObjectURL(v.url);
  s.photos.clear();
 }
 function thumb(s,id){
  const existing=s.photos.get(id);if(existing)return existing.ready;
  const job={};s.photos.set(id,job);
  job.ready=request(s,'?scope=photo&id='+id,null,s.controller.signal).then(blob=>{
   if(!active(s)||!blob?.size||blob.size>2000000||!blob.type.startsWith('image/jpeg')||s.photos.get(id)!==job)throw Error('photo');
   if(s.photos.size>60)for(const [key,entry] of s.photos){
    if(entry.url){URL.revokeObjectURL(entry.url);s.photos.delete(key);break}
   }
   return job.url=URL.createObjectURL(blob);
  }).catch(()=>{if(s.photos.get(id)===job)s.photos.delete(id);return null});
  return job.ready;
 }
function loadPhotos(parent){
 const images=window.MajabeedImages;
 if(!images)return;
 for(const box of parent.querySelectorAll('[data-photo]')){
  const id=box.dataset.thumb;
   const url=id?'':images.source(box.dataset.photo,60);
   if(!id&&!images.storageURL(url))continue;
  const show=src=>{
   if(!box.isConnected)return;
   const photo=new Image();photo.alt='';photo.draggable=false;photo.referrerPolicy='no-referrer';
   photo.onload=()=>{if(box.isConnected)box.replaceChildren(photo)};
   photo.src=src;
  };
  if(id&&session){thumb(session,id).then(src=>{if(src)show(src)});continue}
   const ready=images.peek?.(url);
  if(ready)show(ready);else images.load(url).then(show,()=>{});
 }
}
function identity(c,i){
 const p=c.players[i],r=Number.isFinite(p?.rank)&&typeof rankFor==='function'?rankFor(p.rank)?.name:'';
 return '<div class="name">'+(window.MjFame?.fixed(p?.badges)||'')+'<bdi>'+safe(c.who[i])+'</bdi></div>'+(r?'<small class="rank">'+safe(r)+'</small>':'');
}
const scene=c=>'--scene:url("khatfa/assets/'+c.scene+'.webp")';
const deliveries=new Map();
let session=null;
const active=s=>session===s&&account()?.uid===s.uid;
function message(s,text){
 if(!active(s))return;
 clearTimeout(s.messageTimer);s.msg.textContent=text;
 s.messageTimer=setTimeout(()=>s.msg.textContent='',2600);
}
function clearSpeech(s){
 if(s.voice){s.voice.pause();s.voice=null}
 s.el.querySelectorAll('.quickLine').forEach(node=>node.remove());
}
function speech(s,c,k,instant,quiz=false){
 if(instant||typeof QUICK_PHRASES==='undefined'){clearSpeech(s);return}
 if(!c.notes.some(row=>row[0]===k)){
  if(k>=s.speechEnd)clearSpeech(s);
  return;
 }
 clearSpeech(s);s.speechEnd=k+Math.ceil(1.6/c.step);
 const target=quiz?s.find('.qScene'):null;
 for(const [step,seat,key] of c.notes){
  if(step!==k)continue;
  const phrase=QUICK_PHRASES.find(x=>x.id===key&&x.v===key);
  const host=target||s.seats?.[seat];
  if(!phrase||!host)continue;
  const line=document.createElement('span');line.className='quickLine';
  line.textContent=(quiz?c.who[seat]+' · ':'')+phrase.t;
  host.querySelector('.quickLine')?.remove();host.appendChild(line);
  if(s.voice||typeof VOICE_FILES==='undefined'||!VOICE_FILES[key]||typeof uiAudioBlocked!=='function'||uiAudioBlocked())continue;
  try{
   const v=s.voice=new Audio(VOICE_FILES[key]);v.volume=.7;
   v.play()?.catch(()=>{});
  }catch{}
 }
}
const screen=()=>window.MajabeedScreenAwake?.sync?.();
function covered(s){
 return document.hidden||s.nativePause||!!document.querySelector('#homeInviteSeal[open],#inviteBar:not(.hidden):not([hidden]),#uiFriendlyEntry,dialog[open]:not(#homeInviteSeal)');
}
function syncPlayback(s){
 if(!active(s))return;
 if(covered(s)){
  if(!s.interrupted){
   s.interrupted=true;s.resumeClip=s.playing||s.slide?.resume?s.current:null;
   clearSlide(s);clearSpeech(s);clearTimeout(s.timer);stopCall(s);
   if(s.current)pause(s);
  }
  screen();return;
 }
 if(!s.interrupted)return;
 s.interrupted=false;
 const resume=s.resumeClip;s.resumeClip=null;
 if(s.page==='quiz'&&s.choice==='reveal')s.continueGuess?.(s.step);
 else if(s.current&&resume===s.current&&s.page==='watch'&&!s.sharing)play(s);
 screen();
}
 function watching(){return !!(session?.current&&active(session)&&!session.interrupted&&!document.hidden&&
  (session.playing||session.page==='quiz'&&session.choice==='reveal'))}
 function hidePlayback(s){
 s.intent=null;s.el.removeAttribute('aria-busy');s.resumeClip=null;
 closeShare(s,false);stopCall(s);
 clearSlide(s);
 clearSpeech(s);s.waitingStrike=null;s.replay.silence?.();
 cancelAnimationFrame(s.raf);s.playing=false;clearTimeout(s.timer);
 stopMotion(s);s.frame=null;s.pointer=null;s.current=null;screen();
}
function close(){
 const s=session;if(!s)return false;
 session=null;s.interruptObserver?.disconnect();clearTimeout(s.roll);clearTimeout(s.preload);forgetPhotos(s);clearInterval(s.poll);hidePlayback(s);
 clearTimeout(s.messageTimer);s.controller.abort();s.load?.abort();
 s.resize.disconnect();s.route.disconnect();s.host.remove();
 if(!s.home.classList.contains('hidden')){s.trigger?.focus({preventScroll:true});if(s.profile&&s.dirty)profileTab('clips')}
 return true;
}
function back(){
 const s=session;if(!s)return false;
 if(s.sharing){closeShare(s);return true}
 clearSlide(s);
 if((s.chat||s.fromGrid)&&s.page==='watch')return close();
 if(s.page==='quiz'){resumeQuiz(s);return true}
 if(s.page==='watch'){catalog(s);check(s);return true}
 if(s.replace){s.replace=null;gallery(s);return true}
 if(s.group&&s.data){s.group=null;s.scroll=s.parentY||0;gallery(s);return true}
 if(s.library&&!s.profile){loadFeed(s);return true}
 return close();
}
function fit(s){
 const width=s.safe.clientWidth,height=s.safe.clientHeight;if(!width||!height)return;
 const size=Math.min(width/390,height/690,1.4),h=Math.max(690,Math.min(900,height/size));
 s.el.style.setProperty('--fit',size);s.el.style.setProperty('--extra',h-806+'px');
 s.el.style.height=h+'px';s.el.classList.toggle('short',h<738);
}
async function request(s,params,body,signal){
 const timeout=new AbortController(),abort=()=>timeout.abort();
 signal.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,7500);
 try{
  const token=await uiBoundedIdToken(account(),false,4300);
  if(!active(s)||signal.aborted||timeout.signal.aborted)throw Error('cancel');
  const headers={authorization:'Bearer '+token};
  if(params.startsWith('?period=day'))headers.accept='application/vnd.majabeed.trend-brief+json';
  if(body)headers['content-type']='application/json';
  const r=await fetch('https://'+GAME_SRV+'/trend'+params,{method:body?'POST':'GET',headers,cache:'no-store',signal:timeout.signal,body:body?JSON.stringify(body):undefined});
  if(!r.ok){const e=Error('trend');e.status=r.status;
   if(r.status===503)try{e.paused=(await r.json()).error==='TREND_PAUSED'}catch{}
   throw e}
  return params.startsWith('?scope=photo')?await r.blob():await r.json();
 }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
}
const day=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
function top(s){
 const change='<button class="on" data-library>لقطاتي</button>';
 const modesBar=Object.entries(modes).map(([k,n])=>'<button data-mode="'+k+'" aria-pressed="'+(s.mode===k)+'" class="'+(s.mode===k?'chosen':'')+'">'+n+'</button>').join('');
 return '<div class="top"><div class="headMark"><button class="back" data-back aria-label="عودة">'+ic('right')+'</button>'+brand+'</div><div class="switch">'+change+'</div></div><div class="modes">'+modesBar+'</div>';
}
function libHead(s){
 return '<div class="top"><button class="back" data-back aria-label="عودة">'+ic('right')+'</button><h3>'+(s.other?'لقطات اللاعب':'لقطاتي')+'</h3><button class="reload" data-refresh>تحديث ↻</button></div>';
}
function status(s,title,content=''){
 s.page='list';s.el.innerHTML='<div class="blank">'+(s.library?libHead(s):top(s))+'<div class="busy" role="status">'+ic('cards')+'<p>'+title+'</p>'+content+'</div></div>';
}
function decoded(list){
 if(!Array.isArray(list)||list.length>5)throw Error('bad list');
 const clips=list.map(parseClip);
 if(clips.some(c=>!c))throw Error('bad clip');
 return clips;
}
function gallery(s){
 hidePlayback(s);s.page='list';
 const data=s.data,replace=s.replace;
 s.clips=replace||s.saved?data.saved:s.group?.clips||data.recent;
 const badges=['مشهور','نجم اليوم','محبوب الجمهور'].filter((_,i)=>data.badges&(1<<i)).join(' • ');
 const intro='<div class="awards">'+(window.MjFame?.fixed(data.badges)||'')+safe(badges|| (s.other?'اختيارات اللاعب':'مزايداتي'))+'</div>';
 const tabs=replace?'<div class="replacing">اختر لقطة لإزالتها وحفظ الجديدة مكانها<button data-cancel>إلغاء</button></div>':s.group?'<div class="replacing"><strong>مزايدات الصكة · '+s.group.clips.length+'</strong><button data-back>رجوع</button></div>':s.other?'':'<div class="tabs"><button data-recent aria-pressed="'+!s.saved+'">آخر 5 مباريات</button><button data-saved aria-pressed="'+!!s.saved+'">في ملفي · <bdi dir="ltr">'+data.saved.length+' / '+slots(data)+'</bdi></button></div>';
 const hint=replace?(slots(data)<5?'استبدل لقطة، أو افتح خانة من تبويب لقطاتي في ملفك':''):s.group?'اختر المزايدة لمشاهدتها أو احفظها لزوّار ملفك':s.other?'اللقطات التي اختار اللاعب عرضها':s.saved?'هذه اللقطات متاحة لزوّار ملفك حتى تزيلها':'اختر صكة لاستعراض مزايداتها. الحفظ يعرض اللقطة للزوّار.';
 const rows=s.clips.map((c,i)=>{
  const multiple=!s.group&&!s.saved&&!replace&&c.count>1;
  const pinned=data.saved.some(x=>x.id===c.id);
  const action=multiple?'<button class="pin" data-match="'+i+'">استعراض</button>':s.other?'':replace?'<button class="pin alt" data-replace="'+i+'">استبدال</button>':pinned?(s.saved?'<button class="pin alt" data-unpin="'+i+'">إزالة</button>':'<span class="stored">محفوظة ✓</span>'):'<button class="pin" data-pin="'+i+'">حفظ للزوّار</button>';
  const when=Number.isFinite(c.createdAt)?new Date(c.createdAt).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Riyadh'}):'';
  return '<div class="entry"><button class="clip" '+(multiple?'data-match':'data-view')+'="'+i+'"><span class="thumb" style=\''+scene(c)+'\'><span class="pile"></span><span class="go">'+ic('play')+'</span></span><span><strong>'+(multiple?modes[c.mode]+' · '+(c.count===2?'لقطتان':c.count+(c.count<11?' لقطات':' لقطة')):c.title)+'</strong><small>'+(multiple?'أقواها '+btxt(c):modes[c.mode]+' • '+btxt(c))+(c.mixed&&!multiple?' · مشاركة آلية':'')+'</small><small>'+when+'</small></span></button>'+action+'</div>';
 }).join('');
 s.el.innerHTML='<div class="library">'+libHead(s)+intro+'<div class="shelf">'+tabs+'<p>'+hint+'</p><div class="entries">'+(rows||'<div class="empty">'+ic('cards')+(s.saved?'ما فيه لقطات محفوظة حتى الآن':'تظهر مزايداتك هنا بعد نهاية المباراة')+'</div>')+'</div></div></div>';
 s.el.querySelectorAll('.entry .pile').forEach((b,i)=>makePile(s,b,s.clips[i],Math.min(4,s.clips[i].n),26));
 s.find('.entries').scrollTop=s.scroll||0;
}
async function openMatch(s,index){
 if(s.busy||s.other||s.saved||!s.data?.recent[index])return;
 const id=s.data.recent[index].id;
 s.load?.abort();const ctrl=s.load=new AbortController();
 s.busy=true;s.el.setAttribute('aria-busy','true');
 try{
  const data=await request(s,'?scope=match&id='+encodeURIComponent(id),null,ctrl.signal);
  if(!active(s)||ctrl.signal.aborted)return;
  const clips=data.clips.map(parseClip);
  if(!clips.length||clips.some(x=>!x))throw Error('clips');
  s.group={id,clips};s.parentY=s.find('.entries')?.scrollTop||0;s.scroll=0;gallery(s);
 }catch(e){if(!ctrl.signal.aborted)message(s,e.status===404?'تغيّر السجل، اضغط تحديث':'تعذّر فتح المزايدات')}
 finally{s.busy=false;s.el.removeAttribute('aria-busy')}
}
async function library(s,body=null){
 if(!s.uid||s.busy||s.other&&body)return;
 s.library=true;s.load?.abort();hidePlayback(s);
 const ctrl=s.load=new AbortController();
 if(body?.action==='pin'&&s.group)body.match=s.group.id;
 if(!body){s.group=null;s.data=null;s.replace=null;s.scroll=0;status(s,'نجهّز اللقطات…')}
 else{s.scroll=s.find('.entries')?.scrollTop||0;s.busy=true;s.el.setAttribute('aria-busy','true')}
 try{
  const data=await request(s,body?'':s.other?'?scope=gallery&uid='+encodeURIComponent(s.other):'?scope=account',body,ctrl.signal);
  if(!active(s)||ctrl.signal.aborted)return;
  s.data={...data,saved:decoded(data.saved),recent:s.other?[]:decoded(data.recent)};
  if(s.group&&(!s.data.recent.some(c=>c.id===s.group.id)))s.group=null;
  if(!s.other)window.MjFame?.applyAccount(s.uid,data.badges);
  s.replace=null;gallery(s);
  if(body)s.dirty=true;
  if(s.focusSaved){const pos=s.clips.findIndex(c=>c.id===s.focusSaved);s.focusSaved=null;if(pos>=0)watch(s,pos);else message(s,'تغيّر معرض اللاعب، حدّث اللقطات')}
  if(body)message(s,body.action==='unpin'?'أزيلت من ملفك':'حُفظت في ملفك للزوّار');
 }catch(e){
  if(!active(s)||ctrl.signal.aborted)return;
  if(!body||e.status===409||e.status===404){s.data=null;s.group=null;s.replace=null;status(s,body?'تغيّر السجل، حدّث اللقطات':'تعذّر تحميل اللقطات','<button data-refresh class="cta">تحديث</button>')}
  else message(s,'تعذّر تأكيد الحفظ، حدّث السجل');
 }finally{s.busy=false;s.el.removeAttribute('aria-busy')}
}
const awardDate=()=>Math.floor((Date.now()+10800000-3000)/86400000);
 function updateDay(s){
  if(s.awardDate===awardDate())return;
  s.awardDate=awardDate();
  forgetPhotos(s);
  if(s.data)s.data.badges&=1;
  const rows=new Set([...(s.clips||[]),...(s.group?.clips||[]),...(s.data?.saved||[]),...(s.data?.recent||[])]);
  for(const c of rows)for(const player of c.players||[])if(player)player.badges&=1;
  s.el.querySelectorAll('.spot .mjFame').forEach(n=>n.remove());
  if(!s.library||!s.data)return;
  if(s.page==='list'){s.scroll=s.find('.entries')?.scrollTop||0;gallery(s)}
  const dayKey=s.awardDate,previous=s.data;
  const params=s.other?'?scope=gallery&uid='+encodeURIComponent(s.other):'?scope=account';
  request(s,params,null,s.controller.signal).then(data=>{
   if(!active(s)||previous!==s.data||!s.library||s.awardDate!==dayKey)return;
   const latest=new Map([...data.saved,...(data.recent||[])].map(row=>[row.id,row]));
   for(const c of rows)if(latest.has(c.id))c.players=latest.get(c.id).players||[];
   s.data.badges=data.badges;
   if(s.page==='list'&&!s.busy){s.scroll=s.find('.entries')?.scrollTop||0;gallery(s)}
   else if(s.page==='watch')s.seats.forEach((el,i)=>{
    const name=el.querySelector('.name');name?.querySelector('.mjFame')?.remove();
    name?.insertAdjacentHTML('afterbegin',window.MjFame?.fixed(s.current.players[i]?.badges)||'');
   });
  }).catch(()=>{});
 }
 function scheduleBoundary(s){
 clearTimeout(s.roll);
 const t=(Date.now()+10800000)%86400000;
 const wait=t<3000?3000-t:86400000-t;
 s.roll=setTimeout(()=>{if(active(s)){check(s);scheduleBoundary(s)}},wait+35);
}
function check(s){
 if(!active(s)){if(session===s)close();return}
 if(document.hidden)return;
 if(!s.library&&s.day&&s.day!==day()&&s.current&&!s.current.expired){
  s.current.expired=true;closeShare(s);metrics(s);
  message(s,'انتهى ترند أمس، تقدر تكمّل اللقطة أو تفتح ترند اليوم');
 }
 updateDay(s);
 if(s.library||s.page!=='list'||s.loading)return;
 if(s.day!==day()||Date.now()-s.updated>=120000)loadFeed(s,s.day===day());
}
async function loadFeed(s,quiet=false){
 s.library=false;s.load?.abort();s.scroll=0;s.retryFeed=false;hidePlayback(s);
 if(!s.uid){status(s,'سجّل دخولك لمشاهدة الترند');return}
 const controller=s.load=new AbortController();
 s.day=day();s.updated=Date.now();s.loading=true;
 if(!quiet)status(s,'نجهّز أقوى اللقطات…');
 try{
  const params='?period=day'+(s.mode==='all'?'':'&mode='+s.mode);
  const data=await request(s,params,null,controller.signal);
  if(!active(s)||controller.signal.aborted||s.page!=='list')return;
  if(!Array.isArray(data?.clips))throw Error('bad response');
  const seen=new Set();
  const clips=data.clips.slice(0,50).map(parseClip).filter(c=>{
   if(!c||c.n<6||seen.has(c.id)||(s.mode!=='all'&&s.mode!==c.mode))return false;
   seen.add(c.id);return true;
  });
  if(!clips.length&&data.clips.length)throw Error('bad clips');
  if(s.day!==day()){loadFeed(s);return}
  if(quiet)s.scroll=s.find('.rows')?.scrollTop||0;
  s.clips=clips;catalog(s);
  if(!s.link)warm(s,0);
  if(s.link){
   const i=clips.findIndex(x=>x.id===s.link);s.link=null;
   if(i>=0)watch(s,i);else message(s,s.chat?'اللقطة لم تعد موجودة في ترند اليوم':'اللقطة خارج الترتيب الحالي، شيّك على لقطاتي');
  }
 }catch(e){
  if(!active(s)||controller.signal.aborted)return;
  if(e.paused){status(s,'الترند في صيانة مؤقتة. لقطاتك المحفوظة باقية.','<button data-refresh class="cta">تحديث</button>');return}
  s.retryFeed=!e.status||e.status>=500;
  if(quiet&&e.status!==403&&e.status!==401){message(s,'تعذّر التحديث');return}
  status(s,e.status===403||e.status===401?'تعذّر التحقق من حسابك':'تعذّر تحميل اللقطات','<button data-refresh class="cta">إعادة المحاولة</button>');
 }finally{if(s.load===controller)s.loading=false}
}
// Use only validated public faces. Hidden cards, player IDs and table joins never enter the renderer.
function makePile(s,box,c,k,w){
 const frag=document.createDocumentFragment(),items=[],start=c.first,n=start+k+1;
 const geometry=s.replay;
 for(let j=0;j<n;j++){
  if(j>0&&j<start&&start>=20)continue;
  // The first exposed face represents a very large original run.
  const code=c.cards[j],owner=seatsFor(c,c.owners[Math.max(0,j-start)]);
  const face={id:c.id+'-'+j,rank:code==='J'?99:rankNum(code.slice(0,-1))};
  const suit=face.rank===99?'X':code.slice(-1);
  const p=geometry.pose(face,j,owner,j<start,w);
  if(start>=20&&j===0){
   const side=seatsFor(c,c.owners[0])===3?1:-1;
   Object.assign(p,{x:side*.33*w,y:.08*w,a:side*10});
  }
  const node=document.createElement('span');
  node.className='piece'+(j===n-1?' active':'');
  node.innerHTML='<i class="art '+suit+face.rank+'"></i><i class="paper"></i>';
  Object.assign(node.style,{left:'calc(50% + '+p.x+'px)',top:'calc(50% + '+p.y+'px)',width:w+'px'});
  node.style.setProperty('--a',p.a+'deg');
  if(!items.length)geometry.edges(node,{...p,k:'entry',depth:geometry.depth(n)});
  frag.appendChild(node);items.push({node,p,owner});
 }
 box.replaceChildren(frag);return items;
}
function catalog(s){
 if(s.library){gallery(s);return}
 hidePlayback(s);s.page='list';
 const c=s.clips[0];
 if(!c){
  status(s,'<strong class="freshTitle">أقوى المزايدات اليوم</strong>الترند جديد، العب وتصدّر المشهد','<button data-refresh>تحديث</button>');
  return;
 }
 const hero='<div class="hero">'+top(s)+'<div class="rule"></div><button class="featured" data-view="0"><div class="featurecopy"><span class="kicker">'+ic('crown','win')+modes[c.mode]+(c.favorite?' • محبوب الجمهور':'')+'</span><h3>'+c.title+'</h3><span class="desc">'+btxt(c)+' • '+jtxt(c)+'</span><span class="cta">'+ic('play')+'شاهد اللقطة</span></div><span class="pile" aria-hidden="true"></span><span class="star"><i></i><i></i><i></i></span></button></div>';
 const rows=s.clips.slice(1).map((x,i)=>'<button class="item" data-view="'+(i+1)+'"><span class="num">'+(i+2)+'</span><span class="thumb" style=\''+scene(x)+'\'><span class="pile" aria-hidden="true"></span><span class="dur" dir="ltr">'+time(x.seconds)+'</span></span><span class="rowtext"><strong>'+x.title+'</strong><span class="kind">'+labelMode(x.mode)+(x.favorite?' • محبوب الجمهور':'')+'</span><span class="inline">'+btxt(x)+'<em></em>'+ic('eye')+count(x.views)+'</span></span><span class="play">'+ic('play')+'</span></button>').join('');
 s.el.innerHTML='<div class="catalog">'+hero+'<div class="list"><div class="listHead"><h3>أقوى المزايدات اليوم</h3><button data-refresh>'+'تحديث'+' ↻</button></div><div class="rows">'+(rows||'<p class="solo">هذه أقوى لقطة متاحة حاليًا</p>')+'</div></div></div>';
 // Covers are static copies of the same directional stack, never a fan of upright cards.
 s.el.querySelectorAll('.pile').forEach((b,i)=>{
  const x=s.clips[i],last=Math.min(5,x.n-2);
  makePile(s,b,x,last,i?28:74);
 });
 s.el.querySelector('.rows').scrollTop=s.scroll||0;
}
function metrics(s){
 const c=s.current;if(!c||s.page!=='watch')return;
 if(s.library)return;
 const b=s.find('.heart');b.disabled=!!c.expired;
 const share=s.find('[data-share]');if(share)share.disabled=!!c.expired;
 if(c.expired){
  const next=s.find('.next');
  if(next){delete next.dataset.next;delete next.dataset.back;next.dataset.refresh='';next.textContent='افتح ترند اليوم'}
 }
  b.classList.toggle('fave',c.liked);
 b.setAttribute('aria-pressed',String(c.liked));b.innerHTML=ic('heart')+count(c.likes);
 s.find('.obs').innerHTML=ic('eye')+count(c.views);
}
async function react(s,c,action){
 if(!active(s)||!c||s.library||c.expired)return;
 if(s.day!==day()){check(s);return}
 const like=action==='like',desired=!c.liked,key=action+'-'+c.id;
 if(s.pending.has(key)||!like&&s.seen.has(c.id))return;
 s.pending.add(key);
 try{
  const data=await request(s,'',{id:c.id,action,...(like?{liked:desired}:{})},s.controller.signal);
  if(!active(s)||data?.id!==c.id||![data.likes,data.views].every(v=>Number.isSafeInteger(v)&&v>=0))return;
  if(!like)s.seen.add(c.id);
  for(const x of s.clips)if(x.id===c.id){
   x.views=Math.max(x.views,data.views);
   if(like){x.likes=data.likes;x.liked=data.liked===true}
  }
  metrics(s);
 }catch(e){
   if(!active(s)||s.current!==c)return;
   if(e.status===404){expire(s,c);return}
   if(!like){
    s.viewAttempt=false;s.retryViewAt=Date.now()+Math.min(30000,2000*2**Math.min(4,s.viewFails++))
   }else message(s,'تعذّر حفظ الإعجاب، حاول مرة ثانية')
  }
 finally{s.pending.delete(key)}
}
function playerMarkup(s,c,index){
 const seats=c.who.map((p,i)=>'<div class="spot sp'+seatsFor(c,i)+'"><span class="wings">'+[-2,-1,0,1,2].map(j=>'<i style="--i:'+j+'"></i>').join('')+'</span>'+avatar(c,i)+identity(c,i)+'</div>').join('');
 const header='<div class="top"><button class="return" data-back>'+ic('right')+(s.library?'اللقطات':'الصدارة')+'</button><span class="kind">'+modes[c.mode]+(c.deck?'<small style="display:block;font-size:11px;line-height:1.3">'+c.deck.packs+' رزمة · '+c.deck.jokers+' جوكر</small>':'')+'</span><span class="cardCount">'+ic('cards')+c.cards.length+' ورقة</span></div>';
 const board='<div class="board" data-toggle>'+seats+'<div class="state"></div><div class="pile" aria-hidden="true"></div><div class="holder"></div></div>';
 const cap='<div class="caption"><div class="kicker">'+(s.library?modes[c.mode]:ic(index?'flame':'crown')+'المركز '+(index+1)+' اليوم')+'</div><h3 class="headline">'+c.title+'</h3><div class="sub">'+btxt(c)+'<i></i>'+jtxt(c)+'<i></i>'+c.points+' نقطة</div><div class="reaction" '+(s.library?'hidden':'')+'><button class="shareClip" data-share aria-label="مشاركة اللقطة">'+ic('share')+'<span>مشاركة</span></button><button class="heart" data-like aria-label="إعجاب"></button><span class="obs inline"></span></div></div>';
 const controls='<div class="controls"><button class="ctrl" data-toggle></button><input type="range" min="0" max="'+c.seconds+'" step="0.01" aria-label="موضع اللقطة"><span class="time"></span><button class="speed" data-speed aria-label="سرعة العرض">'+s.speed+'×</button></div>';
 const next=s.clips.length>1?'<button class="next" data-next>'+ic('up')+'اسحب للأعلى للقطة التالية</button>':'<button class="next" data-back>رجوع</button>';
 return '<div class="player" style=\''+scene(c)+'\'>'+header+'<div class="art"></div>'+board+cap+controls+next+'</div>';
}
function fitNames(el){
  for(const name of el.querySelectorAll('.spot .name bdi')){
   name.setAttribute('title',name.textContent);
   for(let size=12;size>=10;size-=.5){
    name.style.fontSize=size+'px';
    if(name.scrollHeight<=name.clientHeight+1&&name.scrollWidth<=name.clientWidth+1)break;
    if(size===10)name.parentNode.classList.add('wideName');
   }
  }
 }
// Public catalogue cards are previews. Resolve an active entry by exact id;
// no summary-only playback, nickname substitution or fallback to a nearby rank.
function hydrate(s,c){
 if(!c?.brief)return Promise.resolve(c);
 if(c.loading)return c.loading;
 const list=s.clips;
 const job=request(s,'?scope=detail&id='+encodeURIComponent(c.id),null,s.controller.signal).then(data=>{
  const item=parseClip(data.clip);
  if(!active(s)||s.library||s.clips!==list||s.day!==day()||!item||item.brief||item.mode!==c.mode||item.id!==c.id)throw Error('stale');
  Object.assign(c,item,{favorite:c.favorite});return c;
 }).finally(()=>{if(c.loading===job)delete c.loading});
 c.loading=job;return job;
}
function warm(s,index){
 clearTimeout(s.preload);
 if(!s.clips?.length||s.library)return;
 const c=s.clips[index%s.clips.length];
 if(!c?.brief)return;
 s.preload=setTimeout(()=>{
  if(active(s)&&s.clips.includes(c)&&!s.library&&!document.hidden&&s.day===day())hydrate(s,c).catch(()=>{});
 },160);
}
function watch(s,index){
 if(!s.library&&s.day!==day()){s.link=null;loadFeed(s);return}
 if(!s.clips.length)return;
 const next=s.clips[(index+s.clips.length)%s.clips.length];
 const intent=s.intent={};
 if(!s.library&&next.brief){
  const old=s.current,resume=s.playing;
  if(resume)pause(s);
  if(s.page==='list'){s.load?.abort();s.loading=false}
  s.el.setAttribute('aria-busy','true');
  hydrate(s,next).then(()=>{
   if(active(s)&&s.intent===intent)watch(s,index);
  }).catch(e=>{
   if(!active(s)||s.intent!==intent)return;
   if(e.status===404||s.day!==day()){s.link=null;loadFeed(s);message(s,'اللقطة خارج ترند اليوم');return}
   message(s,e.paused?'الترند في صيانة مؤقتة':'تعذّر تحميل اللقطة، حاول مجددًا');
   if(resume&&s.current===old&&s.page==='watch')play(s);
  }).finally(()=>{if(s.intent===intent||!s.intent)s.el.removeAttribute('aria-busy')});
  return;
 }
 if(s.page==='list'){s.scroll=s.find(s.library?'.entries':'.rows')?.scrollTop||0;s.load?.abort();s.loading=false}
 hidePlayback(s);
 s.index=(index+s.clips.length)%s.clips.length;
 const c=s.current=s.clips[s.index];
 s.page='watch';s.k=-1;s.t=0;s.watched=0;s.finished=false;s.bids=0;
 s.viewAttempt=false;s.retryViewAt=0;s.viewFails=0;s.offer=!s.library&&c.n>=6&&s.index%3===1&&!s.asked.has(c.id);
 // Two players always alternate, so revealing the number of remaining bids
 // would also give away the winner. Vary the cut without altering the replay.
 s.cut=c.n-(c.seats===2&&Math.random()<.5?1:2);
 s.el.innerHTML=playerMarkup(s,c,s.index);loadPhotos(s.el);fitNames(s.el);
 s.seats=[...s.el.querySelectorAll('.spot')];s.slider=s.find('input');s.time=s.find('.time');
 metrics(s);play(s);draw(s,false);warm(s,s.index+1);
}
function stopMotion(s){
 s.waitingStrike=null;
 for(const a of s.motion||[]){a.onfinish=null;a.cancel()}
 s.motion=[];
}
// Retain the exact final bid, including any exposed stack of returned cards.
function bidPile(s,pile,c,k,width,done){
 const frame=s.frame;
 if(done&&frame?.pile===pile&&frame.k===k&&frame.items[0]?.node.parentNode===pile)return frame.items;
 const items=makePile(s,pile,c,k,width);
 s.frame={pile,k,items};
 return items;
}
function collectPile(s,pile,items,face,instant){
 const scene=pile.parentElement,quiz=s.page==='quiz';
 const finish=()=>{
  pile.replaceChildren();scene.classList.remove('collecting');
  if(quiz)scene.classList.add('awarded');
 };
 if(instant||reduce.matches||!face||!pile.animate){finish();return}
 // Account for the scaled stage, safe areas, the actual portrait and multi-line names.
 const origin=pile.getBoundingClientRect(),target=face.getBoundingClientRect();
 if(!origin.width||!target.width){finish();return}
 const scale=pile.clientWidth/origin.width;
 const x=(target.left+target.width/2-origin.left-origin.width/2)*scale;
 const y=(target.top+target.height/2-origin.top-origin.height/2)*scale;
 const side=Math.abs(x)>Math.abs(y),sign=side?Math.sign(x):Math.sign(y);
 const bend=Math.min(24,Math.hypot(x,y)*.15);
 const packet=document.createElement('div');packet.className='packet';
 scene.classList.add('collecting');
 const animate=(el,keys,timing)=>{
  const a=el.animate(keys,timing);a.playbackRate=quiz?1:s.speed;s.motion.push(a);return a;
 };
 // Compress the fan in place, then carry the whole deck on one shared curve.
 // Bounded staggering keeps 50+ bids inside the same settlement window.
 const total=items.length,depth=Math.min(5,total*.45);
 for(const [i,{node,p}] of items.entries()){
  packet.appendChild(node);
  const layer=1-i/Math.max(1,total-1);
  const pose=(dx,dy,a)=>'translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+a+'deg)';
  animate(node,[
   {transform:pose(0,0,p.a)},
   {transform:pose(-p.x+layer*depth*.55,-p.y+layer*depth,layer*3-1.5)}
  ],{duration:238,delay:54*layer,easing:'cubic-bezier(.26,.03,.15,1)',fill:'both'});
 }
 // The exposed natural rank sits above the jokers once gathered.
 const top=items.slice().reverse().find(item=>!item.node.querySelector('.X99'));
 if(top&&top!==items.at(-1))animate(top.node,[{zIndex:1},{zIndex:1}],{delay:232,duration:1,fill:'forwards'});
 pile.appendChild(packet);
 const frame=(offset,t,lift,size,angle,opacity=1)=>{
  const dx=x*t+(side?0:sign*bend*lift),dy=y*t-(side?bend*lift:0);
  return {offset,transform:'translate3d('+dx+'px,'+dy+'px,0) rotate('+angle*sign+'deg) scale('+size+')',opacity};
 };
 const flight=animate(packet,[
  frame(0,0,0,1,0),frame(.19,0,.06,1.035,-2),frame(.34,.024,.15,.95,-4),
  frame(.45,.13,.49,.96,-1),frame(.57,.4,.94,.91,5),frame(.68,.69,.83,.74,9),
  frame(.79,.89,.4,.51,6),frame(.9,.98,.08,.32,2,.83),frame(1,1,0,.19,0,0)
 ],{duration:815,easing:'linear',fill:'both'});
 animate(face,[{transform:'scale(1)'},{transform:'scale(1.11)',boxShadow:'0 0 0 4px #ffdf86,0 0 26px 10px #ffbf47a3',offset:.39},{transform:'scale(1)'}],
   {delay:608,duration:345,easing:'ease-out'});
 flight.onfinish=()=>{
  if(active(s)&&s.motion.includes(flight)&&packet.parentNode===pile&&pile.isConnected)finish();
 };
}
function draw(s,instant){
 const c=s.current,k=Math.min(c.n,Math.floor(s.t/c.step)),done=s.t>=(c.n+1)*c.step;
 s.slider.value=s.t;s.slider.style.setProperty('--at',s.t/c.seconds*100+'%');
 s.time.textContent=time(s.t)+' / '+time(c.seconds);
 if(s.k===k&&s.finished===done)return;
 stopMotion(s);s.k=k;s.finished=done;
 if(done)clearSpeech(s);else speech(s,c,k,instant);
 const owner=c.owners[k],person=c.who[owner];
 s.seats.forEach((b,i)=>b.classList.toggle('activeSeat',i===owner));
 const board=s.find('.board'),holder=s.find('.holder');
 board.classList.toggle('won',done);board.classList.remove('collecting');
 s.find('.state').textContent=done?'':k?'المزايدة '+k+' من '+c.n:'بداية الأكلة';
 holder.innerHTML=done?'<span>'+ic('crown')+'حسمها</span><strong><bdi>'+safe(person)+'</bdi></strong><b>'+c.points+' نقطة</b>':
  '<strong>'+safe(person)+'</strong> '+(k===0?'بدأ الأكلة':c.cards[k+c.first]==='J'?'زايد بجوكر':'زايد بـ'+ranks[c.rank]);
 const pile=s.find('.board .pile'),width=Math.min(66.7,pile.clientHeight*.143);
 const items=bidPile(s,pile,c,k,width,done),seat=s.seats[owner];
 const x=seat.offsetLeft-pile.clientWidth/2,y=seat.offsetTop-pile.clientHeight/2;
 if(done){
  collectPile(s,pile,items,seat.querySelector('.face'),instant);
 }else if(!instant&&!reduce.matches){
  const {node,p,owner:side}=items.at(-1),from={x,y,w:36,a:[0,-72,20,72][side]};
  const anim=s.replay.enter(node,from,p,side,pile.clientHeight);
  anim.playbackRate=s.speed;s.motion.push(anim);impact(s,anim,node,side,c.cards[c.first+k]);
 }else if(!instant&&reduce.matches)strike(s,seatsFor(c,owner),c.cards[c.first+k]);
}
function stopCall(s){
 s.call=null;
 if(s.rankSource){try{s.rankSource.stop()}catch{}s.rankSource=null}
}
function strike(s,seat,code){
 s.replay.slap?.(seat);
 if(!code||!active(s)||document.hidden||window.MJKhatfa?.active?.()||!window.GameSoundManager?._playSound)return;
 const key=code==='J'?'joker':'rank'+rankNum(code.slice(0,-1));
 const token=s.call={};
 const current=()=>s.call===token&&active(s)&&!document.hidden&&!window.MJKhatfa?.active?.()&&(s.page==='quiz'||s.playing);
 try{
  window.GameSoundManager._playSound(key,{channel:'trendCall',maxAge:280,isCurrent:current,onStart:source=>{
   if(s.rankSource)try{s.rankSource.stop()}catch{}
   s.rankSource=source;
  }});
 }catch{}
}
function impact(s,animation,node,seat,code){
 s.replay.toss?.(seat);
 const hit=()=>{
  if(!active(s)||!node.isConnected||!s.motion.includes(animation)||document.hidden||animation.playState==='idle')return;
  if(animation.playState==='paused'||(s.page==='watch'&&!s.playing)){s.waitingStrike=hit;return}
  if(animation.currentTime>=285){strike(s,seat,code);return}
  requestAnimationFrame(hit);
 };
 requestAnimationFrame(hit);
}
function symbol(s){
 const btn=s.find('.ctrl');if(!btn)return;
 const end=s.t>=s.current.seconds;
 btn.innerHTML=ic(s.playing?'pause':end?'rewind':'play');
 btn.setAttribute('aria-label',s.playing?'إيقاف مؤقت':end?'إعادة اللقطة':'تشغيل اللقطة');
}
function pause(s){
 stopCall(s);
 s.playing=false;screen();cancelAnimationFrame(s.raf);s.voice?.pause();s.replay.silence?.();
 s.motion.forEach(a=>{if(a.playState==='running')a.pause()});
 if(s.page==='watch')symbol(s);
}
function play(s){
 if(s.playing||s.sharing)return;
 if(covered(s)){syncPlayback(s);s.resumeClip=s.current;return}
 const rewind=s.t>=s.current.seconds;if(rewind)s.t=0;
 s.replay.unlock?.();s.playing=true;screen();s.clock=performance.now();if(rewind)draw(s,false);symbol(s);
 s.motion.forEach(a=>{if(a.playState==='paused')a.play()});
 if(s.waitingStrike){requestAnimationFrame(s.waitingStrike);s.waitingStrike=null}
 if(s.voice?.paused&&!s.voice.ended&&typeof uiAudioBlocked==='function'&&!uiAudioBlocked())s.voice.play()?.catch(()=>{});
 const tick=now=>{
  if(!active(s)){if(session===s)close();return}
  if(!s.playing||s.page!=='watch')return;
  if(s.interrupted||document.hidden||s.nativePause){syncPlayback(s);return}
  const delta=Math.min(150,Math.max(0,now-s.clock))/1000;s.clock=now;
  const c=s.current;
  s.watched+=delta;if(s.watched>=2&&!s.viewAttempt&&!c.expired&&Date.now()>=s.retryViewAt){s.viewAttempt=true;react(s,c,'view')}
  s.t=Math.min(c.seconds,s.t+delta*s.speed);
  if(s.offer&&s.t>=(s.cut+1)*c.step-.06){quiz(s);return}
  draw(s,false);if(s.t>=c.seconds){pause(s);return}
  s.raf=requestAnimationFrame(tick);
 };
 s.raf=requestAnimationFrame(tick);
}
function quiz(s){
 if(s.page!=='watch')return;
 s.pointer=null;pause(s);s.offer=false;s.page='quiz';s.vote=null;s.choice='pick';
 const c=s.current;
 s.asked.add(c.id);
 const box=document.createElement('div');box.className='quiz';box.style.cssText=scene(c);
 box.innerHTML='<div class="art"></div><div class="top"><button class="return" data-back>'+ic('right')+'اللقطة</button>'+'<span>'+modes[c.mode]+'</span></div><div class="qScene"><div class="qLabel"></div><div class="pile"></div><div class="qOwner"></div></div><div class="qbox"><span class="seal">'+ic('cards')+'</span><h3>مين يخطف الأكلة؟</h3><p>باقي مزايدتين على الحسم</p><div class="choices '+(c.seats===2?'two':'')+'">'+c.who.map((name,i)=>'<button class="pick" data-pick="'+i+'">'+avatar(c,i)+'<bdi>'+safe(name)+'</bdi><i></i></button>').join('')+'</div><div class="qbottom"><button data-skip class="skip">'+ic('play')+'شاهد الحسم بدون توقّع</button></div></div>';
 s.find('.player').hidden=true;s.el.appendChild(box);loadPhotos(box);
 if(c.seats===2)s.find('.qbox p').textContent='اختَر قبل ما نكشف آخر ورقة';
 reveal(s,s.cut,true);
}
function resumeQuiz(s){
 clearTimeout(s.timer);stopMotion(s);s.page='watch';
 s.find('.quiz').remove();s.find('.player').hidden=false;
 if(s.choice==='result'){s.t=s.current.seconds;draw(s,true);symbol(s)}
 else{ s.t=s.cut*s.current.step;draw(s,true);play(s) }
}
function reveal(s,k,instant=false){
 stopMotion(s);
 s.find('.qScene').classList.remove('collecting','awarded');
 const c=s.current,done=k>c.n;
 const idx=done?c.n:k,person=c.owners[idx];
 s.find('.qLabel').innerHTML=done?ic('crown')+c.points+' نقطة':ic('cards')+(c.seats===2&&instant?' قبل الحسم':' المزايدة '+k+' من '+c.n);
 s.find('.qOwner').innerHTML=avatar(c,person)+'<span>'+(done?'حسمها ':'الأكلة عند ')+'<b>'+safe(c.who[person])+'</b></span>';
 loadPhotos(s.find('.qOwner'));
 const pile=s.find('.qScene .pile'),w=Math.min(90,pile.clientHeight*.25);
 const stack=bidPile(s,pile,c,idx,w,done);
 if(done){
  clearSpeech(s);collectPile(s,pile,stack,s.find('.qOwner .face'),instant);return;
 }
 speech(s,c,k,instant,true);
 if(instant)return;
 if(reduce.matches){strike(s,seatsFor(c,person),c.cards[c.first+idx]);return}
 const {node,p,owner}=stack.at(-1);
 s.motion=[s.replay.enter(node,{x:[0,155,0,-155][owner],y:[130,0,-130,0][owner],w:38,a:[0,-72,20,72][owner]},p,owner,pile.clientHeight)];impact(s,s.motion[0],node,owner,c.cards[c.first+idx]);
}
function choose(s,i){
 if(s.choice!=='pick')return;
 const c=s.current,last=c.owners.at(-1);
 s.choice='reveal';screen();s.vote=i;
 s.find('.choices').classList.add('locked');
 const choices=[...s.el.querySelectorAll('.pick')];
 choices.forEach((b,j)=>{b.disabled=true;if(i===j)b.classList.add('chosen')});
 s.find('.qbottom').innerHTML='';
 s.find('.qbox h3').textContent=i===null?'نشوف من يحسمها':'توقّعت '+c.who[i];
 const step=k=>{
  if(!active(s)||s.page!=='quiz'||s.current!==c)return;
  s.step=k;
  if(document.hidden||s.interrupted||s.nativePause)return;
  reveal(s,k);
  if(k<=c.n){
   s.find('.qbox p').textContent=k===c.n?'آخر مزايدة':'باقي مزايدة واحدة';
   s.timer=setTimeout(()=>step(k+1),1250);return;
  }
  s.choice='result';screen();
  if(!s.viewAttempt&&s.watched>=2){s.viewAttempt=true;react(s,c,'view')}
  s.find('.seal').innerHTML=ic('crown');
  s.find('.qbox h3').textContent=i===null?'انتهت المزايدة':i===last?'صح عليك!':'توقّعك ما ضبط';
  s.find('.qbox p').textContent=btxt(c)+' • '+jtxt(c);
  s.find('.choices').classList.remove('locked');
  choices.forEach(b=>b.classList.remove('chosen'));
  choices[last].classList.add('correct');
  if(i!==null&&i!==last)choices[i].classList.add('wrong');
  s.find('.qbottom').innerHTML='<button class="qnext" '+(s.clips.length>1?'data-next>اللقطة التالية':'data-catalog>الصدارة')+ic('left')+'</button><button data-review class="skip">'+ic('rewind')+'أعد الحسم</button>';
 };
 s.continueGuess=step;step(s.cut+1);
}
// Only the current clip owns playback. Neighbours are silent stills until committed.
function clearSlide(s){
 const d=s.slide;s.pointer=null;
 if(!d)return;
 s.slide=null;
 d.animations?.forEach(a=>a.cancel());
 d.preview?.remove();d.front.style.transform='';d.front.classList.remove('sliding');
}
const shift=y=>'translate3d(0,'+y*100+'%,0)';
function drag(s,delta){
 let d=s.slide;
 if(!d){
  const front=s.find(s.page==='quiz'?'.quiz':'.player');
  d=s.slide={front,resume:s.playing,delta:0};
  if(d.resume)pause(s);
  front.classList.add('sliding');
 }
 const dir=delta<=0?1:-1;
 if(!d.preview||dir!==d.dir){
  d.dir=dir;d.index=(s.index+dir+s.clips.length)%s.clips.length;
  const c=s.clips[d.index];
  d.preview?.remove();
  const frame=document.createElement('template');frame.innerHTML=playerMarkup(s,c,d.index);
  const next=d.preview=frame.content.firstElementChild;
  next.inert=true;next.setAttribute('aria-hidden','true');next.classList.add('preview','sliding');
  const find=x=>next.querySelector(x);
  next.querySelectorAll('.spot')[c.owners[0]].classList.add('activeSeat');
  find('.state').textContent='بداية الأكلة';
  find('.holder').innerHTML='<strong>'+safe(c.who[c.owners[0]])+'</strong> بدأ الأكلة';
  find('.time').textContent='0:00 / '+time(c.seconds);
  find('input').value=0;find('.ctrl').innerHTML=ic('play');
  if(!s.library){
   find('.heart').classList.toggle('fave',c.liked);
   find('.heart').innerHTML=ic('heart')+count(c.likes);
   find('.obs').innerHTML=ic('eye')+count(c.views);
  }
  s.el.appendChild(next);loadPhotos(next);fitNames(next);
  const pile=find('.board .pile');makePile(s,pile,c,0,Math.min(66.7,pile.clientHeight*.143));
 }
 d.delta=Math.max(-1,Math.min(1,delta));
 if(reduce.matches)return;
 d.front.style.transform=shift(d.delta);
 d.preview.style.transform=shift(d.delta+dir);
}
function settleSlide(s,commit){
 const d=s.slide;
 if(!d||d.animations)return;
 const target=commit?-d.dir:0;
 const finish=()=>{
  if(d!==s.slide)return;
  clearSlide(s);
  if(!active(s)){if(session===s)close();return}
  if(commit)watch(s,d.index);
  else if(d.resume)play(s);
 };
 const distance=Math.abs(target-d.delta);
 if(reduce.matches||distance<.002||!d.front.animate){finish();return}
 const timing={duration:Math.round(140+130*distance),easing:'cubic-bezier(.2,.72,.2,1)',fill:'both'};
 d.animations=[d.front,d.preview].map((node,i)=>node.animate([
  {transform:shift(d.delta+i*d.dir)},{transform:shift(target+i*d.dir)}
 ],timing));
 d.animations[0].onfinish=finish;
}
function swipe(s){
 const {el}=s;
 el.addEventListener('pointerdown',e=>{
  if(s.interrupted||s.sharing||!e.isPrimary||e.button!==0||s.slide||s.clips?.length<2||e.target.closest('button:not([data-next]),input'))return;
  if(s.page!=='watch'&&!(s.page==='quiz'&&s.choice==='result'))return;
  s.pointer={x:e.clientX,y:e.clientY,id:e.pointerId,start:e.timeStamp,height:el.getBoundingClientRect().height};
 });
 const update=e=>{
  const p=s.pointer;if(!p||p.id!==e.pointerId)return;
  const dy=e.clientY-p.y,dx=e.clientX-p.x;
  if(!s.slide){
   if(Math.max(Math.abs(dy),Math.abs(dx))<8)return;
   if(Math.abs(dx)>=Math.abs(dy)){s.pointer=null;return}
   if(e.type==='pointermove')try{el.setPointerCapture(e.pointerId)}catch{}
  }
  drag(s,dy/p.height);
 };
 el.addEventListener('pointermove',update);
 const release=e=>{
  const p=s.pointer;if(!p||p.id!==e.pointerId)return;
  if(e.type==='lostpointercapture'&&e.target!==el)return;
  const up=e.type==='pointerup';
  if(up)update(e);
  s.pointer=null;if(!s.slide)return;
  const dy=Math.abs(s.slide.delta*p.height);
  const flick=dy>=34&&dy/Math.max(1,e.timeStamp-p.start)>.45;
  s.block=performance.now()+100;
  settleSlide(s,up&&(dy>=p.height*.15||flick));
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,release);
}
const sharedPattern=/^شاهد لقطة من ترند مجابيد · (التنافسي|كأس مجابيد|وجه لوجه|الودي)\n([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/;
function shared(text){
 const match=typeof text==='string'&&text.match(sharedPattern);
 return match?{mode:Object.keys(modes).find(k=>modes[k]===match[1]),clip:match[2],label:match[1]}:null;
}
function decorateShare(row,text){
 const data=shared(text),body=row.querySelector('.uiChatCopy');
 if(!data||!body)return;
 const b=document.createElement('button');b.type='button';b.className='mjSharedClip';
 b.innerHTML='<span>ترند مجابيد · '+safe(data.label)+'<small>شاهد اللقطة</small></span><i aria-hidden="true">▶</i>';
 b.onclick=()=>{if(row.isConnected)open({...data,chat:true})};
 body.replaceChildren(b);
}
function closeShare(s,resume=true){
 const dialog=s.sharing;
 if(!dialog)return;
 s.sharing=null;dialog.remove();
 const player=s.find('.player');
 if(player)player.inert=false;
 if(resume&&s.page==='watch'){
  s.find('[data-share]')?.focus({preventScroll:true});
  if(s.wasPlaying)play(s);
 }
}
function expire(s,c){
   c.expired=true;s.updated=0;
   if(s.current===c){closeShare(s);metrics(s);message(s,'خرجت اللقطة من ترند اليوم')}
 }
 function shareClip(s){
 const c=s.current;
 if(!c||c.expired||s.library||s.sharing||s.page!=='watch')return;
 if(s.day!==day()){message(s,'انتهى ترند هذه اللقطة');return}
 const text='شاهد لقطة من ترند مجابيد · '+modes[c.mode]+'\n'+c.id;
 if(!shared(text))return;
 s.wasPlaying=s.playing;pause(s);
 const friends=typeof FR==='undefined'?[]:FR.list().filter(f=>f.uid&&f.uid!==s.uid);
 const dialog=s.sharing=document.createElement('div');
 dialog.className='shareOverlay';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label','مشاركة اللقطة');dialog.setAttribute('aria-modal','true');
 const rows=friends.map((f,i)=>{
  const sent=s.sent.has(c.id+':'+f.uid);
  return '<div class="shareRow"><span class="friendPhoto">'+avatar(cFor(f),0)+'</span><bdi>'+safe(f.name||'لاعب')+'</bdi><button data-send="'+i+'" '+(sent?'disabled':'')+' aria-label="إرسال إلى '+safe(f.name||'لاعب')+'">'+(sent?'تم الإرسال':'إرسال')+'</button></div>';
 }).join('');
 function cFor(f){return {players:[{avatar:f.ava,name:f.name}],who:[f.name||'لاعب']}}
 dialog.innerHTML='<section><header>مشاركة اللقطة<button aria-label="إغلاق" data-dismiss>×</button></header><p>يفتحها صديقك من الخاص ما دامت في ترند اليوم.</p><div class="shareList">'+(rows||'<p>ما عندك أصدقاء للمشاركة حاليًا</p>')+'</div><small role="status"></small></section>';
 s.find('.player').inert=true;s.el.appendChild(dialog);loadPhotos(dialog);
 dialog.querySelector('[data-dismiss]').focus({preventScroll:true});
 const keyFor=f=>JSON.stringify([s.uid,c.id,f.uid]);
  const rowStatus=dialog.querySelector('small');
  const bindDelivery=(job,button,f)=>{
   button.disabled=true;button.textContent='جارٍ الإرسال';
   const timer=setTimeout(()=>{if(s.sharing===dialog)rowStatus.textContent='بانتظار تأكيد الإرسال…'},4500);
   job.promise.then(ok=>{
    clearTimeout(timer);if(!active(s))return;
    if(ok===true)s.sent.add(c.id+':'+f.uid);
    if(s.sharing!==dialog)return;
    if(ok==='expired'){expire(s,c);return}
    button.textContent=ok?'تم الإرسال':'إرسال';button.disabled=!!ok;
    rowStatus.textContent=ok?'أُرسلت اللقطة إلى '+f.name:'تعذّر الإرسال، حاول مجددًا';
   });
  };
  friends.forEach((f,i)=>{
    const job=deliveries.get(keyFor(f));if(!job)return;
    if(job.until&&job.until<=Date.now()){deliveries.delete(keyFor(f));return}
    bindDelivery(job,dialog.querySelector('[data-send="'+i+'"]'),f);
  });
  dialog.onclick=async e=>{
  if(!active(s)){close();return}
  if(e.target===dialog||e.target.closest('[data-dismiss]')){closeShare(s);return}
  const button=e.target.closest('[data-send]');
  if(!button||button.disabled||s.sharing!==dialog)return;
  const f=friends[+button.dataset.send],status=dialog.querySelector('small');
  if(!f||!FR.list().some(row=>row.uid===f.uid)){status.textContent='هذا الصديق غير متاح';return}
  if(s.day!==day()){status.textContent='انتهى ترند هذه اللقطة';return}
  status.textContent='';
  const key=keyFor(f);let job=deliveries.get(key);
  if(!job){
    job={};deliveries.set(key,job);
    job.promise=(async()=>{
      const check=await request(s,'?scope=available&id='+c.id,null,s.controller.signal);
      if(!check.available||s.day!==day())return 'expired';
      if(!active(s)||!FR.list().some(row=>row.uid===f.uid))return false;
      return !!(await uiQueueChat(text,f.uid,f.name,true));
    })().catch(()=>false).then(ok=>{
      if(ok===true){
        job.until=Date.now()+120000;
        setTimeout(()=>{if(deliveries.get(key)===job)deliveries.delete(key)},120000);
      }else deliveries.delete(key);
      return ok;
    });
  }
  bindDelivery(job,button,f);
 };
}
function bind(s){
 const {el}=s;
 el.addEventListener('pointerdown',()=>s.replay.unlock?.(),{passive:true});
 const opt={signal:s.controller.signal};
 swipe(s);
 el.addEventListener('input',e=>{
  if(s.sharing||s.slide||e.target!==s.slider||s.page!=='watch')return;
  pause(s);s.t=Number(s.slider.value);s.offer=false;s.k=-1;draw(s,true);symbol(s);
 });
 el.addEventListener('click',e=>{
  const btn=e.target.closest('button,[data-toggle]');
  if(!btn||btn.disabled)return;
  if(!active(s)){close();return}
  const a=btn.dataset;
  if('back'in a){back();return}
  if(s.busy||s.slide||('toggle'in a&&performance.now()<s.block))return;
  if('library'in a){s.saved=false;library(s);return}
  if('mode'in a){if(a.mode!==s.mode){s.mode=a.mode;loadFeed(s)}return}
  if('refresh'in a){s.library?library(s):loadFeed(s);return}
  if('match'in a){openMatch(s,+a.match);return}
  if('saved'in a||'recent'in a||'cancel'in a){s.scroll=0;s.replace=null;s.saved='saved'in a;if(!('cancel'in a))s.group=null;gallery(s);return}
  if('pin'in a){
   const id=s.clips[+a.pin].id;
   if(s.data.saved.length>=slots(s.data)){s.replace=id;s.scroll=0;gallery(s)}
   else library(s,{action:'pin',id});
   return;
  }
  if('replace'in a){library(s,{action:'pin',id:s.replace,replace:s.clips[+a.replace].id});return}
  if('unpin'in a){library(s,{action:'unpin',id:s.clips[+a.unpin].id});return}
  if('view'in a){watch(s,+a.view);return}
  if('next'in a){drag(s,0);settleSlide(s,true);return}
  if('catalog'in a){catalog(s);return}
  if('toggle'in a){s.intent=null;s.playing?pause(s):play(s);return}
  if('speed'in a){
   s.speed=({1:1.5,1.5:2,2:.5,.5:1})[s.speed];btn.textContent=s.speed+'×';
   s.motion.forEach(v=>v.playbackRate=s.speed);return;
  }
  if('share'in a){shareClip(s);return}
  if('like'in a){react(s,s.current,'like');return}
  if('pick'in a){choose(s,+a.pick);return}
  if('skip'in a){choose(s,null);return}
  if('review'in a){s.choice='pick';choose(s,null)}
 });
 window.addEventListener('online',()=>{if(active(s)&&s.retryFeed&&!s.library&&s.page==='list'&&!s.loading&&!document.hidden){s.retryFeed=false;loadFeed(s);return}if(active(s)&&!s.interrupted&&s.current&&!s.library&&!s.current.expired&&s.watched>=2&&!s.viewAttempt&&!document.hidden){s.viewAttempt=true;react(s,s.current,'view')}},opt);
 document.addEventListener('visibilitychange',()=>{
  if(!active(s)){close();return}
  syncPlayback(s);if(!document.hidden)check(s);
 },opt);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&back()){e.preventDefault();e.stopImmediatePropagation()}},{capture:true,...opt});
 document.addEventListener('pause',()=>{s.nativePause=true;syncPlayback(s)},opt);
 document.addEventListener('resume',()=>{s.nativePause=false;syncPlayback(s);check(s)},opt);
 s.interruptObserver=new MutationObserver(()=>syncPlayback(s));
 s.interruptObserver.observe(document.body,{childList:true});
 for(const el of document.querySelectorAll('dialog,#inviteBar'))s.interruptObserver.observe(el,{attributes:true,attributeFilter:['class','open','hidden']});
 scheduleBoundary(s);syncPlayback(s);
 window.addEventListener('pagehide',close,opt);
}
// Mounted inside the profile tab. Personal history is never queried for a visitor.
let profileUid='',profileLoad;
function bindProfile(uid){
 profileLoad?.abort();profileUid=uid||'';
 const panel=document.getElementById('pfPanelClips'),tab=document.getElementById('pfTabClips');
 if(!panel||!tab)return;
 tab.hidden=!profileUid;tab.textContent=profileUid===account()?.uid?'لقطاتي':'لقطاته';panel.replaceChildren();
 if(!panel.hidden&&profileUid)profileTab('clips');
}
function profileTab(key){
 profileLoad?.abort();
 const panel=document.getElementById('pfPanelClips'),uid=account()?.uid,target=profileUid;
 if(!panel||panel.hidden||key!=='clips'||!target)return;
 const ctrl=profileLoad=new AbortController(),mine=target===uid;
 const live=()=>!ctrl.signal.aborted&&!panel.hidden&&target===profileUid&&uid===account()?.uid;
 const note=text=>{panel.innerHTML='<div class="pcNote" role="status"></div>';panel.firstChild.textContent=text};
 if(!uid){note('سجّل دخولك لمشاهدة اللقطات');return}
 note('نحمّل اللقطات…');
 (async()=>{
  const token=await uiBoundedIdToken(account(),false,4300);
  if(!live())return;
  const limit=setTimeout(()=>ctrl.abort(),7500);
  let data;
  try{
   const query=mine?'account':'gallery&uid='+encodeURIComponent(target);
   const res=await fetch('https://'+GAME_SRV+'/trend?scope='+query,{method:'GET',headers:{authorization:'Bearer '+token},cache:'no-store',signal:ctrl.signal});
   if(!res.ok)throw Error('unavailable');data=await res.json();
  }finally{clearTimeout(limit)}
  if(!live())return;
  const clips=decoded(data.saved),capacity=slots(data);
  panel.innerHTML='<div class="pcBar"><strong>'+(mine?'في ملفي':'لقطات اللاعب')+' <bdi dir="ltr">'+clips.length+(mine?' / '+capacity:'')+'</bdi></strong>'+(mine?'<button data-pc-edit>إدارة لقطاتي</button>':'')+'</div><div class="pcGrid"></div>';
  const edit=panel.querySelector('[data-pc-edit]');
  if(edit)edit.onclick=()=>{if(live())open({profile:target,manage:true})};
  const grid=panel.querySelector('.pcGrid');
  if(!clips.length){
   grid.innerHTML='<div class="pcNote">'+(mine?'احفظ مزايدة من آخر صكاتك عشان تظهر هنا':'ما فيه لقطات محفوظة حتى الآن')+'</div>';
  }
  for(const c of clips){
   const card=document.createElement('button');card.className='pcTile';
   const faces=c.cards.filter(v=>v!=='J').slice(-3);
   card.innerHTML='<span class="pcMode">'+modes[c.mode]+'</span><span class="pcFan" aria-hidden="true">'+faces.map((f,j)=>'<img alt="" src="cards/'+f+'.png" style="--turn:'+((j-(faces.length-1)/2)*19)+'deg">').join('')+'</span><span class="pcFoot"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2 18 10 5 18Z" fill="currentColor"/></svg>'+c.n+' مزايدات</span>';
   card.setAttribute('aria-label','شاهد '+c.title+' في '+modes[c.mode]+'، '+c.n+' مزايدات');
   card.onclick=()=>{if(live())open({profile:target,focusSaved:c.id})};grid.append(card);
  }
  if(mine&&capacity<5)grid.append(slotButton(data,ctrl,live,uid));
 })().catch(()=>{
  if(profileLoad!==ctrl||panel.hidden||uid!==account()?.uid||target!==profileUid)return;
  note('تعذّر تحميل اللقطات');const retry=document.createElement('button');retry.textContent='إعادة المحاولة';retry.onclick=()=>profileTab('clips');panel.append(retry)
 })
}
const slots=data=>[3,4,5].includes(data?.slots)?Math.max(data.slots,data.saved.length):5;
function slotButton(data,ctrl,live,uid){
 const slot=slots(data)+1,price=slot===4?5000:10000,label=price.toLocaleString('en-US')+' ذهب';
 const tile=document.createElement('button');tile.className='pcTile pcMore';tile.innerHTML='<b>＋</b><strong>الخانة '+(slot===4?'الرابعة':'الخامسة')+'</strong><span>'+label+'</span>';
 tile.onclick=()=>{
  if(!live()||document.getElementById('pcConfirm'))return;
  const d=document.createElement('dialog');d.id='pcConfirm';d.dir='rtl';
  d.setAttribute('aria-labelledby','pcConfirmTitle');d.setAttribute('aria-describedby','pcConfirmNote');
  d.innerHTML='<h3 id="pcConfirmTitle">فتح الخانة '+(slot===4?'الرابعة':'الخامسة')+'</h3><p id="pcConfirmNote" aria-live="polite">تقدر تحفظ '+slot+' لقطات في ملفك.<br>يُخصم المبلغ مرة واحدة.</p><button type="button" data-buy>فتح بـ '+label+'</button><button type="button" data-cancel autofocus>إلغاء</button>';
  const close=()=>d.close();
  document.body.append(d);d.onclose=()=>{ctrl.signal.removeEventListener('abort',close);d.remove()};d.querySelector('[data-cancel]').onclick=()=>d.close();
  ctrl.signal.addEventListener('abort',close,{once:true});
  d.querySelector('[data-buy]').onclick=async e=>{
   if(!live()||!d.open||e.currentTarget.disabled)return;
   e.currentTarget.disabled=true;
   const msg=d.querySelector('p');msg.textContent='نتحقق من الرصيد…';
   const request=new AbortController(),timer=setTimeout(()=>request.abort(),9500);
   try{
    const token=await uiBoundedIdToken(account(),false,4200);
    if(!live()||!d.open||uid!==account()?.uid)return;
    const res=await fetch('https://'+GAME_SRV+'/trend',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({action:'slot',slot,price}),signal:request.signal});
    const out=await res.json();
    if(!live())return;
    if(!res.ok||out.slots<slot||!Number.isInteger(out.slots)){
     if(out.error==='INSUFFICIENT_GOLD'){msg.textContent='رصيد الذهب ما يكفي لفتح هالخانة';return}
     throw Error('unconfirmed')
    }
    d.close();profileTab('clips')
   }catch{if(live())msg.textContent='تعذّر تأكيد الفتح. حدّث لقطاتك للتحقق من الخانة.'}
   finally{
    clearTimeout(timer);
    if(uid===account()?.uid&&typeof freshGold==='function')Promise.resolve(freshGold()).catch(()=>{});
    if(d.open){d.querySelector('[data-cancel]').textContent='إغلاق';d.querySelector('[data-cancel]').onclick=()=>{d.close();if(live())profileTab('clips')}}
   }
  };d.showModal()
 };
 return tile
}

function open(opts={}){
 if(session)return;
 window.MjFame?.dismissNotice?.();
 const home=document.getElementById(opts.chat?'chat':opts.profile?'profile':'home'),replay=window.MJKhatfa?.replay;
 if(!home||home.classList.contains('hidden')||!replay)return;
 const host=document.createElement('div');
 host.id='mjTrend';host.lang='ar';host.dir='rtl';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','ترند مجابيد');
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>'+replay.faces()+'</style><link rel="stylesheet" href="ui-trend.css?v=1734-trend6"><div class="safe"><article></article><div id="message" role="status"></div></div>';
 const s=session={host,home,replay,awardDate:awardDate(),photos:new Map(),chat:!!opts.chat,sent:new Set(),trigger:document.activeElement,uid:account()?.uid,root,safe:root.querySelector('.safe'),el:root.querySelector('article'),msg:root.querySelector('#message'),find:sel=>root.querySelector(sel),profile:!!opts.profile,other:opts.profile&&opts.profile!==account()?.uid?opts.profile:null,saved:!!opts.profile&&!opts.manage,fromGrid:!!opts.focusSaved,focusSaved:opts.focusSaved,link:opts.clip,mode:Object.hasOwn(modes,opts.mode)?opts.mode:'all',speed:1,block:0,controller:new AbortController(),pending:new Set(),seen:new Set(),asked:new Set()};
 s.resize=new ResizeObserver(()=>fit(s));s.resize.observe(s.safe);
 s.route=new MutationObserver(()=>{if(!active(s)||home.hidden||home.classList.contains('hidden'))close()});
 s.route.observe(home,{attributes:true,attributeFilter:['class','hidden']});
 const sheet=s.find('link');
 host.style.visibility='hidden';
 sheet.onload=()=>{if(active(s)){fit(s);host.style.visibility='';s.find('.back')?.focus({preventScroll:true})}};
 sheet.onerror=()=>{if(session===s)close()};
 document.body.appendChild(host);bind(s);s.poll=setInterval(()=>check(s),5000);if(s.profile)library(s);else loadFeed(s);
}
async function retire(owner){
  if(!owner||owner!==account())throw Error('account');
  const token=await uiBoundedIdToken(owner,true,4300);
  if(owner!==account())throw Error('account');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),9000);
  try{
   const res=await fetch('https://'+GAME_SRV+'/trend',{method:'POST',cache:'no-store',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({action:'retire'}),signal:ctrl.signal});
   if(!res.ok||!(await res.json()).ok)throw Error('trend cleanup');
  }finally{clearTimeout(timer)}
 }
 function accountChanged(uid){
  if(session&&session.uid!==uid)close()
  for(const key of deliveries.keys())if(JSON.parse(key)[0]!==uid)deliveries.delete(key)
 }
 window.MjTrend=Object.freeze({bindProfile,profileTab,open,close,back,watching,accountChanged,retire,shared,decorateShare,profile:uid=>open({profile:uid})});
})();
