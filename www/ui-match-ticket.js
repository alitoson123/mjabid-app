/* V435: fixed, paginated result presentation. All awards remain server-authoritative. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),user=()=>typeof FB==='undefined'?null:FB.user;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n=v=>Number.isFinite(v)?Math.round(v).toLocaleString('en-US'):'—';
 const delta=v=>Number.isFinite(v)?(v>0?'+':v<0?'−':'')+n(Math.abs(v)):'بانتظار التأكيد';
 const slots={online:null,local:null},protocols=new Map(),played=new Set(),buffers=new Map();
 let audioGeneration=0,audioSource=null,profileSerial=0,resizeFrame=0;
 const icon=down=>'<svg viewBox="0 0 24 24" aria-hidden="true"'+(down?' style="transform:rotate(180deg)"':'')+'><path d="M7 10v11H3V10h4Zm0 9h10a2 2 0 0 0 2-1.6l1-6A2 2 0 0 0 18 9h-6l1-5c.3-1.5-1.4-2.4-2-1L7 10"/></svg>';
 const signedBlock=(label,value,key)=>'<div class="mtMetric"><small>'+label+'</small><strong '+(key?'data-count="'+key+'" ':'')+'class="'+(Number.isFinite(value)?'':'mtPending')+'">'+delta(value)+'</strong></div>';
 function current(m){return !!m&&slots[m.scope]===m&&m.uid===(user()?.uid||null)&&(m.scope==='local'?G.phase==='end':ONL.status==='over'&&ONL.room===m.room&&ONL.reward?.key===m.matchKey);}
 function visible(m){return current(m)&&!document.hidden&&!$(m.scope==='online'?'onl':'results')?.classList.contains('hidden')&&!m.host.classList.contains('hidden');}
 function stopSound(){audioGeneration++;if(audioSource){try{audioSource.stop();}catch(_){}audioSource=null;}}
 async function sound(m){
  if(played.has(m.key)||!visible(m))return;played.add(m.key);while(played.size>100)played.delete(played.values().next().value);
  stopSound();const generation=audioGeneration;
  if(typeof uiAudioBlocked==='function'&&uiAudioBlocked())return;
  const id=m.watching?'match_end':m.draw?'draw':m.won?'win':'lose';
  const paths=['sfx/results/'+id+'.wav'];
  if(!m.watching&&!m.draw&&!(m.friendlyDuel&&m.won))paths.push('sfx/results/round_'+(m.won?'win':'lose')+'.mp3');
  try{
   const ctx=ac();if(!ctx)return;
   for(const path of paths){
    if(!buffers.has(path))buffers.set(path,(async()=>{const r=await fetch(path);const data=await uiAudioResponseBytes(r,path);return ctx.decodeAudioData(data);})().catch(e=>{buffers.delete(path);throw e;}));
    const buffer=await buffers.get(path);
    if(generation!==audioGeneration||!visible(m)||uiAudioBlocked()||ctx.state!=='running')return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.65;source.connect(gain);gain.connect(ctx.destination);audioSource=source;
    await new Promise(resolve=>{source.onended=()=>{source.disconnect();gain.disconnect();if(audioSource===source)audioSource=null;resolve();};source.start();});
   }
  }catch(_){} // A blocked/failed sound must never delay results or replay after navigation.
 }
 async function api(path,body,signal){
  const owner=user();if(!owner)throw Error('AUTH_REQUIRED');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
  try{const token=await Promise.race([owner.getIdToken(),new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error('TIMEOUT')),{once:true}))]);if(owner!==user()||signal?.aborted)throw Error('STALE');
   const response=await fetch('https://'+GAME_SRV+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token,...(body?{'content-type':'application/json'}:{})},cache:'no-store',signal:controller.signal,...(body?{body:JSON.stringify(body)}:{})});
   const data=await response.json();if(!response.ok||data.ok!==true)throw Error(data.code||'UNAVAILABLE');if(owner!==user())throw Error('STALE');return data;
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 function make(scope){
  const online=scope==='online',r=online?ONL.result:null,old=slots[scope];
  const key=online?UI_RESULT.online?.key:G;
  if(old?.key===key&&current(old)){update(scope);return old;}
  old?.controller.abort();if(old?.frame)cancelAnimationFrame(old.frame);
  const host=$(online?'oOver':'results'),card=host?.querySelector('#resCard');if(!card)return null;
  host.classList.remove('mtActive');card.querySelector('.mtTicket')?.remove();
  const seated=online?!!r?.scores?.[ONL.you]:true,draw=online?!!r.draw||r.winnerTeam==='draw':!!G._ticketOutcome?.draw;
  const won=online?!draw&&(r.mode==='team'?r.teams?.[r.winnerTeam]?.includes(ONL.you):r.winner===ONL.you):!!G._ticketOutcome?.won;
  const initialPlayers=online&&Array.isArray(r?.feedbackRoster)?r.feedbackRoster:null;
  const players=initialPlayers?initialPlayers.map(p=>({...p,mine:p.uid===user()?.uid,bot:false,original:true})):online?Object.entries(r.scores||{}).map(([pid,p])=>({pid,uid:ONL.view?.uids?.[pid],name:p.name||'لاعب',avatar:pid===ONL.you?myAvatar():ONL.view?.avatars?.[pid],points:p.points,cards:p.cards,mine:pid===ONL.you,bot:pid.startsWith('bot-')})):
   G.players.map(p=>({pid:String(p.i),name:p.name,avatar:p.ava,points:pilePts(p),cards:p.pile.length,mine:p.i===0,bot:p.i!==0}));
  const m={scope,key,host,card,uid:user()?.uid||null,room:online?ONL.room:null,matchKey:online?ONL.reward?.key:null,players,seated,watching:!seated,draw,won,tab:'result',page:0,groups:[],votes:{},eligible:[],feedback:'loading',busy:null,controller:new AbortController(),counted:null,rankValue:null};
  m.friendlyDuel=online&&r?.duel===true&&!ONL.cup&&r.noRewards!==false;
  m.protocol=online?protocols.get((m.uid||'')+'|'+ONL.cup?.match):null;
  m.mode=online?(m.protocol?.mode||((ONL.cup||ONL.tournament)?'cup':UI_RESULT.online?.competitive?'ranked':'friendly')):'practice';
  m.title=m.watching?'انتهت المباراة':draw?'تعادل مستحق':won?'مبروك الفوز!':'هاردلك';
  m.subtitle=m.watching?'النتيجة النهائية للمشاركين':draw?'مواجهة متكافئة حتى النهاية':won?'لعبتوا صح… والفوز لكم':'الجولة القادمة فرصة جديدة';
  if(r?.duel){
   m.subtitle=r.draw?'تعادل اللاعبان':'فاز '+(r.scores[r.winner]?.name||'الخصم')+(r.forfeit?' بالانسحاب':'');
   if(ONL.cup?.face)m.mode=ONL.cup.face.mode;
  }
  slots[scope]=m;
  const panel=document.createElement('section');panel.className='mtTicket mtEnter';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','نتيجة المباراة');
  panel.innerHTML='<header class="mtHeader"><div class="mtBrand"><b>مجابيد</b><span data-mode></span><button class="mtClose" data-close aria-label="إغلاق النتيجة">×</button></div><h2>'+m.title+'</h2><p>'+escape(m.subtitle)+'</p></header><div class="mtTabs" role="tablist" aria-label="تفاصيل المباراة"><button role="tab" data-tab="result">النتيجة</button><button role="tab" data-tab="players">اللاعبون والتقييم</button></div><div class="mtViewport"><div class="mtPages" role="tabpanel"></div></div><nav class="mtPaging" aria-label="صفحات النتيجة"><button data-prev>السابق</button><span data-page aria-live="polite"></span><button data-next>التالي</button></nav><footer class="mtFooter"><button class="mtMain" data-close data-footer></button></footer>';
  if(m.friendlyDuel)panel.querySelector('.mtTabs').remove();
  card.appendChild(panel);host.classList.add('mtActive');m.el=panel;
  panel.addEventListener('click',e=>click(m,e));
  render(m);requestAnimationFrame(()=>{if(current(m)){paginate(m);animate(m);sound(m);}});
  if(online&&!m.friendlyDuel&&seated&&m.matchKey&&m.uid)loadFeedback(m);else m.feedback='unavailable';
  return m;
 }
 function reward(m){
  const source=UI_RESULT[m.scope];
  if(m.watching)return null;
  if(m.protocol){const r=m.protocol;return {rank:Number.isSafeInteger(r.rankAfter)?r.rankAfter:null,before:Number.isSafeInteger(r.rankBefore)?r.rankBefore:null,rankDelta:r.rankDelta,gold:r.goldDelta-(r.entryFee||0),confirmed:true,showRank:r.mode==='ranked'||!!r.stageBonus,entry:r.entryFee||0};}
  if(m.scope==='online'){return {rank:source?.synced?source.current.rank:null,before:source?.synced&&Number.isFinite(source.delta.rank)?source.current.rank-source.delta.rank:null,rankDelta:source?.delta.rank,gold:source?.delta.gold,confirmed:!!source?.synced,showRank:!!source?.competitive,entry:source?.entry};}
  return {rank:null,before:null,rankDelta:null,gold:source?source.current.gold-source.base.gold:null,confirmed:true,showRank:false};
 }
 function score(m){
  const r=m.scope==='online'?ONL.result:null;
  if(r?.duel){
   const ids=Object.keys(r.scores),own=ids.includes(ONL.you)?ONL.you:ids[0],other=ids.find(p=>p!==own);
   const side=pid=>'<div><small>'+escape(r.scores[pid].name)+'</small><strong>'+n(r.scores[pid].points)+'</strong></div>';
   return '<div class="mtScore">'+side(own)+'<span>النتيجة النهائية</span>'+side(other)+'</div>';
  }
  if(r?.mode==='team'){const my=r.teams.findIndex(t=>t.includes(ONL.you)),a=my<0?0:my,b=1-a;return '<div class="mtScore"><div><small>'+(m.watching?'الفريق الأول':'فريقك')+'</small><strong>'+n(r.teamPoints[a])+'</strong></div><span>النتيجة النهائية</span><div><small>'+(m.watching?'الفريق الثاني':'المنافس')+'</small><strong>'+n(r.teamPoints[b])+'</strong></div></div>';}
  if(m.scope==='local'&&G.opts.mode==='team'){const sum=t=>G.players.filter(p=>p.team===t).reduce((s,p)=>s+pilePts(p),0);return '<div class="mtScore"><div><small>فريقك</small><strong>'+n(sum(G.players[0].team))+'</strong></div><span>النتيجة النهائية</span><div><small>المنافس</small><strong>'+n(sum(1-G.players[0].team))+'</strong></div></div>';}
  const order=[...m.players].sort((a,b)=>b.points-a.points||b.cards-a.cards);return '<p class="mtNote">'+(m.draw?'تعادل في النتيجة':'الفائز: '+escape(order[0]?.name))+' · '+n(order[0]?.points)+' نقطة</p>';
 }
 function rankMarkup(value,before){
  if(!Number.isFinite(value))return '<p class="mtStatus">بانتظار تأكيد نقاط الرتبة</p>';
  const info=rankProgressInfo(value),changed=Number.isFinite(before)&&rankFor(before).name!==info.cur.name;
  return '<div class="mtRankLine"><b>'+escape(info.cur.name)+'</b><span>'+(info.next?'القادمة: '+escape(info.next.name):'أعلى رتبة')+'</span></div><div class="mtTrack" role="progressbar" aria-label="التقدم للرتبة القادمة" aria-valuenow="'+info.pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+info.pct+'%"></i></div><div class="mtRankNumber">'+n(value)+' نقطة · '+escape(info.remainText)+'</div><div class="mtRankChange">'+(changed?(value>before?'ارتقيت إلى ':'الرتبة الحالية: ')+escape(info.cur.name):'')+'</div>';
 }
 function blocks(m){
  const result=[];
  if(m.tab==='players'){
   for(const p of m.players){const eligible=m.eligible.includes(p.uid)&&!p.mine&&!p.bot&&!m.watching,selected=m.votes[p.uid]||0;
    result.push('<div class="mtPlayer"><span class="mtAvatar">'+avatarHTML(p.avatar,38)+'</span><button class="mtPerson" data-profile="'+escape(p.pid)+'" '+(!p.uid?'disabled':'')+'><b>'+escape(p.name)+(p.mine?' · أنت':'')+'</b><small>'+(Number.isFinite(p.points)?n(p.points)+' نقطة':'شارك منذ بداية الجولة')+(p.bot?' · لاعب افتراضي':'')+'</small></button>'+(p.mine?'<small>أداؤك</small>':eligible?'<div class="mtVotes">'+[1,-1].map(value=>'<button class="mtVote" data-vote="'+escape(p.uid)+'" data-value="'+value+'" aria-label="'+(value===1?'إعجاب':'عدم إعجاب')+' بـ '+escape(p.name)+'" aria-pressed="'+(selected===value)+'" '+(m.busy?'disabled':'')+'>'+icon(value===-1)+'</button>').join('')+'</div>':'')+'</div>');}
   result.push('<p class="mtStatus" role="status">'+(m.watching?'التقييم للمشاركين فقط':m.scope==='local'?'التقييم متاح للمباريات عبر الإنترنت':m.busy?'جارٍ حفظ التقييم…':m.feedback==='loading'?'جارٍ التحقق من إمكانية التقييم…':m.feedback==='ready'?'تقييم واحد لكل لاعب · يظهر في ملفه · يمكن التراجع':m.feedback==='unavailable'?'التقييم غير متاح لهذه المباراة':'تعذّر الاتصال بالتقييم؛ لم يُؤكد أي تغيير')+'</p>'+(m.feedback==='error'?'<button class="mtRetry" data-retry>إعادة المحاولة</button>':''));
   return result;
  }
  result.push(score(m));
  if(m.watching){result.push('<p class="mtNote">اطّلع على نقاط المشاركين وملفاتهم من صفحة اللاعبين.</p>');return result;}
  const rw=reward(m),r=m.protocol;
  if(m.mode==='friendly')result.push('<p class="mtNote">جلسة ودية · لا تغيّر الرتبة أو سجل الفوز والخسارة.</p>');
  if(m.mode==='cup')result.push('<p class="mtNote">'+(r?(r.champion?'بطل كأس مجابيد':r.status==='lost'?'انتهت المحاولة':'الفرص المتبقية: '+n(Math.max(0,3-(r.losses||0)))+' / 3'):'بانتظار تأكيد نتيجة الكأس')+'<br>نقاط عند اجتياز المراحل · الفرص لا تتجدد بين المراحل</p>');
  if(m.scope==='online'&&ONL.cup?.face){
   result.push(MajabeedFace.prize(r));return result;
  }
  if(rw&&!(m.scope==='online'&&ONL.result?.noRewards)&&(m.mode!=='cup'||r))result.push('<div class="mtMetrics">'+signedBlock('صافي الذهب',rw.gold,'gold')+(rw.showRank?signedBlock('نقاط الرتبة',rw.rankDelta,'rank'):'<div class="mtMetric"><small>نوع المباراة</small><strong style="font:700 14px var(--fb)">'+(m.mode==='friendly'?'ودية':m.mode==='cup'?'كأس مجابيد':ONL.cup?.face?'وجه لوجه':'تدريب')+'</strong></div>')+'</div>');
  if(rw?.showRank)result.push('<div class="mtRank" data-rank>'+rankMarkup(m.rankValue??rw.rank,rw.before)+'</div>');
  if(m.scope==='online'&&!r&&!rw?.confirmed&&UI_RESULT.online?.financial)result.push('<p class="mtStatus">المكافأة بانتظار التأكيد من السيرفر</p><button class="mtRetry" data-wallet>تحديث الرصيد</button>');
  if(r?.forfeited)result.push('<p class="mtNote">احتُسبت المباراة انسحابًا على حسابك.</p>');
  return result;
 }
 function render(m){
  if(!current(m)||!m.el)return;
  m.el.querySelector('[data-mode]').textContent=({ranked:'لعب تصنيف',cup:'كأس مجابيد',friendly:'جلسة ودية',practice:'تدريب'})[m.mode]||(ONL.cup?.face?'وجه لوجه':'مجابيد');
  m.el.querySelector('[data-footer]').textContent=m.mode==='ranked'?'العودة للرئيسية':$(m.scope==='online'?'oMenu':'menuBtn')?.textContent||'الرئيسية';
  for(const b of m.el.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===m.tab));
  const pages=m.el.querySelector('.mtPages');pages.innerHTML=blocks(m).map(html=>'<div class="mtBlock">'+html+'</div>').join('');paginate(m);
 }
 function paginate(m){
  if(!current(m)||!m.el)return;
  const pages=m.el.querySelector('.mtPages'),available=pages.clientHeight;if(!available)return;
  const parts=[...pages.querySelectorAll('.mtBlock')];for(const part of parts)pages.appendChild(part);
  pages.querySelectorAll('.mtPage').forEach(p=>p.remove());let page=null,used=0,groups=[];
  for(const part of parts){const height=m.host.hasAttribute('data-mj-result')?part.offsetHeight:part.getBoundingClientRect().height;
   if(!page||used+height+10>available){page=document.createElement('div');page.className='mtPage';pages.appendChild(page);groups.push(page);used=0;}
   page.appendChild(part);used+=height+(used?10:0);
  }m.groups=groups;m.page=Math.min(m.page,Math.max(0,groups.length-1));pageView(m);
 }
 function pageView(m){m.groups.forEach((p,i)=>p.hidden=i!==m.page);m.el.querySelector('[data-page]').textContent=n(m.page+1)+' / '+n(m.groups.length||1);m.el.querySelector('[data-prev]').disabled=m.page===0;m.el.querySelector('[data-next]').disabled=m.page>=m.groups.length-1;}
 function animate(m){
  const rw=reward(m);if(!rw?.confirmed||!visible(m))return;
  const signature=JSON.stringify([rw.rank,rw.before,rw.rankDelta,rw.gold]);if(m.counted===signature)return;m.counted=signature;
  if(m.frame)cancelAnimationFrame(m.frame);const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1100;
  const step=now=>{if(!visible(m)){m.rankValue=rw.rank;return;}const p=duration?Math.min(1,(now-start)/duration):1,e=1-(1-p)**3;
   for(const [key,value] of [['gold',rw.gold],['rank',rw.rankDelta]]){const node=m.el.querySelector('[data-count="'+key+'"]');if(node&&Number.isFinite(value))node.textContent=delta(Math.round(value*e));}
   if(Number.isFinite(rw.before)&&Number.isFinite(rw.rank)){m.rankValue=Math.round(rw.before+(rw.rank-rw.before)*e);const node=m.el.querySelector('[data-rank]');if(node)node.innerHTML=rankMarkup(m.rankValue,rw.before);}
   if(p<1)m.frame=requestAnimationFrame(step);else m.frame=0;
  };m.frame=requestAnimationFrame(step);
 }
 function update(scope){const m=slots[scope];if(!current(m)||!m.el)return;const p=m.scope==='online'?protocols.get((m.uid||'')+'|'+ONL.cup?.match):null;if(p){m.protocol=p;m.mode=p.mode||'cup';}render(m);animate(m);}
 async function loadFeedback(m){
  if(!current(m)||m.feedbackBusy)return;m.feedbackBusy=true;m.feedback='loading';render(m);
  try{const d=await api('/match-feedback',{action:'status',room:m.room,key:m.matchKey},m.controller.signal);if(!current(m))return;m.eligible=Array.isArray(d.eligible)?d.eligible.filter(uid=>m.players.some(p=>p.uid===uid&&!p.mine&&!p.bot)):[];m.votes=d.votes||{};m.feedback='ready';}
  catch(e){if(!current(m))return;m.feedback=['MATCH_NOT_AVAILABLE','AUTH_REQUIRED'].includes(e.message)?'unavailable':'error';m.eligible=[];}
  finally{m.feedbackBusy=false;if(current(m))render(m);}
 }
 async function vote(m,target,value){
  if(!current(m)||m.busy||m.watching||!m.eligible.includes(target))return;
  m.busy=target;render(m);
  try{const d=await api('/match-feedback',{action:'vote',room:m.room,key:m.matchKey,target,value},m.controller.signal);if(!current(m))return;m.votes[target]=d.value;m.feedback='ready';}
  catch(_){if(!current(m))return;m.feedback='error';m.eligible=[];}
  finally{m.busy=null;if(current(m))render(m);}
 }
 function confirmDown(m,target){
  const p=m.players.find(p=>p.uid===target),box=document.createElement('div');box.className='mtConfirm';box.setAttribute('role','alertdialog');box.setAttribute('aria-label','تأكيد عدم الإعجاب');
  box.innerHTML='<h3>تأكيد عدم الإعجاب؟</h3><p>سيظهر ضمن تقييمات '+escape(p?.name||'اللاعب')+' في ملفه، ويمكنك التراجع عنه.</p><button data-confirm="'+escape(target)+'">تأكيد</button><button data-cancel>إلغاء</button>';m.el.appendChild(box);box.querySelector('button').focus();
 }
 async function openPlayer(m,pid){
  const p=m.players.find(p=>p.pid===pid);if(!p?.uid||!current(m))return;
  stopSound();if(p.uid===user()?.uid){openProfile();return;}
  try{const doc=await uiReadPlayerProfile(p.uid);if(!current(m)||!doc.exists)return;const d=doc.data();viewProfile({uid:p.uid,name:d.name||p.name,ava:d.avatar||p.avatar,rpts:d.rank,games:d.games,wins:d.wins,best:d.best,code:d.username});}
  catch(_){if(current(m))toast2('تعذّر فتح ملف اللاعب؛ حاول مجددًا');}
 }
 function click(m,e){const b=e.target.closest('button');if(!b||!current(m))return;
  if(b.hasAttribute('data-close')){stopSound();if(m.scope==='online'&&m.mode==='ranked'){leaveOnline();return;}$(m.scope==='online'?'oMenu':'menuBtn')?.click();return;}
  if(b.dataset.tab){m.tab=b.dataset.tab;m.page=0;render(m);return;}
  if(b.hasAttribute('data-prev')||b.hasAttribute('data-next')){if(b.disabled)return;if(m.scope==='online'&&ONL.cup?.face)SFX.tick();m.page+=b.hasAttribute('data-next')?1:-1;pageView(m);return;}
  if(b.dataset.profile){openPlayer(m,b.dataset.profile);return;}
  if(b.hasAttribute('data-retry')){loadFeedback(m);return;}
  if(b.hasAttribute('data-wallet')){$('oRewardRefresh')?.click();return;}
  if(b.hasAttribute('data-cancel')){b.closest('.mtConfirm')?.remove();return;}
  if(b.dataset.confirm){vote(m,b.dataset.confirm,-1);return;}
  if(b.dataset.vote){const target=b.dataset.vote,value=Number(b.dataset.value),next=m.votes[target]===value?0:value;if(next===-1)confirmDown(m,target);else vote(m,target,next);}
 }
 let homeFeedback=null;
 function resetHomeFeedback(){
  homeFeedback?.controller.abort();
  homeFeedback=null;
  const count=$('hPlayerLikes');if(count)count.textContent='—';
 }
 async function readFeedback(uid,signal){
  const data=await api('/profile/feedback?uid='+encodeURIComponent(uid),undefined,signal);
  if(!Number.isSafeInteger(data.up)||!Number.isSafeInteger(data.down)||data.up<0||data.down<0)throw Error('invalid feedback');
  return data;
 }
 function refreshHomeFeedback(){
  const count=$('hPlayerLikes');if(!count)return;
  const owner=user();
  if(homeFeedback?.owner!==owner)resetHomeFeedback();
  if(!owner||document.hidden)return;
  if(homeFeedback&&(homeFeedback.loading||Date.now()<homeFeedback.until))return;
  const request={owner,controller:new AbortController(),loading:true,until:0};
  homeFeedback=request;
  readFeedback(owner.uid,request.controller.signal).then(data=>{
   if(homeFeedback!==request||owner!==user())return;
   count.textContent=n(data.up);request.until=Date.now()+60000;
  }).catch(()=>{
   if(homeFeedback!==request||owner!==user())return;
   count.textContent='—';request.until=Date.now()+10000;
  }).finally(()=>{request.loading=false;});
 }
 async function profile(uid){
  const serial=++profileSerial,owner=user()?.uid;let box=$('mtProfileFeedback');
  if(!box){const anchor=$('pfAchievementsList')?.parentElement;if(!anchor)return;box=document.createElement('section');box.id='mtProfileFeedback';box.className='mtProfileFeedback';anchor.insertAdjacentElement('beforebegin',box);}
  box.innerHTML='<h3>تقييم اللاعبين</h3><p role="status">جارٍ التحميل…</p>';
  if(!uid||!owner){box.innerHTML='<h3>تقييم اللاعبين</h3><p>التقييم متاح للحسابات المسجّلة.</p>';return;}
  try{const d=await readFeedback(uid);if(serial!==profileSerial||owner!==user()?.uid)return;
   box.innerHTML='<h3>تقييم اللاعبين</h3><div class="mtFeedbackCounts"><div><strong>'+n(d.up)+'</strong><small>إعجاب</small></div><div><strong>'+n(d.down)+'</strong><small>عدم إعجاب</small></div></div><p>'+(d.up+d.down?'من المشاركين في مبارياتك':'لم تتلقَّ تقييمات حتى الآن')+'</p>';
  }catch(_){if(serial!==profileSerial||owner!==user()?.uid)return;box.innerHTML='<h3>تقييم اللاعبين</h3><p>تعذّر تحميل التقييمات الآن.</p><button type="button">إعادة المحاولة</button>';box.querySelector('button').onclick=()=>profile(uid);}
 }
 function protocolResult(value){if(!value?.match)return;protocols.set((user()?.uid||'')+'|'+value.match,{...value});while(protocols.size>8)protocols.delete(protocols.keys().next().value);if(slots.online&&ONL.cup?.match===value.match)update('online');}
 function route(id){stopSound();profileSerial++;for(const m of Object.values(slots)){if(m?.frame){cancelAnimationFrame(m.frame);m.frame=0;m.rankValue=reward(m)?.rank;}if(m?.el)m.el.classList.remove('mtEnter');}if(id==='onl'||id==='results')requestAnimationFrame(()=>{const m=slots[id==='onl'?'online':'local'];if(visible(m))render(m);});}
 window.addEventListener('mj-result-layout',()=>{for(const m of Object.values(slots))if(visible(m))paginate(m);});
 window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{for(const m of Object.values(slots))if(visible(m))paginate(m);});});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});window.addEventListener('pagehide',stopSound);
 window.MajabeedTicket={show:make,update,profile,protocolResult,route,stopSound,resetHomeFeedback,refreshHomeFeedback};
})();
