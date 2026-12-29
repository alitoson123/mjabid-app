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
for(const p of ['index.html','game-core.js','ui-results-store.js','native-shop.js','native-shop.css','ui-vip.js','ui-vip.css','plus-period.js','mobile-344.js','ui-ranked.js','ui-cup.js','layali/create.js']){
 assert.ok(read('www/'+p)===read('ios/App/App/public/'+p),'Capacitor did not sync '+p);
}
const live='waggif-baloot.samisalimhdmaol.workers.dev';
for(const js of [core,source,bundle])assert.ok(js.includes(live)&&js.includes('jops-e508d')&&!js.includes('majabeed-sandbox'),'Unexpected backend');
assert.ok(core.includes("GAME_SRV='"+live+"'")&&core.includes("APP_VERSION='3.4.4'"));
const plist=read('ios/App/App/GoogleService-Info.plist'),pbx=read('ios/App/App.xcodeproj/project.pbxproj');
assert.ok(plist.includes('<string>jops-e508d</string>')&&plist.includes('<string>com.mjabid.play</string>'));
assert.ok(pbx.includes('MARKETING_VERSION = 3.4.4;')&&pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = com.mjabid.play;'));
assert.ok(!/TestFlight|majabeed-sandbox|apple-sandbox|نسخة تجريبية/.test(html));
assert.ok(html.includes('plus-period.js')&&html.indexOf('plus-period.js')<html.indexOf('native-shop.js')&&html.indexOf('native-shop.js')<html.indexOf('ui-vip.js'));
assert.ok(bundle.includes('/ios-store/v1')&&bundle.includes('PRODUCTION')&&read('www/ui-vip.js').includes('/ios-store/v1/vip-status'));
assert.equal((html.match(/data-loading-version>3\.4\.4/g)||[]).length,2);
console.log('3.4.4 • production game + Firebase • gated iOS store • 8 products • synced assets verified');
