'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const webRoot = process.env.MAJABEED_WEB_ROOT || path.resolve(__dirname, '../www');
const helper = fs.readFileSync(path.join(webRoot, 'ui-render-pipeline.js'), 'utf8');
const files = [
  'ui-majabeed-finale.js',
  'ui-deck-order.js',
  'ui-friendly-session.js',
  'ui-session-details.js'
];

function setup(base) {
  const context = vm.createContext({ renderOnl: base });
  context.window = context;
  vm.runInContext(helper, context, { filename: 'ui-render-pipeline.js' });
  return context;
}

function integration(options = {}) {
  const trace = [];
  const token = { result: 'unchanged' };
  const receiver = { player: 'test' };
  const args = ['state', 42];
  const fault = new Error('base renderer failed');
  const context = setup(function () {
    assert.equal(this, receiver);
    assert.deepEqual([...arguments], args);
    trace.push('base');
    if (options.throwBase) throw fault;
    return token;
  });
  const onl = { active: true, status: 'playing', view: { mode: 'team', handCards: 9, seats: ['a','b','c','d'] } };
  const dependencies = [
    { paint() { trace.push('finale:paint'); } },
    { render() { trace.push('deck:render'); } },
    { refresh() { trace.push('friendly:visibility'); } },
    {
      refresh() { trace.push('details:refresh'); },
      state() { return { active: options.active !== false, view: onl.view, you: 'a', connections: {}, offset: 7 }; },
      Date: { now() { return 100; } },
      root: context
    }
  ];
  context.UIConnectionQuality = {
    paintMajabeed(view, you, connections, now) {
      assert.equal(view, onl.view);
      assert.equal(you, 'a');
      assert.equal(now, 107);
      trace.push('network:paint');
    }
  };
  function install(index) {
    // Execute the actual registration block from each shipped feature module,
    // with only its DOM/state collaborators replaced by deterministic fixtures.
    const source = fs.readFileSync(path.join(webRoot, files[index]), 'utf8');
    const block = source.match(/(?:window|root)\.MajabeedRenderPipeline\.registerOnline\([\s\S]*?^[ \t]*\}\);/m);
    assert.ok(block, 'Missing explicit render hook: ' + files[index]);
    context.fixture = dependencies[index];
    const keys = Object.keys(dependencies[index]).join(',');
    vm.runInContext('(function(){const {' + keys + '}=fixture;\n' + block[0] + '\n})();', context, { filename: files[index] });
  }
  for (const i of options.order || [0,1,2,3]) install(i);
  return { context, trace, token, receiver, args, fault, install, onl };
}

test('base rendering preserves this, arguments and the exact return object', () => {
  const receiver = {};
  const value = {};
  const context = setup(function (a, b) {
    assert.equal(this, receiver);
    assert.equal(a, 7);
    assert.equal(b, value);
    return value;
  });
  assert.equal(context.renderOnl.call(receiver, 7, value), value);
});

test('four actual feature hooks retain established preparation and presentation order', () => {
  const fixture = integration();
  assert.equal(fixture.context.renderOnl.apply(fixture.receiver, fixture.args), fixture.token);
  assert.deepEqual(fixture.trace, [
    'friendly:visibility','base',
    'finale:paint','deck:render','friendly:visibility','details:refresh','network:paint'
  ]);
});

test('explicit feature orders are stable when registration order changes', () => {
  const normal = integration();
  const reversed = integration({ order: [3,2,1,0] });
  normal.context.renderOnl.apply(normal.receiver, normal.args);
  reversed.context.renderOnl.apply(reversed.receiver, reversed.args);
  assert.deepEqual(reversed.trace, normal.trace);
});

test('base exceptions do not run success-only presentation', () => {
  const fixture = integration({ throwBase: true });
  assert.throws(() => fixture.context.renderOnl.apply(fixture.receiver, fixture.args), error => error === fixture.fault);
  assert.deepEqual(fixture.trace, ['friendly:visibility','base']);
});

test('inactive connection state skips the network painter while retaining details refresh', () => {
  const fixture = integration({ active: false });
  fixture.context.renderOnl.apply(fixture.receiver, fixture.args);
  assert.equal(fixture.trace.at(-1), 'details:refresh');
  assert.equal(fixture.trace.includes('network:paint'), false);
});

test('non-playing visibility and deck settings refresh in order', () => {
  const fixture = integration({ friendly: false });
  fixture.onl.status = 'lobby';
  fixture.context.renderOnl.apply(fixture.receiver, fixture.args);
  assert.ok(fixture.trace.indexOf('finale:paint') > fixture.trace.indexOf('base'));
  assert.ok(fixture.trace.indexOf('finale:paint') < fixture.trace.indexOf('deck:render'));
});

test('duplicate feature installation cannot register a second render layer', () => {
  const fixture = integration();
  const dispatcher = fixture.context.renderOnl;
  for (let i = 0; i < files.length; i++) fixture.install(i);
  fixture.context.renderOnl.apply(fixture.receiver, fixture.args);
  assert.equal(fixture.context.renderOnl, dispatcher);
  assert.equal(fixture.context.MajabeedRenderPipeline.onlineLayers().length, 4);
  assert.equal(fixture.trace.filter(event => event === 'base').length, 1);
  assert.equal(fixture.trace.filter(event => event === 'details:refresh').length, 1);
});

test('re-evaluating the helper preserves an installed pipeline and dispatcher', () => {
  const fixture = integration();
  const pipeline = fixture.context.MajabeedRenderPipeline;
  const renderer = fixture.context.renderOnl;
  vm.runInContext(helper, fixture.context);
  assert.equal(fixture.context.MajabeedRenderPipeline, pipeline);
  assert.equal(fixture.context.renderOnl, renderer);
  assert.equal(pipeline.onlineLayers().length, 4);
});

test('failed registration leaves the existing renderer operational', () => {
  const context = setup(() => 9);
  const pipeline = context.MajabeedRenderPipeline;
  assert.throws(() => pipeline.registerOnline('bad', 10, () => null), /must return a function/);
  assert.equal(context.renderOnl(), 9);
  assert.equal(pipeline.onlineLayers().length, 0);
  assert.equal(pipeline.registerOnline('valid', 10, next => function () { return next.apply(this, arguments) + 1; }), true);
  assert.equal(context.renderOnl(), 10);
  assert.throws(() => pipeline.registerOnline('collision', 10, next => next), /already registered/);
  assert.equal(context.renderOnl(), 10);
});

test('short-circuit middleware retains return and does not force a base render', () => {
  let renders = 0;
  const context = setup(() => { renders++; });
  context.MajabeedRenderPipeline.registerOnline('short-circuit', 10, () => function () { return 'hidden'; });
  assert.equal(context.renderOnl(), 'hidden');
  assert.equal(renders, 0);
});

test('a promise return is passed through without changing the existing synchronous hook timing', async () => {
  const events = [];
  const fault = new Error('asynchronous renderer failed');
  const promise = Promise.reject(fault);
  const context = setup(() => { events.push('base'); return promise; });
  context.MajabeedRenderPipeline.registerOnline('presentation', 10, next => function () {
    const result = next.apply(this, arguments);
    events.push('after');
    return result;
  });
  const result = context.renderOnl();
  assert.equal(result, promise);
  assert.deepEqual(events, ['base', 'after']);
  await assert.rejects(result, error => error === fault);
});

test('reentrant rendering keeps each call frame and arguments independent', () => {
  const calls = [];
  let context;
  context = setup(function (depth) {
    calls.push('base:' + depth);
    return depth ? context.renderOnl.call(this, depth - 1) + 1 : 0;
  });
  context.MajabeedRenderPipeline.registerOnline('frame', 10, next => function (depth) {
    calls.push('before:' + depth);
    const result = next.apply(this, arguments);
    calls.push('after:' + depth);
    return result;
  });
  assert.equal(context.renderOnl(2), 2);
  assert.deepEqual(calls, ['before:2','base:2','before:1','base:1','before:0','base:0','after:0','after:1','after:2']);
});

test('the four feature modules no longer assign the online renderer', () => {
  for (const file of files) {
    const source = fs.readFileSync(path.join(webRoot, file), 'utf8');
    assert.doesNotMatch(source, /\brenderOnl\s*=(?!=)/, file);
  }
});
