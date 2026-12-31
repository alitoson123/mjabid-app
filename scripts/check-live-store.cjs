'use strict';
const path = require('node:path'),fs = require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const ios='ios/App/App/',bridge=read(ios+'FriendlyVoiceViewController.swift'),ep=read('www/store-environment.js');
const model=read(ios+'Base.lproj/Main.storyboard'),web=read('www/index.html'),app=read('www/game-core.js');
const prod='waggif-baloot.samisalimhdmaol.workers.dev',qa='majabeed-sandbox.samisalimhdmaol.workers.dev';
for (const t of ['AppTransaction.shared','.verified(let info)','info.bundleID == Bundle.main.bundleIdentifier','info.environment == .sandbox','info.environment == .production','urlHostname = commerceEnvironment.hostname','majabeed-review-344.localhost','class MajabeedLaunchViewController','window.rootViewController = game','registerPluginInstance(FriendlyVoicePlugin())'])assert.ok(bridge.includes(t),'missing native '+t);
assert.ok(model.includes('customClass="MajabeedLaunchViewController"'));
for(const [host,flag,expected,scope] of [
 ['localhost','PRODUCTION','PRODUCTION','PRODUCTION'],['majabeed-review-344.localhost','SANDBOX','SANDBOX','SANDBOX'],['localhost','UNAVAILABLE','UNAVAILABLE','PRODUCTION'],
 ['localhost','SANDBOX','UNAVAILABLE','PRODUCTION'],['majabeed-review-344.localhost','PRODUCTION','UNAVAILABLE','SANDBOX'],
 ['localhost',undefined,'UNAVAILABLE','PRODUCTION'],['other','PRODUCTION','UNAVAILABLE','PRODUCTION']]){
 const window={__mjStoreKit:flag},location={hostname:host,protocol:'capacitor:',search:'?environment=PRODUCTION&store=SANDBOX'};
 vm.runInNewContext(ep,{window,location});
 assert.equal(window.MajabeedStoreEnvironment,expected);
 assert.equal(window.MajabeedGameEnvironment.sandbox,scope==='SANDBOX');
 assert.equal(window.MajabeedGameEnvironment.host,scope==='SANDBOX'?qa:prod);
 assert.equal(Object.getOwnPropertyDescriptor(window,'MajabeedStoreEnvironment').writable,false);
 assert.equal(Object.isFrozen(window.MajabeedGameEnvironment),true);
}
assert(!/URLSearchParams|localStorage|sessionStorage|location\.(?:search|hash)/.test(ep));
assert(web.indexOf('store-environment.js')>0&&web.indexOf('store-environment.js')<web.indexOf('game-core.js'));
assert(web.indexOf('plus-period.js')<web.indexOf('native-shop.js')&&web.indexOf('native-shop.js')<web.indexOf('ui-vip.js'));
assert.equal((web.match(/data-loading-version>3\.4\.5/g)||[]).length,2);
assert(!/TestFlight|نسخة تجريبية/.test(web));
for(const t of ['GAME_SRV=window.MajabeedGameEnvironment.host','APP_VERSION=\'3.4.5\'','FIREBASE_CONFIG.projectId','majabeed-sandbox','jops-e508d','signInWithApple','signInWithEmailAndPassword','createUserWithEmailAndPassword'])assert(app.includes(t),'missing bootstrap '+t);
const keys=[...[1500,3300,7500,21000,45000].map(a=>'mjabid.gold.'+a),...['monthly','quarterly','yearly'].map(a=>'com.mjabid.play.plus.'+a)];
for(const f of ['native/shop-entry.js','www/native-shop.js']){
 const js=read(f);
 for(const k of [...keys,prod,qa,'/native/readiness','/ios-store/v1/readiness','/ios-store/v1/purchase-status','/ios-store/v1/vip-status','/native/purchase-status','MajabeedStoreEnvironment'])assert(js.includes(k),'Missing route or product '+k);
 assert(!/mjabid\.vip\.|mjabid\.gold\.(500|1100|3000|6500|14000)\b|\/plus-purchase|\/paymob\/|REVENUECAT_SECRET_KEY|RC_WEBHOOK_AUTH|TestFlight/.test(js),'legacy, testing or private billing data');
}
for(const f of ['index.html','launch-plus.js','launch-plus.css','ui-trend.js','ui-trend.css','ui-fame.js','ui-fame.css','game-core.js','store-environment.js','native-shop.js','ui-vip.js','plus-period.js','ui-results-store.js','ui-vip.css','native-shop.css','mobile-344.js','ui-ranked.js','ui-cup.js','layali/create.js','ui-friendly-lobby.js','ui-friendly-voice-config.js','image-cache.js','terms.html','privacy.html','ui-art/mj-pass.svg','ui-art/mj-pass-used.svg']){
 const js=read('www/'+f);
 if(f.endsWith('.js'))new vm.Script(js,{filename:f});
 assert.equal(js===read(ios+'public/'+f),true,'sync required '+f);
}
const plist=read(ios+'GoogleService-Info.plist'),proj=read('ios/App/App.xcodeproj/project.pbxproj'),yaml=read('codemagic.yaml');
assert(plist.includes('<string>jops-e508d</string>')&&plist.includes('<string>com.mjabid.play</string>'));
assert.equal((proj.match(/MARKETING_VERSION = 3\.4\.5;/g)||[]).length,2);
assert(proj.includes('PRODUCT_BUNDLE_IDENTIFIER = com.mjabid.play;'));
assert.equal(JSON.parse(read('package.json')).version,'3.4.5');
assert(!JSON.parse(read('capacitor.config.json')).server?.url);
assert(yaml.includes('app_store_connect: "MJABID IPHONE"')&&yaml.includes('bundle_identifier: com.mjabid.play'));
assert(!/testFlightInternalTestingOnly|submit_to_(?:app_store|testflight): true|pattern: main|events:\s*- push/.test(yaml));
assert(yaml.includes('submit_to_testflight: false')&&yaml.includes('submit_to_app_store: false'));
console.log('PASS iOS distribution 3.4.5, 7 environment cases, identity, 8 products, production gates, synchronized Capacitor files, manual workflow.');
