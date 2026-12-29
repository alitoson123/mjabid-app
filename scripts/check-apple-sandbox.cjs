'use strict';
// TestFlight-only environment patch for a SEPARATE checkout of Majabeed.
// No API/CLI calls. Invoke before cap sync ios. Re-check after syncing using --verify.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bundle='com.mjabid.play', project='majabeed-sandbox', hostname='majabeed-sandbox.localhost';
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
const loginNotice="(function sandboxEmailNotice(){\n const fields=document.getElementById('lgFields');\n if(!fields)return;\n for(const element of fields.querySelectorAll('.lgOr,.lgSoc,#lgApple,#lgGoogle')){\n  element.hidden=true; element.style.setProperty('display','none','important');\n }\n const notice=document.createElement('div');\n notice.id='sandboxEmailNotice';notice.setAttribute('role','note');notice.dir='rtl';\n notice.textContent='دخول التجربة · أنشئ حسابًا جديدًا بالبريد وكلمة مرور مختلفة. رصيدك الأساسي محفوظ.';\n notice.style.cssText='background:#123c33;color:#ffe1a6;border:1px solid #c9a35a85;padding:8px 10px;border-radius:12px;text-align:center;font-size:13px;line-height:1.55';\n fields.prepend(notice);\n const signup=document.getElementById('lgSignupLink');\n if(signup)signup.textContent='إنشاء حساب تجريبي جديد';\n const pass=document.getElementById('lgPass');\n if(pass)pass.autocomplete='off';\n})();";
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
 v=replaceBetween(v,"bindTap('lgGoogle', doGoogle);","bindTap('lgForgot', doForgot);",loginNotice);
 v=replaceBetween(v,'  // NEW CODE — استقبال دخول التطبيق (browser-relay)','  FB.auth.onAuthStateChanged(async(user)=>{','  // Sandbox sessions are restored by Firebase web email authentication only.');
 v=replaceBetween(v,"      const gp=document.getElementById('gloginPrompt');",'      await afterAuth(user);','');
 v=replaceBetween(v,'      _appleHandledUid=null;',"      window.MajabeedBoot?.set('ready');",'');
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
 check(!/^ali-348-(stage|baseline)(?:\.git)?$/i.test(path.basename(root)),'Use an isolated checkout, not the source');
 const resolved=file=>path.join(root,file);
 const safe=file=>{
  const p=resolved(file),inside=path.relative(root,fs.realpathSync(p));
  check(inside&&!inside.startsWith('..')&&!path.isAbsolute(inside),'External symlink is not allowed');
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
 check(pbx.includes('GoogleService-Info.plist in Resources')&&pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = '+bundle+';'),'Unexpected Xcode app identity');
 for(const file of ['ios/App/App/GoogleService-Info.plist','GoogleService-Info.plist']){
  if(file==='GoogleService-Info.plist'&&!exists(file)) continue;
  queue(file,plist);
 }
 const infoFile='ios/App/App/Info.plist';
 const info=read(infoFile);
 // Sandbox plist has no Google callback. Preserve unrelated schemes.
 const stripped=info.replace(/<key>CFBundleURLTypes<\/key>\s*<array>\s*<dict>\s*<key>CFBundleTypeRole<\/key>\s*<string>Editor<\/string>\s*<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>com\.googleusercontent\.apps\.[^<]+<\/string>\s*<\/array>\s*<\/dict>\s*<\/array>/,'');
 check(!stripped.includes('com.googleusercontent.apps.'),'Review unexpected Google URL schemes');
 queue(infoFile,stripped);
 for(const file of ['capacitor.config.json','ios/App/App/capacitor.config.json']){
  if(!exists(file)&&file.startsWith('ios/')&&!verifyOnly)continue;
  const cap=readJ(file);
  check(cap.appId===bundle&&cap.webDir==='www'&&!cap.server?.url,'Unexpected app config or remote source');
  if(cap.server?.hostname!==hostname){
   cap.server={...cap.server,hostname};
   queue(file,json(cap)+'\n');
  }
 }
 const modified={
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
 for(const checkStr of [coreMark,'firebase.app().options.projectId','FB.auth.signInWithEmailAndPassword(','FB.auth.createUserWithEmailAndPassword(',"bindTap('lgSignupLink', openSignup)","bindTap('suGo', doSignupFull)",worker,fl.authDomain,'دخول التجربة']){
  check(game.includes(checkStr),'Email sandbox or authentication binding missing');
 }
 check(!/doGoogle\(|doApple\(|_appleHandledUid|_appleSignInBusy|_redirectHandled|gloginFinish|\/auth\/app-token|signInWithCredential\(|signInWithCustomToken\(|signInWithPopup\(|signInWithRedirect\(|signInWithApple\(|mjabid\.com\/\?glogin=/i.test(game),'Production identity flow found');
 const scans=['www','ios/App/App','ios-voice-native'].filter(exists);
 for(const base of scans){
  for(const name of fs.readdirSync(resolved(base),{recursive:true})){
   if(!/\.(mjs|js|json|swift|xml|plist|html?|css|ts|entitlements)$/i.test(name))continue;
   const file=base+'/'+name.replaceAll('\\','/');
   const data=read(file);
   check(!prohibited.some(v=>data.includes(v)),'Unexpected live Firebase/Worker in '+file);
   const unknown=[...data.matchAll(/[a-z0-9.-]+\.workers\.dev\b/gi)].some(m=>m[0]!==worker);
   check(!unknown,'Unexpected extra Worker in '+file);
  }
 }
 // Gate every input first, then write changed source only to the selected target tree.
 for(const [file,data] of planned){
  const dest=safe(file);
  check(fs.statSync(dest).nlink===1,'Avoid changing a hardlinked source');
 }
 for(const [file,data] of planned)fs.writeFileSync(safe(file),data,'utf8');
 return {files:planned.size,verified:verifyOnly,project,worker,hostname};
}
module.exports={processCheckout};
if(require.main===module){
 try{console.log(JSON.stringify(processCheckout(process.argv[2],process.argv.includes('--verify'))));}
 catch(e){console.error(e instanceof SyntaxError?'Syntax error in sandbox input; check source revision.':e.message);process.exitCode=1;}
}
