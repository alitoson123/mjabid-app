// Both distributions use the main game. StoreKit determines the billing path.
// The server still verifies environment, customer, order and product independently.
(function (root) {
  'use strict';
  const local = location.protocol === 'capacitor:' && location.hostname === 'localhost' && !location.port;
  const store = !local ? 'UNAVAILABLE'
    : root.__mjStoreKit === 'SANDBOX' ? 'FLIGHT'
    : root.__mjStoreKit === 'PRODUCTION' ? 'PRODUCTION' : 'UNAVAILABLE';
  const host = 'waggif-baloot.samisalimhdmaol.workers.dev';
  Object.defineProperties(root, {
    MajabeedStoreEnvironment: {value:store, writable:false, configurable:false},
    MajabeedGameEnvironment: {value:Object.freeze({sandbox:false, host}), writable:false, configurable:false}
  });
})(window);
