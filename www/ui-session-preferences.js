/* Last accepted friendly-room choices, local to this account and device. */
(function(root){
 'use strict';
 const PREFIX='mj-session-preferences:v1:',FIXED=[5,12,8,3,11,2,14,9,10,4,6,13,7];
 const gameName=g=>g==='sakka'?'baloot':g;
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function sanitize(game,value){
  game=gameName(game);const out={};if(!value||typeof value!=='object'||Array.isArray(value)||!['majabeed','baloot'].includes(game))return out;
  for(const k of ['friendlyChatEnabled','voiceAllowed',game==='majabeed'?'isPublic':'public'])if(typeof value[k]==='boolean')out[k]=value[k];
  if(typeof value.sessionTheme==='string'&&/^theme-[a-z]{1,32}$/.test(value.sessionTheme))out.sessionTheme=value.sessionTheme;
  if(game==='majabeed'){
   if(['solo','team'].includes(value.mode))out.mode=value.mode;
   if(integer(value.handCards,7,15))out.handCards=value.handCards;
   if(typeof value.hideScore==='boolean')out.hideScore=value.hideScore;
   const d=value.deckOrder;
   if(d&&['fixed','custom','random'].includes(d.mode)&&Array.isArray(d.ranks)&&d.ranks.length===13&&new Set(d.ranks).size===13&&d.ranks.every(n=>integer(n,2,14))&&integer(d.jokerCount,0,100)&&integer(d.basraCount,5,32))out.deckOrder={mode:d.mode,ranks:(d.mode==='fixed'?FIXED:d.ranks).slice(),jokerCount:d.jokerCount,basraCount:d.basraCount};
  }
  return out;
 }
 // A pass choice is scoped to this room. Keep it out of sanitize(), the disk whitelist.
 function roomSettings(value){
  const out=sanitize('majabeed',value);
  if(typeof value?.friendlyBidPassEnabled==='boolean')out.friendlyBidPassEnabled=value.friendlyBidPassEnabled;
  return out;
 }
 function createPreferences(options={}){
  const storage=options.storage,account=options.account||(()=>null),now=options.now||Date.now,themeAllowed=options.themeAllowed||(()=>false);
  const records=new Map();let creatingSakka=null,sending=false;
  const canTheme=id=>{try{return themeAllowed(id)===true;}catch(_){return false;}};
  const uid=()=>{const id=account();return typeof id==='string'&&id.length>0&&id.length<=128?id:null;};
  const key=(id,game)=>PREFIX+encodeURIComponent(id)+':'+gameName(game);
  function read(game){const id=uid();if(!id)return {};try{const v=JSON.parse(storage?.getItem(key(id,game))||'null');return v?.version===1?sanitize(game,v.settings):{};}catch(_){return {};}}
  function write(game,value){const id=uid();if(!id||!storage)return false;try{const k=key(id,game),text=JSON.stringify({version:1,settings:sanitize(game,{...read(game),...value})});if(storage.getItem(k)!==text)storage.setItem(k,text);return true;}catch(_){return false;}}
  function record(game,room,create=false){game=gameName(game);const id=uid();if(!id||typeof room!=='string'||!room)return null;const k=id+'|'+game,r=records.get(k);if(r?.room===room)return r;if(!create)return null;const next={id,game,room,ready:false,newRoom:false,expected:null,voiceStarted:false,voiceExpected:null,voiceRemember:false,saved:read(game)};records.set(k,next);return next;}
  function beginMajabeed(room){const r=record('majabeed',room,true);if(r){r.newRoom=true;r.initialized=false;r.ready=false;r.saved=read('majabeed');r.setupFormat=null;r.offerQuote=null;}return !!r;}
  // Merge a confirmed setup into the existing account/room record before either restore starts.
  // Only an accepted host snapshot can persist values. No second send or timer is required.
  function stageMajabeed(room,format,settings,offerQuote){
   const r=record('majabeed',room);
   if(!r?.newRoom||r.initialized||r.voiceStarted||r.setupFormat||!['four','duel'].includes(format))return false;
   const setup=roomSettings(settings);
   if(format!=='four')delete setup.friendlyBidPassEnabled;
   r.saved={...r.saved,...setup};
   // Only an explicit four-seat selection may set the team mode.
   if(format!=='four'||!own(setup,'mode'))delete r.saved.mode;
   if(!own(setup,'voiceAllowed'))delete r.saved.voiceAllowed;
   r.setupFormat=format;r.offerQuote=setup.voiceAllowed===true&&typeof offerQuote==='function'?offerQuote:null;
   return true;
  }
  function describeMajabeed(s){const l=s?.lobby;return !!uid()&&s?.active===true&&s.status==='lobby'&&typeof s.room==='string'&&!/^(pub-|cm-|lg-|cup-|tourn)/.test(s.room)&&!s.cup&&!s.league&&!s.tournament&&!s.pendingTier&&!s.spectateOnly&&!!s.you&&s.uids?.[s.you]===uid()&&l?.creator===s.you&&!l.tier?.fee&&!s.paymentPending;}
  function snapshotMajabeed(s){const l=s.lobby||{};return roomSettings({mode:l.mode,isPublic:l.isPublic,handCards:l.handCards,deckOrder:l.deckOrder,hideScore:l.hideScore,friendlyBidPassEnabled:l.friendlyBidPassEnabled,friendlyChatEnabled:typeof l.friendlyChatEnabled==='boolean'?l.friendlyChatEnabled:s.friendlyChatEnabled,sessionTheme:s.sessionTheme});}
  function buildMajabeed(s,prefs){const l=s.lobby||{},v=roomSettings(prefs),m={};
   for(const k of ['mode','isPublic'])if(own(v,k))m[k]=v[k];
   if(l.handCardsEditable===true&&l.handCardsLocked!==true&&own(v,'handCards'))m.handCards=v.handCards;
   if(l.deckOrderEditable===true&&l.deckOrderLocked!==true&&v.deckOrder)m.deckOrder=v.deckOrder;
   if(l.hideScoreEditable===true&&own(v,'hideScore'))m.hideScore=v.hideScore;
   if(l.friendlyChatEditable===true&&own(v,'friendlyChatEnabled'))m.friendlyChatEnabled=v.friendlyChatEnabled;
   // Never restore paid controls from a previous subscription into a new standard room.
   if((l.ios344===true||s.friendlyEconomy?.ios344===true)&&root.Mj344?.current?.()?.plus!==true){
    if(m.hideScore!==false||l.hideScore!==true)delete m.hideScore;
    if(m.friendlyChatEnabled!==true||(l.friendlyChatEnabled??s.friendlyChatEnabled)!==false)delete m.friendlyChatEnabled;
    if(m.deckOrder){
     m.deckOrder={mode:'fixed',ranks:FIXED.slice(),jokerCount:27,basraCount:m.deckOrder.basraCount};
    }
   }
   if(l.sessionThemeEditable===true&&v.sessionTheme&&canTheme(v.sessionTheme))m.sessionTheme=v.sessionTheme;
   const seats=l.tableFormat==='duel'?2:4;
   if(seats===2)delete m.mode;
   if(seats===4&&l.friendlyBidPassEditable===true&&typeof l.friendlyBidPassEnabled==='boolean'&&
      own(v,'friendlyBidPassEnabled')&&describeMajabeed(s))m.friendlyBidPassEnabled=v.friendlyBidPassEnabled;
   const enough=()=>{const deck=m.deckOrder||l.deckOrder,hand=m.handCards??l.handCards??9;return !deck||13*(deck.basraCount||32)+(deck.jokerCount||0)>=13+seats*hand+1;};
   if(!enough())delete m.deckOrder;if(!enough())delete m.handCards;
   // A custom deck replaces old point targets, never any price or entry quote.
   if(m.deckOrder)m.tier=null;
   return m;
  }
  const matches=(actual,expected)=>Object.entries(expected||{}).every(([k,v])=>k==='tier'||equal(actual[k],v));
  function expect(r,settings){
   r.expected=settings;
   if(own(settings,'friendlyBidPassEnabled'))r.passRequest={value:settings.friendlyBidPassEnabled,until:now()+6000};
  }
  function pendingBidPass(s){
   if(!describeMajabeed(s)||s.lobby.tableFormat==='duel')return false;
   const p=record('majabeed',s.room)?.passRequest;
   return !!p&&p.value!==s.lobby.friendlyBidPassEnabled&&now()<p.until;
  }
  function noteMajabeed(s,message){if(sending||message?.type!=='config'||!describeMajabeed(s))return;const expected=roomSettings(message);delete expected.voiceAllowed;if(!Object.keys(expected).length)return;const r=record('majabeed',s.room,true);r.initialized=true;expect(r,expected);}
  function syncMajabeed(s,send){if(!describeMajabeed(s))return false;const r=record('majabeed',s.room);if(!r)return false;const current=snapshotMajabeed(s);
   if(r.setupFormat&&((r.setupFormat==='duel')!==(s.lobby.tableFormat==='duel')))return false;
   if(r.passRequest&&r.passRequest.value===current.friendlyBidPassEnabled)r.passRequest=null;
   if(r.newRoom&&!r.initialized){
    r.initialized=true;
    const wanted=buildMajabeed(s,r.saved);
    if(r.saved.friendlyBidPassEnabled===false&&current.friendlyBidPassEnabled!==false&&!own(wanted,'friendlyBidPassEnabled'))
     options.warn?.('تعذّر إيقاف التجاوز لهذه الجلسة. سيبقى مسموحًا.');
    if(Object.keys(wanted).length&&!matches(current,wanted)){
     expect(r,wanted);
     try{sending=true;send({type:'config',...wanted});}catch(_){}finally{sending=false;}
     return true;
    }
    r.ready=true;
   }
   if(r.expected){if(!matches(current,r.expected))return true;r.expected=null;r.ready=true;}
   if(r.ready){if(s.lobby.tableFormat==='duel')delete current.mode;write('majabeed',current);}return false;
  }
  function restoringTheme(game,s){const r=record(game,s?.room);return !!r?.expected?.sessionTheme;}
  function prepareSakka(message){const p=read('baloot'),m={...message};if(m.type!=='create')return m;
   if(!own(m,'friendlyChatEnabled')&&own(p,'friendlyChatEnabled'))m.friendlyChatEnabled=p.friendlyChatEnabled;
   if(p.sessionTheme&&canTheme(p.sessionTheme))m.sessionTheme=p.sessionTheme;
   creatingSakka={id:uid(),at:now(),settings:sanitize('baloot',m),saved:p};return m;
  }
  function assignedSakka(room){const c=creatingSakka;creatingSakka=null;if(!c||!c.id||c.id!==uid()||now()-c.at>60000)return;const r=record('baloot',room,true);r.newRoom=true;r.initialized=true;r.expected=c.settings;r.saved=c.saved;}
  function describeSakka(s){return !!uid()&&s?.mode==='friendly'&&!s.game&&!s.rematch?.startAt&&s.me>=0&&s.seats?.[s.me]?.uid===uid()&&s.owner===uid();}
  function snapshotSakka(s){return sanitize('baloot',{public:s.public,friendlyChatEnabled:s.friendlyChatEnabled,sessionTheme:s.sessionTheme});}
  function noteSakka(s,message){if(sending||message?.type!=='roomSettings'||!describeSakka(s))return;const expected=sanitize('baloot',message);delete expected.voiceAllowed;delete expected.public;if(!Object.keys(expected).length)return;const r=record('baloot',s.room,true);r.expected=expected;}
  function syncSakka(s){if(!describeSakka(s))return;const r=record('baloot',s.room);if(!r)return;const current=snapshotSakka(s);if(r.expected){if(!matches(current,r.expected))return;r.expected=null;r.ready=true;}if(r.ready)write('baloot',current);}
  function noteVoice(s,enabled){if(sending||!s?.canManage||!s.capability||s.context?.accountId!==uid()||typeof enabled!=='boolean')return;const r=record(s.context.game,s.context.roomId,true);r.voiceExpected=enabled;r.voiceRemember=true;}
  function syncVoice(s,apply){if(!s?.canManage||!s.capability||!s.available||s.pending||s.context?.accountId!==uid())return;const r=record(s.context.game,s.context.roomId);if(!r)return;
   if(r.setupFormat&&!r.initialized)return;
   if(r.newRoom&&!r.voiceStarted){r.voiceStarted=true;const wanted=r.saved.voiceAllowed;
    if(typeof wanted==='boolean'&&wanted!==s.enabled){
     // A legacy paid room requires its explicit price confirmation, never a saved preference.
     if(wanted&&s.voiceFee&&!s.voiceFee.paid){if(r.offerQuote)queueMicrotask(r.offerQuote);return;}
     r.voiceExpected=wanted;r.voiceRemember=true;try{sending=true;Promise.resolve(apply(wanted)).catch(()=>{});}finally{sending=false;}return;
    }r.voiceRemember=true;
   }
   if(r.voiceExpected!==null){if(s.enabled!==r.voiceExpected)return;r.voiceExpected=null;}
   if(r.voiceRemember)write(r.game,{voiceAllowed:s.enabled===true});
  }
  return Object.freeze({read,beginMajabeed,stageMajabeed,noteMajabeed,syncMajabeed,pendingBidPass,restoringTheme,prepareSakka,assignedSakka,noteSakka,syncSakka,noteVoice,syncVoice,sanitize,buildMajabeed});
 }
 let storage=null;try{storage=root.localStorage;}catch(_){}
 const controller=createPreferences({storage,account:()=>typeof FB!=='undefined'?FB.user?.uid:null,themeAllowed:()=>false,warn:text=>{if(typeof toast2==='function')toast2(text);}});
 root.MajabeedSessionPreferences=Object.freeze({...controller,createPreferences,sanitize});
})(typeof window==='undefined'?globalThis:window);
