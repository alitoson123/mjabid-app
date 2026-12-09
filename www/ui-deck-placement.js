/* V452: fixed upper-left stock below the header, independent of cards and table height. */
window.MajabeedDeckPlacement=(()=>{
 'use strict';
 const byId=id=>document.getElementById(id),cache=new Map();
 function cornerDeckRect({width,height,headerBottom,left=8,right}){
  // The side/center seat columns define a permanent corner lane. No search over
  // live cards, piles, banners or hand rows can send the stock to another edge.
  const x=Math.max(4,left),edge=Math.min(width/2-8,right??width/2-8);
  const w=Math.max(0,Math.min(44,edge-x)),h=w*66/46,y=headerBottom+8;
  return w>0&&y+h+4<=height?{x,y,w,h,compact:true}:null;
 }
 function matchPlacement(prior,identity,key){
  return prior?.identity===identity&&prior.key===key&&prior.rect?prior:null;
 }
 function place(online){
  const screen=byId(online?'onl':'game'),deck=byId(online?'oDeckStack':'deckStack');
  if(!screen||!deck||screen.classList.contains('hidden')||!screen.clientWidth||!screen.clientHeight)return null;
  if(online&&(!ONL.active||(!ONL.view&&!window.MajabeedFinale?.presentation())))return null;
  const base=screen.getBoundingClientRect(),sx=base.width/screen.clientWidth,sy=base.height/screen.clientHeight;
  if(!(sx>0&&sy>0))return null;
  const measure=el=>{
   if(!el||el.hidden||el.closest('.hidden')||getComputedStyle(el).display==='none')return null;
   const r=el.getBoundingClientRect();return r.width&&r.height?{x:(r.left-base.left)/sx,y:(r.top-base.top)/sy,w:r.width/sx,h:r.height/sy}:null;
  };
  const mode=online?'four|'+(ONL.view?.mode||'solo'):'local';
  const identity=online?ONL.room+'|'+ONL.you+'|'+(ONL.sessionMatch||''):G;
  // Only a real viewport change releases this lock; hand/content height never does.
  const key=mode+'|'+screen.clientWidth+'|'+innerWidth+'|'+innerHeight;
  const prior=matchPlacement(cache.get(screen.id),identity,key);
  const header=measure(online&&screen.classList.contains('uiTeamHUD')?byId('uiTeamScore'):screen.querySelector('#topbar'));
  const center=measure(byId(online?'oSeat':'seatT'));
  if(!header||!center)return null;
  const margin=center.x<48?4:8;
  const chosen=prior?.rect||cornerDeckRect({width:screen.clientWidth,height:innerHeight,headerBottom:header.y+header.h,left:margin,right:center.x-margin});
  screen.classList.add('uiDeckLeft');
  if(deck.parentNode!==screen)screen.appendChild(deck);
  deck.classList.remove('uiStockBadge','uiHudStock');deck.classList.add('uiLeftDeck');
  deck.classList.toggle('uiStockHidden',!chosen);deck.classList.toggle('uiDeckCompact',chosen?.compact===true);
  deck.classList.toggle('uiDeckNarrow',!!chosen&&chosen.w<32);
  deck.dataset.deckPlacement=chosen?'upper-left':'unavailable';
  if(!chosen)return null;
  for(const [k,n]of Object.entries({x:chosen.x,y:chosen.y,w:chosen.w,h:chosen.h})){
   const value=(Math.round(n*1000)/1000)+'px';if(deck.style.getPropertyValue('--mj-deck-'+k)!==value)deck.style.setProperty('--mj-deck-'+k,value);
  }
  const cards=[...deck.querySelectorAll(':scope > .card')];cards.forEach((el,i)=>{el.style.setProperty('--mj-deck-depth',cards.length-1-i);el.style.zIndex=String(i+1);});
  const count=deck.querySelector('.cnt')?.textContent?.trim()||'0';deck.setAttribute('aria-label','رزمة السحب، '+count+' ورقة');
  byId('uiTeamScore')?.setAttribute('aria-label','نتيجة الفريقين');
  cache.set(screen.id,{identity,key,mode,rect:chosen});return chosen;
 }
 function installScheduledPlacement(){
  // ui-table-view is deferred. Install after its scheduler is defined so that
  // a queued redraw cannot restore the old stock badge above/below the field.
  const oldPlace=window.uiPlaceDrawStock;
  window.uiPlaceDrawStock=function(online){return place(online)||(byId(online?'onl':'game')?.classList.contains('hidden')?oldPlace?.(online):null);};
  refresh();
 }
 window.MajabeedRenderPipeline.registerOnline('left-deck',17,next=>function(){const result=next.apply(this,arguments);place(true);return result;});
 for(const name of ['render','renderWaqf']){
  const previous=window[name];if(typeof previous==='function')window[name]=function(){const result=previous.apply(this,arguments);place(false);return result;};
 }
 let frame=0;
 function refresh(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;place(false);place(true);});}
 window.addEventListener('resize',refresh);document.fonts?.ready?.then(refresh);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installScheduledPlacement,{once:true});else installScheduledPlacement();
 return {place,refresh,cornerDeckRect,matchPlacement};
})();
