'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const html=read('www/index.html'),core=read('www/game-core.js'),source=read('native/shop-entry.js'),bundle=read('www/native-shop.js');
const ids=[...[1500,3300,7500,21000,45000].map(x=>'mjabid.gold.'+x),...['monthly','quarterly','yearly'].map(p=>'com.mjabid.play.plus.'+p)];
for(const id of ids)assert.ok(source.includes(id)&&bundle.includes(id),'Missing Apple product '+id);
for(const js of [source,bundle,read('www/ui-vip.js'),read('www/ui-results-store.js')]){
 assert.ok(!/mjabid\.vip\.|mjabid\.gold\.(500|1100|3000|6500|14000)\b|\/plus-purchase|\/paymob\/|REVENUECAT_SECRET_KEY|RC_WEBHOOK_AUTH/.test(js),'Legacy or server-only billing code');
}
for(const p of ['index.html','game-core.js','ui-results-store.js','native-shop.js','native-shop.css','ui-vip.js','ui-vip.css']){
 assert.ok(read('www/'+p)===read('ios/App/App/public/'+p),'Capacitor did not sync '+p);
}
assert.ok(html.includes('native-shop.js')&&html.includes('native-shop.css')&&html.includes('data-native-apple-sandbox'));
assert.ok(!html.includes('pagead2.googlesyndication.com')&&html.includes('function getAdMob(){ return null; }'));
assert.ok(core.includes("const SHOW_GOLD_PURCHASES=true;")&&core.includes("APP_VERSION='3.4.2'"));
assert.ok(bundle.includes('majabeed-sandbox.samisalimhdmaol.workers.dev')&&bundle.includes('SANDBOX')&&bundle.includes('purchaseStoreProduct'));
assert.equal(JSON.parse(read('package.json')).version,'3.4.2');
assert.equal(JSON.parse(read('capacitor.config.json')).appId,'com.mjabid.play');
assert.ok(read('ios/App/Podfile').includes("pod 'RevenuecatPurchasesCapacitor'"));
assert.equal((read('ios/App/App.xcodeproj/project.pbxproj').match(/MARKETING_VERSION = 3\.4\.2;/g)||[]).length,2);
assert.ok(read('codemagic.yaml').includes('app_store_connect: "MJABID IPHONE"')&&read('codemagic.yaml').includes('submit_to_app_store: false'));
assert.ok(read('codemagic.yaml').includes('"testFlightInternalTestingOnly": true')&&read('codemagic.yaml').includes('submit_to_testflight: false'));
console.log('PASS: iOS 3.4.2 sandbox, eight Apple products, synced assets and TestFlight-only workflow');
assert.doesNotMatch(html+source,/هدية أول شحنة|ضعف ذهب الباقة|تضاعف ذهب الباقة/);
assert.match(read("www/ui-vip.js"),/نهاية الفترة التجريبية/);
assert.ok(source.includes("planChangePending")&&source.includes("aria-current"));
