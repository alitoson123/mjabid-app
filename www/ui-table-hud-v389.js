/* V389: table presentation only. No rules, rewards or network timers. */
window.UITableHUD=(()=>{
 const byId=id=>document.getElementById(id),root=byId('onl'),bar=root.querySelector('#topbar');
 const deck=byId('oDeckStack'),deckHome=deck.parentNode,deckNext=deck.nextSibling;
 const score=document.createElement('div');score.id='uiTeamScore';score.hidden=true;score.setAttribute('aria-label','نتيجة الفريقين والرزمة المتبقية');
 score.innerHTML='<div class="uiTeamChip" data-team="0"><span></span><bdi></bdi></div><div class="uiStockSlot"></div><div class="uiTeamChip" data-team="1"><span></span><bdi></bdi></div>';
 root.appendChild(score);
 let pendingTeamRoom=null,requestedTeam=false,frame=0;
 const view=()=>window.MajabeedFinale?.presentation()?.view||ONL.view;
 const playing=()=>ONL.status==='playing'||!!window.MajabeedFinale?.presentation();
 const active=()=>ONL.active&&playing()&&view()?.mode==='team'&&!ONL.league&&!ONL.tournament;
 const centeredFour=()=>ONL.active&&playing()&&view()?.mode==='team'&&view().seats?.length===4;
 const set=(name,n)=>{const value=Math.round(n*10)/10+'px';if(root.style.getPropertyValue(name)!==value)root.style.setProperty(name,value);};
 const text=(el,t)=>{if(el.textContent!==String(t))el.textContent=String(t);};
 function prepare(){
  const on=!!active();root.classList.toggle('uiTeamHUD',on);score.hidden=!on;
  if(on){
   if(deck.parentNode!==score.children[1])score.children[1].appendChild(deck);
   const v=view(),my=Math.max(0,v.seats.indexOf(ONL.you))%2;
   for(const [i,team]of [my,1-my].entries()){
    const chip=score.children[i===0?0:2],total=v.seats.filter((_,k)=>k%2===team).reduce((n,p)=>n+(Number(v.piles[p]?.points)||0),0);
    const caption=v.me&&v.seats.includes(ONL.you)?(team===my?'لنا':'لهم'):'الفريق '+(team+1);
    chip.dataset.team=String(team);text(chip.querySelector('span'),caption);text(chip.querySelector('bdi'),v.hideScore===true?'مخفية':toH(total));chip.setAttribute('aria-label',caption+': '+(v.hideScore===true?'النتيجة مخفية':toH(total)+' نقطة'));
   }
   header();layout();
  }else if(deck.parentNode!==deckHome){deckHome.insertBefore(deck,deckNext?.parentNode===deckHome?deckNext:null);deck.classList.remove('uiHudStock');}
  centerFour();
  if(pendingTeamRoom&&ONL.room!==pendingTeamRoom){pendingTeamRoom=null;requestedTeam=false;}
  if(pendingTeamRoom===ONL.room&&ONL.status==='lobby'&&ONL.lobby?.creator===ONL.you){
   if(ONL.lobby.mode==='team'){pendingTeamRoom=null;requestedTeam=false;}
   else if(!requestedTeam){requestedTeam=true;oSend({type:'config',mode:'team'});}
  }
 }
 function centerFour(){
  const on=!!centeredFour();root.classList.toggle('uiFourCentered',on);
  if(!on||!root.clientWidth||!root.clientHeight)return;
  // Anchor the cards to the table artwork, independently of the score row,
  // native safe areas, spectator controls and any scaled preview frame.
  const table=root.querySelector('.tableWood'),r=root.getBoundingClientRect(),t=table.getBoundingClientRect();
  const sx=r.width/root.clientWidth,sy=r.height/root.clientHeight;
  if(!(sx>0&&sy>0&&t.width>0&&t.height>0))return;
  set('--ui-four-center-x',(t.left+t.width/2-r.left)/sx);
  set('--ui-four-center-y',(t.top+t.height/2-r.top)/sy);
 }
 function header(){
  if(!active())return;
  const labels=uiMatchLabels(view());
  text(byId('uiOnlineTitle'),ONL.cup?'كأس مجابيد'+(ONL.cup.test?' · تجربة':''):(labels.title==='جلسة ودية'?'طاولة ودية':labels.title));
  text(byId('uiOnlineMode'),labels.detail);
 }
 function layout(){
  if(!active()||!root.clientHeight)return;
  const rect=root.getBoundingClientRect(),scale=rect.height/root.clientHeight||1;
  const headerBottom=(bar.getBoundingClientRect().bottom-rect.top)/scale;
  const top=headerBottom+8,hudBottom=top+36;
  set('--ui-score-y',top);set('--ui-score-bottom',hudBottom);
 }
 function placeStock(){
  if(!active())return null;
  deck.classList.remove('uiStockHidden');deck.classList.add('uiStockBadge','uiHudStock');
  if(!deck.querySelector('.uiStockLabel')){const label=document.createElement('span');label.className='uiStockLabel';label.textContent='الرزمة';deck.prepend(label);}
  const count=Number(view().deckCount)||0;deck.setAttribute('aria-label','الرزمة المتبقية: '+count+' ورقة');
  const r=deck.getBoundingClientRect(),rr=root.getBoundingClientRect();return{x:r.x-rr.x,y:r.y-rr.y,w:r.width,h:r.height};
 }
 function finish(){
  centerFour();
  if(active()){header();placeStock();}
  if(pendingTeamRoom===ONL.room&&ONL.status==='lobby'&&ONL.lobby?.mode!=='team'){byId('lobbyStart').disabled=true;text(byId('lobbyHint'),'جارٍ تجهيز طاولة 2 ضد 2…');}
  chatLayer();
 }
 let chatFrame=0;
 function fitChat(){
  const panel=byId('oChatPanel'),wrap=byId('oChatWrap');
  if(panel.classList.contains('hidden')||root.classList.contains('hidden')||!wrap.getClientRects().length)return;
  const r=root.getBoundingClientRect(),w=wrap.getBoundingClientRect(),v=window.visualViewport,scale=r.width/root.clientWidth||1;
  const left=Math.max(r.left,v?.offsetLeft||0)+10,right=Math.min(r.right,(v?.offsetLeft||0)+(v?.width||innerWidth))-10;
  const top=Math.max(r.top,v?.offsetTop||0)+10,bottom=Math.min(r.bottom,(v?.offsetTop||0)+(v?.height||innerHeight))-10;
  const width=Math.max(1,Math.min(280,(right-left)/scale)),height=Math.max(1,Math.min(400,(bottom-top)/scale));
  panel.style.setProperty('--ui-chat-width',width+'px');panel.style.setProperty('--ui-chat-max-h',height+'px');
  const h=panel.getBoundingClientRect().height,x=Math.max(left,Math.min(right-width*scale,w.right-width*scale)),y=Math.max(top,Math.min(w.top-h-8,bottom-h));
  panel.style.setProperty('--ui-chat-left',(x-w.left)/scale+'px');panel.style.setProperty('--ui-chat-top',(y-w.top)/scale+'px');panel.style.setProperty('--ui-chat-bottom','auto');
 }
 const queueChatFit=()=>{if(chatFrame)return;chatFrame=requestAnimationFrame(()=>{chatFrame=0;fitChat();});};
 function chatLayer(){const opened=!byId('oChatPanel').classList.contains('hidden');root.classList.toggle('uiChatOpen',opened);document.body.classList.toggle('uiOnlineChatOpen',opened&&!root.classList.contains('hidden'));if(opened)fitChat();}
 const observeChat=new MutationObserver(chatLayer);observeChat.observe(byId('oChatPanel'),{attributes:true,attributeFilter:['class']});
 const observeVisibility=new MutationObserver(()=>{const opened=!byId('oChatPanel').classList.contains('hidden');document.body.classList.toggle('uiOnlineChatOpen',opened&&!root.classList.contains('hidden'));if(opened)queueChatFit();});observeVisibility.observe(root,{attributes:true,attributeFilter:['class']});
 byId('oChatPanel').addEventListener('focusin',queueChatFit);byId('oChatPanel').addEventListener('focusout',queueChatFit);
 window.visualViewport?.addEventListener('resize',queueChatFit);window.visualViewport?.addEventListener('scroll',queueChatFit);window.addEventListener('resize',queueChatFit);
 const resize=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(active()||centeredFour()){layout();renderOnl();}});};
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(resize);observer.observe(root);observer.observe(bar);observer.observe(root.querySelector('.tableWood'));}
 window.addEventListener('resize',resize);
 // Render pipeline hook: table-hud (closest to the base renderer).
 window.MajabeedRenderPipeline.registerOnline('table-hud',10,next=>function(){
  prepare();
  const result=next.apply(this,arguments);
  finish();
  return result;
 });
 return {active,centeredFour,prepare,layout,placeStock,chooseFour(){pendingTeamRoom=ONL.room;requestedTeam=false;}};
})();
