// Decorative transitions follow section visibility. Navigation, focus and input remain owned by each section.
(() => {
  'use strict';
  const frame = document.getElementById('frame');
  const welcome = document.getElementById('welcome');
  const online = document.getElementById('onl');
  const lobby = document.getElementById('onlWait');
  const loader = document.getElementById('pageLoader');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const destinations = new Set([
    'home', 'login', 'signup', 'gcomplete', 'chat', 'friends', 'addfr', 'profile', 'shop', 'lboard',
    'setup', 'tiers', 'match', 'rewardScr', 'dailyScr', 'avPicker', 'mjRanked', 'majabeedCup',
    'sessionsModal', 'duelFormat', 'uiFriendlyEntry', 'onlWait', 'vipDialog', 'uiMoreMenu', 'ranksModal',
    'rules', 'helpModal', 'inboxModal'
  ]);
  const visibility = new WeakMap();
  let curtain = null;
  let destination = null;

  function stop() {
    curtain?.remove();
    curtain = null;
    destination = null;
  }

  function reveal(section) {
    stop();
    if (document.hidden || reducedMotion.matches) return;
    // A modal <dialog> is in the browser's top layer, above all ordinary elements.
    const host = section.tagName === 'DIALOG' ? section : document.body;
    const layer = document.createElement('div');
    layer.id = 'mjSectionCurtain';
    layer.dataset.destination = section.id;
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<i class="mjCurtainTop"></i><i class="mjCurtainBottom"></i>';
    layer.addEventListener('animationend', event => {
      if (event.animationName === 'mjSectionFall' && curtain === layer) stop();
    });
    layer.addEventListener('animationcancel', () => { if (curtain === layer) stop(); });
    curtain = layer;
    destination = section;
    host.appendChild(layer);
  }

  function isOpen(section) {
    if (section === lobby && (!lobby.classList.contains('uiLobbyCompact') ||
        online.classList.contains('hidden') || !loader.classList.contains('hidden'))) return false;
    return section.isConnected && !section.hidden && !section.classList.contains('hidden') &&
      (section.tagName !== 'DIALOG' || section.open);
  }

  function watch(section) {
    if (!destinations.has(section.id) || visibility.has(section)) return;
    visibility.set(section, false);
    observer.observe(section, {attributes: true, attributeFilter: ['class', 'hidden', 'open']});
  }

  // Observe route roots and new portals only. Messages, player counts and table paints are not observed.
  const observer = new MutationObserver(records => {
    const changed = new Set();
    for (const record of records) {
      if (record.type === 'attributes') {
        changed.add(record.target === online || record.target === loader ? lobby : record.target);
      } else {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || !destinations.has(node.id)) continue;
          watch(node);
          changed.add(node);
        }
        for (const node of record.removedNodes) {
          if (visibility.has(node)) changed.add(node);
        }
      }
    }
    if (destination && !isOpen(destination)) stop();
    let next = null;
    for (const section of changed) {
      const open = isOpen(section);
      if (section === welcome) {
        if (!open) welcome.removeAttribute('data-mj-launch');
      } else {
        if (open && !visibility.get(section)) next = section;
        visibility.set(section, open);
      }
    }
    if (next) reveal(next);
  });

  for (const host of [frame, document.body]) {
    for (const child of host.children) {
      watch(child);
      if (visibility.has(child)) visibility.set(child, isOpen(child));
    }
    observer.observe(host, {childList: true});
  }
  observer.observe(welcome, {attributes: true, attributeFilter: ['class']});
  // The live table shares #onl with the lobby. Only reveal a confirmed, visible friendly waiting room.
  watch(lobby);
  for (const ancestor of [online, loader]) observer.observe(ancestor, {attributes: true, attributeFilter: ['class']});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  const preferenceChanged = () => { if (reducedMotion.matches) stop(); };
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', preferenceChanged);
  else reducedMotion.addListener(preferenceChanged);
})();
