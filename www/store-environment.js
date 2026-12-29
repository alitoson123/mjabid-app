// A native StoreKit result and the isolated WebView origin must agree.
// The server still verifies environment, customer, order and product independently.
(function (root) {
  'use strict';
  const local = location.protocol === 'capacitor:';
  const sandbox = local && location.hostname === 'majabeed-review-344.localhost';
  const expected = sandbox ? 'SANDBOX' : 'PRODUCTION';
  const allowed = local && (sandbox || location.hostname === 'localhost');
  const store = allowed && root.__mjStoreKit === expected ? expected : 'UNAVAILABLE';
  const host = sandbox ? 'majabeed-sandbox.samisalimhdmaol.workers.dev' : 'waggif-baloot.samisalimhdmaol.workers.dev';
  Object.defineProperties(root, {
    MajabeedStoreEnvironment: {value:store, writable:false, configurable:false},
    MajabeedGameEnvironment: {value:Object.freeze({sandbox, host}), writable:false, configurable:false}
  });
})(window);
