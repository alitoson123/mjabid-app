/* Keep the game's live chat subscriptions, ranking queries and profile clicks intact. */
(() => {
  'use strict';
  if (!document.body.classList.contains('mj-layali')) return;
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (value) node.textContent = value;
    return node;
  };
  function header(back, title) {
    const bar = back.parentElement;
    bar.classList.add('lySocialHead');
    title.classList.add('lySocialTitle');
    const home = el('button', 'lySocialHome');
    home.type = 'button';
    home.setAttribute('aria-label', 'الرئيسية');
    home.innerHTML = '<svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d="M11 2.4a1.5 1.5 0 0 1 2 0L23 12l-2 2-1.5-1.4V21H14v-6h-4v6H4.5v-8.4L3 14l-2-2z"/></svg>';
    home.addEventListener('click', () => {
      if(back.id==='chBack'&&chat.dataset.chatMode==='dm')back.click();
      back.click();
    });
    bar.append(home);
  }
  function caption(after, title, hint) {
    const cap = el('div', 'lySocialCap');
    cap.append(el('b', '', title), el('span', '', hint));
    after.after(cap);
    return cap;
  }

  const chat = document.getElementById('chat');
  const tabs = document.getElementById('chTabs');
  const peer = document.getElementById('chTitle');
  const title = el('span', 't', 'الدردشة');
  peer.before(title);
  header(document.getElementById('chBack'), title);
  const cap = caption(tabs, 'مجلس مجابيد', 'الدردشة العامة');
  cap.prepend(peer);
  function updateChat() {
    const mode = chat.dataset.chatMode;
    cap.children[1].textContent = mode === 'friends' ? 'محادثاتي' : 'مجلس مجابيد';
    cap.lastElementChild.textContent = mode === 'dm' ? 'محادثة خاصة' : mode === 'friends' ? 'الرسائل الخاصة' : 'الدردشة العامة';
    // A DM may also have opened directly from the friends screen.
    if (mode === 'dm') {
      for (const tab of tabs.querySelectorAll('.chTab')) {
        const on = tab.dataset.ct === 'friends';
        tab.classList.toggle('on', on);
        tab.setAttribute('aria-pressed', String(on));
      }
    }
  }
  new MutationObserver(updateChat).observe(chat, {attributes:true, attributeFilter:['data-chat-mode']});
  updateChat();
  // Switching out of a DM still goes through the original setChatTab handlers.
  tabs.addEventListener('click', event => {
    if (chat.dataset.chatMode === 'dm' && event.target.closest('.chTab')) {
      peer.textContent = 'الدردشة';
      tabs.style.display = 'flex';
    }
  }, true);

  // The WebView can resize its layout for the IME, or shrink and pan only its
  // visual viewport. Fit this conversation to the smaller area exactly once.
  {
    const input = document.getElementById('chMsg');
    const send = document.getElementById('chSend');
    const wrap = document.getElementById('chWrap');
    const feed = document.getElementById('chList');
    const head = document.getElementById('chHead');
    const viewport = window.visualViewport;
    // Size restored drafts as well as typed text, without moving readers of older messages.
    function sizeInput() {
      if (!input.clientWidth) return;
      const tail = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 8;
      input.style.height = 'auto';
      input.style.height = (input.scrollHeight + 2) + 'px';
      if (tail) feed.scrollTop = feed.scrollHeight;
    }
    input.addEventListener('input', sizeInput);
    let inputWidth = 0;
    new ResizeObserver(() => {
      if (input.clientWidth !== inputWidth) {
        inputWidth = input.clientWidth;
        sizeInput();
      }
    }).observe(input);
    let start = null;
    const rememberTail = () => {
      start.atEnd = feed.scrollHeight - feed.clientHeight - feed.scrollTop <= 8;
    };
    function stopKeyboard() {
      if (!start) return;
      window.removeEventListener('resize', fitKeyboard);
      viewport?.removeEventListener('resize', fitKeyboard);
      viewport?.removeEventListener('scroll', fitKeyboard);
      feed.removeEventListener('scroll', rememberTail);
      wrap.removeAttribute('data-chat-keyboard');
      for (const name of ['head', 'gap', 'font', 'button', 'rows', 'logo', 'top', 'height']) {
        wrap.style.removeProperty('--chat-' + name);
      }
      start = null;
    }
    function fitKeyboard() {
      if (!start) return;
      if (chat.classList.contains('hidden') || start.mode !== chat.dataset.chatMode) return stopKeyboard();
      const top = Math.max(0, Math.round(viewport?.offsetTop || 0));
      const height = Math.min(chat.clientHeight - top, Math.floor(viewport?.height || innerHeight));
      if (height <= 0) return;
      if (Math.abs(innerWidth - start.width) > 48) {
        // An orientation change can also occur while the IME is still up.
        start.width = innerWidth;
        start.height = Math.max(chat.clientHeight, screen.height - start.insets);
      }
      if (height === start.lastHeight && top === start.top) return;
      start.lastHeight = height;
      start.top = top;
      const wasOpen = wrap.hasAttribute('data-chat-keyboard');
      if (start.height - height > (wasOpen ? 40 : 72)) {
        const room = height - start.safeTop - (start.mode === 'dm' ? 44 : 0);
        // Keep the original title and tab geometry unless the feed would
        // otherwise have less than one message left on a short screen.
        const size = room < 316 ? 'inline' : room < start.header + 146 ? 'compact' : 'open';
        wrap.style.setProperty('--chat-top', top + 'px');
        wrap.style.setProperty('--chat-height', height + 'px');
        if (wrap.dataset.chatKeyboard !== size) wrap.setAttribute('data-chat-keyboard', size);
      } else {
        wrap.removeAttribute('data-chat-keyboard');
      }
      if (start.atEnd) feed.scrollTop = feed.scrollHeight;
      if (!wrap.hasAttribute('data-chat-keyboard') && document.activeElement !== input) stopKeyboard();
    }
    input.addEventListener('focus', () => {
      if (start || chat.classList.contains('hidden')) return;
      const safeTop = Math.max(0, parseFloat(getComputedStyle(head).paddingTop) - 8);
      start = {
        mode: chat.dataset.chatMode, height: chat.clientHeight, width: innerWidth,
        insets: Math.max(0, screen.height - chat.clientHeight),
        safeTop, header: tabs.getBoundingClientRect().bottom - chat.getBoundingClientRect().top - safeTop
      };
      rememberTail();
      const sizes = {
        head:getComputedStyle(head).height, gap:getComputedStyle(tabs).marginTop,
        font:getComputedStyle(title).fontSize, logo:getComputedStyle(title, '::before').display,
        button:getComputedStyle(document.getElementById('chBack')).top, rows:getComputedStyle(feed).rowGap
      };
      for (const [key,value] of Object.entries(sizes)) wrap.style.setProperty('--chat-' + key, value);
      feed.addEventListener('scroll', rememberTail, {passive:true});
      window.addEventListener('resize', fitKeyboard);
      viewport?.addEventListener('resize', fitKeyboard);
      viewport?.addEventListener('scroll', fitKeyboard);
      fitKeyboard();
    });
    input.addEventListener('blur', () => {
      if (!wrap.hasAttribute('data-chat-keyboard')) stopKeyboard();
    });
    // Keep the focused input and the button still from touch-down to click.
    send.addEventListener('mousedown', event => {
      if (event.button === 0 && document.activeElement === input) event.preventDefault();
    });
    new MutationObserver(() => {
      if (start && (chat.classList.contains('hidden') || chat.dataset.chatMode !== start.mode)) stopKeyboard();
    }).observe(chat, {attributes:true, attributeFilter:['class', 'data-chat-mode']});
  }

  const back = document.getElementById('lboardBack');
  header(back, back.nextElementSibling);
  const board = document.getElementById('lboard');
  const pointsHelp = el('button', 'lyPointsHelp');
  pointsHelp.id = 'lyBoardPointsHelp';
  pointsHelp.type = 'button';
  pointsHelp.setAttribute('aria-label', 'كيف تكسب النقاط التنافسية؟');
  pointsHelp.setAttribute('aria-haspopup', 'dialog');
  pointsHelp.innerHTML = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M9.9 4a2.1 2.1 0 0 1 4.2 0l-.7 9a1.4 1.4 0 0 1-2.8 0Z"/><circle cx="12" cy="19" r="2.1"/></svg>';
  back.parentElement.append(pointsHelp);
  pointsHelp.addEventListener('click', () => {
    if (board.classList.contains('hidden') || document.querySelector('dialog.ly-guide[open]')) return;
    if (typeof SFX !== 'undefined') SFX.tick();
    const guide = el('dialog', 'ly-guide lyPointsGuide');
    guide.dir = 'rtl';
    guide.setAttribute('aria-labelledby', 'lyPointsTitle');
    const title = el('h2', '', 'كيف تكسب النقاط التنافسية؟');
    title.id = 'lyPointsTitle';
    guide.append(title);
    function row(name, text) {
      const line = el('p', '');
      line.append(el('strong', '', name), document.createTextNode(text));
      guide.append(line);
    }
    row('العب مجابيد', 'النقاط حسب رتبتك. في رتبة «جديد» تكسب 50 نقطة بالفوز وتخسر 30 بالخسارة.');
    row('كأس مجابيد', 'أكمل المراحل لتكسب 100 ثم 150 ثم 250 نقطة. لكل مرحلة مكافأة واحدة يوميًا.');
    row('وجه لوجه والجلسات الودية', 'لا تتغيّر نقاطك التنافسية فيهما.');
    row('نقاط الصدارة', 'هنا تشوف نقاط الأسبوع أو الشهر المحدد. مجموع نقاط رتبتك تلقاه في الرئيسية.');
    const done = el('button', '', 'تم');
    done.type = 'button';
    done.autofocus = true;
    guide.append(done);
    done.onclick = () => guide.close();
    guide.onclick = e => {
      if (e.target !== guide) return;
      const r = guide.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) guide.close();
    };
    const watcher = new MutationObserver(() => { if (board.classList.contains('hidden')) guide.close(); });
    guide.onclose = () => {
      watcher.disconnect();
      guide.remove();
      if (!board.classList.contains('hidden')) pointsHelp.focus({preventScroll:true});
    };
    document.body.append(guide);
    guide.showModal();
    watcher.observe(board, {attributes:true,attributeFilter:['class']});
  });
  const lbTabs = document.getElementById('lbTabs');
  for (const tab of lbTabs.querySelectorAll('.lbTab')) {
    tab.textContent = tab.dataset.lbp === 'week' ? 'الأسبوعية' : 'الشهرية';
  }
  const banner = document.getElementById('lbPrizeBanner');
  const info = el('details', 'lyPrizeInfo');
  const summary = el('summary', 'lySocialCap');
  summary.append(el('b', '', 'المتصدرون'), el('span', '', 'الجوائز'), el('span', '', 'النقاط التنافسية'));
  banner.before(info);
  info.append(summary, banner, document.getElementById('lbPrizeSummary'), document.getElementById('lbResetNote'));
  const podium = document.getElementById('lbPodium');
  const list = document.getElementById('lbList');
  const digits = value => value.replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660));
  // Reuse each original clickable row and its own live rank, prize and avatar.
  function presentRow(row, top) {
    if (row.classList.contains('lyLeader')) return;
    if (top) {
      const block = row.firstElementChild;
      if (!block || block.children.length < 6) return;
      const [, avatar, name, badge, score, prize] = block.children;
      const rank = block.lastElementChild;
      const identity = el('div', 'lyIdentity');
      identity.append(name, badge);
      row.classList.toggle('uiSelf', name.textContent.endsWith(' (أنت)'));
      row.replaceChildren(rank, avatar, identity, score);
      if (prize !== rank) row.append(prize);
    }
    const [rank, avatar, identity, score, prize] = row.children;
    if (!score) return;
    rank.className = 'lyPlace';
    rank.textContent = digits(rank.textContent);
    rank.setAttribute('aria-label', 'المركز ' + rank.textContent);
    avatar.classList.add('lyPortrait');
    identity.classList.add('lyIdentity');
    const points = digits(score.textContent.replace(/🏅|نقطة/g, '').trim());
    score.classList.add('lyScore');
    score.textContent = points;
    score.setAttribute('aria-label', points + ' نقطة تنافسية');
    if (prize) prize.classList.add('lyPayout');
    row.classList.add('lyLeader');
    row.setAttribute('role', 'button');
    row.tabIndex = 0;
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); }
    });
  }
  function refreshBoard() {
    // The original podium is drawn 2, 1, 3. Keep DOM and keyboard order numerical.
    if (podium.querySelector(':scope > :not(.lyLeader)')) {
      const rows = [...podium.children];
      rows.forEach(row => presentRow(row, true));
      if (rows.every(row => row.classList.contains('lyLeader'))) {
        rows.sort((a, b) => Number(a.firstElementChild.textContent) - Number(b.firstElementChild.textContent));
        podium.replaceChildren(...rows);
      }
    }
    list.querySelectorAll(':scope > .uiRankRow:not(.lyLeader)').forEach(row => presentRow(row, false));
  }
  const observer = new MutationObserver(refreshBoard);
  observer.observe(podium, {childList:true});
  observer.observe(list, {childList:true});
  refreshBoard();
})();
