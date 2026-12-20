/* iOS only. Both views use the same account and game engine. */
(()=>{
  'use strict';
  function iosOnly(){
    const cap=window.Capacitor;
    return window.top===window.self && cap?.isNativePlatform?.()===true && cap.getPlatform?.()==='ios';
  }
  if(!iosOnly()||window.MJReal)return;

  const base=new URL('./',document.currentScript.src).href, key='mj.ios.realistic.v1';
  const menu=document.querySelector('#home .mjPlayerLobby .playground');
  const byId=id=>document.getElementById(id),game=byId('game');
  if(!menu||!game||!byId('onl'))return;
  const style=document.createElement('style');
  style.textContent="#home .homeWrap.mjPlayerLobby.mjModeLobby{grid-template-rows:auto minmax(0,1.13fr) auto minmax(0,1fr)}\n#home .mjModeLobby .member-stage{padding-block:clamp(2px,1.1dvh,11px) 0}\n#home .mjModeLobby .playground{padding-block:clamp(6px,1.5dvh,16px) clamp(5px,1.1dvh,11px);gap:clamp(4px,.8dvh,7px);overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain}\n#home .mjModeLobby .playground.uiHasNotice{grid-template-rows:auto minmax(57px,1.5fr) minmax(44px,.85fr) minmax(44px,.85fr)}\n#home .mjModeLobby .play-crown{display:none}\n#home #mjModes{direction:rtl;padding:2px 14px clamp(9px,1.5dvh,15px);background:linear-gradient(#16382e,#112f27);color:#ffedc3}\n:is(#home #mjModes,#mjModeDialog) button{touch-action:manipulation}\n:is(#home #mjModes,#mjModeDialog) button:focus-visible{outline:2px solid #fff;outline-offset:-3px}\n:is(#home #mjModes,#mjModeDialog) button:active{filter:brightness(.92)}\n#home #mjModeOpen{\n  width:100%;display:flex;align-items:center;gap:10px;padding:5px 13px;min-height:clamp(46px,6dvh,54px);\n  color:#ffefce;border:1px solid #dcbb795c;border-radius:13px;\n  background:linear-gradient(125deg,#1e4035,#294e40);box-shadow:inset 0 1px #fff4c90d,0 2px 4px #061c1736\n}\n#home #mjModeOpen strong{font:700 16px/1.4 var(--fb)}\n#home #mjModeValue{margin-inline-start:auto;font:600 14px/1.45 var(--fb);color:#f3cf90}\n#home #mjModeOpen svg:last-child{color:#e6bf84}\n:is(#home,body) #mjModeDialog{\n  --gold:#e9c993;position:fixed;inset:0;margin:auto;max-width:none;width:min(394px,94vw);\n  max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;\n  touch-action:pan-y;padding:0;color:#ffedcd;font:500 15px/1.5 var(--fb);border-radius:22px;\n  background:#173a30;border:1px solid #cba56c;box-shadow:0 14px 52px #0007\n}\n:is(#home,body) #mjModeDialog:not([open]){display:none}\n:is(#home,body) #mjModeDialog[open]{display:block;z-index:100}\n#mjModeDialog::backdrop{background:#041612b8}\n:is(#home #mjModes,#mjModeDialog) .mjModeSheet{padding:10px 16px 16px;background:radial-gradient(ellipse at 75% 0%,#345747,transparent 65%),#15362d}\n:is(#home #mjModes,#mjModeDialog) .mjModeHead{display:flex;align-items:center;justify-content:space-between;margin:0 2px 12px -6px}\n:is(#home,body) #mjModeTitle{font:normal 25px/1.35 var(--fh);color:#fff0d3}\n:is(#home,body) #mjModeClose{height:44px;width:44px;display:grid;place-items:center;border-radius:50%;color:#f4dfbc}\n:is(#home,body) #mjModeClose svg{box-sizing:content-box;background:#0b291f6b;border:1px solid #ebd39e42;padding:5px;border-radius:50%}\n:is(#home #mjModes,#mjModeDialog) .mjModeOptions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n:is(#home #mjModes,#mjModeDialog) [role=radio]{\n  display:grid;min-width:0;gap:8px;padding:5px 5px 10px;border:1px solid #78917f9c;border-radius:14px;\n  background:linear-gradient(155deg,#294d40,#193c32);box-shadow:0 2px 4px #0002;\n  color:#fff2d7;overflow:hidden\n}\n:is(#home #mjModes,#mjModeDialog) [aria-checked=true]{\n  color:#19392e;background:linear-gradient(145deg,#fff3d3,#edd29e);\n  border-color:#ffd999;box-shadow:inset 0 0 0 1px #ffedbd80,0 2px 6px #0003\n}\n:is(#home #mjModes,#mjModeDialog) [aria-checked=true]:focus-visible{outline-color:#885222}\n:is(#home #mjModes,#mjModeDialog) .mjModeWords{display:grid;gap:2px}\n:is(#home #mjModes,#mjModeDialog) .mjModeWords strong{font:800 17px/1.4 var(--fb)}\n:is(#home #mjModes,#mjModeDialog) .mjModeWords small{font:500 13px/1.4 var(--fb);color:#d6dfcf}\n:is(#home #mjModes,#mjModeDialog) [aria-checked=true] small{color:#59472d}\n:is(#home #mjModes,#mjModeDialog) .mjRdo{position:absolute;left:10px;top:10px;width:20px;height:20px;border-radius:50%;border:1.5px solid #fff0cdcc;background:#0f271f99}\n:is(#home #mjModes,#mjModeDialog) [aria-checked=true] .mjRdo{background:#ffedbd;border-color:#fff4d3;box-shadow:0 1px 3px #0006}\n:is(#home #mjModes,#mjModeDialog) [aria-checked=true] .mjRdo:before{content:\"\";position:absolute;left:4px;top:4px;width:9px;height:5px;border:solid #123e2d;border-width:0 0 2px 2px;transform:rotate(-45deg)}\n:is(#home #mjModes,#mjModeDialog) .mjSample,:is(#home #mjModes,#mjModeDialog) .mjRoomPicture{\n  display:flex;position:relative;align-items:center;justify-content:center;height:clamp(76px,14dvh,113px);\n  pointer-events:none;overflow:hidden;border-radius:9px;isolation:isolate;\n  background:#402c23 var(--mj-room-pic,none) center/cover\n}\n:is(#home #mjModes,#mjModeDialog) .mjSampleClassic:before{content:\"\";position:absolute;width:76%;height:70%;border-radius:26%/32%;background:radial-gradient(#34554a,#1b3d31);border:4px solid #906139;box-shadow:0 2px 6px #120907,inset 0 0 0 1.5px #dfb581b3}\n:is(#home #mjModes,#mjModeDialog) .mjSample img{height:42%;width:auto;position:relative;background:#fffaf0;border-radius:3px;box-shadow:0 1px 3px #0009}\n:is(#home #mjModes,#mjModeDialog) .mjSampleClassic{gap:2px}\n:is(#home #mjModes,#mjModeDialog) .mjSampleReal{background:#153931}\n:is(#home #mjModes,#mjModeDialog) .mjSampleReal:before{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--mj-sample,radial-gradient(ellipse,#396b60,#11332d)) center/100% 100%}\n:is(#home #mjModes,#mjModeDialog) .mjSample.mjSampleReal:after{content:\"تجريبي\";position:absolute;top:5px;right:5px;background:#21170de3;border-radius:6px;color:#ffe0a1;padding:1px 6px;font:700 11px/1.55 var(--fb)}\n:is(#home #mjModes,#mjModeDialog) .mjSampleReal img{height:51%;margin:0 -5%;transform:rotate(18deg) translateY(19%)}\n:is(#home #mjModes,#mjModeDialog) .mjSampleReal img:nth-child(2){transform:translateY(6%)}\n:is(#home #mjModes,#mjModeDialog) .mjSampleReal img:nth-child(3){transform:rotate(-19deg) translateY(20%)}\n:is(#home,body) #mjCurrentRoom{\n  margin-top:14px;display:flex;align-items:center;gap:12px;width:100%;text-align:right;\n  background:#0c261f91;border:1px solid #b3a67e61;border-radius:13px;padding:7px 7px 7px 12px\n}\n:is(#home #mjModes,#mjModeDialog) .mjRoomPicture{flex:0 0 32%;height:auto;aspect-ratio:1.55;border:1px solid #cba87178}\n:is(#home #mjModes,#mjModeDialog) .mjRoomPicture .mjSampleReal{display:none;position:absolute;top:50%;left:50%;width:64.52%;height:155%;transform:translate(-50%,-50%) rotate(-90deg)}\n:is(#home,body) #mjModes[data-mj-mode=real] .mjRoomPicture .mjSampleReal{display:block}\n:is(#home #mjModes,#mjModeDialog) .mjRoomWords{display:grid;gap:2px}\n:is(#home #mjModes,#mjModeDialog) .mjRoomWords small{font:500 13px/1.45 var(--fb);color:#c3d0c0}\n:is(#home #mjModes,#mjModeDialog) .mjRoomWords bdi{font:700 16px/1.35 var(--fb);color:#ffedcb}\n:is(#home #mjModes,#mjModeDialog) .mjChangeRoom{display:flex;align-items:center;gap:3px;margin-inline-start:auto;color:#efcc8f;font:600 14px/1.45 var(--fb)}\n:is(#home,body) #mjCurrentRoom:disabled{cursor:default}\n:is(#home,body) #mjCurrentRoom:disabled .mjChangeRoom{display:none}\n@media(max-width:360px),(max-height:450px){\n :is(#home #mjModes,#mjModeDialog) .mjModeSheet{padding:4px 10px 10px}\n :is(#home #mjModes,#mjModeDialog) .mjModeHead{margin:0 3px 5px -4px}\n :is(#home,body) #mjModeTitle{font-size:21px}\n :is(#home #mjModes,#mjModeDialog) .mjModeOptions{gap:7px}\n :is(#home #mjModes,#mjModeDialog) .mjModeWords strong{font-size:15px}\n :is(#home #mjModes,#mjModeDialog) .mjModeWords small{font-size:12px}\n :is(#home #mjModes,#mjModeDialog) .mjRoomWords bdi{font-size:14px}\n :is(#home,body) #mjCurrentRoom{margin-top:10px;gap:8px;padding-left:8px}\n}\n@media(max-height:450px){\n :is(#home,body) #mjModeDialog{width:min(382px,94vw)}\n :is(#home #mjModes,#mjModeDialog) .mjRoomPicture{flex:0 0 84px}\n :is(#home #mjModes,#mjModeDialog) [role=radio]{padding-bottom:6px;gap:5px}\n :is(#home #mjModes,#mjModeDialog) .mjSample{height:clamp(60px,20dvh,85px)}\n}\n@media(max-height:755px){\n #home .mjModeLobby .member-stage{padding-block:2px;gap:0}\n #home .mjModeLobby .portrait-medal{width:clamp(61px,12.1dvh,94px)}\n #home .mjModeLobby .playground{padding-block:7px;gap:4px}\n #home .mjModeLobby .playground #hOnl strong{font-size:26px}\n}\n@media(max-height:620px){\n #home #mjModes{padding:0 9px 6px}\n #home .mjModeLobby .player-focus strong{font-size:17px}\n #home .mjModeLobby .playground{padding-block:4px;gap:3px;grid-template-rows:minmax(52px,1.5fr) minmax(42px,.85fr) minmax(42px,.85fr)}\n #home .mjModeLobby .player-presentation .portrait-medal{width:clamp(44px,10.1dvh,66px)}\n #home .mjModeLobby .rank-pin{min-height:25px}\n #home .mjModeLobby .playground #hOnl strong{font-size:23px}\n}\n@media(orientation:landscape) and (max-height:550px){\n #home .homeWrap.mjPlayerLobby.mjModeLobby{grid-template-rows:53px auto minmax(0,1fr)}\n #home #mjModes{grid-area:2/2;padding:4px 7px 6px}\n #home #mjModeOpen{gap:6px;padding:4px 9px;min-height:44px}\n #home #mjModeOpen strong{font-size:14px}\n #home #mjModeValue{font-size:13px}\n #home .mjModeLobby .member-stage{grid-area:2/1/4/2}\n #home .mjModeLobby .playground{grid-area:3/2}\n #home .mjModeLobby .playground .social-keys button{font-size:10px;gap:1px}\n #home .mjModeLobby .playground .social-keys button svg{width:13px;height:13px}\n}\n@media(orientation:portrait) and (max-height:545px){\n #home .homeWrap.mjPlayerLobby.mjModeLobby{grid-template-rows:auto minmax(144px,1.13fr) auto minmax(158px,1fr);overflow-y:auto;touch-action:pan-y}\n}\r\n";
  style.textContent+=`
/* Keep the native lobby, notices and confirmation dialogs interactive while the table boots. */
body.mj-real-entry #onl{
  background:radial-gradient(ellipse at center,#204837,#102720)!important;
}
body.mj-real-entry #onl > :is(#topbar,#oTimerTop,#oGoalBanner,.seat,.tableWood,#oFieldWrap,#oSettleBanner,#oWaqfBanner,#oWaqfActionWrap,#me2,#uiSpectatorBar,#oWaqf,#uiTeamScore,.uiTableSpeech,#oDeckStack){
  opacity:0!important;pointer-events:none!important;transition:none!important;
}
`;
  document.head.append(style);
  const group=document.createElement('section');
  group.id='mjModes';group.setAttribute('aria-label','تفضيلات اللعب');
  group.innerHTML="<button type=\"button\" id=\"mjModeOpen\" aria-haspopup=\"dialog\" aria-controls=\"mjModeDialog\" aria-expanded=\"false\">\n  <svg width=\"28\" height=\"28\" viewBox=\"0 0 32 32\" aria-hidden=\"true\">\n    <g transform=\"rotate(-16 12 16)\"><rect x=\"4\" y=\"5\" width=\"15\" height=\"22\" rx=\"2.6\" fill=\"#844041\" stroke=\"#dbaf70\" stroke-width=\"1.4\"/><path d=\"M7 8h9v16H7z\" fill=\"none\" stroke=\"#d8ac70\"/></g>\n    <g transform=\"rotate(10 20 16)\"><rect x=\"12\" y=\"5\" width=\"15\" height=\"22\" rx=\"2.6\" fill=\"#ffe9bf\" stroke=\"#d6ac6b\"/><path d=\"M19.5 10 24 16l-4.5 6-4.5-6z\" fill=\"#85403d\"/></g>\n  </svg>\n  <strong>أسلوب اللعب</strong>\n  <span id=\"mjModeValue\" aria-live=\"polite\">كلاسيكي</span>\n  <svg aria-hidden=\"true\" viewBox=\"0 0 16 16\" fill=\"none\" width=\"16\" height=\"16\"><path d=\"M10 3 5 8l5 5\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.7\"/></svg>\n</button>\n<dialog id=\"mjModeDialog\" aria-labelledby=\"mjModeTitle\" dir=\"rtl\">\n  <div class=\"mjModeSheet\">\n    <div class=\"mjModeHead\">\n      <h2 id=\"mjModeTitle\">أسلوب اللعب</h2>\n      <button type=\"button\" id=\"mjModeClose\" aria-label=\"إغلاق\">\n        <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"1.8\" width=\"22\" height=\"22\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>\n      </button>\n    </div>\n    <div class=\"mjModeOptions\" role=\"radiogroup\" aria-labelledby=\"mjModeTitle\">\n      <button type=\"button\" id=\"mjClassicMode\" role=\"radio\" aria-checked=\"true\">\n        <span class=\"mjSample mjSampleClassic\" aria-hidden=\"true\"><img src=\"cards/9H.png\" alt=\"\"><img src=\"cards/AS.png\" alt=\"\"><img src=\"cards/7D.png\" alt=\"\"></span>\n        <span class=\"mjModeWords\"><strong>لعب كلاسيكي</strong><small>طاولة المجلس</small></span>\n        <span class=\"mjRdo\" aria-hidden=\"true\"></span>\n      </button>\n      <button type=\"button\" id=\"mjRealToggle\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" aria-label=\"لعب واقعي، تجريبي\" aria-describedby=\"mjModeHint\">\n        <span class=\"mjSample mjSampleReal\" aria-hidden=\"true\"><img src=\"cards/7D.png\" alt=\"\"><img src=\"cards/9H.png\" alt=\"\"><img src=\"cards/AS.png\" alt=\"\"></span>\n        <span class=\"mjModeWords\"><strong>لعب واقعي</strong><small id=\"mjModeHint\" aria-live=\"polite\">سجاد وحركة اليد</small></span>\n        <span class=\"mjRdo\" aria-hidden=\"true\"></span>\n      </button>\n    </div>\n    <button type=\"button\" id=\"mjCurrentRoom\">\n      <span class=\"mjRoomPicture\" aria-hidden=\"true\"><span class=\"mjSampleReal\"></span></span>\n      <span class=\"mjRoomWords\"><small id=\"mjThemeKind\">الخلفية</small><bdi></bdi></span>\n      <span class=\"mjChangeRoom\">تغيير<svg aria-hidden=\"true\" viewBox=\"0 0 16 16\" fill=\"none\" width=\"15\" height=\"15\"><path d=\"M10 3 5 8l5 5\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.7\"/></svg></span>\n    </button>\n  </div>\n</dialog>\r\n";
  menu.before(group);menu.parentElement.classList.add('mjModeLobby');
  const classic=byId('mjClassicMode'),real=byId('mjRealToggle');
  const hint=byId('mjModeHint'),room=byId('mjCurrentRoom');
  const home=byId('home'),shop=byId('uiThemesPanel'),scene=byId('uiShopScene');
  let active=false,busy=false,ready=false,requested=false,previewLoaded=false;
  window.MJReal=Object.freeze({enabled:()=>active});
  // The real table uses the v5 renderer. These are small read-only samples.
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.href=base+'rugs.css';
  sheet.onload=()=>{previewLoaded=true;paintStore()};
  document.head.append(sheet);

  const launcher=byId('mjModeOpen'),dialog=byId('mjModeDialog');
  function closeModes(){
    if(!dialog.open)return;
    if(typeof dialog.close==='function')dialog.close();
    else {dialog.removeAttribute('open');launcher.focus();}
    launcher.setAttribute('aria-expanded','false');
  }
  launcher.addEventListener('click',()=>{
    const fromProfile=!byId('profile').classList.contains('hidden')&&!byId('profile').hidden;
    if(dialog.open||!fromProfile&&(home.hidden||home.classList.contains('hidden')))return;
    if(fromProfile){
     const marker=document.createComment('play preferences');
     group.before(marker);document.body.append(group);
     dialog.addEventListener('close',()=>{marker.replaceWith(group);byId('pfMore')?.focus({preventScroll:true})},{once:true});
    }
    paintHome();
    if(typeof dialog.showModal==='function')dialog.showModal();
    else dialog.setAttribute('open','');
    launcher.setAttribute('aria-expanded','true');
    (active?real:classic).focus({preventScroll:true});
  });
  byId('mjModeClose').addEventListener('click',closeModes);
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeModes()});
  dialog.addEventListener('close',()=>{if(!dialog.open)launcher.setAttribute('aria-expanded','false')});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeModes()}});
  window.addEventListener('pagehide',closeModes);

  function equipped(){
    // Read the personal table, never an online host's temporary choice or store preview.
    try{
      const id=game.dataset.majabeedTable;
      const allowed=id&&typeof uiThemeAccess==='function'&&uiThemeAccess(id)?.active;
      const choice=allowed?id:window.MajabeedSessionTheme?.preferred();
      if(typeof SHOP_THEMES!=='undefined')return SHOP_THEMES.find(t=>t.id===choice)||SHOP_THEMES.find(t=>t.id==='theme-persian');
    }catch(_){}
  }
  function put(node,value){if(node&&node.textContent!==value)node.textContent=value}
  // Render a rug label without touching the catalog, account or session keys.
  const rugName=name=>/^(?:ال)?سجّ?اد(?:\s|$)/.test(name)?name:'سجاد '+name;
  function nameLabel(node,on,prefix='',suffix=''){
    if(!node||typeof SHOP_THEMES==='undefined')return;
    const raw=node.textContent;
    if(!raw.startsWith(prefix))return;
    const value=raw.slice(prefix.length);
    const text=suffix?value.split(suffix)[0]:value;
    const item=SHOP_THEMES.find(t=>t.name===text||rugName(t.name)===text);
    if(!item)return;
    const next=on?rugName(item.name):item.name;
    if(next===text)return;
    put(node,prefix+next+value.slice(text.length));
    const option=node.parentElement;
    if(option?.matches('.uiSessionThemeOption[aria-label]')){
      const label=option.getAttribute('aria-label');
      if(label.startsWith(text))option.setAttribute('aria-label',next+label.slice(text.length));
    }
  }
  const lobbySettings=byId('uiLobbySettingsPanel'),directory=byId('sessionsModal');
  const status=byId('uiThemeStatus'),notice=byId('toastGTxt');
  function lobbyNames(){
    const picker=lobbySettings?.querySelector('.uiSessionThemePicker[data-game="majabeed"]');
    picker?.querySelectorAll('.uiSessionThemeTitle b,.uiSessionThemeOption>b').forEach(el=>nameLabel(el,active));
  }
  function directoryNames(){
    if(directory?.dataset.game!=='majabeed')return;
    directory.querySelectorAll('.scThemeSeal:not(.scThemeFallback)>span,.scDetailHero>span').forEach(el=>nameLabel(el,active));
  }
  function accountNames(){
    nameLabel(status,active,'',' — ');
    nameLabel(notice,active,'تم تفعيل ');
  }
  // Watch the small UI panels only while realistic mode is selected.
  const lobbyUpdates=new MutationObserver(lobbyNames),directoryUpdates=new MutationObserver(directoryNames);
  const accountUpdates=new MutationObserver(accountNames);
  function switchNames(){
    for(const observer of [lobbyUpdates,directoryUpdates,accountUpdates])observer.disconnect();
    lobbyNames();directoryNames();accountNames();
    if(!active)return;
    if(lobbySettings)lobbyUpdates.observe(lobbySettings,{childList:true,subtree:true});
    if(directory)directoryUpdates.observe(directory,{childList:true,subtree:true});
    for(const node of [status,notice])if(node)accountUpdates.observe(node,{childList:true});
  }
  function paintHome(){
    if(dialog.open && group.parentNode!==document.body && (home?.hidden || home?.classList.contains('hidden'))) closeModes();
    put(byId('mjModeValue'),busy&&requested?'جارٍ التحميل…':active?'واقعي':'كلاسيكي');
    group.dataset.mjMode=active?'real':'classic';
    const item=equipped(),id=item?.id||'theme-persian',name=item?.name||'السجّاد الفارسي';
    if(group.dataset.mjChoice!==id||group.dataset.catalog!==String(!!item)){
      group.dataset.mjChoice=id;group.dataset.catalog=String(!!item);
      if(item?.preview||item?.bg)group.style.setProperty('--mj-room-pic','url("'+(item.preview||item.bg)+'")');
      else group.style.removeProperty('--mj-room-pic');
    }
    put(room.querySelector('bdi'),active?rugName(name):name);
    put(byId('mjThemeKind'),active?'السجادة':'الخلفية');
    room.disabled=typeof uiOpenShop!=='function'||typeof SHOW_STORE==='undefined'||!SHOW_STORE;
    room.setAttribute('aria-label',(active?rugName(name):'خلفية '+name)+(room.disabled?'':'، فتح المتجر'));
  }
  room.addEventListener('click',()=>{
    if(room.disabled||typeof uiOpenShop!=='function')return;
    if(typeof UI_SHOP!=='undefined'&&!UI_SHOP.busy)UI_SHOP.preview=equipped()?.id||null;
    closeModes();
    uiOpenShop('themes');
    const wrap=shop?.closest('.uiStoreScroll');
    if(wrap)wrap.scrollTop=0;
  });
  // Keep the original theme names, rental terms, price, access and action handlers.
  const originals=new WeakMap();
  function label(node,value,on){
    if(!node)return;
    if(on){if(!originals.has(node))originals.set(node,node.textContent);put(node,value)}
    else if(originals.has(node)){put(node,originals.get(node));originals.delete(node)}
  }
  function paintStore(){
    if(!shop||!scene)return;
    const on=active;
    const tab=byId('uiThemesTab');
    const text=tab&&Array.from(tab.childNodes).find(t=>t.nodeType===3&&t.textContent.trim());
    label(text,'السجاد',on);
    label(shop.querySelector('.uiStoreIntro h2'),'سجاد المجلس',on);
    label(shop.querySelector('.uiStoreIntro p'),'لكل خلفية سجادة بنفس الاسم. إيجارك يشمل الطورين.',on);
    label(shop.querySelector('.uiCatalogHeading h3'),'اختر سجادتك',on);
    const id=byId('uiShopSceneNote')?.dataset.themeRemaining;
    nameLabel(byId('uiShopSceneName'),on);
    shop.querySelectorAll('#shopList [data-theme] .uiCatalogName').forEach(el=>nameLabel(el,on));
    for(const el of shop.querySelectorAll('[data-theme-remaining="theme-persian"]')){
      const before=on?'الخلفية الأساسية':'السجادة الأساسية',after=on?'السجادة الأساسية':'الخلفية الأساسية';
      if(el.textContent.endsWith(before))put(el,el.textContent.slice(0,-before.length)+after);
    }
    if(on&&previewLoaded&&window.MajabeedSessionTheme?.valid(id))scene.dataset.mjChoice=id;
    else delete scene.dataset.mjChoice;
    // These nodes are refreshed by the native store whenever a different tile is tapped.
    for(const el of [byId('uiShopActivate'),scene.querySelector('.uiSceneBadge')]){
      if(!el)continue;
      const map={'استخدم الخلفية':'استخدم السجادة','خلفيتك الحالية':'سجادتك الحالية','خلفية مجانية':'سجادة مجانية'};
      const pair=Object.entries(map).find(row=>row[on?0:1]===el.textContent);
      if(pair)put(el,pair[on?1:0]);
    }
  }
  if(shop)new MutationObserver(paintStore).observe(shop,{subtree:true,childList:true,attributes:true,attributeFilter:['data-theme-remaining']});
  const watch=new MutationObserver(paintHome);
  watch.observe(game,{attributes:true,attributeFilter:['data-majabeed-table']});
  if(home)watch.observe(home,{attributes:true,attributeFilter:['class','hidden']});
  window.addEventListener('pageshow',paintHome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)paintHome()});
  function display(message){
    for(const button of [classic,real]){
      const chosen=(button===real)===active;
      button.setAttribute('aria-checked',String(chosen));
      button.tabIndex=chosen?0:-1;
    }
    real.setAttribute('aria-busy',String(busy));
    put(hint,message||(busy&&requested?'جارٍ التحميل…':'سجاد وحركة اليد'));
    paintHome();paintStore();
  }
  function asset(kind,file){
    return new Promise((resolve,reject)=>{
      const img=kind==='img';
      const node=document.createElement(kind);
      const timeout=setTimeout(()=>end(false),18000);
      function end(ok){
        clearTimeout(timeout);
        node.onload=node.onerror=null;
        if(ok)resolve(node);
        else { node.remove();reject(new Error(file)); }
      }
      node.onload=()=>end(true);node.onerror=()=>end(false);
      if(kind==='link'){node.rel='stylesheet';node.href=base+file;}
      else node.src=base+file;
      if(!img)document.head.append(node);
    });
  }
  async function load(){
    if(ready)return;
    if(document.readyState==='loading'||document.readyState==='interactive'&&typeof uiOnlineCanPlay!=='function'){
      await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
    }
    const images=['rug.png'];
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)images.push('hand.png','gather.png');
    await Promise.all(images.map(file=>asset('img',file)));
    const link=await asset('link','board.css?v=497-duel');
    try{
      await asset('script','board.js?v=502-majlis');
      if(!window.MJRealBoardReady)throw Error('board');
      ready=true;
    }catch(err){link.remove();throw err;}
  }

  function commit(on){
    const changed=active!==on;
    active=on;
    if(changed)switchNames();
    document.body.classList.toggle('mj-real',active);
    try{if(on)localStorage.setItem(key,'1');else localStorage.removeItem(key)}catch(_){}
    display();
    if(changed)window.dispatchEvent(new CustomEvent('mj-real-change',{detail:{enabled:active}}));
  }
  async function set(on){
    requested=on;
    if(!active||!on)document.body.classList.toggle('mj-real-entry',on);
    if(!on){commit(false);return;}
    if(active||busy){
      display();
      if(active&&!busy&&home&&!home.hidden&&!home.classList.contains('hidden')
         &&!byId('mjPortraitHost'))window.dispatchEvent(new CustomEvent('mj-real-refresh'));
      return;
    }
    busy=true;display();
    try{await load()}
    catch(_){document.body.classList.remove('mj-real-entry');busy=false;display(requested?'أعد المحاولة':'');return}
    busy=false;
    if(!iosOnly()||!requested){document.body.classList.remove('mj-real-entry');display();return}
    commit(true);
  }
  for(const button of [classic,real]){
    button.addEventListener('click',()=>set(button===real));
    button.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?classic:event.key==='End'?real:button===real?classic:real;
      next.focus();set(next===real);
    });
  }
  display();
  try{if(localStorage.getItem(key)==='1')set(true)}catch(_){}
})();
