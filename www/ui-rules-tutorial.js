/* Illustrated Majabeed rules. All artwork is bundled; this screen never joins a room. */
(function(root){
 'use strict';
 const modal=document.getElementById('rules');if(!modal)return;
 const card=(name,label,kind='')=>'<img class="mjLessonCard '+kind+'" src="'+(name==='JOKER'?'court_JOKER_v352.png?v=1e3dfe821204':'cards/'+name+'.png')+'" alt="'+label+'" draggable="false" width="84" height="120">';
 const cards=(items,kind='')=>'<div class="mjLessonCards '+kind+'">'+items.map(x=>card(...x)).join('')+'</div>';
 const label=(text,kind='')=>'<span class="mjLessonLabel '+kind+'">'+text+'</span>';
 const arrow='<span class="mjLessonArrow" aria-hidden="true">←</span>';
 const group=(title,art,kind='')=>'<div class="mjLessonGroup '+kind+'">'+label(title)+art+'</div>';
 const diagram=(body,kind='')=>'<div class="mjLessonDiagram '+kind+'">'+body+'</div>';
 const hand=cards([['2S','اثنان بستوني'],['3H','ثلاثة قلوب'],['4C','أربعة سباتي'],['5D','خمسة ديناري'],['6S','ستة بستوني'],['7H','سبعة قلوب'],['8C','ثمانية سباتي'],['9D','تسعة ديناري'],['QS','بنت بستوني']],'mjLessonFan');
 const miniPile=cards([['5C','خمسة أسفل الكومة'],['QS','بنت أعلى الكومة']],'mjLessonPile');
 const steps=[
  {id:'table',title:'كل أكلة تقرّبك للفوز',body:'اجمع الورق في كومتك لتكسب نقاطه. ورق اليد هو ما تلعب به، والميدان هو الورق المكشوف وسط الطاولة.',
   art:diagram(group('الميدان',cards([['4H','أربعة قلوب'],['QS','بنت بستوني']]))+group('كومتك',miniPile)+group('يدك',cards([['QD','بنت ديناري'],['7H','سبعة قلوب']])), 'mjLessonZones'),
   note:'في الجماعي تُجمع نقاط أعضاء الفريق معًا. في 2 ضد 2 يكون شريكك مقابلك.'},
  {id:'values',title:'كم تساوي كل ورقة؟',body:'قيمة الورقة تُحسب عندما تصبح في كومتك. تطابق نوع الورقة هو الذي يسمح بالأكل؛ تساوي النقاط وحده لا يكفي.',
   art:diagram(group('من 2 إلى 9',cards([['2C','اثنان'],['9H','تسعة']])+label('0 نقطة','mjLessonScore'))+group('10 · J · Q · K · A',cards([['10D','عشرة'],['JS','ولد'],['QH','بنت'],['KC','شايب'],['AD','إكّة']])+label('10 نقاط لكل ورقة','mjLessonScore'))+group('الجوكر',card('JOKER','جوكر')+label('50 نقطة','mjLessonScore')),'mjLessonValues'),
   note:'العشرة والولد والبنت والشايب والإكّة متساوية في النقاط، ولكل منها نوعها الخاص.'},
  {id:'deal',title:'9 أوراق… والموزّع يبدأ بعشر',body:'في التوزيع المعتاد تحصل على 9 أوراق، والموزّع على 10 ويبدأ اللعب. يفتح الميدان بـ13 ورقة، واحدة من كل نوع من 2 إلى الإكّة، بلا جوكر.',
   art:diagram(group('يد اللاعب · 9 أوراق',hand)+group('الموزّع · ورقة إضافية',card('KH','الورقة العاشرة للموزّع','mjLessonAccent')),'mjLessonDeal'),
   note:'في الودي يمكن اختيار 7 إلى 15 ورقة لليد؛ الموزّع وصاحب الدور لهما العدد المختار + ورقة.',
   details:'التنافسي والكأس الحديثة: 10 بواصر و9 جواكر، أي 139 ورقة إجمالًا قبل التوزيع. الودي يتبع إعداد المنشئ: 5 إلى 32 باصرة و0 إلى 100 جوكر؛ كل باصرة 13 ورقة. التدريب والأنماط القديمة قد تستخدم رزمة مختلفة.'},
  {id:'turn',title:'في دورك: كُل أو ارمِ',body:'تكتمل يدك إلى 10 أوراق ما دامت الرزمة تحتوي ورقًا. اختر ورقة للأكل، أو ارمِ ورقة مسموحة لينتقل الدور إلى اللاعب التالي.',
   art:diagram(group('من الرزمة إلى يدك','<span class="mjLessonNumber">9 <i aria-hidden="true">+</i> 1</span>'+label('10 أوراق'))+group('اختر حركتك','<div class="mjLessonChoices"><span>أكل</span><span>رمي</span></div>'),'mjLessonTurn'),
   note:'وقت دور اللعب في الأونلاين 10 ثوانٍ. في الودي يتبع عدد اليد إعداد الجلسة.'},
  {id:'field',title:'نفس نوع الورقة… مهما اختلف الشكل',body:'البنت تأكل البنت، والسبعة تأكل السبعة. تأخذ كل المطابق في الميدان، ومعه المكشوف المطابق من كومات اللاعبين الآخرين.',
   art:diagram(group('ورقتك',card('QH','بنت قلوب من يدك','mjLessonAccent'))+arrow+group('الميدان',cards([['QS','بنت بستوني مطابقة'],['QD','بنت ديناري مطابقة']]))+label('3 أوراق = 30 نقطة','mjLessonResult'),'mjLessonCapture'),
   note:'الأكل يكون بتطابق نوع الورقة؛ لا نجمع أرقام أوراق الميدان للوصول إلى رقم ورقتك.'},
  {id:'pile',title:'خذ المكشوف… واترك المختلف تحته',body:'طابق أعلى كومة لاعب لتأخذ السلسلة المكشوفة من النوع نفسه والجوكرات المتصلة بها. الورق المختلف المدفون أسفلها يبقى لصاحبه.',
   art:diagram(group('ورقتك',card('7H','سبعة قلوب من يدك','mjLessonAccent'))+arrow+group('الكومة من الأسفل إلى الأعلى',cards([['KC','الشايب يبقى في الكومة','mjLessonDim'],['7S','سبعة مأخوذة'],['JOKER','جوكر مأخوذ'],['7D','سبعة مكشوفة مأخوذة']],'mjLessonStackRow'))+label('الشايب يبقى · الأكلة 50 نقطة','mjLessonResult'),'mjLessonCapture mjLessonPileExample'),
   note:'يمكن الأكل من كومة الشريك أيضًا. ورقتك تنضم إلى الأوراق التي تأخذها.'},
  {id:'discard',title:'الورقة التي تأكل لا تُرمى',body:'إذا كانت ورقتك تأكل من الميدان أو كومة خصم فلا يمكنك رميها هناك. تستطيع اختيار ورقة أخرى مسموحة؛ ويصبح الأكل إجباريًا إذا لم توجد رمية قانونية وكان كل ورقك يأكل.',
   art:diagram(group('في الميدان',card('7D','سبعة في الميدان'))+group('في يدك','<div class="mjLessonChoices">'+group('تأكل',card('7H','سبعة تأكل','mjLessonAccent'))+group('يمكن رميها',card('4C','أربعة يمكن رميها'))+'</div>'),'mjLessonDiscard'),
   note:'في هذا المثال الكومات فارغة؛ السبعة تأكل، والأربعة رمية مسموحة.'},
  {id:'joker',title:'الجوكر يأكل أي نوع ورقة تختاره',body:'اختر بالجوكر ورقة من الميدان أو كومة للأكل، أو استخدمه للمزايدة على أكلة. لا يمكنك رمي الجوكر في الميدان.',
   art:diagram(group('الجوكر',card('JOKER','جوكر من يدك','mjLessonAccent'))+arrow+group('هدف تختاره',card('QS','بنت اخترتها للأكل'))+label('نوع الورقة في الأكلة: بنت','mjLessonResult'),'mjLessonCapture'),
   note:'بعد استقرار الأكلة يُدفن الجوكر داخل الكومة، وتبقى ورقة من نوع الأكلة مكشوفة في الأعلى.'},
  {id:'bid',title:'قيد المزايدة: فرصتك لخطف الأكلة',body:'بعد الأكل تظهر مهلة قصيرة للمزايدة. إذا معك ورقة من النوع نفسه أو جوكر، اختر الورقة المضيئة لتخطف الأكلة. كل مزايدة تعيد العدّ، وآخر لاعب تستقر عنده يحصل عليها.',
   art:diagram(group('أكلة بنت',card('QD','نوع الورقة في الأكلة بنت'))+group('الأوراق التي تزايد بها',cards([['QH','بنت مسموحة للمزايدة','mjLessonAccent'],['JOKER','جوكر مسموح للمزايدة','mjLessonAccent'],['7S','سبعة لا تزايد على البنت','mjLessonDim']]))+label('مهلة المزايدة الظاهرة: 5 ثوانٍ','mjLessonResult'),'mjLessonBid'),
   note:'المزايدة بالنقر على الورقة المضيئة أو بسحبها، ويختلف نظامها بعد نفاد الرزمة.'},
  {id:'continue',title:'الأكلة تواصل الدور… والرمي ينقله',body:'قبل نفاد الرزمة، من تستقر عنده الأكلة يكمل يده ويواصل اللعب حتى يرمي. انتبه لما تكشفه للخصوم على كومتك وكومة شريكك.',
   art:diagram('<ol class="mjLessonFlow"><li><span>1</span><b>تستقر الأكلة</b>'+card('QS','بنت أعلى الكومة')+'</li><li><span>2</span><b>تُكمل يدك</b>'+card('8H','ورقة تسحبها من الرزمة')+'</li><li><span>3</span><b>الرمي ينقل الدور</b>'+card('4D','رمية تنهي الدور')+'</li></ol>','mjLessonContinue'),
   note:'في الجماعي لا ترمِ ورقة تكشف كومة شريكك ما دام لديك بديل مسموح.'},
  {id:'finale',title:'رزمة فارغة… نهاية لها قواعدها',body:'عند نفاد الرزمة يتوقف السحب. في كل أكلة يحق للاعب التالي فقط المزايدة مرة واحدة، وتُحسم فورًا. بعد الحسم ينتقل الدور إلى من بعد صاحب الأكلة، وتُتجاوز الأيدي الفارغة.',
   art:diagram('<div class="mjLessonEmptyDeck"><span>0</span><small>الرزمة</small></div>'+arrow+'<div class="mjLessonFinale"><b>لاعب تالٍ واحد</b><span>مزايدة واحدة</span><small>ثم انتقال الدور</small></div>','mjLessonEnd'),
   details:'إذا انتهت الأيدي بأكلة استقرّت، تُضم بقية الميدان إليها. أما النهاية برمية أو تعذّر الحركة فلا تمنح بقية الميدان لأحد. إذا لم توجد حركة قانونية للجميع والرزمة فيها ورق، تُقلب ورقة غير جوكر للميدان؛ وإن كانت فارغة تنتهي الجولة.'},
  {id:'winner',title:'النقاط أولًا… ثم عدد الأوراق',body:'عند نهاية الجولة يفوز اللاعب أو الفريق الأعلى نقاطًا. عند التعادل في النقاط، يفوز الأكثر أوراقًا؛ وإذا تساوى الاثنان تكون النتيجة تعادلًا.',
   art:diagram('<div class="mjLessonTeam mjLessonWinning"><small>الفريق الأول</small><strong>100 <em>نقطة</em></strong><span>12 ورقة</span><b>الفائز</b></div><span class="mjLessonVersus">مقابل</span><div class="mjLessonTeam"><small>الفريق الثاني</small><strong>100 <em>نقطة</em></strong><span>10 أوراق</span></div>','mjLessonResults'),
   note:'في المباريات التي لها هدف نقاط، قد تُحسم المباراة عند بلوغ الهدف.',
   details:'في الأونلاين، الغياب 3 أدوار لعب متتالية يؤدي إلى استبدالك بالكمبيوتر في الجولة؛ عدم المزايدة لا يُحسب غيابًا. الرص المعتمد: 5، صورة، 8، 3، صورة، 2، صورة، 9، صورة، 4، 6، صورة، 7. الصور هنا 10 وJ وQ وK وA، وتتبدل مواقعها. لا توجد نقاط مشاريع إضافية.'}
 ];
 const memory=new Map(),key=uid=>'mj-rules-intro:v1:'+uid;
 const account=()=>typeof FB!=='undefined'?FB.user?.uid||null:null;
 function stored(uid){if(!uid)return null;try{const value=root.localStorage.getItem(key(uid));if(value==='pending'||value==='complete')return value;}catch(_){}return memory.get(uid)||null;}
 function save(uid,value){if(!uid)return;memory.set(uid,value);try{root.localStorage.setItem(key(uid),value);}catch(_){}}
 function markNewAccount(uid){if(typeof uid==='string'&&uid&&!stored(uid))save(uid,'pending');}
 const needsIntro=(uid=account())=>stored(uid)==='pending';
 const visible=id=>{const n=document.getElementById(id);return !!n&&!n.hidden&&!n.classList.contains('hidden');};
 function safePlace(){
  const b=root.MajabeedBaloot?.state;
  if(typeof FB!=='undefined'&&FB.auth&&FB.user?.uid!==FB.auth.currentUser?.uid)return false;
  return !document.hidden&&!root.MajabeedAdSafety?.presenting&&!root.MajabeedEntryGate?.busy&&b?.selected!=='baloot'&&!b?.room&&!b?.queue&&!b?.loading&&
   !(typeof QUICK_SEARCH!=='undefined'&&(QUICK_SEARCH.wanted||QUICK_SEARCH.assigned))&&
   !(typeof ONL!=='undefined'&&ONL.active)&&!(typeof MATCH!=='undefined'&&MATCH.on)&&
   !visible('game')&&!visible('onl')&&!visible('match')&&!visible('blGame');
 }
 const state={open:false,index:0,uid:null,automatic:false,onComplete:null,isCurrent:null,returnTo:null,timer:null,inert:[]};
 // Keep the current modal ID used by More → Instructions and by the Sakka router.
 modal.classList.add('mjTutorial');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','mjLessonTitle');modal.dir='rtl';
 modal.innerHTML='<div id="rulesCard"><header id="rulesHead"><div><span class="mjLessonEyebrow">طريقة لعب مجابيد</span><span class="t">تعلّمها خطوة بخطوة</span></div><button class="qBtn" id="rulesX" type="button" aria-label="إغلاق التعليمات">×</button></header><div class="mjLessonProgress"><span id="mjLessonCount"></span><span id="mjLessonTopic"></span><div role="progressbar" aria-label="تقدم شرح مجابيد" aria-valuemin="1" aria-valuemax="12"><i></i></div></div><div id="rulesList" tabindex="-1"></div><footer class="mjLessonFooter"><button id="mjLessonPrevious" type="button">السابق</button><button id="rulesOk" type="button">التالي <span aria-hidden="true">←</span></button></footer></div>';
 const content=modal.querySelector('#rulesList'),next=modal.querySelector('#rulesOk'),previous=modal.querySelector('#mjLessonPrevious'),closeButton=modal.querySelector('#rulesX');
 // Moving the dialog outside the app frame lets its siblings become inert safely.
 document.body.append(modal);
 function paint(){
  const step=steps[state.index];
  content.innerHTML='<h2 id="mjLessonTitle" tabindex="-1">'+step.title+'</h2>'+step.art+'<p class="mjLessonBody">'+step.body+'</p>'+(step.note?'<p class="mjLessonNote">'+step.note+'</p>':'')+(step.details?'<details class="mjLessonDetails"><summary>تفاصيل إضافية</summary><p>'+step.details+'</p></details>':'');
  content.scrollTop=0;modal.dataset.step=step.id;modal.dataset.stepIndex=String(state.index);
  modal.querySelector('#mjLessonCount').textContent='الخطوة '+(state.index+1)+' من '+steps.length;
  modal.querySelector('#mjLessonTopic').textContent=state.index===steps.length-1?'جاهز لمجابيد':step.id==='values'?'قيم الأوراق':state.index<4?'الأساسيات':state.index<10?'أثناء الدور':'نهاية الجولة';
  const progress=modal.querySelector('[role="progressbar"]');progress.setAttribute('aria-valuenow',String(state.index+1));progress.querySelector('i').style.width=((state.index+1)/steps.length*100)+'%';
  previous.disabled=state.index===0;next.innerHTML=state.index===steps.length-1?(state.automatic?'فهمت، متابعة':'فهمت'):'التالي <span aria-hidden="true">←</span>';
 }
 function valid(){return account()===state.uid&&safePlace()&&(!state.isCurrent||state.isCurrent());}
 function close(complete=false){
  if(!state.open)return;const resume=complete&&valid()?state.onComplete:null,uid=state.uid,focus=state.returnTo;
  if(complete&&account()===uid)save(uid,'complete');
  state.open=false;state.onComplete=null;state.isCurrent=null;clearInterval(state.timer);state.timer=null;
  modal.classList.add('hidden');modal.removeAttribute('data-automatic');document.body.classList.remove('mjTutorialOpen');
  for(const [node,was]of state.inert)if(node.isConnected)node.inert=was;state.inert=[];
  if(!document.hidden){
   const focusable=focus?.isConnected&&(!focus.getClientRects||focus.getClientRects().length>0)&&!focus.inert;
   const restore=focusable?focus:document.querySelector?.('.screen:not(.hidden) .navBtn[data-nav="more"]');
   restore?.focus?.({preventScroll:true});
  }
  if(resume)resume();
 }
 function open(options={}){
  if(!safePlace())return false;
  if(state.open)return true;
  state.open=true;state.index=0;state.uid=account();state.automatic=options.automatic===true;state.onComplete=typeof options.onComplete==='function'?options.onComplete:null;state.isCurrent=typeof options.isCurrent==='function'?options.isCurrent:null;state.returnTo=document.activeElement;
  if(!valid()){state.open=false;return false;}
  state.inert=[...document.body.children].filter(n=>n!==modal&&!['SCRIPT','STYLE','LINK'].includes(n.tagName)).map(n=>[n,n.inert]);for(const [n]of state.inert)n.inert=true;
  paint();modal.classList.remove('hidden');modal.dataset.automatic=String(state.automatic);document.body.classList.add('mjTutorialOpen');closeButton.focus({preventScroll:true});
  state.timer=setInterval(()=>{if(state.open&&!valid())close();},250);return true;
 }
 previous.onclick=()=>{if(state.index>0){state.index--;paint();content.querySelector('h2').focus({preventScroll:true});}};
 next.onclick=()=>{if(!state.open)return;if(state.index===steps.length-1){close(true);return;}state.index++;paint();content.querySelector('h2').focus({preventScroll:true});};
 closeButton.onclick=()=>close();
 modal.addEventListener('click',e=>{if(e.target===modal)close();});
 modal.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
  if(e.key!=='Tab')return;const controls=[...modal.querySelectorAll('button:not(:disabled),summary')],first=controls[0],last=controls.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 root.addEventListener('popstate',()=>close());root.addEventListener('pagehide',()=>close());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
 // Only a positively identified new signup is eligible. Missing storage, zero games
 // or a fresh installation never turn an existing account into a new account.
 const playButtons='#hOnl,#hGroup,#hSessions,#hTournament,#startBtn,#invYes,.navBtn[data-nav="cup"],[data-rk="join"],[data-mc="start"],[data-mc="join"]';
 document.addEventListener('click',event=>{
  if(state.open||!needsIntro()||!safePlace())return;
  const target=event.target.closest?.(playButtons);if(!target||target.disabled)return;
  if(target.matches?.('.navBtn.on'))return;
  const invite=target.id==='invYes'?(typeof INV!=='undefined'?INV:null):null;
  if(target.id==='invYes'&&!invite)return;
  const uid=account(),route=root.location?.search,screen=typeof UI_NAV!=='undefined'?UI_NAV.screen:null;
  const current=()=>account()===uid&&safePlace()&&root.location?.search===route&&(typeof UI_NAV==='undefined'||UI_NAV.screen===screen);
  event.preventDefault();event.stopImmediatePropagation();
  open({automatic:true,isCurrent:current,onComplete:()=>{
   if(!current())return;
   // Reading the lesson must not acknowledge or extend an expiring invitation.
   if(invite&&(typeof INV==='undefined'||INV!==invite||!visible('inviteBar'))){if(typeof toast2==='function')toast2('انتهت الدعوة. اطلب من صديقك إرسالها مجددًا.');return;}
   if(target.isConnected&&!target.disabled)target.click();
  }});
 },true);
 root.MajabeedTutorial=Object.freeze({open,close,markNewAccount,needsIntro,stepCount:steps.length});
})(window);
