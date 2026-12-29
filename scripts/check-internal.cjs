'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(base,name),'utf8').replace(/\r\n/g,'\n');
const app=JSON.parse(read('capacitor.config.json'));
const ios='ios/App/App/',project=read('ios/App/App.xcodeproj/project.pbxproj');
const yaml=read('codemagic.yaml'),script=read('www/native-shop.js');
assert.equal(app.appId,'com.mjabid.play');
assert.equal(app.server.hostname,'majabeed-review-344.localhost');
assert.equal(app.server.url,undefined);
assert.equal(JSON.parse(read('package.json')).version,'3.4.4');
assert.equal((project.match(/MARKETING_VERSION = 3\.4\.4;/g)||[]).length,2);
assert.ok(project.includes('PRODUCT_BUNDLE_IDENTIFIER = com.mjabid.play;'));
assert.ok(read(ios+'GoogleService-Info.plist').includes('<string>majabeed-sandbox</string>'));
assert.ok(read('ios/App/Podfile').includes("pod 'RevenuecatPurchasesCapacitor'"));
assert.ok(read('www/game-core.js').includes("APP_VERSION='3.4.4'"));
for(const p of ['game-core.js','index.html','ui-results-store.js','native-shop.js','native-shop.css','ui-vip.js','ui-vip.css','plus-period.js','ui-ranked.js','ui-cup.js','layali/create.js']){
 const js=read('www/'+p);
 assert.ok(js===read(ios+'public/'+p),'Capacitor needs a resync '+p);
 assert.ok(!/jops-e508d|waggif-baloot\.|\/ios-store\/v1/.test(js),'Live route in '+p);
}
const skus=[...[1500,3300,7500,21000,45000].map(n=>'mjabid.gold.'+n),...['monthly','quarterly','yearly'].map(p=>'com.mjabid.play.plus.'+p)];
for(const file of ['native/shop-entry.js','www/native-shop.js']){
 const code=read(file);
 for(const sku of skus)assert.ok(code.includes(sku),'Missing '+sku);
 assert.ok(!/mjabid\.vip\.|mjabid\.gold\.(?:500|1100|3000|6500|14000)\b|RC_WEBHOOK_AUTH|REVENUECAT_SECRET_KEY|\/paymob\//.test(code),'Unexpected billing metadata');
}
for(const mark of ['majabeed-sandbox.samisalimhdmaol.workers.dev','/native/purchase-status','/native/readiness','/commerce','SANDBOX','/vip-status','purchaseStoreProduct','restorePurchases'])assert.ok(script.includes(mark),'Missing '+mark);
for(const field of ['app_store_connect: "MJABID IPHONE"','bundle_identifier: com.mjabid.play','pattern: testflight/ios-store-sandbox-344','"testFlightInternalTestingOnly": true','submit_to_testflight: false','submit_to_app_store: false','node scripts/check-apple-sandbox.cjs . --verify'])assert.ok(yaml.includes(field),'Missing '+field);
assert.ok(!/pattern: main|submit_to_(app_store|testflight): true/.test(yaml));
console.log('PASS isolated internal iOS 3.4.4 config, 8 StoreKit identifiers, synced files and internal-only export settings.');
