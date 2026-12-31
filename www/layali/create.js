/* The original format dialog owns admission and creation. Hold choices locally until confirmation. */
(()=>{
 'use strict';
 const by=id=>document.getElementById(id);
 const paths={
  gear:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  chat:'M21 11a8 8 0 0 1-8 8H7l-5 3V11a9 9 0 0 1 19 0ZM7 10h10M7 14h6',
  eye:'M1 12Q12 -3 23 12Q12 27 1 12ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  back:'M9 5l7 7-7 7',friends:'M9 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 1 0 0 9ZM1.6 21c0-9 14.8-9 14.8 0M16 4c5 0 5 7 0 7M17 14q5 .7 5 7',
  cards:'M9 3h11v16H9ZM6 6l-4 1 4 15 11-2.8M14.5 8l2 3-2 3-2-3Z',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4M9 22h6',
  spade:'M12 1C10 5 1 9 1 14a5 5 0 0 0 9.5 2C10 20 8 21 6 23h12c-2-2-4-3-4.5-7A5 5 0 0 0 23 14C23 9 14 5 12 1Z',
  home:'M12 1 0 12h3v10h6v-7h6v7h6V12h3Z'
 };
 const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" '+(key==='home'||key==='spade'?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+paths[key]+'"/></svg>';
 const cat=(key,label)=>'<div class="lcCat">'+icon(key)+'<b>'+label+'</b></div>';
 const pills=(label,attr,choices)=>'<div class="lcBar" role="group" aria-label="'+label+'">'+choices.map(([key,text])=>'<button type="button" data-'+attr+'="'+key+'">'+text+'</button>').join('')+'</div>';
 const count=(name,label,min,max,value)=>'<div class="lcBar lcNumber"><select id="'+name+'" aria-label="'+label+'">'+Array.from({length:max-min+1},(_,i)=>'<option'+(value===min+i?' selected':'')+'>'+(min+i)+'</option>').join('')+'</select></div>';
 const clickSound=()=>{if(typeof SFX!=='undefined')SFX.tick();};
 function hasVoice(){
  try{return !!(window.Capacitor?.isPluginAvailable?.('FriendlyVoice')&&window.MajabeedVoiceCore?.readRuntimeConfig(window.MJ_FRIENDLY_VOICE_CONFIG));}
  catch(_){return false;}
 }
 // Stage the confirmed choices in the native room's one-shot restore. Never send a second config.
 function onCreated(draft,previous){
  const room=ONL.room,uid=draft.uid;
  if(!room||previous===room||!ONL.active||FB.user?.uid!==uid||window.UIFriendlyDuel.room(room)!==(draft.format==='duel'))return;
  const options=values(draft);
  if(draft.voice!=null)options.voiceAllowed=draft.voice;
  // Only open the existing confirmation screen for an unpaid voice quote. Never accept it here.
  const offerQuote=()=>{
   const s=ONL,v=window.MajabeedFriendlyVoice?.getController()?.snapshot(),c=v?.context;
   const button=by('onlWait')?.querySelector('#mjFriendlyVoice [data-voice=settings]');
   if(s.active&&s.room===room&&s.stateReady&&s.status==='lobby'&&s.you&&s.lobby?.creator===s.you&&
      !UI_SESSION_START.pending&&!s.paymentPending&&FB.user?.uid===uid&&s.uids?.[s.you]===uid&&
      c?.game==='majabeed'&&c.roomId===room&&c.accountId===uid&&c.playerId===s.you&&
      window.MajabeedVoiceCore.allowed(c)&&v.capability&&v.available&&v.canManage&&!v.pending&&!v.enabled&&
      v.voiceFee&&!v.voiceFee.paid&&button&&!button.disabled)button.click();
  };
  window.MajabeedSessionPreferences.stageMajabeed(room,draft.format,options,offerQuote);
 }
 // The lobby reuses the creation dialog. Only authoritative room values are editable here.
 const friendly=()=>ONL.active&&ONL.status==='lobby'&&ONL.room&&!/^(pub-|lg-|cup-|cm-|tourn|f6-)/.test(ONL.room)&&
  !ONL.cup&&!ONL.league&&!ONL.tournament&&!ONL.lobby?.tier?.fee&&!ONL.pendingTier;
 function owner(){
  return friendly()&&FB.user?.uid&&ONL.you&&ONL.you===ONL.lobby?.creator&&ONL.uids?.[ONL.you]===FB.user.uid&&!ONL.spectateOnly;
 }
 function ready(){return owner()&&ONL.stateReady&&!ONL.paymentPending&&!UI_SESSION_START.pending;}
 function liveVoice(){
  const s=window.MajabeedFriendlyVoice?.getController()?.snapshot(),c=s?.context;
  if(c?.game==='majabeed'&&c.roomId===ONL.room&&c.playerId===ONL.you&&c.accountId===FB.user?.uid&&s.canManage&&s.available&&s.capability)return s;
  return null;
 }
 function snapshot(){
  const l=ONL.lobby,deck=window.MajabeedDeckSettings.settingsOf(l.deckOrder),voice=liveVoice();
  return {format:l.tableFormat==='duel'?'duel':'four',mode:l.mode==='solo'?'solo':'team',handCards:l.handCards??9,
   friendlyBidPassEnabled:typeof l.friendlyBidPassEnabled==='boolean'?l.friendlyBidPassEnabled:null,
   hideScore:l.hideScore===true,isPublic:l.isPublic===true,friendlyChatEnabled:(l.friendlyChatEnabled??ONL.friendlyChatEnabled)!==false,
   deckOrder:{...deck,basraCount:deck.basraCount??32},voiceAllowed:voice?voice.enabled:null};
 }
 function access(){
  const l=ONL.lobby,v=liveVoice();
  return {hand:l.handCardsEditable===true&&!l.handCardsLocked,deck:l.deckOrderEditable===true&&!l.deckOrderLocked&&!!l.deckOrder,
   score:l.hideScoreEditable===true,chat:l.friendlyChatEditable===true,voice:!!v&&!v.pending,
   pass:l.tableFormat!=='duel'&&l.friendlyBidPassEditable===true&&typeof l.friendlyBidPassEnabled==='boolean'};
 }
 function values(draft){
  const out={deckOrder:{mode:draft.order.mode,ranks:draft.order.ranks.slice(),jokerCount:draft.jokers,basraCount:draft.basras}};
  if(draft.format==='four'){
   out.mode=draft.mode;
   if(typeof draft.friendlyBidPassEnabled==='boolean')out.friendlyBidPassEnabled=draft.friendlyBidPassEnabled;
  }
  for(const key of ['handCards','hideScore','isPublic','friendlyChatEnabled'])out[key]=draft[key];
  return out;
 }
 function applyLive(dialog,draft,live){
  if(!live.current()){dialog.close();return;}
  const warn=message=>{const e=by('lcError');e.hidden=false;e.textContent=message;};
  if(!ready())return warn('انتظر اكتمال الاتصال قبل الحفظ.');
  const fields=values(draft),changes={},now=snapshot();
  for(const key of Object.keys(fields)){
   if(JSON.stringify(fields[key])===JSON.stringify(live.saved[key]))continue;
   if(JSON.stringify(now[key])!==JSON.stringify(live.saved[key]))return warn('تغيّرت الإعدادات. ارجع للطاولة وافتحها من جديد.');
   changes[key]=fields[key];
  }
  const valid=window.MajabeedSessionPreferences.buildMajabeed(ONL,changes);
  if(Object.keys(changes).some(k=>!(k in valid)))return warn('تعذّر تطبيق التعديل. تحقق من الرزمة وحالة الجلسة.');
  const voiceChange=draft.voice!==live.saved.voiceAllowed;
  const toggle=by('onlWait').querySelector('#mjFriendlyVoice [data-voice=settings]');
  if(voiceChange&&(!access().voice||now.voiceAllowed!==live.saved.voiceAllowed||!toggle||toggle.disabled))
   return warn('تغيّرت حالة الصوت. ارجع للطاولة وافتح الإعدادات من جديد.');
  if(Object.keys(valid).length)oSend({type:'config',...valid});
  dialog.close();
  // Use the existing voice consent and fee prompt. Saving does not approve a fee.
  if(voiceChange&&live.current()&&ready())toggle.click();
 }
 // Consent exists only while the native format button dispatches the creation event.
 // Reconnects use the room-bound snapshot held by the session controller.
 let activeEditor=null,confirmation=null;
 const countdown=ms=>{
  const seconds=Math.max(0,Math.ceil(ms/1000));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 };
 window.MajabeedFriendlyEditor={
  creationTerms(){
   return confirmation&&confirmation.uid===FB.user?.uid?{ios344:true,friendlyPayment:confirmation.payment}:null;
  },
  open(){
   if(!friendly())return false;
   if(!owner()||by('duelFormat'))return true;
   if(!ready()){oToast('انتظر اكتمال الاتصال قبل تعديل الجلسة');return true;}
   const {room,generation,you}=ONL,uid=FB.user.uid;
   const d=document.createElement('dialog');d.dir='rtl';d.id='duelFormat';d.className='lcLive';
   const current=()=>owner()&&ONL.room===room&&ONL.generation===generation&&ONL.you===you&&FB.user?.uid===uid;
   const live={saved:snapshot(),current,modern:ONL.lobby.ios344===true||ONL.friendlyEconomy?.ios344===true};
   activeEditor={d,current};
   d.addEventListener('close',()=>{
    if(activeEditor?.d===d)activeEditor=null;
    d.remove();if(current())by('uiLobbySettingsTab')?.focus({preventScroll:true});
   },{once:true});
   decorate(d,live);
   document.body.append(d);d.showModal();
   return true;
  },
  sync(){if(activeEditor&&!activeEditor.current())activeEditor.d.close();}
 };

 function decorate(dialog,live=null){
  const native=dialog.querySelector('section'),uid=FB.user?.uid;
  if(!uid||(!live&&!native)||dialog.classList.contains('lcPage'))return;
  const saved=live?.saved||window.MajabeedSessionPreferences.read('majabeed'),capable=live?access().voice:hasVoice();
  const draft={uid,format:live?saved.format:'four',mode:live?saved.mode:'team',voice:live?saved.voiceAllowed:(capable?(saved.voiceAllowed??true):null),
   order:window.MajabeedDeckSettings.settingsOf(saved.deckOrder),handCards:saved.handCards??9,
   friendlyBidPassEnabled:live?saved.friendlyBidPassEnabled:true,
   hideScore:saved.hideScore??false,isPublic:saved.isPublic??false,friendlyChatEnabled:saved.friendlyChatEnabled??true};
  const modern=!live||live.modern;
  let advanced=false,moveFrom=null,terms=null,loading=false,failed=false,clock=null,closed=false;
  const panel=document.createElement('div');panel.className='lcFrame';
  panel.innerHTML='<header><button type="button" class="lcBack" aria-label="رجوع">'+icon('back')+'</button><img alt="مجابيد" src="ui-art/majlis-signature-v455.webp"><h2 id="lcTitle">أنشئ جلسة</h2><button type="button" class="lcHome" aria-label="الرئيسية">'+icon('home')+'</button></header>'+
   '<div class="lcBody"><div class="lcOptions">'+(modern&&!live?
   '<div id="lcTicket"><div class="lcTicketTop"><strong id="lcTicketLabel" role="status"></strong><bdi id="lcCountdown" dir="ltr" hidden></bdi><button type="button" id="lcRetry" hidden>إعادة المحاولة</button></div><small id="lcTicketHint"></small></div>':
   '<div class="lcCards" aria-hidden="true"><img src="ui-art/majlis-card-back-v460.webp" alt=""><img src="ui-art/majlis-card-back-v460.webp" alt=""></div>')+
   cat('friends','نوع الجلسة')+pills('نوع الجلسة','table',[['four','2 ضد 2'],['solo','فردي'],['duel','1 ضد 1']])+
   cat('mic','صوت الجلسة')+pills('صوت الجلسة','audio',[[1,'بالصوت'],[0,'بدون صوت']])+
   cat('friends','خصوصية الجلسة')+pills('خصوصية الجلسة','is-public',[[0,'خاصة بالرابط'],[1,'جلسة عامة']])+
   '<button type="button" id="lcMore" aria-controls="lcDetails">'+icon('gear')+'خيارات اللعب'+icon('back')+'</button><small id="mpSessionSummary"></small></div>'+
   '<div id="lcDetails" class="lcOptions" hidden>'+
   '<div class="lcOptionsRow lcCounts"><div>'+cat('cards','الرزم')+count('lcBasras','عدد الرزم',5,32,saved.deckOrder?.basraCount??10)+'</div>'+
   '<div>'+cat('spade','الجواكر')+count('lcJokers','عدد الجواكر',0,100,saved.deckOrder?.jokerCount??27)+'</div>'+
   '<div>'+cat('cards','ورق اليد')+count('lcHand','عدد الورق عند تجدد اليد',8,16,draft.handCards+1)+'</div></div><small id="lcHandHint"></small>'+
   '<div id="lcBidPass" class="lcOptionsRow"><div>'+cat('cards','التجاوز في المزايدة')+
   pills('التجاوز في المزايدة','friendly-bid-pass-enabled',[[1,'مسموح'],[0,'غير مسموح']])+'</div></div><small id="lcBidPassHint"></small>'+
   cat('spade','ترتيب الورق')+pills('ترتيب الورق','order',[['fixed','المعتمد'],['custom','مخصص'],['random','عشوائي']])+
   '<div class="lcOptionsRow lcPair"><div>'+cat('eye','النتيجة')+pills('النتيجة','hide-score',[[0,'ظاهرة'],[1,'مخفية']])+'</div>'+
   '<div>'+cat('chat','الشات')+pills('شات الجلسة','friendly-chat-enabled',[[1,'مفتوح'],[0,'مغلق']])+'</div></div>'+
   '<small id="lcExtraHint"></small></div>'+
   '<div id="lcRankEditor" class="lcOptions" hidden><small>اختر ورقتين لتبديل موضعيهما في الترتيب.</small><div id="lcRanks"></div></div>'+
   '<div id="lcError" role="status" hidden></div><button type="button" id="lcSubmit">إنشاء الجلسة</button></div>'+(live?'':navHTML(null));
  const q=s=>panel.querySelector(s);
  const playerPane=document.createElement('div');
  if(!live){
   panel.classList.add('lcCreate');
   const top=q('header'),main=q('.lcOptions'),more=q('#lcMore');
   q('#lcTitle').textContent='إنشاء جلسة ودية';
   top.querySelector('img').remove();
   const wallet=document.createElement('span');
   wallet.className='lcBalance';
   wallet.innerHTML='<img src="ui-art/gold-coin.svg" alt="ذهب"><bdi dir="ltr"></bdi>';
   q('.lcHome').replaceWith(wallet);
   const balance=()=>{
    const value=typeof ST!=='undefined'?ST.n('gold'):null;
    wallet.querySelector('bdi').textContent=Number.isSafeInteger(value)&&value>=0?value.toLocaleString('en-US'):'—';
   };
   balance();
   if(by('hGold')){
    const observer=new MutationObserver(balance);
    observer.observe(by('hGold'),{childList:true,characterData:true,subtree:true});
    dialog.addEventListener('close',()=>observer.disconnect(),{once:true});
   }
   playerPane.id='lcPlayerCard';
   main.classList.add('lcBasics');
   // Move the existing controls, preserving their single draft, validation and tap handlers.
   const privacy=q('[data-is-public]').closest('.lcBar'),caption=privacy.previousElementSibling;
   const voice=q('[data-audio]').closest('.lcBar');

   caption.querySelector('b').textContent='الخصوصية';
   caption.querySelector('svg').innerHTML='<path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>';
   privacy.querySelector('[data-is-public="1"]').textContent='عامة';
   voice.prepend(voice.querySelector('[data-audio="0"]'));
   more.insertBefore(q('#mpSessionSummary'),more.lastElementChild);
   const options=document.createElement('div');
   options.className='lcSettings';
   q('#lcError').before(q('#lcTicket'));
   options.append(...main.children);
   main.append(playerPane,options);
  }

  const plusControls=['#lcJokers','[data-order]','[data-hide-score]','[data-friendly-chat-enabled]'];
  if(modern)for(const selector of plusControls){
   const title=q(selector).closest('.lcBar').previousElementSibling;
   const label=document.createElement('span');label.className='lcPlus';label.textContent='بلس';
   title.append(label);
  }
  const plusAllowed=()=>!modern||terms?.plus===true;
  const reverting=()=>live&&modern&&terms?.plus===false&&(live.saved.deckOrder.jokerCount!==27||
   live.saved.deckOrder.mode!=='fixed'||live.saved.hideScore||!live.saved.friendlyChatEnabled);
  const current=()=>!closed&&dialog.isConnected&&FB.user?.uid===uid&&(!live||live.current());
  const now=()=>window.Mj344.now();
  function lockPlus(){
   if(!modern)return;
   for(const selector of plusControls){
    const bar=q(selector).closest('.lcBar');
    bar.classList.toggle('lcLocked',!plusAllowed());
    const badge=bar.previousElementSibling?.querySelector('.lcPlus');
    if(badge)badge.setAttribute('aria-label',terms?.plus===false?'يتطلب اشتراك بلس':'بلس');
    for(const input of bar.querySelectorAll('button,select')){
     if(!plusAllowed())input.disabled=true;
     else if(!live)input.disabled=false;
    }
   }
   if(!plusAllowed())for(const b of panel.querySelectorAll('[data-position]'))b.disabled=true;
  }
  function setStandardChoices(){
   // A previously saved Plus configuration must never carry over to a new standard room.
   // A lapsed owner can explicitly revert the existing room on Save; opening never sends.
   draft.order=window.MajabeedDeckSettings.settingsOf({});
   q('#lcJokers').value=String(draft.order.jokerCount);
   draft.hideScore=false;
   draft.friendlyChatEnabled=true;
   if(!q('#lcRankEditor').hidden)orderView(false);
   moveFrom=null;paintOrder();
  }
  function updateClock(){
   if(!current()){clearInterval(clock);return;}
   if(!terms?.plus||live)return;
   const left=terms.friendly.resetAt-now();
   if(left<=0){loadTerms();return;}
   q('#lcCountdown').textContent=countdown(left);
   q('#lcCountdown').setAttribute('aria-label','تتجدد التذاكر بعد '+countdown(left));
  }
  function ticketPanel(){
   if(!modern||live)return;
   const f=terms?.friendly,plus=terms?.plus,available=plus&&f.remaining>0;
   const card=f&&window.mjPlayerCard?.({
    name:localStorage.getItem('wb-name')||FB.user?.displayName||'لاعب',
    avatar:typeof myAvatar==='function'?myAvatar():null,
    kind:'friendly',plus,count:draft.format==='duel'?2:4,remaining:f.remaining,limit:f.limit
   });
   const markup=card||'';
   if(playerPane._markup!==markup){playerPane.innerHTML=markup;playerPane._markup=markup;}
   playerPane.hidden=!card;
   q('#lcRetry').hidden=!failed;
   q('#lcCountdown').hidden=!plus;
   q('#lcTicket').hidden=advanced||(!plus&&!loading&&!failed);
   q('#lcTicketLabel').textContent=loading?'نتحقق من تذاكر الجلسة…':failed?'تعذّر تحديث التذاكر':
    !plus?'':card?'التجديد بعد':!available?'نفدت تذاكر اليوم · التجديد بعد':
    (f.remaining===3?'لديك 3 تذاكر مجانية':f.remaining===2?'لديك تذكرتان مجانيتان':'لديك تذكرة مجانية')+' · التجديد بعد';
   q('#lcTicketHint').hidden=!failed;
   q('#lcTicketHint').textContent=failed?'تحقّق من الاتصال ثم أعد المحاولة.':'';

   if(!advanced){
    const submit=q('#lcSubmit');
    if(!f||available)submit.textContent=available?'استخدام تذكرة مجانية':'إنشاء الجلسة';
    else submit.innerHTML='إنشاء الجلسة بـ <bdi class="lcGoldPrice" dir="ltr">'+f.creatorFee.toLocaleString('en-US')+' <img class="uiGoldCoin" src="ui-art/gold-coin.svg" alt="ذهب" width="20" height="20"></bdi>';
   }
  }
  async function loadTerms(){
   if(!modern||loading||!current())return;
   clearInterval(clock);loading=true;failed=false;terms=null;paint();
   try{
    const data=await window.Mj344.refresh(),f=data?.friendly;
    if(!current())return;
    if(typeof data?.plus!=='boolean'||f?.creatorFee!==1000||!Number.isInteger(f.remaining)||f.remaining<0||
       f.limit!==(data.plus?3:0)||f.remaining>f.limit||!Number.isFinite(f.resetAt)||f.resetAt<=now())throw Error('unavailable');
    terms=data;
    if(!data.plus)setStandardChoices();
    if(!live&&data.plus){updateClock();clock=setInterval(updateClock,1000);}
   }catch(_){if(current())failed=true;}
   finally{loading=false;if(current())paint();}
  }
  const resume=()=>{if(!document.hidden&&current())loadTerms();};
  dialog.addEventListener('close',()=>{
   closed=true;clearInterval(clock);document.removeEventListener('visibilitychange',resume);
  },{once:true});
  function details(show){
   advanced=show;
   q('#lcRankEditor').hidden=true;
   q('#lcTitle').textContent=show?'خيارات اللعب':live?'إعدادات الجلسة':'إنشاء جلسة ودية';
   q('#lcSubmit').textContent=show?'العودة للإعدادات':live?'حفظ الإعدادات':'إنشاء الجلسة';
   q('.lcOptions').hidden=show;q('#lcDetails').hidden=!show;
   q('#lcDetails').scrollTop=0;paint();
   (show?q('#lcHand'):q('#lcMore')).focus({preventScroll:true});
  }
  // Reuse the same draft, sheet and back/submit actions while editing the 13 ranks.
  function orderView(open){
   moveFrom=null;
   q('#lcDetails').hidden=open;
   q('#lcRankEditor').hidden=!open;
   q('#lcTitle').textContent=open?'ترتيب الورق':'خيارات اللعب';
   q('#lcSubmit').textContent=open?'العودة لخيارات اللعب':'العودة للإعدادات';
   if(open)paintOrder();
   (open?q('[data-position]'):q('[data-order="custom"]')).focus({preventScroll:true});
  }
  function backToSettings(){
   if(!q('#lcRankEditor').hidden)orderView(false);
   else details(false);
  }
  function paintOrder(){
   const ranks=q('#lcRanks');
   ranks.replaceChildren(...draft.order.ranks.map((rank,i)=>{
    const b=document.createElement('button');
    b.type='button';b.dataset.position=i;b.textContent=rank>=10?'صورة':String(rank);
    b.setAttribute('aria-label','الموضع '+(i+1)+'، '+b.textContent);
    b.setAttribute('aria-pressed',String(moveFrom===i));
    return b;
   }));
  }
  function paint(){
   const mode=draft.format==='duel'?'duel':draft.mode==='solo'?'solo':'four';
   for(const b of panel.querySelectorAll('[data-table]')){
    b.setAttribute('aria-pressed',String(b.dataset.table===mode));
    b.disabled=!!live&&((b.dataset.table==='duel')!==(live.saved.format==='duel'));
   }
   for(const b of panel.querySelectorAll('[data-audio]')){
    b.disabled=!capable&&(!!live||b.dataset.audio==='1');b.setAttribute('aria-pressed',String((b.dataset.audio==='1')===!!draft.voice));
   }
   draft.basras=Number(q('#lcBasras').value);draft.jokers=Number(q('#lcJokers').value);
   draft.handCards=Number(q('#lcHand').value)-1;
   const four=draft.format==='four',pass=draft.friendlyBidPassEnabled;
   q('#lcBidPass').hidden=!four||pass===null;
   q('#lcBidPassHint').hidden=!four;
   q('#lcBidPassHint').textContent=pass===null?'تعديل التجاوز غير متاح لهذه الجلسة.':pass?'إذا اختار الثلاثة «يروح» تُحسم الأكلة فورًا.':'تستمر المزايدة حتى نهاية الوقت بدون زر «يروح».';
   const summary=['الرزم '+draft.basras,'الجواكر '+draft.jokers,draft.hideScore?'النتيجة مخفية':'النتيجة ظاهرة',draft.friendlyChatEnabled?'المحادثة مفتوحة':'المحادثة مغلقة'];
   if(four&&pass!==null)summary.push(pass?'التجاوز مسموح':'التجاوز غير مسموح');
   q('#mpSessionSummary').textContent=live?summary.join(' · '):'الرزم '+draft.basras+' · الجواكر '+draft.jokers;
   q('#lcHandHint').textContent='تبدأ بـ '+draft.handCards+(draft.handCards>10?' ورقة':' أوراق')+' وتكتمل يدك إلى '+(draft.handCards+1)+' في دورك.';
   q('#lcExtraHint').textContent=modern?(plusAllowed()?'تسري خيارات بلس على جميع اللاعبين.':'خيارات بلس تتطلب اشتراك منشئ الجلسة.'):live?'يسري التعديل عند حفظ الإعدادات.':'تقدر تعدّل الخيارات من اللوبي قبل بدء المباراة.';
   if(live){
    const allowed=access();
    for(const [selector,permitted] of [['#lcHand',allowed.hand],['#lcBasras,#lcJokers,[data-order],[data-position]',allowed.deck],
     ['[data-hide-score]',allowed.score],['[data-friendly-chat-enabled]',allowed.chat],['[data-friendly-bid-pass-enabled]',allowed.pass]]){
     for(const control of panel.querySelectorAll(selector))control.disabled=!permitted;
    }
   }
   for(const b of panel.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',String(b.dataset.order===draft.order.mode));
   for(const b of panel.querySelectorAll('[data-hide-score],[data-is-public],[data-friendly-chat-enabled],[data-friendly-bid-pass-enabled]')){
    const k=Object.keys(b.dataset)[0];b.setAttribute('aria-pressed',String(draft[k]===(b.dataset[k]==='1')));
   }
   const total=draft.basras*13+draft.jokers,min=14+draft.handCards*(draft.format==='four'?4:2);
   lockPlus();ticketPanel();
   if(live&&!advanced)q('#lcSubmit').textContent=reverting()?'حفظ بالإعدادات الأساسية':'حفظ الإعدادات';
   q('#lcSubmit').disabled=!advanced&&(total<min||(modern&&!terms));
   const error=q('#lcError');error.hidden=total>=min&&!(live&&failed)&&!reverting();
   error.textContent=error.hidden?'':live&&failed?'تعذّر التحقق من بلس. افتح الإعدادات من جديد.':total<min?'الرزمة لا تكفي للتوزيع. زِد عدد الرزم.':
    'بلس غير مفعّل. عند الحفظ ترجع الجلسة إلى 27 جوكرًا والرص المعتمد مع إظهار النتيجة وفتح الشات.';
  }
  panel.onchange=paint;
  panel.onclick=e=>{
   e.stopPropagation();const button=e.target.closest('button');
   if(!button||button.disabled)return;
   clickSound();
   if(button.id==='lcRetry')return loadTerms();
   if(button.id==='lcMore')return details(true);
   if(advanced&&button.matches('.lcBack,#lcSubmit'))return backToSettings();
   if(button.matches('.lcBack,.lcHome,[data-nav]')){
    dialog.close();
    const target=button.dataset.nav;
    if(target&&target!=='home')by('home').querySelector('.navBtn[data-nav="'+target+'"]')?.click();
    return;
   }
   if(button.dataset.table){
    draft.format=button.dataset.table==='duel'?'duel':'four';
    draft.mode=button.dataset.table==='four'?'team':'solo';
   }
   if(button.dataset.audio)draft.voice=button.dataset.audio==='1';
   for(const k of ['hideScore','isPublic','friendlyChatEnabled','friendlyBidPassEnabled'])if(k in button.dataset)draft[k]=button.dataset[k]==='1';
   if(button.dataset.order){
    draft.order.mode=button.dataset.order;
    if(draft.order.mode==='fixed')draft.order=window.MajabeedDeckSettings.settingsOf({});
    moveFrom=null;
    if(button.dataset.order==='custom')orderView(true);
   }
   if(button.dataset.position!=null){
    const at=Number(button.dataset.position),r=draft.order.ranks;
    if(moveFrom==null)moveFrom=at;
    else{[r[moveFrom],r[at]]=[r[at],r[moveFrom]];moveFrom=null;}
    paintOrder();q('[data-position="'+at+'"]').focus({preventScroll:true});
   }

   if(button.id==='lcSubmit'){
    if(FB.user?.uid!==uid){dialog.close();return;}
    if(modern){
     const fresh=window.Mj344.current();
     // Re-show a changed or expired quote. A late refresh must not turn a free tap into payment.
     if(!terms||!fresh||terms.friendly.resetAt<=now()||fresh.plus!==terms.plus||
        fresh.friendly.remaining!==terms.friendly.remaining||fresh.friendly.resetAt!==terms.friendly.resetAt)return loadTerms();
    }
    if(modern&&!plusAllowed()){setStandardChoices();draft.jokers=draft.order.jokerCount;}
    if(live)return applyLive(dialog,draft,live);
    button.disabled=true;
    const previous=ONL.active?ONL.room:null;
    confirmation={uid,payment:terms.friendly.remaining>0?'ticket':'gold'};
    try{native.querySelector('[data-format="'+draft.format+'"]').click();}finally{confirmation=null;}
    onCreated(draft,previous);
    if(dialog.inviteFriend&&ONL.room!==previous&&ONL.active&&window.UIFriendlyDuel.room(ONL.room)===(draft.format==='duel'))
     uiArmSessionInvite(dialog.inviteFriend,ONL.room);
    return;
   }
   paint();
  };
  if(native)native.hidden=true;
  if(live){
   q('.lcHome').remove();
   q('#lcTitle').textContent='إعدادات الجلسة';
   q('#lcSubmit').textContent='حفظ الإعدادات';
  }
  dialog.addEventListener('cancel',e=>{if(advanced){e.preventDefault();backToSettings();}});
  dialog.classList.add('lcPage');dialog.setAttribute('aria-labelledby','lcTitle');dialog.append(panel);
  if(!live&&dialog.inviteFriend){
   const invited=document.createElement('div');
   invited.id='lcInvited';invited.dir='rtl';
   invited.style.cssText='color:#ffe2a2;font:650 clamp(12px,3.7vw,16px)/1.45 var(--fb);text-align:center;overflow-wrap:anywhere';
   invited.append('بعد الإنشاء ستُرسل دعوة إلى ');
   const who=document.createElement('bdi');who.textContent=dialog.inviteFriend.name;invited.append(who);
   q('#lcTicket').before(invited);
  }
  paintOrder();paint();if(!live)uiNavRefreshBadges();q('.lcBack').focus({preventScroll:true});
  if(modern){
   document.addEventListener('visibilitychange',resume);
   if(live)queueMicrotask(loadTerms);else loadTerms();
  }
 }
 new MutationObserver(changes=>{
  for(const change of changes)for(const el of change.addedNodes)if(el.id==='duelFormat'&&el.isConnected&&document.body.classList.contains('mj-layali'))decorate(el);
 }).observe(document.body,{childList:true});
})();
