/* Local filtering of the loaded friends and requests. Pagination stays with the account listener. */
(() => {
  'use strict';
  const screen = document.getElementById('friends');
  const body = document.getElementById('frBody');
  const search = document.getElementById('frSearch');
  const tabs = Array.from(screen.querySelectorAll('[data-friend-tab]'));
  const empty = document.getElementById('frEmpty');
  let selected = 'all';
  let owner;
  let clock;
  function friendlyRoom() {
    return window.MajabeedFriendlyLobby?.inviteRoom();
  }

  function normalize(text) {
    return String(text || '').trim().toLowerCase().normalize('NFKC')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/^@/, '');
  }
  function elapsed(at) {
    const minutes = Math.max(0, Math.floor((Date.now() - at) / 60000));
    if (!minutes) return 'آخر نشاط قبل لحظات';
    const [amount, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 1440 ? [Math.floor(minutes / 60), 'hour'] : [Math.floor(minutes / 1440), 'day'];
    return 'آخر نشاط ' + new Intl.RelativeTimeFormat('ar', {numeric:'always'}).format(-amount, unit);
  }
  function paintUnread(index) {
   if (screen.classList.contains('hidden')) return;
   for (const row of body.querySelectorAll('.frCard')) {
    const uid = row.querySelector('[data-friend-profile]')?.dataset.friendProfile;
    const unread = !!(uid && index?.owner && index.owner === FB.user?.uid && uiUnread(index, uid));
    row.classList.toggle('frUnread', unread);
    const identity = row.querySelector('[data-friend-profile]');
    if (identity) {
      const name = identity.querySelector('.fNm')?.textContent || 'اللاعب';
      identity.setAttribute('aria-label', 'فتح ملف ' + name + (unread ? '، رسالة جديدة' : ''));
    }
    for (const button of row.querySelectorAll('[data-dm]')) {
     button.setAttribute('aria-label', 'مراسلة ' + button.dataset.nm + (unread ? '، رسالة جديدة' : ''));
    }
   }
  }
  function refresh() {
    clearTimeout(clock);
    if (owner !== FB.user?.uid) {
      owner = FB.user?.uid;
      search.value = '';
      selected = 'all';
    }
    const query = normalize(search.value);
    const requests = selected === 'requests';
    let shown = 0;
    for (const row of body.querySelectorAll('.frRow')) {
      const badge = row.querySelector('.mjFriendActivity');
      const at = Number(badge?.dataset.activityAt);
      const recent = at > 0 && Date.now() - at < window.MajabeedFriendPresence.STALE_MS;
      const online = recent && !['unknown','idle'].includes(badge.dataset.activity);
      if (badge && !at && badge.dataset.activity === 'idle') {
        badge.dataset.activity = 'unknown';
        badge.lastChild.textContent = 'الحالة غير متاحة';
      }
      if (badge && !online && at > 0 && badge.dataset.activity !== 'unknown') {
        badge.dataset.activity = 'idle';
        badge.lastChild.textContent = elapsed(at);
      }
      const watch = row.querySelector('[data-watch]');
      const room = friendlyRoom();
      const invite = row.querySelector('[data-quick-invite]');
      const canInvite = !!room && online && ['home', 'online'].includes(badge.dataset.activity);
      if (invite) {
        invite.hidden = !canInvite;
        invite.dataset.room = room || '';
        invite.dataset.visit = String(ONL.generation);
      }
      const direct = row.querySelector('.frPrimary [data-dm]');
      if (direct) direct.hidden = canInvite;
      const otherInvite = row.querySelector('details [data-inv]');
      if (otherInvite) otherInvite.hidden = !!ONL.active;
      const extra = row.querySelector('details [data-dm]');
      if (extra) extra.hidden = !canInvite;
      if (watch) {
        const showWatch = !ONL.active && online && ['playing','table'].includes(badge.dataset.activity);
        watch.hidden = !showWatch;
        if (direct) direct.hidden = canInvite || showWatch;
        if (extra) extra.hidden = !(canInvite || showWatch);
      }
      row.hidden = row.classList.contains('req') !== requests || (selected === 'online' && !online) || !normalize(row.dataset.friendSearch).includes(query);
      if (!row.hidden) shown++;
    }
    for (const button of body.querySelectorAll('[data-cost-more]')) button.hidden = (button.dataset.costMore === 'requests') !== requests;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.friendTab === selected)));
    document.getElementById('frRequestCount').textContent = FB_FREQS.length ? ' '+FB_FREQS.length.toLocaleString('en-US') : '';
    paintUnread(UI_COST.chatIndex);
    empty.hidden = shown > 0;
    empty.textContent = shown ? '' : query ? 'لا توجد نتائج مطابقة في القائمة المحمّلة' : requests ? 'لا توجد طلبات صداقة' : selected === 'online' ? 'لا يوجد أصدقاء بحالة اتصال مؤكدة' : 'أضف صديقك باسم المستخدم لتجده هنا';
    if (!screen.classList.contains('hidden') && body.querySelector('[data-activity-at]')) clock = setTimeout(refresh, 30000);
  }
  tabs.forEach(button => button.onclick = () => { selected = button.dataset.friendTab; refresh(); body.scrollTop = 0; });
  search.addEventListener('input', () => { refresh(); body.scrollTop = 0; });
  body.addEventListener('click', async event => {
    const button = event.target.closest('[data-quick-invite]');
    if (!button || button.disabled || button.hidden) return;
    const uid = button.dataset.quickInvite, room = friendlyRoom();
    if (!room || room !== button.dataset.room || String(ONL.generation) !== button.dataset.visit || !FR.list().some(f => f.uid === uid)) return;
    button.disabled = true;
    try {
      if (!await WBMsg.sendInvite(uid, room, 'invite')) throw Error();
      button.textContent = 'أُرسلت ✓';
    } catch {
      button.disabled = false;
      button.textContent = 'إعادة الدعوة';
    }
  });
  body.addEventListener('toggle', event => {
    if (!event.target.open) return;
    for (const menu of body.querySelectorAll('details[open]')) if (menu !== event.target) menu.open = false;
  }, true);
  body.addEventListener('click', event => { const menu = event.target.closest('details'); if (menu && event.target.closest('button')) menu.open = false; });
  screen.addEventListener('keydown', event => { if (event.key === 'Escape') for (const menu of body.querySelectorAll('details[open]')) {menu.open=false;menu.querySelector('summary').focus();} });
  window.MajabeedQuickFriends = {refresh, paintUnread};
})();
