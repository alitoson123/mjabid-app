/* Taj Najd: one score, server-confirmed rewards, and eligible votes in a single dialog. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),user=()=>typeof FB==='undefined'?null:FB.user;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n=v=>Number.isFinite(v)?Math.round(v).toLocaleString('en-US'):'—';
 const slots={online:null,local:null},protocols=new Map(),played=new Set(),buffers=new Map();
 let audioGeneration=0,audioSource=null,profileSerial=0,resizeFrame=0;
 function current(m){return !!m&&slots[m.scope]===m&&m.uid===(user()?.uid||null)&&(m.scope==='local'?G.phase==='end':ONL.status==='over'&&ONL.room===m.room&&ONL.reward?.key===m.matchKey&&ONL.cup?.match===m.match);}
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
 function resultPlayers(result,seat,owner,uids,avatars,selfAvatar){
  const scores=result?.scores||{},people=[],pids=new Set(),accounts=new Set();
  const roster=Array.isArray(result?.feedbackRoster)?result.feedbackRoster:[];
  function add(pid,p,original){
   if(typeof pid!=='string'||!pid||pids.has(pid)||!p)return;
   const bot=pid.startsWith('bot-'),uid=bot?null:(p.uid||uids?.[pid]||null);
   if(uid&&accounts.has(uid))return;
   const mine=pid===seat||!!(owner&&uid===owner);
   const score=scores[pid];
   people.push({pid,uid,name:p.name||score?.name||(bot?'كمبيوتر':'لاعب'),
    avatar:p.avatar||(mine?selfAvatar:avatars?.[pid]),points:p.points??score?.points,cards:p.cards??score?.cards,mine,bot,original});
   pids.add(pid);if(uid)accounts.add(uid);
  }
  // Keep original players when a bot takes a seat. A partial roster must not hide a scored player.
  for(const p of roster)if(!p?.pid?.startsWith?.('bot-'))add(p?.pid,p,true);
  const seats=Object.keys(scores),limit=result.duel?2:4;
  for(const pid of seats)if(!pid.startsWith('bot-')&&people.length<limit)add(pid,scores[pid],false);
  for(const pid of seats)if(pid.startsWith('bot-')&&people.length<limit)add(pid,scores[pid],false);
  return people;
 }
 function onlinePlayers(){
  return resultPlayers(ONL.result,ONL.you,user()?.uid,{...ONL.view?.uids,...ONL.uids},ONL.view?.avatars,myAvatar());
 }
 function ratable(m){return !!(m.scope==='online'&&m.seated&&!m.friendlyDuel&&m.matchKey&&m.uid);}
 function eligibleTargets(m){
  return m.players.filter(p=>p.uid&&p.uid!==m.uid&&!p.mine&&!p.bot&&m.allowed.has(p.uid)).map(p=>p.uid);
 }
 function make(scope){
  const online=scope==='online',r=online?ONL.result:null,old=slots[scope];
  const key=online?UI_RESULT.online?.key:G;
  if(old?.key===key&&current(old)&&(!online||old.match===ONL.cup?.match)){update(scope);return old;}
  dismissLocal();
  old?.el?._tajObserver?.disconnect();
  clearTimeout(old?.refreshTimer);old?.controller.abort();if(old?.frame)cancelAnimationFrame(old.frame);
  const host=$(online?'oOver':'results'),card=host?.querySelector('#resCard');if(!card)return null;
  host.classList.remove('mtActive');card.querySelector('.mtTicket')?.remove();
  const seated=online?!!r?.scores?.[ONL.you]:true,draw=online?!!r.draw||r.winnerTeam==='draw':!!G._ticketOutcome?.draw;
  const won=online?!draw&&(r.mode==='team'?r.teams?.[r.winnerTeam]?.includes(ONL.you):r.winner===ONL.you):!!G._ticketOutcome?.won;
  const players=online?onlinePlayers():
   G.players.map(p=>({pid:String(p.i),name:p.name,avatar:p.ava,points:pilePts(p),cards:p.pile.length,mine:p.i===0,bot:p.i!==0}));
  const m={scope,key,host,card,uid:user()?.uid||null,room:online?ONL.room:null,matchKey:online?ONL.reward?.key:null,players,seated,watching:!seated,draw,won,match:online?ONL.cup?.match:null,votes:Object.create(null),received:Object.create(null),allowed:new Set(),eligible:[],feedback:'loading',busy:new Set(),lastTap:new Map(),revision:0,controller:new AbortController(),counted:null};
  m.friendlyDuel=online&&r?.duel===true&&!ONL.cup&&r.noRewards!==false;
  m.protocol=online?protocols.get((m.uid||'')+'|'+ONL.cup?.match):null;
  const ranked=online&&ONL.cup?.rankedProtocol===1?window.MajabeedRanked?.returnMode():null;
  m.mode=online?(m.protocol?.mode||ONL.cup?.face?.mode||ranked||((ONL.cup||ONL.tournament)?'cup':UI_RESULT.online?.competitive?'ranked':'friendly')):'practice';
  slots[scope]=m;
  const panel=document.createElement('section');panel.className='mtTicket mtEnter tj-root';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','نتيجة المباراة');
  panel.innerHTML='<div class="mjr-app"><div class="mjr-panel"><div class="mjr-cloth"></div><div data-head aria-live="polite"></div><div class="mjr-pay"></div><div class="mjr-raters"><div class="tj-list"></div><div class="tj-incoming" role="status" aria-live="polite"></div></div><button type="button" class="mjr-main" data-close data-footer></button></div><div class="mjr-sparkles" aria-hidden="true"></div></div>';
  card.appendChild(panel);host.classList.add('mtActive');m.el=panel;
  panel.addEventListener('click',e=>click(m,e));
  render(m);bindLayout(m.el);animate(m);requestAnimationFrame(()=>{if(current(m)){fit(m.el);sound(m);}});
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
// Dedicated one-page result. The game owns scores. Only the server owns online awards.
 const svg=(id,cls='')=>'<svg class="'+cls+'" aria-hidden="true"><use href="#tj'+id+'" width="100%" height="100%"/></svg>';
 const label=text=>'<div class="mjr-band">'+escape(text)+'</div>';
 const number=value=>'<b class="nr">'+n(value)+'</b>';
 const signed=value=>(value>0?'+':value<0?'−':'')+n(Math.abs(value));
 const isFace=m=>m.scope==='online'&&(!!ONL.cup?.face||m.mode?.startsWith('face-'));
 const isTournament=m=>m.scope==='online'&&ONL.tournament&&!ONL.cup;
 function caption(m){
  if(m.scope==='local')return 'تدريب';
  if(isFace(m))return 'وجه لوجه';
  if(isTournament(m))return 'بطولة مجابيد';
  if(m.mode==='cup')return m.protocol?.champion?'المرحلة النهائية':'كأس مجابيد';
  if(m.mode==='ranked')return 'اللعب التنافسي';
  return m.friendlyDuel?'جلسة ودّية فردية':'جلسة ودّية';
 }
 function crest(state,cup=false){
  const fan='<div class="mjr-fan"><span class="mjr-playcard back" style="--r:-24deg"></span><span class="mjr-playcard" style="--r:-3deg">A<i>♥</i></span><span class="mjr-playcard '+(state==='loss'?'back':'')+'" style="--r:19deg">'+(state==='loss'?'':'A<i>♠</i>')+'</span></div>';
  const icon=state==='exit'?svg('mjrDoor','mjr-crown'):state==='win'?(cup?'<img class="mjr-crown" src="layali/cup-art.svg" alt="">':svg('mjrCrown','mjr-crown')):fan;
  const stars=state==='win'?[[73,3],[20,25],[96,58],[35,2],[12,85],[66,88],[0,10],[90,19]].map(([x,y])=>'<svg class="shard" style="left:'+x+'%;top:'+y+'%"><use href="#tjnShine" width="100%" height="100%"/></svg>').join(''):'';
  return '<div class="mjr-crest" aria-hidden="true">'+stars+(state==='exit'?'':svg('mjrTwig','laurel')+svg('mjrTwig','laurel flip'))+icon+'</div>';
 }
 function heading(m){
  const r=m.protocol,cup=m.mode==='cup'&&r?.champion===true&&!m.watching;
  const refundedDraw=isFace(m)&&r?.draw===true;
  const state=m.watching?'watch':refundedDraw?'tie':r?.forfeited?'loss':m.draw?'tie':m.won?'win':'loss';
  const title=m.watching?'انتهت المباراة':refundedDraw?'تعادل':r?.forfeited?'انسحبت من المباراة':m.draw?'تعادل':!m.won?'هاردلك':cup?'بطل كأس مجابيد':'مبروك الفوز';
  return '<header class="mjr-ahead" data-outcome="'+state+'">'+crest(state,cup)+'<h2 class="mjr-title">'+title+'</h2>'+label(caption(m))+'</header>';
 }
 function side(name,value,first){
  return '<div class="mjr-side '+(first?'winner':'')+'"><span dir="auto">'+escape(name)+'</span>'+number(value)+'</div>';
 }
 // Explain an official cup tiebreak only if the complete score agrees
 // with the winner supplied by the server. Never settle from the browser.
 function cupTiebreak(m,r){
  if(m.mode!=='cup'||m.scope!=='online'||!ONL.cup||isFace(m)||r?.mode!=='team'||r.forfeit||r.forfeited||r.cancelled||m.protocol?.forfeited)return null;
  if(!Array.isArray(r.teamPoints)||r.teamPoints.length!==2||!Number.isFinite(r.teamPoints[0])||r.teamPoints[0]!==r.teamPoints[1])return null;
  if(!Array.isArray(r.teams)||r.teams.length!==2||r.teams.some(t=>!Array.isArray(t)||t.length!==2)||new Set(r.teams.flat()).size!==4)return null;
  const totals=[0,0];
  for(const [side,team] of r.teams.entries()){
   for(const pid of team){
    const value=r.scores?.[pid]?.cards;
    if(!Number.isSafeInteger(value)||value<0)return null;
    totals[side]+=value;
   }
  }
  if(totals[0]===totals[1]){
   if(!m.draw)return null;
   return {totals,text:m.watching?'تعادل الفريقان بالنقاط وعدد الأوراق':'تعادل بالنقاط والأوراق · لم تُخصم فرصة'};
  }
  if(m.draw||![0,1].includes(r.winnerTeam)||totals[r.winnerTeam]<=totals[1-r.winnerTeam])return null;
  return {totals,text:'تساوت النقاط · حُسم الفوز بأكثر عدد من الأوراق'};
 }

 // The score sheet uses the game scores, independently of who is eligible for a rating.
 function details({players,title,team,duel,online,view={},hidden=false,watchers,totals}){
  const deck=online?view.deckOrder:{basraCount:32,jokerCount:MajabeedDeckCore.DEFAULT_JOKERS,mode:'fixed'};
  // A normalized order without a custom pack count uses the standard eight 52-card blocks.
  const packs=deck?.basraCount??(deck&&Number.isInteger(deck.jokerCount)?32:null);
  const hand=online?(view.handLimit??(Number.isInteger(view.handCards)?view.handCards+1:null)):HAND;
  const mine=players.find(p=>p.mine),teams=team&&!duel&&players.every(p=>p.team===0||p.team===1);
  const format=duel?'لاعب ضد لاعب':team?'فرق':'فردي';
  const fact=(key,val)=>'<div><span>'+key+'</span><bdi dir="ltr">'+n(val)+'</bdi></div>';
  const facts=[packs,deck?.jokerCount,hand].some(Number.isFinite)
   ?'<div class="mjFacts">'+fact('الرزم',packs)+fact('الجواكر',deck?.jokerCount)+fact('ورق اليد',hand)+'</div>'
   :'<div class="mjFactsEmpty">إعدادات الجولة غير متوفرة</div>';
  let out='<div class="mjStats" dir="rtl"><div class="mjType"><b>'+escape(title)+'</b><span>'+format+'</span></div>'+facts;
  const row=p=>'<div class="mjPoint"><bdi dir="auto">'+escape(p.name||'لاعب')+'</bdi>'+
   (p.mine?'<small>أنت</small>':teams&&mine?.team===p.team?'<small>شريكك</small>':'')+
   '<strong>'+(hidden?'مخفي':'<bdi dir="ltr">'+n(p.points)+'</bdi>')+'</strong></div>';
  const group=(name,members,total)=>{
   const score=Number.isFinite(total)?total:members.length===2&&members.every(p=>Number.isFinite(p.points))?members[0].points+members[1].points:null;
   return '<div class="mjGroup"><div class="mjBand"><span>'+name+'</span><span>'+
    (!hidden&&Number.isFinite(score)&&teams?'<bdi dir="ltr">'+n(score)+'</bdi> نقطة':'النقاط')+'</span></div>'+
    members.map(row).join('')+'</div>';
  };
  if(teams&&players.length){
   const a=mine?.team??0;
   for(const i of [a,1-a]){
    const label=mine?(i===a?'فريقك':'الخصم'):(i?'الفريق الثاني':'الفريق الأول');
    out+=group(label,players.filter(p=>p.team===i).sort((p,q)=>Number(!!q.mine)-Number(!!p.mine)),totals?.[i]);
   }
  }else out+=group('اللاعبون',players);
  const more=[],order=({fixed:'ثابت',random:'عشوائي',custom:'مخصّص'})[deck?.mode];
  if(typeof order==='string')more.push('الترتيب '+order);
  if(view.tierGoal>0&&Number.isFinite(view.tierGoal))more.push('الهدف '+n(view.tierGoal));
  if(Number.isFinite(watchers))more.push('المشاهدون '+n(watchers));
  if(view.isFriendlySession&&!duel&&typeof view.friendlyBidPassEnabled==='boolean')more.push(view.friendlyBidPassEnabled?'التجاوز متاح':'التجاوز مغلق');
  return out+(more.length?'<div class="mjMore">'+more.map(t=>'<span>'+t+'</span>').join('')+'</div>':'')+'</div>';
 }
 function resultDetails(m){
  const online=m.scope==='online',r=online?ONL.result:null,view=online?(ONL.view||{}):{tierGoal:G.tierGoal};
  const players=online?Object.entries(r.scores||{}).map(([id,p])=>({
   name:p.name||m.players.find(q=>q.pid===id)?.name,points:p.points,mine:m.seated&&id===ONL.you,
   team:r.teams?.findIndex(t=>t.includes(id))
  })):m.players.map((p,i)=>({...p,team:G.players[i].team}));
  return details({players,title:m.friendlyDuel?'جلسة ودّية':caption(m),online,view,team:(online?r.mode:G.opts.mode)==='team',duel:!!r?.duel,totals:r?.teamPoints});
 }
 function openDetails(m){
  if(!visible(m)||$('mjFinalDetails'))return;
  const panel=document.createElement('dialog');
  panel.id='mjFinalDetails';panel.dir='rtl';panel.setAttribute('aria-labelledby','mjFinalHeading');
  panel.innerHTML='<style>'+detailStyle+'</style><header><button type="button" aria-label="إغلاق" autofocus><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 id="mjFinalHeading">تفاصيل المباراة</h2></header>'+resultDetails(m);
  const close=()=>{
   m.controller.signal.removeEventListener('abort',close);
   if(panel.open)panel.close();
   panel.remove();
  };
  panel.querySelector('button').onclick=close;
  panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}};
  panel.onclose=close;
  m.controller.signal.addEventListener('abort',close,{once:true});
  document.body.appendChild(panel);
  panel.showModal();
 }
 function scoreButton(m){
  const trigger='<button type="button" class="mjDetailsTrigger" data-details aria-label="تفاصيل المباراة" aria-haspopup="dialog"><span>التفاصيل</span></button>';
  return scoreboard(m).replace('<div class="mjr-score">','<div class="mjr-score">'+trigger);
 }
 const detailStyle=`.mjStats{color:#fff4db;font:600 14px/1.55 var(--fb,sans-serif);text-align:start;letter-spacing:0}
.mjStats .mjType,.mjStats .mjBand,.mjStats .mjPoint{display:flex;align-items:center;gap:7px;justify-content:space-between}
.mjStats .mjType{margin:0 0 10px;justify-content:center;color:#ffdf9e;font-size:15px;line-height:1.5}
.mjStats .mjType span{border-inline-start:1px solid #f6d69966;padding-inline-start:10px;margin-inline-start:3px;color:#d0efe0}
.mjStats .mjFacts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:10px 0 9px;background:#021e1ba8;border-radius:14px;box-shadow:inset 0 0 0 1px #fcde9340}
.mjStats .mjFactsEmpty{padding:9px 12px;border-radius:12px;background:#021e1ba8;text-align:center;font-size:13px;color:#d6ece2}
.mjStats .mjFacts div{display:grid;text-align:center;align-content:center;gap:3px}
.mjStats .mjFacts div+div{border-inline-start:1px solid #fff1c531}
.mjStats .mjFacts span{color:#d6ece2;font-size:13px}
.mjStats .mjFacts bdi{font-size:22px;color:#ffe29c;line-height:1.12;font-weight:800}
.mjStats .mjGroup{margin-block-start:13px}
.mjStats .mjBand{font-size:13px;color:#ffda8b;background:linear-gradient(270deg,#f6cc7125,#f6cc710c);border-radius:8px;padding:4px 10px}
.mjStats .mjGroup+.mjGroup .mjBand{background:linear-gradient(270deg,#97ebd021,#97ebd008);color:#bce8d6}
.mjStats .mjPoint{padding:7px 10px;min-height:37px;font-size:15px}
.mjStats .mjPoint+.mjPoint{border-block-start:1px solid #daeac922}
.mjStats .mjPoint>bdi{min-width:0;overflow-wrap:anywhere;text-align:right;line-height:1.42}
.mjStats .mjPoint small{font-size:11.5px;line-height:1.6;white-space:nowrap;border-radius:6px;background:#194b3d;color:#cef6e2;padding:0 6px}
.mjStats .mjPoint strong{margin-inline-start:auto;flex:none;font-size:16px;color:#ffe2a1;line-height:1.3}
.mjStats .mjMore{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;line-height:1.6;color:#c2e4d7;border-block-start:1px solid #ffe1ac42;margin-top:8px;padding-top:10px}
@media(max-width:360px),(max-height:660px){
 .mjStats .mjPoint{font-size:14px;padding:5px;min-height:33px}
 .mjStats .mjFacts{padding-block:7px}
 .mjStats .mjGroup{margin-block-start:9px}
 .mjStats .mjType{font-size:14px;margin-bottom:7px}
}`;
 function scoreboard(m){
  const online=m.scope==='online',r=online?ONL.result:null;
  const two=(a,p,b,q)=>'<div class="mjr-score">'+side(a,p,p>q)+'<div class="mjr-versus">'+svg('mjrGem')+'</div>'+side(b,q,q>p)+'</div>';
  if(r?.duel){
   const ids=Object.keys(r.scores),mine=ids.includes(ONL.you)?ONL.you:ids[0],other=ids.find(id=>id!==mine);
   if(other)return two(m.watching?r.scores[mine].name:'أنت',r.scores[mine].points,r.scores[other].name,r.scores[other].points);
  }
  if(r?.mode==='team'){
   const a=Math.max(0,r.teams.findIndex(t=>t.includes(ONL.you)));
   const tie=cupTiebreak(m,r);
   const teamName=i=>m.watching?(i?'الفريق الثاني':'الفريق الأول'):(i===a?'فريقك':'الخصم');
   if(!tie)return two(teamName(a),r.teamPoints[a],teamName(1-a),r.teamPoints[1-a]);
   const column=i=>'<div class="mjr-side'+(r.winnerTeam===i?' winner':'')+'"><span>'+teamName(i)+'</span>'+number(r.teamPoints[i])+'<span class="tj-cards">'+n(tie.totals[i])+' ورقة</span></div>';
   return '<div class="mjr-score">'+column(a)+'<div class="mjr-versus">'+svg('mjrGem')+'</div>'+column(1-a)+'</div><p class="tj-tiebreak">'+tie.text+'</p>';
  }
  if(!online&&G.opts.mode==='team'){
   const sum=t=>G.players.filter(p=>p.team===t).reduce((s,p)=>s+pilePts(p),0),team=G.players[0].team;
   return two('فريقك',sum(team),'الخصم',sum(1-team));
  }
  const all=online?Object.entries(r.scores||{}).map(([pid,p])=>({...p,pid,mine:pid===ONL.you})):m.players;
  all.sort((a,b)=>b.points-a.points||b.cards-a.cards);
  const best=all.find(p=>p.pid===r?.winner)||all[0],me=all.find(p=>p.mine);
  if(!best)return '';
  const a=me||best,b=a===best?all.find(p=>p!==a):best;
  return b?two(a.mine?'أنت':a.name,a.points,b.name,b.points):'<div class="mjr-score">'+side(a.name,a.points,true)+'</div>';
 }
 function portrait(p){
  return '<span class="mjr-portrait">'+(globalThis.MjFame?.html(p.uid)||'')+avatarHTML(p.avatar||(p.bot?'mj-bot':'😎'),46)+'</span>';
 }
 function scoreSummary(m){
  const r=ONL.result,me=r?.scores?.[ONL.you];
  if(!me)return '';
  const seat=r.teams?.find(t=>t.includes(ONL.you)),partner=seat?.find(pid=>pid!==ONL.you);
  const pair=[ONL.you,partner].filter(id=>id&&r.scores[id]);
  if(pair.length!==2)return '<div class="mjr-single">'+svg('nRank')+'<b>نقاطك في المباراة '+number(me.points)+'</b></div>';
  return '<div class="mjr-rewards">'+pair.map((pid,i)=>{
   const p=m.players.find(v=>v.pid===pid)||{},data=r.scores[pid];
   return '<div class="mjr-stat">'+portrait(p)+'<span><small>'+escape(i?data.name:'أنت')+'</small><strong>'+number(data.points)+' نقطة</strong></span></div>';
  }).join('')+'</div>';
 }
 function count(k,v,sign=true){
  return '<b data-count="'+k+'" class="nr'+(v<0?' neg':'')+'">'+(sign?signed(v):n(v))+'</b>';
 }
 function benefit(m){
  const rw=reward(m),r=m.protocol,online=m.scope==='online',src=UI_RESULT[m.scope],duel=isFace(m);
  const one=(icon,title,desc='')=>'<div class="mjr-single">'+svg(icon)+'<div><b>'+title+'</b>'+(desc?'<small>'+desc+'</small>':'')+'</div></div>';
  if(m.watching||m.friendlyDuel||!rw)return '';
  if(isTournament(m))return one('nRank','نتيجة البطولة');
  if(online&&m.mode==='friendly'&&!src?.friendlyPaid)return '<div class="mjFriendlyNote">لا يتغيّر رصيد الذهب أو الرتبة</div>';
  if(online&&(!r&&ONL.cup||!rw.confirmed||!Number.isSafeInteger(rw.gold))){
   if(!ONL.cup&&src?.exhausted)return '<button type="button" data-wallet class="tj-retry">تحديث الرصيد</button>';
   return scoreSummary(m);
  }
  if(duel){
   if(r.draw)return one('nCoinArt','تعادل','أُعيد ذهب المشاركة');
   if(!r.won||r.forfeited)return one('mjrGem',r.forfeited?'انتهت مشاركتك بالانسحاب':'ذهبت الجائزة لخصمك');
   return one('mjrStack','ربحت '+count('prize',r.goldDelta,false)+' ذهب');
  }
  if(online&&ONL.result?.noRewards)return '';
  let note='';
  if(m.mode==='cup'&&r){
   const stage=r.stageAfter+1,left=Math.max(0,3-r.losses);
   const info=r.champion?'بطل كأس مجابيد':r.status==='lost'?'انتهت المحاولة':r.stageAfter>r.stageBefore?'تأهلت إلى المرحلة '+n(stage):'المرحلة '+n(stage)+' · '+n(r.wins)+' من '+n([2,3,4][r.stageAfter]);
   note=info+(r.champion||r.status==='lost'?'':' · الفرص المتبقية '+n(left));
   if(!rw.showRank&&!rw.gold)return one('nHeart',info,r.status==='lost'?'المحاولة التالية من المرحلة الأولى':'الفرص المتبقية '+n(left));
  }
  if(m.draw&&m.mode==='ranked'&&rw.gold===0&&rw.rankDelta===0)return one('nCoinArt','أُعيد ذهب الدخول','نقاط رتبتك ما تغيّرت');
  const balance=r?r.goldAfter:src?.current?.gold;
  const balanceText=Number.isSafeInteger(balance)?'رصيدك '+count('balance',balance,false)+' ذهب':'';
  if(!rw.showRank||!Number.isFinite(rw.rankDelta)){
   if(!rw.gold&&!online)return one('nRank','انتهى التدريب');
   return one('mjrStack',(rw.gold<0?'صافي الذهب ':m.mode==='cup'?'ذهب الكأس ':'الذهب ')+count('gold',rw.gold),note||balanceText);
  }
  const stat=(id,cls,text,k,val)=>'<div class="mjr-stat">'+svg(id,cls)+'<span><small>'+text+'</small>'+count(k,val)+'</span></div>';
  const metrics=stat('nRank','shield',m.mode==='cup'?'مكافأة المرحلة':'نقاط الرتبة','points',rw.rankDelta)+stat('mjrStack','coins',m.mode==='cup'&&rw.gold>0?'ذهب الكأس':'صافي الذهب','gold',rw.gold);
  return '<div class="mjr-rewards">'+metrics+'</div>'+(Number.isSafeInteger(rw.rank)?'<div class="mjr-track"><div><small data-rank>'+rankMarkup(rw.rank,rw.before)+'</small><small>'+balanceText+'</small></div><div class="mjr-lane"><i style="width:'+rankProgressInfo(rw.rank).pct+'%"></i></div></div>':'')+(note&&!r.champion?'<small class="tj-cup-note">'+escape(note)+'</small>':'');
 }
 function rankMarkup(value,before){
  if(!Number.isFinite(value))return '';
  const info=rankProgressInfo(value),changed=Number.isFinite(before)&&rankFor(before).name!==info.cur.name;
  return (changed?(value>before?'ارتقيت إلى ':'الرتبة الحالية: '):'')+escape(info.cur.name)+' · '+number(value);
 }
 function voteMarkup(m,p){
  if(!ratable(m)||p.mine)return '';
  if(p.bot)return '<small class="tj-no-vote">كمبيوتر</small>';
  if(!m.eligible.includes(p.uid)){
   const status=m.feedback==='loading'?'جارٍ التحقق…':m.feedback==='error'?'تعذّر التحميل':'التقييم غير متاح';
   return '<small class="tj-no-vote">'+status+'</small>';
  }
  return '<div class="mjr-votes" aria-busy="false">'+[1,-1].map(v=>{
   return '<button type="button" class="'+(v===1?'good':'bad')+'" data-vote="'+escape(p.uid)+'" data-value="'+v+'" aria-label="'+(v===1?'إعجاب بـ':'عدم إعجاب بـ')+escape(p.name)+'" aria-pressed="false">'+svg('mjrThumb')+'</button>';
  }).join('')+'</div>';
 }
 // Keep other players' buttons connected while this vote is in flight.
 function paintVotes(m,root){
  for(const b of root.querySelectorAll('button[data-vote]')){
   const uid=b.dataset.vote,pressed=m.votes[uid]===Number(b.dataset.value);
   if(!b.dataset.label)b.dataset.label=b.getAttribute('aria-label');
   const busy=m.busy.has(uid);
   if(b.disabled!==busy)b.disabled=busy;
   b.parentNode.setAttribute('aria-busy',String(busy));
   b.setAttribute('aria-pressed',String(pressed));
   b.setAttribute('aria-label',(pressed?'إلغاء ':'')+b.dataset.label);
  }
 }
 function incomingMarkup(m){
  if(!ratable(m))return '';
  return m.players.map(p=>{
   const v=m.received[p.uid];
   if(!m.eligible.includes(p.uid)||![1,-1].includes(v))return '';
   return '<div class="tj-rating '+(v===1?'good':'bad')+'"><span>قيّمك</span> <bdi>'+escape(p.name)+'</bdi> <strong>'+svg('mjrThumb')+(v===1?'إعجاب':'عدم إعجاب')+'</strong></div>';
  }).join('');
 }
 function playersMarkup(m){
  const people=m.friendlyDuel?m.players:m.players.filter(p=>!p.mine);
  if(!people.length)return '';
  const title=m.friendlyDuel?'':ratable(m)&&m.eligible.length?(isFace(m)?'قيّم خصمك':'قيّم اللاعبين'):'اللاعبون';
  const retry=m.feedback==='error'?'<button type="button" class="tj-retry" data-retry>إعادة تحميل التقييم</button>':'';
  return (title?label(title):'')+'<div class="mjr-people">'+people.map(p=>{
   const profile=p.uid?'button':'div';
   return '<div class="mjr-person"><'+profile+' class="tj-person" '+(p.uid?'type="button" data-profile="'+escape(p.pid)+'"':'')+'>'+portrait(p)+'<span class="mjr-id"><b dir="auto">'+escape(p.mine?'أنت':p.name)+'</b><small>'+(Number.isFinite(p.points)?n(p.points)+' نقطة':p.bot?'كمبيوتر':'')+'</small></span></'+profile+'>'+voteMarkup(m,p)+'</div>';
  }).join('')+'</div>'+retry;
 }
 function patchNode(el,content){
  if(el._tajHTML===content)return false;
  el._tajHTML=content;el.innerHTML=content;return true;
 }
 function fit(root){
  if(!root?.isConnected)return;
  const app=root.querySelector('.mjr-app'),panel=app?.querySelector('.mjr-panel');
  if(!panel||!root.clientWidth||!root.clientHeight)return;
  const wide=root.clientWidth>root.clientHeight*1.15&&root.clientWidth>=440&&!root.classList.contains('tj-quit');
  app.classList.toggle('tj-wide',wide);
  app.classList.toggle('tj-vote-rows',!wide&&(root.clientWidth<380||root.clientHeight<650));
  const width=wide?636:390;
  const height=panel.offsetHeight+76;
  const scale=Math.min(root.clientWidth/width,root.clientHeight/height,wide?1.35:1.09);
  app.style.setProperty('--tj-scale',String(scale));
 }
 function bindLayout(root){
  fit(root);
  if(typeof ResizeObserver!=='undefined'&&!root._tajObserver){
   root._tajObserver=new ResizeObserver(()=>fit(root));
   root._tajObserver.observe(root);root._tajObserver.observe(root.querySelector('.mjr-panel'));
  }
 }
 function render(m){
  if(!current(m)||!m.el)return;
  const app=m.el.querySelector('.mjr-app'),head=m.el.querySelector('[data-head]'),pay=m.el.querySelector('.mjr-pay'),players=m.el.querySelector('.mjr-raters');
  const action=m.mode==='ranked'?'العودة للرئيسية':isFace(m)?'العودة إلى وجه لوجه':m.mode==='cup'&&!m.watching&&!isTournament(m)?'متابعة الكأس':$('oMenu')&&m.scope==='online'?$('oMenu').textContent:'العودة للرئيسية';
  const state=m.watching?'watch':m.draw?'tie':m.won?'win':'loss';
  app.dataset.view=state;app.dataset.mode=m.mode;
  patchNode(head,heading(m)+scoreButton(m));
  const body=benefit(m);
  patchNode(pay,body);pay.hidden=!body;
  pay.classList.toggle('tj-stable',!m.watching&&m.scope==='online'&&['ranked','cup'].includes(m.mode)&&!m.draw);
  const content=playersMarkup(m);
  patchNode(players.querySelector('.tj-list'),content);
  paintVotes(m,players);
  patchNode(players.querySelector('.tj-incoming'),incomingMarkup(m));
  players.hidden=!content;
  players.classList.toggle('tj-with-votes',!!(m.scope==='online'&&!m.friendlyDuel&&!m.watching&&m.uid&&m.matchKey&&m.players.some(p=>p.uid&&!p.mine&&!p.bot)));
  players.classList.toggle('tj-four',(m.watching||m.friendlyDuel?m.players:m.players.filter(p=>!p.mine)).length>3);
  patchNode(m.el.querySelector('[data-footer]'),svg(m.mode==='cup'||isFace(m)?'mjrArrow':'mjrHome')+escape(action));
  fit(m.el);
 }

function sparks(m,gold){
  const host=m.el.querySelector('.mjr-app'),rack=host.querySelector('.mjr-sparkles'),head=host.querySelector('.mjr-ahead'),pay=host.querySelector('.mjr-pay');
  if(!pay.offsetWidth||!head.offsetWidth)return;
  const xy=el=>{
   let x=0,y=0;
   for(;el&&el!==host;el=el.offsetParent){x+=el.offsetLeft;y+=el.offsetTop;}
   return [x,y];
  };
  const particle=(name,x,y,toX,toY,size,d)=>{
   const node=document.createElement('span');
   node.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+toX+'px;--dy:'+toY+'px;--d:'+d+'ms;width:'+size+'px;height:'+size+'px';
   node.innerHTML=svg(name);rack.appendChild(node);
   node.addEventListener('animationend',()=>node.remove(),{once:true});
  };
  const [x,y]=xy(head);
  for(let j=0;j<13;j++){
   const a=j*2.4;
   particle('nShine',x+head.offsetWidth/2+Math.cos(a)*67,y-10+Math.sin(a)*18,Math.cos(a)*66,Math.sin(a)*35,6+(j%4)*2,j*20);
  }
  if(gold>0){
   const [x,y]=xy(pay);
   for(let j=0;j<9;j++){
    const a=j*2.4;
    particle('nCoinArt',x+pay.offsetWidth*.34+Math.sin(a)*11,y+pay.offsetHeight*.32,Math.cos(a)*55,-18-16*(j%3),13+(j%4)*2,j*42);
   }
  }
 }
 function animate(m){
  if(!visible(m))return;
  const rw=reward(m),pay=m.el?.querySelector('.mjr-pay');
  if(!rw?.confirmed||!pay||pay.hidden||!pay.querySelector('[data-count]'))return;
  const r=m.protocol;
  const sig=JSON.stringify([rw.rank,rw.before,rw.rankDelta,rw.gold,r?.goldDelta]);
  if(m.counted===sig)return;
  m.counted=sig;
  if(m.frame)cancelAnimationFrame(m.frame);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const values={points:rw.rankDelta,gold:rw.gold,prize:r?.goldDelta,balance:r?r.goldAfter:UI_RESULT[m.scope]?.current?.gold};
  const start=performance.now(),gold=values.prize??rw.gold;
  if(m.won&&!m.draw&&!r?.forfeited)sparks(m,gold);
  const tick=t=>{
   if(!current(m)||!pay.isConnected)return;
   const u=visible(m)?Math.max(0,Math.min(1,(t-start)/1050)):1,p=1-(1-u)**3;
   for(const el of pay.querySelectorAll('[data-count]')){
    const k=el.dataset.count,v=values[k];if(!Number.isSafeInteger(v))continue;
    el.textContent=k==='balance'?n(v-rw.gold+Math.round(rw.gold*p)):k==='prize'?n(Math.round(v*p)):signed(Math.round(v*p));
   }
   const rank=pay.querySelector('[data-rank]');
   if(rank&&Number.isSafeInteger(rw.rank)&&Number.isSafeInteger(rw.before)){
    const value=Math.round(rw.before+(rw.rank-rw.before)*p);
    rank.innerHTML=rankMarkup(value,rw.before);
    pay.querySelector('.mjr-lane i').style.width=rankProgressInfo(value).pct+'%';
   }
   m.frame=u<1?requestAnimationFrame(tick):0;
  };
  tick(start);
 }
 function update(scope){
  const m=slots[scope];if(!current(m)||!m.el)return;
  if(scope==='online'){
   const next=onlinePlayers(),newIdentity=next.some(p=>p.uid&&!m.players.some(q=>q.uid===p.uid));
   m.players=next;m.eligible=eligibleTargets(m);
   if(newIdentity&&m.feedback!=='loading')queueFeedback(m);
  }
  const p=m.scope==='online'&&ONL.cup?.match?protocols.get((m.uid||'')+'|'+ONL.cup.match):null;
  if(p){m.protocol=p;m.mode=p.mode||'cup';}
  render(m);animate(m);
 }
 function click(m,e){
  const b=e.target.closest('button');if(!b||!current(m))return;
  if(b.hasAttribute('data-details'))return openDetails(m);
  if(b.hasAttribute('data-close')){
   stopSound();
   if(m.scope==='online'&&m.mode==='ranked'){leaveOnline();return;}
   $(m.scope==='online'?'oMenu':'menuBtn')?.click();return;
  }
  if(b.dataset.profile){openPlayer(m,b.dataset.profile);return;}
  if(b.hasAttribute('data-retry')){loadFeedback(m);return;}
  if(b.hasAttribute('data-wallet')){$('oRewardRefresh')?.click();return;}
  if(b.dataset.vote){
   const target=b.dataset.vote,value=Number(b.dataset.value);
   vote(m,target,m.votes[target]===value?0:value);
  }
 }
function prepareQuit(){
  const host=$('quitConfirm'),root=host?.querySelector('.uiQuitSurface');
  const warning=$('quitWarnTxt'),cancel=$('quitCancelBtn'),confirm=$('quitConfirmBtn'),rank=$('quitRankCard');
  if(!root||!warning||!cancel||!confirm)return;
  const ui=window.MJMatchDialog;
  if(!root.querySelector('.tj-decision')){
   root.classList.add('tj-host');
   root.innerHTML=ui.panel(false);
   warning.removeAttribute('style');
   for(const el of [cancel,confirm])el.removeAttribute('style');
   root.querySelector('.tj-copy').append(warning);
   if(rank)root.querySelector('.tj-copy').after(rank);
   ui.action(cancel,'أكمل اللعب','play');
   ui.action(confirm,'تأكيد الخروج','leave',true);
   root.querySelector('.tj-choices').append(cancel,confirm);
  }
  root.querySelector('.tj-kind').textContent=ui.describe()[0];
  cancel.focus({preventScroll:true});
 }
 let localExit=null;
 function dismissLocal(){
  if(!localExit)return;
  const root=localExit;localExit=null;root.close();root.remove();
 }
 function askLocal(leave){
  if(localExit)return;
  if(!window.HTMLDialogElement||!window.HTMLDialogElement.prototype.showModal||G?.phase==='end'){leave();return;}
  const target=G,dialog=document.createElement('dialog'),ui=window.MJMatchDialog;
  dialog.className='tj-practice';dialog.dir='rtl';dialog.setAttribute('aria-label','تأكيد الخروج من التدريب');
  dialog.innerHTML=ui.panel(false);
  const panel=dialog.querySelector('.tj-decision');
  panel.removeAttribute('role');panel.removeAttribute('aria-modal');
  panel.querySelector('h2').removeAttribute('id');panel.querySelector('.tj-copy').removeAttribute('id');
  for(const attr of ['aria-labelledby','aria-describedby','tabindex'])panel.removeAttribute(attr);
  panel.querySelector('.tj-kind').textContent='تدريب';
  panel.querySelector('.tj-copy').textContent='ستنتهي جولتك التدريبية الحالية.';
  const cancel=document.createElement('button'),confirm=document.createElement('button');
  ui.action(cancel,'أكمل اللعب','play');cancel.autofocus=true;
  ui.action(confirm,'تأكيد الخروج','leave',true);
  panel.querySelector('.tj-choices').append(cancel,confirm);
  confirm.onclick=()=>{dismissLocal();if(target===G&&G?.phase!=='end'&&!$('game')?.classList.contains('hidden'))leave();};
  cancel.onclick=dismissLocal;
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismissLocal();});
  document.body.appendChild(dialog);localExit=dialog;dialog.showModal();
 }
 function relayout(){
  for(const m of Object.values(slots))if(visible(m))fit(m.el);
 }
 function queueFeedback(m){
  if(!current(m)||!ratable(m))return;
  m.refreshNeeded=true;
  if(m.feedbackBusy||m.busy.size||!visible(m))return;
  clearTimeout(m.refreshTimer);
  m.refreshTimer=setTimeout(()=>{if(current(m)&&visible(m)&&m.refreshNeeded)loadFeedback(m);},150);
 }
 function feedbackChanged(key){
  const m=slots.online;
  if(m&&m.matchKey===key)queueFeedback(m);
 }
 async function loadFeedback(m){
  if(!current(m)||!ratable(m))return;
  if(m.feedbackBusy||m.busy.size){m.refreshNeeded=true;return;}
  m.feedbackBusy=true;m.refreshNeeded=false;
  if(!m.eligible.length){m.feedback='loading';render(m);}
  const revision=m.revision;
  try{
   const d=await api('/match-feedback',{action:'status',room:m.room,key:m.matchKey,includeReceived:true},m.controller.signal);
   if(!current(m))return;
   if(d.key!==m.matchKey||!Array.isArray(d.eligible))throw Error('STALE');
   m.allowed=new Set(d.eligible);m.eligible=eligibleTargets(m);
   if(m.revision===revision&&!m.busy.size){
    for(const id of m.eligible)m.votes[id]=[1,-1].includes(d.votes?.[id])?d.votes[id]:0;
   }else m.refreshNeeded=true;
   if(d.received&&typeof d.received==='object'){
    m.received=Object.create(null);
    for(const id of m.allowed)if([1,-1].includes(d.received[id]))m.received[id]=d.received[id];
   }
   m.feedback='ready';
  }catch(e){
   if(!current(m))return;
   const blocked=['MATCH_NOT_AVAILABLE','AUTH_REQUIRED','ACCOUNT_BANNED'].includes(e.message);
   if(blocked){m.allowed.clear();m.eligible=[];m.received=Object.create(null);}
   m.feedback=blocked?'unavailable':'error';
  }finally{
   m.feedbackBusy=false;
   if(current(m)){render(m);if(m.refreshNeeded)queueFeedback(m);}
  }
 }
 async function vote(m,target,value){
  if(!current(m)||!ratable(m)||!m.eligible.includes(target)||m.busy.has(target)||![-1,0,1].includes(value))return;
  const last=m.lastTap.get(target),now=Date.now();
  if(last&&now-last.time<350&&(last.value===0||value===0))return;
  m.lastTap.set(target,{value,time:now});
  m.busy.add(target);m.revision++;render(m);
  try{
   const d=await api('/match-feedback',{action:'vote',room:m.room,key:m.matchKey,target,value},m.controller.signal);
   if(!current(m))return;
   if(d.uid!==target||d.value!==value)throw Error('INVALID_REPLY');
   m.votes[target]=value;
  }catch(e){
   if(!current(m))return;
   m.lastTap.delete(target);
   m.refreshNeeded=true;
   if(visible(m))toast2(e.message==='TOO_MANY_CHANGES'?'بلغت حدّ تعديل التقييم':'تعذّر تأكيد التقييم. تحقّق من الاتصال وحاول مجددًا.','warning');
  }finally{
   m.busy.delete(target);
   if(current(m)){render(m);if(m.refreshNeeded)queueFeedback(m);}
  }
 }
 async function openPlayer(m,pid){
  const p=m.players.find(p=>p.pid===pid);if(!p?.uid||!current(m))return;
  stopSound();if(p.uid===user()?.uid){openProfile();return;}
  try{const doc=await uiReadPlayerProfile(p.uid);if(!current(m)||!doc.exists)return;const d=doc.data();viewProfile({uid:p.uid,name:d.name||p.name,ava:d.avatar||p.avatar,rpts:d.rank,games:d.games,wins:d.wins,best:d.best,code:d.username});}
  catch(_){if(current(m))toast2('تعذّر فتح ملف اللاعب؛ حاول مجددًا');}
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
  window.MajlisUI?.feedback(box,null);
  box.innerHTML='<h3>تقييم اللاعبين</h3><p role="status">جارٍ التحميل…</p>';
  if(!uid||!owner){box.innerHTML='<h3>تقييم اللاعبين</h3><p>التقييم متاح للحسابات المسجّلة.</p>';return;}
  try{const d=await readFeedback(uid);if(serial!==profileSerial||owner!==user()?.uid)return;
   window.MajlisUI?.feedback(box,d.up);
   box.innerHTML='<h3>تقييم اللاعبين</h3><div class="mtFeedbackCounts"><div><strong>'+n(d.up)+'</strong><small>إعجاب</small></div><div><strong>'+n(d.down)+'</strong><small>عدم إعجاب</small></div></div><p>'+(d.up+d.down?'من المشاركين في مبارياتك':'لم تتلقَّ تقييمات حتى الآن')+'</p>';
  }catch(_){if(serial!==profileSerial||owner!==user()?.uid)return;box.innerHTML='<h3>تقييم اللاعبين</h3><p>تعذّر تحميل التقييمات الآن.</p><button type="button">إعادة المحاولة</button>';box.querySelector('button').onclick=()=>profile(uid);}
 }
 function protocolResult(value){if(!value?.match)return;protocols.set((user()?.uid||'')+'|'+value.match,{...value});while(protocols.size>8)protocols.delete(protocols.keys().next().value);if(slots.online&&ONL.cup?.match===value.match)update('online');}
 function route(id){$('mjFinalDetails')?.close?.();if(id!=='game')dismissLocal();stopSound();profileSerial++;for(const m of Object.values(slots)){if(m?.frame){cancelAnimationFrame(m.frame);m.frame=0;const pay=m.el?.querySelector('.mjr-pay');if(pay)pay._tajHTML=null;}if(m?.el)m.el.classList.remove('mtEnter');}if(id==='onl'||id==='results')requestAnimationFrame(()=>{const m=slots[id==='onl'?'online':'local'];if(visible(m)){render(m);if(m.refreshNeeded)queueFeedback(m);}});}
 window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(relayout);});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopSound();
  else if(visible(slots.online))queueFeedback(slots.online);
 });window.addEventListener('pagehide',stopSound);
 window.MajabeedTicket={show:make,details,detailStyle,feedbackChanged,prepareQuit,askLocal,update,profile,protocolResult,route,stopSound,resetHomeFeedback,refreshHomeFeedback};
})();
