import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {webRoot, webSource, coreSource} from './helpers/source.mjs';

const policy = JSON.parse(fs.readFileSync(new URL('./fixtures/bundle-policy.json', import.meta.url), 'utf8'));
const local = value => value && !/^(?:[a-z]+:|\/\/|#)/i.test(value);
const target = value => path.resolve(webRoot, decodeURIComponent(value.split(/[?#]/)[0]));
const isInside = value => {const relative = path.relative(webRoot, value); return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);};

test('all removed archive/obsolete module paths stay out of the application bundle', () => {
  assert.equal(policy.excluded.length, 380);
  for (const name of policy.excluded) assert.equal(fs.existsSync(path.join(webRoot, name)), false, name);
});

test('the 117 uncertain-use assets remain byte-identical until separately reviewed', () => {
  assert.equal(policy.protected.length, 117);
  for (const asset of policy.protected) {
    const bytes = fs.readFileSync(path.join(webRoot, asset.path));
    assert.equal(bytes.length, asset.bytes, asset.path);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), asset.sha256, asset.path);
  }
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
  assert.ok(html.indexOf('game-core.js') < html.indexOf('ui-six-v388.js'));
  assert.ok(html.indexOf('game-core.css') < html.indexOf('ui-polish.css'));
  assert.ok(html.indexOf('ui-six-v388.js') < html.indexOf('ui-render-pipeline.js'));
  assert.ok(html.indexOf('ui-render-pipeline.js') < html.indexOf('ui-table-hud-v389.js'));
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
