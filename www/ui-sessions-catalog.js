/* Shared, presentational session directory. Membership, ads and room state remain authoritative elsewhere. */
(function(root){
 'use strict';
 const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const N=v=>String(v);
 const layali=()=>root.document?.body?.classList?.contains('mj-layali')===true;
 const paths={cards:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m5 6-3 1 3 14m5-12 2-3 2 3-2 3z"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',hidden:'<path d="m3 3 18 18M10 5c6-1 12 7 12 7s-2 4-6 6M6 6C3 9 2 12 2 12s4 7 10 7l2-1"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0M12 14v3"/>',open:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0M12 14v3"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6m2 4c2 1 3 3 3 6"/>',order:'<path d="M4 6h16M4 12h11M4 18h16m-3-9 3 3-3 3"/>',chat:'<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/>',refresh:'<path d="M20 7a9 9 0 1 0 1 9M20 2v6h-6"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9Z"/>'};
 const icon=(k,cls='')=>'<svg class="scIcon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[k]||paths.cards)+'</svg>';
 paths.voice='<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>';
 paths.voiceOff='<path d="m3 3 18 18M9 5a3 3 0 0 1 6 0v6M9 9v2a3 3 0 0 0 3 3M5 10v2a7 7 0 0 0 11.5 5.4M19 10v2l-.1 1M12 19v3M8 22h8"/>';
 function voiceStatus(m){
  if(typeof m.voiceEnabled!=='boolean')return '';
  return '<span class="scVoiceStatus '+(m.voiceEnabled?'isAllowed':'isBlocked')+'">'+icon(m.voiceEnabled?'voice':'voiceOff')+'<span>'+(m.voiceEnabled?'المحادثة الصوتية مسموحة':'المحادثة الصوتية غير مسموحة')+'</span></span>';
 }
 paths.search='<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>';
 paths.filter='<path d="M3 6h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="6" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>';
 const themes=Object.freeze({});
 const layout={fixed:'رص معتمد',custom:'رص مخصص',random:'خلط عشوائي'};
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 function model(row,game,uid){
  const sakka=game==='baloot';
  // A duel lobby may include two extra nulls. Never infer its format from occupancy.
  const duel=!sakka&&(root.UIFriendlyDuel?.room?.(row.id)===true||row.tableFormat==='duel'||row.maxPlayers===2);
  const count=duel?2:4;
  const input=sakka?row.players:row.seats,seats=Array.from({length:count},(_,i)=>input?.[i]||null);
  const humans=seats.filter(p=>p&&!p.bot&&!p.isBot).length,playing=row.status==='playing';
  const joinable=duel?row.status==='lobby'&&humans===1&&seats.includes(null):sakka?Array.isArray(row.openSeats)?row.openSeats.length>0:!playing&&humans<count:humans<count;
  const order=row.deckOrder,hidden=row.hideScore===true,team=!duel&&(sakka||row.mode==='team');
  const mine=uid?seats.findIndex(p=>p&&(p.uid===uid||p.id===uid)):-1,us=mine<0?0:mine%2;
  const score=sakka?row.scores:playing&&Array.isArray(row.currentScore?.teams)?row.currentScore.teams.map(p=>p?.points):null;
  const scene=sakka?null:root.KhatfaScenes?.byKey?.(row.sessionScene);
  const scores=hidden?null:Array.isArray(score)&&score.length===2?score.map(v=>Number.isSafeInteger(v)&&v>=0?v:null):null;
  return {id:String(row.id||''),name:String(row.name||'جلسة الربع'),sakka,duel,seats,humans,count,joinable,playing,hidden,team,us,scores,
   private:row.isPublic===false||row.public===false,chatEnabled:row.friendlyChatEnabled!==false,voiceEnabled:typeof row.friendlyVoiceEnabled==='boolean'?row.friendlyVoiceEnabled:null,theme:scene?{name:scene.name,image:scene.src}:null,
   basras:integer(order?.basraCount,5,32)?order.basraCount:order?32:null,jokers:integer(order?.jokerCount,0,100)?order.jokerCount:null,
   hand:integer(row.handCards,7,15)?row.handCards:null,order:layout[order?.mode]||'رص الجلسة',mode:order?.mode,
   solo:hidden||!playing?[]:Array.isArray(row.currentScore?.players)?row.currentScore.players:[],economy:row.friendlyEconomy,raw:row};
 }
 function safeImage(value){
  if(typeof value!=='string')return '';
  if(/^(?:avatars|ranks|tiers)\/[\w./-]+(?:\?[^<>"']*)?$/.test(value))return value;
  try{const u=new URL(value);if(u.protocol==='https:')return u.href;}catch(_){}return '';
 }
 function avatar(p){
  const src=safeImage(p?.avatarThumb||p?.avatar||p?.photoURL);
  if(src&&typeof avatarHTML==='function')return '<span class="scAvatar">'+avatarHTML(src,48)+'</span>';
  if(p?.avatar&&typeof AV_PRO!=='undefined'&&AV_PRO.some(a=>a.id===p.avatar)&&typeof avatarHTML==='function')return '<span class="scAvatar">'+avatarHTML(p.avatar,48)+'</span>';
  return '<span class="scAvatar">'+(src?'<img src="'+E(src)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'<span aria-hidden="true">'+(p?E(String(p.name||'ل').slice(0,1)):'+')+'</span>')+'</span>';
 }
 function seatHTML(p,i,m){
  const name=p?String(p.name||'لاعب'):m.duel&&!m.joinable?'مقعد مغلق':'مقعد متاح';
  const points=p&&!m.team&&!m.hidden?m.solo[i]?.points:null;
  return '<div class="scSeat '+(!p?'isEmpty':'')+'">'+avatar(p)+'<span title="'+E(name)+'">'+E(name)+'</span>'+(Number.isSafeInteger(points)&&points>=0?'<small>'+N(points)+' نقطة</small>':'')+'</div>';
 }
 function chip(kind,value,label,extra=''){
  const art=kind==='joker'?'<img src="court_JOKER_v352.png?v=1cd70841c0e1" class="scJoker" alt="" loading="lazy">':icon(kind);
  return '<span class="scChip '+extra+'">'+art+'<span><b>'+E(value)+'</b><small>'+E(label)+'</small></span></span>';
 }
 function chips(m,compact=false){
  let html='';
  if(!m.sakka){
   html+=chip('cards',m.basras===null?'—':N(m.basras),compact&&m.basras&&m.basras<=10?'رزم':'رزمة','scDeck');
   html+=chip('joker',m.jokers===null?'—':N(m.jokers),'جوكر');
   html+=chip('cards',m.hand===null?'—':N(m.hand+1),compact?(m.hand&&m.hand<10?'أوراق':'ورقة'):'عدد الورق','scHand');
  }else html+=chip('cards','32','ورقة الرزمة')+chip('users','2 × 2','جماعي');
  if(!compact)html+=chip(m.hidden?'hidden':'eye',m.hidden?'مخفية':'ظاهرة','النتيجة',m.hidden?'isHiddenScore':'');
  return html;
 }
 function matchMarkup(m){
  const split=[m.us,1-m.us];
  const score=m.hidden?'<span class="scScoreHidden" aria-label="النتيجة مخفية">'+icon('hidden')+'</span>':m.scores?split.map(i=>'<bdi>'+ (m.scores[i]===null?'—':N(m.scores[i]))+'</bdi>').join('<span>:</span>'):'<span class="scScoreWaiting">'+(m.playing?'—':'لم تبدأ')+'</span>';
  const teams=m.team?split.map((side,index)=>'<section class="scTeam"><b class="scTeamName">'+(layali()&&!m.sakka?(side?'الفريق الثاني':'الفريق الأول'):(index===0?'لنا':'لهم'))+'</b><div class="scSeats">'+m.seats.map((p,i)=>i%2===side?seatHTML(p,i,m):'').join('')+'</div></section>').join(''):'<div class="scSoloSeats">'+m.seats.map((p,i)=>seatHTML(p,i,m)).join('')+'</div>';
  return '<div class="scMatch">'+teams+(m.team?'<div class="scScore" aria-label="'+(m.hidden?'النتيجة مخفية':'النتيجة الحالية')+'">'+score+'</div>':'')+'</div>';
 }
 function feeMarkup(m,short=false){
  if(!m.economy||!Number.isFinite(m.economy.entryFee)||m.economy.entryFee<0)return '';
  const free=m.economy.supportsFreeParticipation===true,covered=free||m.economy.entryFee===0;
  const price=N(m.economy.entryFee)+' ذهب';
  const label=m.economy.ios344===true&&m.economy.entryFee===0&&m.economy.winGold===0?'الدخول مجاني · بدون جوائز':free?'المشاركة الجديدة مجانية · بدون جائزة ذهب':covered?'الانضمام مجاني':'المشاركة '+price+' مرة للجلسة';
  return '<small class="scFee" title="'+E(label)+'">'+(short?(covered?'مجانية':price):label)+'</small>';
 }
 // Each score stays with its physical side, regardless of who is browsing.
 function councilSeat(m,i){
  const p=m.seats[i],bot=p&&(p.bot||p.isBot);
  const name=p?String(p.name||'لاعب'):m.joinable?'متاح':'مغلق';
  const score=p&&m.playing&&!m.duel&&!m.team&&!m.hidden?m.solo[i]?.points:null;
  return '<div class="mcSeat'+(!p?' isEmpty':bot?' isBot':'')+'">'+avatar(p)+
    '<bdi class="mcName" title="'+E(name)+'">'+(globalThis.MjFame?.fixed(p?.trendBadge)||'')+E(name)+'</bdi>'+
    (bot?'<small>آلي</small>':'')+
    (Number.isSafeInteger(score)&&score>=0?'<bdi class="mcPoints">'+N(score)+'</bdi>':'')+'</div>';
 }
 function councilScore(m){
  if(!m.playing)return '<bdi class="mcCount" dir="ltr" aria-label="'+m.humans+' من '+m.count+' لاعبين">'+m.humans+' / '+m.count+'</bdi>';
  if(m.hidden)return '<span class="mcHidden" role="img" aria-label="النتيجة مخفية">'+icon('hidden')+'</span>';
  const points=m.duel?m.solo.slice(0,2).map(p=>p?.points):m.scores;
  if(!points||points.length!==2||!points.every(v=>Number.isSafeInteger(v)&&v>=0))return '<span class="mcCount">—</span>';
  return '<div class="mcScore'+(points.some(v=>v>999)?' isWide':'')+'" role="group" aria-label="النتيجة الحالية">'+
    points.map(p=>'<bdi dir="ltr">'+N(p)+'</bdi>').join('')+'</div>';
 }
 function councilCard(m,actions,info){
  const solo=!m.team&&!m.duel,both=m.playing&&m.joinable;
  const format=m.duel?'1 ضد 1':solo?'فردي':'2 ضد 2';
  const state=m.playing?'يلعبون الآن':m.joinable?'بانتظارك':'اكتمل العدد';
  const chat=m.chatEnabled?'الشات مفتوح':'الشات مغلق';
  const title='<button type="button" class="mcTitle" data-sc-action="details" data-room="'+E(m.id)+'">'+
   (m.private?icon('lock'):'')+'<bdi>'+E(m.name)+'</bdi></button>';
  // Keep a stable accent and face while rooms reorder. A decoration never indicates ownership.
  let tint=0;for(const c of m.id)tint=(31*tint+c.charCodeAt(0))>>>0;
  const back='<img src="ui-art/majlis-card-back-v460.webp" alt="">';
  const fan='<div class="mcFan" aria-hidden="true">'+back+back+'<img src="cards/'+['AS','KH','JC','QD'][tint%4]+'.png" alt=""></div>';
  const scene=m.theme?'<img class="mcScene" loading="lazy" src="'+E(m.theme.image)+'" alt="'+E(m.theme.name)+'">':'';
  const top='<div class="mcBand">'+scene+title+fan+'<div class="scCues"><span class="mcState'+(m.playing?' live':'')+'"><i></i>'+state+'</span>'+
    voiceStatus(m)+'<span role="img" class="scChatStatus'+(m.chatEnabled?'':' isBlocked')+'" aria-label="'+chat+'">'+icon('chat')+'</span></div></div>';
  const buttons='<div class="scActions">'+actions+'</div>';
  const side=i=>'<section class="mcSide"><strong>'+(m.duel?(i?'اللاعب الثاني':'اللاعب الأول'):(i?'الفريق الثاني':'الفريق الأول'))+
    '</strong><div class="mcPeople">'+councilSeat(m,i)+(m.duel?'':councilSeat(m,i+2))+'</div></section>';
  const seats=solo?'<div class="mcIndividuals">'+m.seats.map((_,i)=>councilSeat(m,i)).join('')+'</div>':
    '<div class="mcTeams">'+side(0)+'<div class="mcMiddle">'+councilScore(m)+(!both?buttons:'')+
    '<span>'+format+'</span>'+(both?'<small>مقعد متاح</small>':'')+'</div>'+side(1)+'</div>';
  const lower=solo||both?'<div class="mcLower">'+(solo?'<span>فردي '+(m.hidden?icon('hidden'):!m.playing?councilScore(m):'')+'</span>':'')+buttons+'</div>':'';
  const cost=m.economy?.entryFee>0&&!m.economy.supportsFreeParticipation?feeMarkup(m):'';
  const meta='<div class="mcMeta">'+chips(m,true)+info+'</div>';
  return '<article class="scCard scCouncil'+(m.duel?' mcDuel':'')+'" data-tone-id="'+(tint%5)+'" data-session-id="'+E(m.id)+'">'+top+
    '<div class="mcBoard">'+seats+lower+cost+meta+'</div></article>';
 }
 function card(row,game,uid){
  const m=model(row,game,uid),t=m.theme;
  const compact=layali()&&!m.sakka;
  const join=m.joinable?'<button type="button" class="scJoin" data-sc-action="join" data-room="'+E(m.id)+'">'+(compact?'انضم':'انضم للجلسة <span>←</span>')+'</button>':'';
  const watch='<button type="button" class="scWatch" data-sc-action="watch" data-room="'+E(m.id)+'" '+(!m.playing?'disabled':'')+'>'+icon('eye')+'<span>شاهد</span></button>';
  const actions=join+(compact&&join&&!m.playing?'':watch);
  const info='<button type="button" class="scDetails" data-sc-action="details" data-room="'+E(m.id)+'" aria-label="تفاصيل '+E(m.name)+'"><svg class="scIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10v.6" stroke-linecap="round"/></svg>'+(compact?'<span>التفاصيل</span>':'')+'</button>';
  if(compact)return councilCard(m,actions,info);
  const badge=t?'<span class="scThemeSeal"><img src="'+t.image+'" alt=""><span>'+t.name+'</span></span>':'<span class="scThemeSeal scThemeFallback">'+icon('cards')+'<span>مجابيد</span></span>';
  return '<article class="scCard" data-tone="'+(t?.tone||'khatfa')+'" data-session-id="'+E(m.id)+'"><header class="scCardHead"><div class="scRoomIdentity"><h3>'+E(m.name)+'</h3><span>'+icon(m.private?'lock':'open')+(m.private?'خاصة':'عامة')+' · '+(m.duel?'1 ضد 1':N(m.count)+' لاعبين')+'</span></div>'+badge+'</header><div class="scCardBody">'+matchMarkup(m)+'<div class="scChips">'+chips(m)+'</div><div class="scRoomMeta"><span class="scStatus '+(m.playing?'isPlaying':'')+'"><i></i>'+(m.playing?'يلعبون الآن':m.duel?(m.joinable?'بانتظار المنافس':'اكتمل العدد'):'بانتظار الربع')+'</span>'+(!m.sakka?'<span>'+icon('order')+E(m.order)+'</span>':'<span>صكة · ودية</span>')+'<span class="scChatStatus">'+icon('chat')+(m.chatEnabled?'الشات مفتوح':'الشات مغلق')+'</span>'+voiceStatus(m)+'</div><footer>'+feeMarkup(m)+'<div class="scActions">'+actions+info+'</div></footer></div></article>';
 }
 const filters={majabeed:{status:'all'},baloot:{status:'all'}};
 const modernRoom=()=>context?.game==='majabeed'&&layali();
 function clearOptions(){
  const f=filters.majabeed;
  f.query=f.mode=f.voice='';
  for(const id of ['mcQuery','mcMode','mcVoice']){
   const el=document.getElementById(id);if(el)el.value='';
  }
 }
 function tool(which,expand){
  const box=document.getElementById('mc'+which),button=document.getElementById('mc'+which+'Btn');
  if(!box||!button)return;
  box.hidden=!expand;
  button.setAttribute('aria-expanded',String(expand));
  if(which==='Search'){
   const input=document.getElementById('mcQuery');
   if(expand)input.focus();
   else {input.value='';filters.majabeed.query='';}
  }
 }
 function closeOption(){
  if(!modernRoom())return false;
  for(const id of ['Search','Filter']){
   if(document.getElementById('mc'+id)?.hidden===false){
    tool(id,false);paint();document.getElementById('mc'+id+'Btn')?.focus();return true;
   }
  }
  return false;
 }
 function resetTools(){
  clearOptions();tool('Search',false);tool('Filter',false);
 }
 const extras='<div class="mcTools" hidden><button type="button" id="mcSearchBtn" data-sc-action="search" aria-controls="mcSearch" aria-expanded="false" aria-label="بحث بالاسم">'+icon('search')+'</button>'+
  '<div id="mcSearch" hidden><input id="mcQuery" type="search" autocomplete="off" maxlength="70" aria-label="ابحث باسم الجلسة أو اللاعب" placeholder="اسم الجلسة أو اللاعب"><button type="button" data-sc-action="search">إلغاء</button></div>'+
  '<div id="mcFilter" hidden><select id="mcMode" aria-label="نوع اللعب"><option value="">كل الأطوار</option><option value="team">2 ضد 2</option><option value="duel">1 ضد 1</option><option value="solo">فردي</option></select>'+
  '<select id="mcVoice" aria-label="الصوت"><option value="">كل الجلسات</option><option value="1">بصوت</option><option value="0">دون صوت</option></select><button type="button" data-sc-action="clear">مسح</button></div></div>';
 const refreshButton='<button type="button" class="scRefresh" data-sc-action="refresh" aria-label="تحديث الجلسات">'+icon('refresh')+'</button>';
 const filterButton='<button type="button" id="mcFilterBtn" data-sc-action="filter" aria-label="تصفية الجلسات" aria-expanded="false" aria-controls="mcFilter" hidden>'+icon('filter')+'</button>';
 const normalize=v=>String(v||'').toLowerCase().replace(/[\u0640\u064b-\u065f]/g,'').replace(/[أإآ]/g,'ا').trim();
 function matches(m,f){
  if(f.status==='open'&&!m.joinable||f.status==='playing'&&!m.playing)return false;
  if(!modernRoom())return true;
  if(m.private)return false;
  if(f.mode&&f.mode!==(m.duel?'duel':m.team?'team':'solo'))return false;
  if(f.voice&&m.voiceEnabled!==(f.voice==='1'))return false;
  return !f.query||[m.name,...m.seats.map(p=>p?.name)].some(n=>normalize(n).includes(f.query));
 }
 function toolsChanged(e){
  if(!modernRoom())return;
  const f=filters.majabeed;
  if(e.target.id==='mcQuery')f.query=normalize(e.target.value);
  else if(e.target.id==='mcMode')f.mode=e.target.value;
  else if(e.target.id==='mcVoice')f.voice=e.target.value;
  else return;
  document.getElementById('sessionsList').scrollTop=0;paint();
 }
 // Only the current, open directory may keep its rows during a refresh.
 let context=null,returnFocus=null,detail=null,visibleOwner=null;
 const placeholders='<div class="scPlaceholders" aria-hidden="true">'+
   '<div class="scPlaceholder"><i></i><b></b><em></em><span></span><strong></strong></div>'.repeat(3)+'</div>';
 function render(options){
  if(context&&(context.uid!==options.uid||context.game!==options.game)) {closeDetails();resetTools();visibleOwner=null;filters.majabeed.status='all';}
  context=options;const panel=document.getElementById('sessionsModal');if(!panel)return;
  panel.classList.add('scCatalog');panel.dataset.game=options.game;
  const title=document.getElementById('sessionsTitle');if(title)title.textContent=options.game==='baloot'?'جلسات صكة':layali()?'الجلسات النشطة':'جلسات مجابيد';
  const tools=document.getElementById('sessionsTools');
  if(tools&&!tools.dataset.initialized){
   tools.dataset.initialized='1';tools.innerHTML='<div class="scFilterBar"><div class="scFilters" aria-label="تصفية الجلسات">'+[['all','الكل'],['open','مقاعد متاحة'],['playing',modernRoom()?'يلعبون الآن':'تلعب الآن']].map(([v,t])=>'<button type="button" data-sc-status="'+v+'" aria-pressed="false">'+t+'</button>').join('')+'</div>'+refreshButton+'</div><div class="scDirectoryActions"><button type="button" data-sc-action="create">+ أنشئ جلسة</button><button type="button" data-sc-action="code">'+icon('lock')+' دخول بالرمز</button><span id="scCount"></span>'+filterButton+'</div>'+extras;
   panel.addEventListener('input',e=>{if(e.target.id==='mcQuery')toolsChanged(e);});
   panel.addEventListener('change',e=>{if(e.target.id!=='mcQuery')toolsChanged(e);});
   panel.addEventListener('click',event=>{
    const status=event.target.closest('[data-sc-status]');if(status){if(status.disabled)return;filters[context.game].status=status.dataset.scStatus;document.getElementById('sessionsList').scrollTop=0;paint();return;}
    const b=event.target.closest('[data-sc-action]');if(!b||b.disabled)return;
    const action=b.dataset.scAction,id=b.dataset.room;
    if(context.game==='majabeed'&&!context.rows&&['join','watch','details'].includes(action))return;
    if(modernRoom()){
     if(action==='search'||action==='filter'){
      const id=action==='search'?'Search':'Filter',box=document.getElementById('mc'+id);
      if(!box)return;
      if(id==='Search'&&box.hidden)tool('Filter',false);
      tool(id,box.hidden);paint();return;
     }
     if(action==='clear'||action==='reset'){
      if(action==='reset'){filters.majabeed.status='all';resetTools();}
      else {filters.majabeed.mode=filters.majabeed.voice='';document.getElementById('mcMode').value=document.getElementById('mcVoice').value='';}
      document.getElementById('sessionsList').scrollTop=0;paint();return;
     }
    }
    if(action==='refresh')context.onRefresh?.();else if(action==='create')context.onCreate?.();else if(action==='code')context.onCode?.();
    else if(action==='join'||action==='watch')context.onJoin?.(id,action==='watch');else if(action==='details')openDetails(id,b);
   });
   panel.addEventListener('keydown',event=>{if(event.key==='Escape'){if(detail)closeDetails();else if(!closeOption())document.getElementById('sessionsClose')?.click();event.preventDefault();event.stopPropagation();}else if(event.key==='Tab'){const active=detail||panel,buttons=[...active.querySelectorAll('button:not(:disabled),input,select')].filter(n=>n.getClientRects().length);if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
   panel.addEventListener('error',event=>{if(event.target.tagName==='IMG'){const node=event.target;node.hidden=true;node.parentElement.classList.add('imageMissing');}},true);
   new MutationObserver(()=>{if(panel.classList.contains('hidden')){visibleOwner=null;closeDetails();resetTools();}}).observe(panel,{attributes:true,attributeFilter:['class']});
  }
  if(tools){
   const slot=tools.querySelector(modernRoom()?'.scDirectoryActions':'.scFilterBar'),refresh=tools.querySelector('.scRefresh');
   if(refresh.parentElement!==slot)slot.append?.(refresh);
   tools.querySelector('.mcTools').hidden=tools.querySelector('#mcFilterBtn').hidden=!modernRoom();
   tools.querySelector('[data-sc-action="create"]').hidden=!options.onCreate;tools.querySelector('[data-sc-action="code"]').hidden=!options.onCode;}
  paint();
 }
 function paint(){
  if(!context)return;const list=document.getElementById('sessionsList'),empty=document.getElementById('sessionsEmpty'),f=filters[context.game];
  const rows=Array.isArray(context.rows)?context.rows:null;
  const modern=context.game==='majabeed'&&layali();
  const loading=modern&&!context.error&&!rows;
  const updating=loading&&!!context.uid&&visibleOwner===context.uid;
  const count=document.getElementById('scCount');
  if(count){
   count.setAttribute('role','status');
   count.toggleAttribute('data-loading',loading);
   list.setAttribute('aria-busy',String(loading));
   const filter=document.getElementById('mcFilterBtn');
   if(filter)filter.classList.toggle('active',!!(f.mode||f.voice));
   document.querySelector('#sessionsTools .scRefresh').disabled=loading;
  }
  document.querySelectorAll('[data-sc-status]').forEach(b=>{
   b.disabled=updating;b.setAttribute('aria-pressed',String(b.dataset.scStatus===f.status));
  });
  list.inert=updating;
  if(updating){
   if(count)count.textContent='جارٍ التحديث…';
   return; // Keep the same nodes and scroll offset until the fresh rows arrive.
  }
  const narrowed=f.status!=='all'||modern&&!!(f.query||f.mode||f.voice);
  const filtered=rows?.filter(r=>r&&matches(model(r,context.game,context.uid),f));
  visibleOwner=modern&&!context.error&&filtered?.length?context.uid:null;
  if(count)count.textContent=loading?'جارٍ البحث…':rows&&!(modern&&context.error)?N(filtered.length)+(modern&&filtered.length>=3&&filtered.length<=10?' جلسات':' جلسة'):'';
  empty?.classList.add('hidden');
  if(!context.error&&filtered?.length){
   const existing=new Map([...list.querySelectorAll(':scope > .scCard')].map(n=>[n.dataset.sessionId,n])),keep=new Set();
   let position=0;
   for(const row of filtered){const html=card(row,context.game,context.uid),id=String(row.id||'');let node=existing.get(id);if(!node||node._scHTML!==html){const template=document.createElement('template');template.innerHTML=html;const next=template.content.firstElementChild;next._scHTML=html;if(node)node.replaceWith(next);node=next;}keep.add(node);if(list.children[position]!==node)list.insertBefore(node,list.children[position]||null);position++;}
   for(const node of [...list.children])if(!keep.has(node))node.remove();
  }else{
   const markup=loading?placeholders:context.error?'<div class="scEmpty" role="status">تعذّر تحديث الجلسات. حاول مرة أخرى.<button type="button" data-sc-action="refresh">إعادة المحاولة</button></div>':!rows?'<div class="scLoading" role="status"><i></i>نجهّز مجالس الربع…</div>':'<div class="scEmpty">'+icon('cards')+'<h3>'+(narrowed?'لا توجد جلسة مطابقة':'المجلس ينتظر ربعك')+'</h3><p>'+(narrowed?modern?'<button type="button" data-sc-action="reset">عرض الكل</button>':'غيّر خيارات التصفية.':'أنشئ جلسة وادعُ أصدقاءك للعب.')+'</p></div>';
   if(list.innerHTML!==markup)list.innerHTML=markup;
  }
  if(detail){const row=filtered?.find(r=>r.id===detail.dataset.room);if(!row)closeDetails();else detail.querySelector('.scDetailContent').innerHTML=details(model(row,context.game,context.uid));}
 }
 function details(m){
  const ranks=m.raw.deckOrder?.ranks,valid=Array.isArray(ranks)&&ranks.length===13&&new Set(ranks).size===13&&ranks.every(r=>integer(r,2,14));
  return '<div class="scDetailHero" data-tone="'+(m.theme?.tone||'khatfa')+'">'+(m.theme?'<img src="'+m.theme.image+'" alt="">':'')+'<span>'+E(m.theme?.name||'مجابيد')+'</span></div><h2>'+E(m.name)+(m.duel?' · 1 ضد 1':'')+'</h2>'+(layali()&&!m.sakka?matchMarkup(m)+feeMarkup(m):'')+'<div class="scChips">'+chips(m)+'</div>'+(!m.sakka?'<h3>'+E(m.order)+'</h3>'+(!valid||m.mode==='random'?'<p>'+(m.mode==='random'?'تتوزع الأوراق بخلط عشوائي.':'تفاصيل الرص غير متاحة لهذه الجلسة.')+'</p>':'<ol class="scPattern">'+ranks.map((r,i)=>'<li aria-label="الموضع '+N(i+1)+': '+(r>=10?'صورة':N(r))+'"><small>'+N(i+1)+'</small>'+(r>=10?'<span>♠<b>صورة</b></span>':'<img src="cards/'+r+'D.png" alt="'+N(r)+'">')+'</li>').join('')+'</ol><p>خانة الصورة تتبدل بين العشرة والولد والبنت والشايب والآكة. الجواكر موزعة تلقائيًا.</p>'):'<p>صكة جماعية · لاعبان في كل فريق.</p>')+'<p>'+(m.hidden?'النتيجة مخفية أثناء اللعب وتظهر عند نهاية الجولة.':'النتيجة ظاهرة أثناء اللعب.')+'</p><p class="scChatStatus">'+icon('chat')+(m.chatEnabled?'الشات مفتوح: المحادثة والاختصارات متاحة.':'الشات مغلق: أصوات اللعب والإعلانات مستمرة.')+'</p>'+voiceStatus(m)+'<p class="scPrivacyNote">'+(m.private?'جلسة خاصة: الدخول بالرابط أو الرمز.':'جلسة عامة: تظهر في قائمة الجلسات.')+'</p>';
 }
 function closeDetails(){if(!detail)return;detail.remove();detail=null;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;}
 function openDetails(id,button){
  const row=context.rows?.find(r=>r.id===id);if(!row)return;closeDetails();returnFocus=button;
  detail=document.createElement('section');detail.className='scDetail';detail.dataset.room=id;detail.setAttribute('role','dialog');detail.setAttribute('aria-modal','true');detail.setAttribute('aria-label','تفاصيل الجلسة');
  detail.innerHTML='<header><strong>تفاصيل الجلسة</strong><button type="button" aria-label="إغلاق تفاصيل الجلسة">×</button></header><div class="scDetailContent">'+details(model(row,context.game,context.uid))+'</div>';
  document.getElementById('sessionsModal').append(detail);detail.querySelector('button').onclick=closeDetails;detail.querySelector('button').focus();
 }
 root.MajabeedSessionsCatalog={render,card,model,themes,closeDetails};
})(window);
