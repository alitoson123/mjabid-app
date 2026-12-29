'use strict';
// iOS 3.4.4 isolated test build. No network, credentials supplied via target's existing config.
// Run with . --verify after Capacitor sync. This CI copy only verifies the build.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bundle='com.mjabid.play', project='majabeed-sandbox', hostname='majabeed-review-344.localhost';
const worker='majabeed-sandbox.samisalimhdmaol.workers.dev';
const oldProject='jops-e508d', oldWorker='waggif-baloot.samisalimhdmaol.workers.dev';
const coreMark='/* MJABID_IAP_SANDBOX_EMAIL_ONLY */';
const check=(ok,message)=>{if(!ok)throw new Error(message)};
const json=obj=>JSON.stringify(obj,null,2);
const replaceBetween=(src,start,end,patch)=>{
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 check(i>=0&&j>i&&src.indexOf(start,i+1)<0,'Source drift in login or lobby implementation');
 return src.slice(0,i)+patch+'\n'+src.slice(j);
};
const one=(src,re,patch,label)=>{
 check(src.match(re)?.length===1,'Expected exactly one '+label);
 return src.replace(re,()=>patch);
};
function plistField(data,field){
 const match=data.match(new RegExp('<key>\\s*'+field+'\\s*</key>\\s*<string>([^<]+)</string>'));
 check(match,'Missing native Firebase property '+field);
 return match[1].trim();
}
const firebaseRe=/const FIREBASE_CONFIG\s*=\s*\{[\s\S]*?\};/g;
const workerRe=/const GAME_SRV='[^']+';/g;
const adMark='/* MJABID_REVIEW_ADS_OFF */';
function patchIndex(src){
 if(src.includes(adMark))return src;
 // Never load the AdMob bridge, request tracking or grant a reward from an ad in this build.
 const stub=[
  adMark,
  'window.MajabeedAds.configure({ensureReady:()=>false,canPreload:()=>false});',
  'window.MajabeedRewardedAd=Object.freeze({show:async()=>false,preload:()=>false,cancelPending:()=>{}});',
  'window.showRewardedAd=window.MajabeedRewardedAd.show;',
  "window.dispatchEvent(new Event('majabeed-ads-ready'));"
 ].join('\n');
 let s=replaceBetween(src,'  // معرّفات AdMob للأندرويد','})();\n</script>'.replace(/\n/,src.includes('\r\n')?'\r\n':'\n'),stub);
 s=one(s,/<\/head>/g,'<style>#adRewardBtn,#rwAd,.mjEntryAdBadge{display:none!important}</style>\n</head>','head');
 s=s.replaceAll('href="https://mjabid.com/terms.html"','href="terms.html"')
    .replaceAll('href="https://mjabid.com/privacy.html"','href="privacy.html"');
 return s;
}
function patchInfo(src){
 if(src.includes('<key>GADDelayAppMeasurementInit</key>'))return src;
 return one(src,/<key>GADApplicationIdentifier<\/key>/g,[
  '<key>GADDelayAppMeasurementInit</key><true/>',
  '<key>FIREBASE_ANALYTICS_COLLECTION_DEACTIVATED</key><true/>',
  '<key>FirebaseMessagingAutoInitEnabled</key><false/>',
  '<key>GADApplicationIdentifier</key>'
 ].join('\n\t'),'native ad initialization flag');
}
const loginNotice="(function sandboxEmailNotice(){\n const fields=document.getElementById('lgFields');\n if(!fields)return;\n for(const element of fields.querySelectorAll('.lgOr,.lgSoc,#lgApple,#lgGoogle')){\n  element.hidden=true; element.style.setProperty('display','none','important');\n }\n const notice=document.createElement('div');\n notice.id='sandboxEmailNotice';notice.setAttribute('role','note');notice.dir='rtl';\n notice.textContent='دخول التجربة · استخدم حساب التجربة فقط. الرصيد والمشتريات للتجربة.';\n notice.style.cssText='background:#123c33;color:#ffe1a6;border:1px solid #c9a35a85;padding:8px 10px;border-radius:12px;text-align:center;font-size:13px;line-height:1.55';\n fields.prepend(notice);\n const signup=document.getElementById('lgSignupLink');\n if(signup)signup.textContent='إنشاء حساب تجريبي جديد';\n const pass=document.getElementById('lgPass');\n if(pass)pass.autocomplete='off';\n})();";
function patchCore(src,cfg) {
 let v=one(src,firebaseRe,'const FIREBASE_CONFIG = '+json(cfg.firebase)+';','Firebase config');
 v=one(v,workerRe,"const GAME_SRV='"+worker+"';",'game host');
 v=v.replaceAll(oldProject+'.firebaseapp.com',cfg.firebase.authDomain)
    .replaceAll('waggif-baloot.اسمك.workers.dev',worker);
 if(v.includes(coreMark))return v;
 v=one(v,/    FB\.auth=firebase\.auth\(\);/g,[
  "    if(firebase.app().options.projectId!=='"+project+"'||firebase.app().options.appId!==FIREBASE_CONFIG.appId)throw Error('Sandbox Firebase is required');",
  '    FB.auth=firebase.auth();'
 ].join('\n'),'Firebase Auth bootstrap');
 // This build must never send a browser login token to the public web app.
 v=replaceBetween(v,'// Apple: obtain a native credential','// v347 — change only the current authenticated user',coreMark);
 v=replaceBetween(v,"bindTap('lgGoogle', doGoogle);","bindTap('lgForgot', doForgot);",
  loginNotice);
 v=replaceBetween(v,'  // NEW CODE — استقبال دخول التطبيق (browser-relay)','  FB.auth.onAuthStateChanged(async(user)=>{','  // Sandbox sessions are restored by Firebase web email authentication only.');
 v=replaceBetween(v,"      const gp=document.getElementById('gloginPrompt');",'      await afterAuth(user);','');
 v=replaceBetween(v,'      _appleHandledUid=null;',"      window.MajabeedBoot?.set('ready');",'');
 v=replaceBetween(v,'async function checkForceUpdate(){','function isIOSDevice(){',
  'async function checkForceUpdate(){return false;}');
 v=one(v,/if\(!firebase\.apps\|\|!firebase\.apps\.length\)/g,
  "if(window.location.hostname!=='"+hostname+"')throw Error('Isolated sandbox origin required');\n    if(!firebase.apps||!firebase.apps.length)",'storage-origin guard');
 v=one(v,/const collectible=ready&&!_adRewardBusy&&remaining===0;/g,'const collectible=false;','ad reward state');
 v=one(v,/button\.disabled=_adRewardBusy\|\|remaining>0;/g,'button.disabled=true;','ad button');
 return v;
}
function patchLobby(src){
 if(src.includes('/* SANDBOX_LOCAL_INVITES */'))return src;
 return replaceBetween(src,' function shareable(){',' function validShare(){',[
 ' /* SANDBOX_LOCAL_INVITES */',
 ' function shareable(){return false;}',
 " function invitation(){return '';}"
 ].join('\n'));
}
function processCheckout(target,verifyOnly=false){
 check(target&&typeof target==='string','Provide path to an isolated iOS checkout');
 const root=fs.realpathSync(target);
 const verifyBuild=verifyOnly&&path.relative(path.resolve(__dirname,'..'),root)===''&&path.basename(__dirname)==='scripts';
 check(verifyBuild,'Use the internal checkout with --verify');
 const resolved=file=>path.join(root,file);
 const safe=file=>{
  const p=resolved(file),inside=path.relative(root,fs.realpathSync(p));
  check(inside&&!inside.startsWith('..')&&!path.isAbsolute(inside)&&path.relative(p,fs.realpathSync(p))==='','Redirected file is not allowed');
  return p;
 };
 const exists=file=>fs.existsSync(resolved(file));
 const planned=new Map();
 const read=file=>planned.has(file)?planned.get(file):fs.readFileSync(safe(file),'utf8');
 const readJ=file=>JSON.parse(read(file).replace(/^\uFEFF/,''));
 const queue=(file,data)=>{
  if(read(file)===data)return;
  check(!verifyOnly,'Sandbox configuration drift: '+file);
  planned.set(file,data);
 };
 const cfg=readJ('config/environments/sandbox.json');
 check(cfg.environment==='SANDBOX'&&cfg.workerHost===worker&&cfg.productionFirebaseProject===oldProject,'Unexpected Worker or environment');
 check(cfg.workerHostVerified===true&&cfg.purchaseSetupVerified===true,'Missing sandbox preparation flags');
 const fl=cfg.firebase;
 check(fl&&fl.projectId===project&&fl.authDomain===project+'.firebaseapp.com'&&fl.storageBucket===project+'.firebasestorage.app','Unexpected Firebase resources');
 check(/^\d+$/.test(fl.messagingSenderId)&&fl.appId.startsWith('1:'+fl.messagingSenderId+':web:')&&fl.apiKey?.length>=30,'Invalid Firebase client properties');
 check(Object.keys(fl).every(k=>['apiKey','projectId','authDomain','storageBucket','messagingSenderId','appId','measurementId'].includes(k)),'Unexpected Firebase configuration field');
 const plist=read('config/environments/GoogleService-Info.sandbox.plist');
 check(plistField(plist,'PROJECT_ID')===project&&plistField(plist,'BUNDLE_ID')===bundle&&plistField(plist,'STORAGE_BUCKET')===fl.storageBucket&&plistField(plist,'GCM_SENDER_ID')===fl.messagingSenderId&&plistField(plist,'GOOGLE_APP_ID').startsWith('1:'+fl.messagingSenderId+':ios:')&&plistField(plist,'API_KEY').length>=30,'Native sandbox client mismatch');
 const prod=readJ('config/environments/production.json').firebase;
 check(prod.projectId===oldProject&&prod.apiKey!==fl.apiKey&&prod.messagingSenderId!==fl.messagingSenderId,'Firebase environments overlap');
 const prodPlist=read('config/environments/GoogleService-Info.production.plist');
 check(plistField(prodPlist,'API_KEY')!==plistField(plist,'API_KEY'),'Native Firebase clients overlap');
 const prohibited=[oldProject,oldWorker,prod.apiKey,prod.messagingSenderId,prod.appId,plistField(prodPlist,'API_KEY'),plistField(prodPlist,'GOOGLE_APP_ID')].filter(Boolean);
 const pbx=read('ios/App/App.xcodeproj/project.pbxproj');
 check(pbx.includes('GoogleService-Info.plist in Resources')&&pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = '+bundle+';')&&pbx.includes('MARKETING_VERSION = 3.4.4;'),'Unexpected Xcode app identity');
 check(read('www/game-core.js').includes("APP_VERSION='3.4.4'"),'Expected 3.4.4');
 for(const file of ['ios/App/App/GoogleService-Info.plist','GoogleService-Info.plist']){
  if(file==='GoogleService-Info.plist'&&!exists(file)) continue;
  queue(file,plist);
 }
 const infoFile='ios/App/App/Info.plist';
 const info=read(infoFile);
 // Sandbox plist has no Google callback. Preserve unrelated schemes.
 const stripped=info.replace(/<key>CFBundleURLTypes<\/key>\s*<array>\s*<dict>\s*<key>CFBundleTypeRole<\/key>\s*<string>Editor<\/string>\s*<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>com\.googleusercontent\.apps\.[^<]+<\/string>\s*<\/array>\s*<\/dict>\s*<\/array>/,'');
 check(!stripped.includes('com.googleusercontent.apps.'),'Review unexpected Google URL schemes');
 queue(infoFile,patchInfo(stripped));
 const infoCheck=read(infoFile);
 for(const flag of ['GADDelayAppMeasurementInit','FIREBASE_ANALYTICS_COLLECTION_DEACTIVATED','FirebaseMessagingAutoInitEnabled']){
  check(infoCheck.includes('<key>'+flag+'</key>'+(flag==='FirebaseMessagingAutoInitEnabled'?'<false/>':'<true/>')),'Invalid sandbox privacy flag');
 }
 for(const file of ['capacitor.config.json','ios/App/App/capacitor.config.json']){
  if(!exists(file)&&file.startsWith('ios/')&&!verifyOnly)continue;
  const cap=readJ(file);
  check(cap.appId===bundle&&cap.webDir==='www'&&!cap.server?.url,'Unexpected app config or remote source');
  check(!cap.server?.allowNavigation?.length&&!cap.server?.cleartext,'Remote navigation must be off');
  if(cap.server?.hostname!==hostname||cap.plugins?.FirebaseAuthentication?.providers?.length){
   cap.server={...cap.server,hostname};
   if(cap.plugins?.FirebaseAuthentication)cap.plugins.FirebaseAuthentication.providers=[];
   queue(file,json(cap)+'\n');
  }
 }
 const modified={
  'index.html':patchIndex,
  'ui-entry-ads-ui.js':v=>v.replace('isNative:()=>!!root.Capacitor?.isNativePlatform?.(),','isNative:()=>false,'),
  'ui-session-ads-v380.js':v=>v.replace('return !!(cap && typeof cap.isNativePlatform === \'function\' && cap.isNativePlatform());','return false; // Sandbox: no ad bridge'),
  'game-core.js':v=>patchCore(v,cfg),
  'image-cache.js':v=>v.replaceAll(oldProject+'.firebasestorage.app',fl.storageBucket),
  'admin.html':v=>one(v,firebaseRe,'const FIREBASE_CONFIG = '+json(fl)+';','admin Firebase config'),
  'admin-commerce.js':v=>v.replaceAll(oldWorker,worker),
  'admin-dashboard.js':v=>v.replaceAll(oldWorker,worker),
  'ui-friendly-voice-config.js':v=>v.replaceAll(oldWorker,worker),
  'ui-friendly-lobby.js':patchLobby,
 };
 const publicRoot='ios/App/App/public';
 if(verifyOnly)check(exists(publicRoot+'/game-core.js'),'Run cap sync ios before --verify');
 for(const [file,make] of Object.entries(modified)){
  const src='www/'+file;
  if(!exists(src)&&file.startsWith('admin'))continue;
  const result=make(read(src));
  if(file.endsWith('.js'))new vm.Script(result,{filename:file});
  queue(src,result);
  if(exists(publicRoot+'/'+file))queue(publicRoot+'/'+file,result);
 }
 const game=read('www/game-core.js');
 const html=read('www/index.html');
 check(html.includes(adMark)&&!/(?:ca-app-pub-|Plugins\?\.AdMob|https:\/\/(?:www\.)?mjabid\.com\/)/.test(html),'Live ad unit, plugin or redirect in HTML');
 check(read('www/ui-entry-ads-ui.js').includes('isNative:()=>false,')&&read('www/ui-session-ads-v380.js').includes('return false; // Sandbox: no ad bridge'),'Ads must be off');
 check(game.includes("window.location.hostname!=='"+hostname+"'")&&game.includes('async function checkForceUpdate(){return false;}')&&!/location\.href\s*=[^=]|window\.open\(|location\.(assign|replace)\(/.test(game),'Production navigation or unexpected sandbox origin');
 for(const checkStr of [coreMark,'firebase.app().options.projectId','FB.auth.signInWithEmailAndPassword(','FB.auth.createUserWithEmailAndPassword(',"bindTap('lgSignupLink', openSignup)","bindTap('suGo', doSignupFull)",worker,fl.authDomain,'دخول التجربة']){
  check(game.includes(checkStr),'Email sandbox or authentication binding missing');
 }
 check(!/doGoogle\(|doApple\(|_appleHandledUid|_appleSignInBusy|_redirectHandled|gloginFinish|\/auth\/app-token|signInWithCredential\(|signInWithCustomToken\(|signInWithPopup\(|signInWithRedirect\(|signInWithApple\(|mjabid\.com\/\?glogin=/i.test(game),'Production identity flow found');
 const scans=['www','ios/App/App','ios-voice-native',...(verifyOnly?['native']:[])].filter(exists);
 for(const base of scans){
  for(const name of fs.readdirSync(resolved(base),{recursive:true})){
   if(!/\.(mjs|js|json|swift|xml|plist|html?|css|ts|entitlements)$/i.test(name))continue;
   const file=base+'/'+name.replaceAll('\\','/');
   // This generated output is owned by the separate commerce build until sync.
   if(!verifyOnly&&[publicRoot+'/native-shop.js','www/native-shop.js'].includes(file))continue;
   const data=read(file);
   check(!prohibited.some(v=>data.includes(v)),'Unexpected live Firebase/Worker in '+file);
   const unknown=[...data.matchAll(/[a-z0-9.-]+\.workers\.dev\b/gi)].some(m=>m[0]!==worker);
   check(!unknown,'Unexpected extra Worker in '+file);
  }
 }
 if(verifyOnly){
  for(const file of ['native/shop-entry.js','www/native-shop.js']){
   const commerce=read(file);
   check(commerce.includes(worker)&&commerce.includes(project),'Expected a rebuilt sandbox commerce client in '+file);
  }
  for(const name of fs.readdirSync(resolved('www'),{recursive:true})){
   const file=name.replaceAll('\\','/');
   if(!/\.(js|mjs|json|html?|css)$/i.test(file))continue;
   check(exists(publicRoot+'/'+file)&&read('www/'+file)===read(publicRoot+'/'+file),'Stale Capacitor public file: '+file);
  }
 }
 return {files:planned.size,verified:verifyOnly,project,worker,hostname};
}
module.exports={processCheckout};
if(require.main===module){
 try{console.log(JSON.stringify(processCheckout(process.argv[2],process.argv.includes('--verify'))));}
 catch(e){console.error(e instanceof SyntaxError?'Syntax error in sandbox input; check source revision.':e.message);process.exitCode=1;}
}
