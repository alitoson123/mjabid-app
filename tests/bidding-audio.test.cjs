'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {virtualClock, installedAudio} = require('./helpers/audio.cjs');
const webRoot = process.env.MAJABEED_WEB_ROOT || path.resolve(__dirname, '../www');
const initial = () => ({id: 'audio-fixture', round: 1, phase: 'bid', turn: 0, deadline: 0, cues: [], cueSeq: 0});

for (const delay of [0, 250]) {
  for (const seat of [0, 1, 2, 3]) {
    test(`seat ${seat}, latency ${delay}: Sun then final pass both finish once`, async () => {
      const clock = virtualClock();
      let game = initial();
      const client = installedAudio(clock, game, seat, webRoot, {bufferDelayMs: delay ? 100 : 0});
      const emit = async (kind, speaker, hold) => {
        game = {...game, turn: speaker, cueSeq: game.cueSeq + 1};
        game.cues = game.cues.concat({id: game.cueSeq, round: 1, at: clock.now(), type: 'bid', kind, seat: speaker, bidRound: 1});
        await clock.advance(delay);
        await client.sync(game);
        await clock.advance(80);
        await client.sync(game); // repeated state must not replay the announcement
        await clock.advance(hold - delay - 80);
      };
      await emit('sun', 1, 1000);
      await emit('pass', 0, 939);
      game = {...game, phase: 'play', turn: 0, deadline: clock.now() + 20000};
      await client.sync(game);
      await clock.advance(500);
      for (const kind of ['sun', 'pass']) {
        const records = client.records.filter(record => record.id === kind);
        assert.equal(records.length, 1, kind);
        assert.equal(records[0].endKind, 'natural', kind);
      }
    });
  }
}

test('second-round pass selects Wala and Ashkal uses its own spoken sound', () => {
  const clock = virtualClock(), client = installedAudio(clock, initial(), 0, webRoot);
  assert.deepEqual(JSON.parse(JSON.stringify(client.api.plan({type: 'bid', kind: 'pass', bidRound: 2}, 0))), ['wala']);
  assert.deepEqual(JSON.parse(JSON.stringify(client.api.plan({type: 'bid', kind: 'ashkal', bidRound: 1}, 0))), ['ashkal']);
});
