مجابيد للآيفون 3.4.5

يعمل البناء نفسه في TestFlight وApp Store على خادم مجابيد الرئيسي وحساباته. يتعرّف التطبيق على بيئة الشراء من StoreKit. لا تُنقل ملفات اللاعبين أو أرصدة خادم الاختبار السابق. لا تستبدل ملفات الآيفون بنسخة أندرويد ولا تشغّل scripts/select-environment.cjs القديم.

البناء من الفرع main
• استخدم جذر المستودع وبيئة Node 22 ومسار Majabeed 3.4.5 - App Store Distribution في Codemagic.
• شغّل البناء يدويًا بعد التأكد أن رقم 118 + BUILD_NUMBER أعلى من آخر بناء مرفوع للحزمة com.mjabid.play.
• ينفذ المسار اختبارات المتجر ومزامنة Capacitor ثم يوقّع الملف ويرفعه إلى App Store Connect. يبقى اختيار المختبرين وتقديم المراجعة والإطلاق مراحل يدوية منفصلة.

للتحقق المحلي على Mac
npm ci --no-audit --no-fund
npm test
node --test scripts/period.test.cjs
npm run test:purchases
node scripts/test-store-ui.cjs
npx cap sync ios
node scripts/check-live-store.cjs

راجع BUILD_SANDBOX_AR.txt قبل تجربة الشراء. عند اجتياز فحوص الجهاز، اختر رقم البناء المختبَر نفسه للتقديم بعد اعتماد سامي.
