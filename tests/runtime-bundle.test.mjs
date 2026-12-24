import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {webRoot, webSource, coreSource} from './helpers/source.mjs';

const policy = JSON.parse(fs.readFileSync(new URL('./fixtures/bundle-policy.json', import.meta.url), 'utf8'));
const local = value => value && !/^(?:[a-z]+:|\/\/|#)/i.test(value);
const target = value => path.resolve(webRoot, decodeURIComponent(value.split(/[?#]/)[0]));
const isInside = value => {const relative = path.relative(webRoot, value); return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);};

test('all removed archive/obsolete module paths stay out of the application bundle', () => {
  assert.equal(policy.excluded.length, 441);
  for (const name of policy.excluded) assert.equal(fs.existsSync(path.join(webRoot, name)), false, name);
});

test('current avatar, card, rank, audio and theme assets remain available', () => {
  const assets = [
    'court_JOKER_v352.png', 'khatfa/assets/deck.webp', 'khatfa/assets/jester.webp',
    'khatfa/table.js', 'ui-art/room-emerald.svg', 'sfx/drop1.wav', 'sfx/drop2.wav',
    'ui-art/majlis-card-back-v460.webp', 'ui-art/majlis-signature-v455.webp'
  ];
  for (let n=1; n<=12; n++) assets.push(`avatars/avatar_${n}.png`);
  for (let n=0; n<10; n++) assets.push(`ui-art/rank-${n}.svg`, `ui-art/rank-banner-${n}.svg`);
  for (const suit of 'CDHS') {
    for (const face of ['2','3','4','5','6','7','8','9','10','J','Q','K','A']) assets.push(`cards/${face}${suit}.png`);
  }
  for(const k of ['majlis','camp','truck','coast','night']) assets.push('khatfa/assets/'+k+'.webp');
  for(const k of ["seal", "torn", "falcon", "enforcer", "breaker", "grow", "wink", "predator", "hope", "detach", "broom", "vacuum", "wolf", "hand", "burnt", "bisht", "gone", "watch", "dare", "work"]) assets.push('ui-art/jokers-v2/'+k+'.webp');
  for(const gone of ['ui-art/jokers-v441','real-v12','khatfa/classic.js','ui-table-hud-v389.js','ui-card-motion.js','bg','ui-art/rooms-v362','ui-session-theme.js']){
    const file=target(gone);
    if(fs.existsSync(file)) assert.ok(fs.statSync(file).isDirectory() && fs.readdirSync(file).length===0,gone);
  }
  for (const asset of assets) assert.ok(fs.statSync(target(asset)).size > 0, asset);
});

test('every local application entry script and stylesheet resolves within the bundle', () => {
  // admin.html is a website-only entry; legacy mobile copies omit its modules.
  const pages = process.env.MAJABEED_TEST_ADMIN === '1' ? ['index.html', 'admin.html'] : ['index.html'];
  for (const page of pages) {
    const html = webSource(page);
    for (const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
      if (!local(match[1])) continue;
      const file = target(match[1]);
      assert.ok(isInside(file), page + ': ' + match[1]);
      assert.ok(fs.existsSync(file), page + ': ' + match[1]);
    }
  }
});

test('core extraction preserves synchronous global-script placement and stylesheet order', () => {
  const html = webSource('index.html');
  const script = html.match(/<script\b[^>]*\bsrc=["']game-core\.js(?:\?[^"']*)?["'][^>]*>/i)?.[0];
  assert.ok(script, 'game-core.js is linked');
  assert.doesNotMatch(script, /\b(?:async|defer)\b|type=["']module/i);
  assert.doesNotMatch(html,/ui-six-v/);
  assert.ok(html.indexOf('game-core.css') < html.indexOf('ui-polish.css'));
  assert.ok(html.indexOf('game-core.js') < html.indexOf('ui-render-pipeline.js'));
  assert.ok(html.indexOf('ui-render-pipeline.js') < html.indexOf('khatfa/table.js'));
  assert.equal((coreSource().match(/const APP_VERSION=/g) || []).length, 1);
  new vm.Script(coreSource(), {filename: 'game-core.js'});
});

test('service worker precache contains only existing files and no excluded paths', () => {
  const worker = webSource('sw.js');
  const literal = worker.match(/\bconst\s+SHELL\s*=\s*(\[[\s\S]*?\]);/)?.[1];
  assert.ok(literal, 'precache asset list');
  const shell = vm.runInNewContext(literal);
  assert.ok(Array.isArray(shell));
  const excluded = new Set(policy.excluded);
  for (const url of shell) {
    if (!local(url)) continue;
    const name = url.split(/[?#]/)[0];
    assert.equal(excluded.has(name), false, url);
    const file = target(name === './' ? 'index.html' : name);
    assert.ok(isInside(file) && fs.existsSync(file), url);
  }
  for (const name of ['game-core.js', 'game-core.css', 'ui-render-pipeline.js']) assert.ok(shell.some(url => url.split('?')[0] === name), name);
});

test('the Majabeed home title remains accessible and its artwork is available offline', () => {
  const html = webSource('index.html');
  const homeLogo = html.match(/<div class="hLogo">([\s\S]*?)<div class="hMenu">/)?.[1];
  assert.ok(homeLogo, 'Majabeed home logo region');
  const heading = homeLogo.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  const image = heading?.match(/<img\b[^>]+>/)?.[0];
  assert.ok(image, 'the home heading contains the signature image');
  assert.match(image, /\balt="مجابيد"/);
  // Selecting either game updates textContent inside the legacy wordmark slot.
  assert.doesNotMatch(homeLogo, /class="[^"]*\buiHomeWordmark\b[^"]*"/);

  const src = image.match(/\bsrc="([^"]+)"/)?.[1];
  assert.ok(local(src) && isInside(target(src)), 'the signature is a bundled asset');
  assert.ok(fs.statSync(target(src)).size > 0);
  const shell = JSON.parse(webSource('sw.js').match(/\bconst\s+SHELL\s*=\s*(\[[\s\S]*?\]);/)[1]);
  assert.ok(shell.includes(src), 'offline precache includes the same URL as the home heading');
});
