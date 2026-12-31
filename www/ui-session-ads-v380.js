/* Native ad cache and presentation safety. Capacitor AdMob 6.2 event names.
 * Loading has no request ID or cancellation API. A UI timeout cancels the
 * presentation intent, never the native load or a dispatched native display.
 */
(function (root) {
  'use strict';
  let presentation = null, androidHost;
  async function hostState() {
    const cap = root.Capacitor;
    if (cap?.getPlatform?.() !== 'android' || cap.isPluginAvailable?.('MajabeedAdHost') !== true) return null;
    try {
      androidHost ||= cap.Plugins?.MajabeedAdHost || cap.registerPlugin?.('MajabeedAdHost');
      if (!androidHost) return null;
      return await bounded(() => androidHost.snapshot(), 900);
    } catch (_) { return null; }
  }
  const controllers = new Map(), subscribers = new Set(), diagnosticLog = [];
  let ensureReady = () => true, canPreload = () => false;
  const CACHE_MS = 55 * 60 * 1000, RETRIES = [5000, 15000, 30000, 60000];
  const remove = handle => { try { Promise.resolve(handle?.remove()).catch(() => {}); } catch (_) {} };
  const notify = () => { for (const fn of [...subscribers]) { try { fn(); } catch (_) {} } };
  const safe = fn => { try { return fn() === true; } catch (_) { return false; } };
  function note(kind, event, start, error) {
    // Never record native messages, ad IDs, user IDs, URLs or response data.
    const raw = error?.code, code = typeof raw === 'number' && Number.isFinite(raw) ? raw :
      (typeof raw === 'string' && /^[A-Z0-9_-]{1,40}$/i.test(raw) ? raw : null);
    diagnosticLog.push({kind, event, durationMs:Math.max(0, Date.now() - start), code});
    if (diagnosticLog.length > 40) diagnosticLog.shift();
  }
  function nativePlatform() {
    const cap = root.Capacitor;
    return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  }
  function bounded(work, ms) {
    let timer;
    return Promise.race([Promise.resolve().then(work), new Promise((_, reject) => {
      timer = setTimeout(() => reject({code:'WAIT_TIMEOUT'}), ms);
    })]).finally(() => clearTimeout(timer));
  }
  root.MajabeedAdSafety = {
    beforeEntry() { for (const c of controllers.values()) c.cancelPending(); return presentation === null; },
    get presenting() { return presentation !== null; }
  };
  root.MajabeedAds = {
    configure(options = {}) {
      if (typeof options.ensureReady === 'function') ensureReady = options.ensureReady;
      if (typeof options.canPreload === 'function') canPreload = options.canPreload;
    },
    preload() {
      if (!safe(canPreload) || root.document?.hidden || presentation) return Promise.resolve([]);
      return Promise.all([...controllers.values()].map(c => c.preload()));
    },
    cancelPending() { for (const c of controllers.values()) c.cancelPending(); },
    getState(kind = 'rewarded') { return controllers.get(kind)?.getState() || {status:'idle', ready:false, loading:false, retryInMs:0}; },
    subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
    diagnostics() { return diagnosticLog.map(row => ({...row})); },
    // Preserve the existing SDK + iOS ATT policy. UMP adoption needs a separate
    // verified AdMob messaging setup and is not introduced by this cache fix.
    // A timed-out readiness wait never starts a second native initialization.
    createReadiness({getPlugin, isIOS = false, canRequestTracking = () => false}) {
      let initialized = false, tracking = !isIOS, pending = null, retryAt = 0;
      async function ready() {
        if (initialized && tracking) return true;
        if (!pending && Date.now() < retryAt) return false;
        if (!pending) {
          const started = Date.now();
          pending = Promise.resolve().then(async () => {
            const plugin = getPlugin(); if (!plugin || !nativePlatform()) return false;
            if (!initialized) { await plugin.initialize(); initialized = true; }
            if (!tracking) {
              if (!safe(canRequestTracking) || root.document?.hidden || presentation) return false;
              // Denied/restricted ATT is still a completed choice.
              // The original integration also permitted ads on ATT API failure;
              // iOS still enforces its tracking authorization independently.
              try { await plugin.requestTrackingAuthorization(); }
              catch (error) { note('setup', 'tracking-unavailable', started, error); }
              tracking = true;
            }
            note('setup', 'ready', started); return true;
          }).catch(error => { note('setup', 'failed', started, error); return false; })
            .then(result => { if (!result) retryAt = Date.now() + 15000; return result; })
            .finally(() => { pending = null; notify(); });
        }
        const waitStarted = Date.now(), work = pending;
        try { return await bounded(() => work, 20000); }
        catch (error) { note('setup', 'wait-timeout', waitStarted, error); return false; }
      }
      return ready;
    }
  };

  function createController({kind, getPlugin, adId, isExempt, isNative = () => true, loadTimeoutMs = 20000}) {
    const rewarded = kind === 'rewarded';
    const events = rewarded ? {reward:'onRewardedVideoAdReward', dismissed:'onRewardedVideoAdDismissed',
      failedLoad:'onRewardedVideoAdFailedToLoad', failedShow:'onRewardedVideoAdFailedToShow', showed:'onRewardedVideoAdShowed'} :
      {dismissed:'interstitialAdDismissed', failedLoad:'interstitialAdFailedToLoad', failedShow:'interstitialAdFailedToShow', showed:'interstitialAdShowed'};
    let flight = null, loading = null, readyAt = null, failures = 0, retryAt = 0, warmTimer = null;
    function fresh() { if (readyAt !== null && Date.now() - readyAt >= CACHE_MS) readyAt = null; return readyAt !== null; }
    function getState() {
      const ready = fresh();
      return {status:flight?.presenting ? 'presenting' : ready ? 'ready' : loading ? 'loading' :
        Date.now() < retryAt ? 'backoff' : 'idle', ready, loading:!!loading, waiting:!!flight && !flight.presenting,
        retryInMs:Math.max(0, retryAt - Date.now())};
    }
    function scheduleWarm(ms) {
      clearTimeout(warmTimer);
      warmTimer = setTimeout(() => {
        warmTimer = null;
        if (!root.document?.hidden && !presentation && safe(canPreload)) preload();
      }, ms);
    }
    function preload() {
      if (fresh()) return Promise.resolve(true);
      if (loading) return loading.promise;
      if (presentation || !safe(isNative) || Date.now() < retryAt) return Promise.resolve(false);
      const plugin = getPlugin(); if (!plugin) return Promise.resolve(false);
      const record = {started:Date.now(), failed:false, error:null, promise:null}; loading = record;
      record.promise = Promise.resolve().then(async () => {
        if (!await ensureReady()) return false;
        // Preloading has no presentation intent. Only show() may display.
        let handle, fail;
        // An SDK load failure is terminal even when the bridge loses the
        // separate prepare() reply. A timer alone still cannot start a retry.
        const failedLoad = new Promise(resolve => { fail = resolve; });
        try {
          handle = await plugin.addListener(events.failedLoad, error => {
            if (loading !== record || record.failed) return;
            record.failed = true; record.error = error;
            fail();
            if (flight && !flight.presenting) flight.finish(false, 'load-failed');
          });
          if (record.failed) return false;
          const testAd = root.__mjStoreKit === 'SANDBOX';
          const prepare = plugin[rewarded ? 'prepareRewardVideoAd' : 'prepareInterstitial'](testAd ? {adId,isTesting:true} : {adId});
          await Promise.race([prepare, failedLoad]);
          if (record.failed) return false;
          readyAt = Date.now(); failures = 0; retryAt = 0;
          note(kind, 'loaded', record.started); scheduleWarm(CACHE_MS); return true;
        } catch (error) { record.error = record.error || error; return false; }
        finally { remove(handle); }
      }).catch(error => { record.error = error; return false; }).then(result => {
        if (!result) {
          readyAt = null; retryAt = Date.now() + RETRIES[Math.min(failures++, RETRIES.length - 1)];
          note(kind, 'load-failed', record.started, record.error); scheduleWarm(retryAt - Date.now());
        }
        return result;
      }).finally(() => { if (loading === record) loading = null; notify(); });
      notify(); return record.promise;
    }
    function cancelPending() { if (flight && !flight.presenting) flight.finish(false, 'cancelled'); }
    function show({isCurrent = () => !rewarded, purpose, onEarned} = {}) {
      const entry = purpose === 'entry';
      if (entry && !rewarded) return Promise.resolve(false);
      if (flight) return rewarded ? Promise.resolve(false) : flight.promise;
      if (presentation || !safe(isNative)) return Promise.resolve(false);
      const valid = () => !root.document?.hidden && safe(isCurrent);
      const plugin = getPlugin(); if (!plugin || !valid()) return Promise.resolve(false);
      const owner = {}, handles = []; let ended = false, earned = false, shown = false, timer, observer;
      let resolve; const promise = new Promise(r => { resolve = r; });
      const record = {promise, presenting:false, finish, started:Date.now()}; flight = record;
      let baseline = null, recovery = null, checking = false;
      function scheduleCheck() {
        if (ended || !record.presenting || baseline === null || root.document?.hidden || checking) return;
        clearTimeout(recovery); recovery = setTimeout(checkHost, 2500);
      }
      async function checkHost() {
        if (ended || presentation !== owner || root.document?.hidden || checking) return;
        checking = true;
        const state = await hostState();
        checking = false;
        if (ended || presentation !== owner || root.document?.hidden) return;
        // Only a completed, same-task native AdActivity plus focus can restore navigation.
        // A missing SDK dismissal cannot start a paid entry or replenish its allowance.
        if (state?.closed === baseline + 1 && state.active === false && state.focused === true) {
          finish(rewarded && earned && !entry, 'native-host-return');
        } else if (root.document?.hasFocus?.() !== false) {
          recovery = setTimeout(checkHost, 15000);
        }
      }
      function finish(result, reason = 'dismissed') {
        if (ended) return; ended = true; clearTimeout(timer); observer?.disconnect();
        clearTimeout(recovery);
        root.document?.removeEventListener('resume', scheduleCheck);
        root.document?.removeEventListener('visibilitychange', scheduleCheck);
        root.removeEventListener?.('focus', scheduleCheck);
        root.document?.removeEventListener('visibilitychange', validate);
        root.document?.removeEventListener('pause', cancelPending);
        root.removeEventListener?.('pagehide', cancelPending);
        handles.splice(0).forEach(remove);
        if (presentation === owner) presentation = null;
        if (flight === record) flight = null;
        // The entry flow alone also requires normal dismissal after the grant.
        const success = entry ? earned && reason === 'dismissed' && result === true : result === true;
        note(kind, reason, record.started); notify(); resolve(success);
        if (record.presenting) scheduleWarm(1000);
      }
      function validate() { if (!record.presenting && !valid()) finish(false, 'cancelled'); }
      async function listen(event, callback) {
        const handle = await plugin.addListener(event, callback);
        if (ended) { remove(handle); return false; } handles.push(handle); return true;
      }
      timer = setTimeout(() => finish(false, 'wait-timeout'), loadTimeoutMs);
      root.document?.addEventListener('visibilitychange', validate);
      root.document?.addEventListener('pause', cancelPending);
      root.addEventListener?.('pagehide', cancelPending);
      if (root.MutationObserver && root.document?.body) {
        observer = new root.MutationObserver(validate);
        observer.observe(root.document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
      }
      notify();
      (async () => {
        if (isExempt && await bounded(isExempt, 2500)) { finish(false, 'exempt'); return; }
        if (ended || !valid() || presentation) { finish(false, 'cancelled'); return; }
        if (rewarded && !await listen(events.reward, reward => {
          if (ended || !record.presenting || presentation !== owner) return;
          // The native Android and iOS reward callbacks both send a numeric amount.
          // The amount proves a reward was earned. It does not set the number of entries.
          if (entry && !(Number.isFinite(reward?.amount) && reward.amount > 0)) return;
          if (!earned && purpose === 'gold' && Number.isFinite(reward?.amount) && reward.amount > 0) {
            try { onEarned?.(); } catch (_) {}
          }
          earned = true;
        })) return;
        if (!await listen(events.dismissed, () => { if (record.presenting) finish(rewarded ? earned : shown); })) return;
        if (!await listen(events.failedShow, error => {
          note(kind, 'show-failed', record.started, error); finish(rewarded && earned, 'show-failed');
        })) return;
        if (!await listen(events.showed, () => { if (record.presenting) shown = true; })) return;
        if (ended || !valid()) { finish(false, 'cancelled'); return; }
        if (!await preload()) { finish(false, 'unavailable'); return; }
        if (ended) return;
        const host = await hostState();
        if (host && host.active === false && Number.isSafeInteger(host.closed)) baseline = host.closed;
        // Final synchronous check is required even for an already-cached ad.
        if (!valid() || presentation || !fresh()) { finish(false, 'cancelled'); return; }
        presentation = owner; record.presenting = true; readyAt = null;
        clearTimeout(timer); clearTimeout(warmTimer); notify();
        if (baseline !== null) {
          root.document?.addEventListener('resume', scheduleCheck);
          root.document?.addEventListener('visibilitychange', scheduleCheck);
          root.addEventListener?.('focus', scheduleCheck);
          scheduleCheck();
        }
        // No watchdog may release this lock after native show dispatch.
        // Resolving rewarded show() is neither reward proof nor dismissal.
        if (rewarded && host?.rewardedDispatch === true) await androidHost.dispatchRewarded();
        else await plugin[rewarded ? 'showRewardVideoAd' : 'showInterstitial']();
        if (!ended && !rewarded) shown = true;
      })().catch(error => { note(kind, 'request-failed', record.started, error); finish(rewarded && earned, 'request-failed'); });
      return promise;
    }
    const controller = {show, preload, cancelPending, getState, get busy() { return !!flight; }, get presenting() { return !!flight?.presenting; }};
    controllers.set(kind, controller); return controller;
  }
  root.MajabeedRewarded = {create(options) { return createController({...options, kind:'rewarded'}); }};
  root.MajabeedInterstitial = {create(options) {
    const c = createController({isNative:nativePlatform, isExempt:() => false, ...options, kind:'interstitial'});
    return Object.assign(c.show, {preload:c.preload, cancelPending:c.cancelPending, getState:c.getState});
  }};
  for (const event of ['resume', 'visibilitychange']) root.document?.addEventListener(event, () => {
    if (!root.document?.hidden) root.MajabeedAds.preload();
  });
  root.MajabeedSessionAds = {
    create({button, open, showAd, canOpen = () => true, isNative = nativePlatform, storage = () => root.localStorage}) {
      const key = 'wb-active-sessions-next-v380';
      let busy = false, next = 'ad';
      try { if (storage().getItem(key) === 'skip') next = 'skip'; } catch (_) {}
      return async function openSessions() {
        if (busy || !canOpen()) return;
        busy = true;
        if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
        try {
          if (isNative()) {
            const due = next === 'ad'; next = due ? 'skip' : 'ad';
            try { storage().setItem(key, next); } catch (_) {}
            if (due) { try { await showAd(); } catch (_) {} }
          }
          if (canOpen()) open();
        } finally {
          busy = false;
          if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
        }
      };
    }
  };
})(window);
