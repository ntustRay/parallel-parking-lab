import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CoachVoice } from '../coach-voice.js';

test('the coach speaks each stage once and replaces stale instructions', () => {
  const lines = [];
  const voice = { localService: true, lang: 'zh-TW' };
  let cancels = 0;
  const coach = new CoachVoice({
    getVoices: () => [voice],
    speak: line => lines.push(line),
    cancel: () => { cancels++; },
  }, class { constructor(text) { this.text = text; } });
  coach.announce(1, '慢慢倒退');
  coach.announce(1, '慢慢倒退');
  coach.announce(2, '回正');
  lines[0].onend();
  coach.stop();
  coach.stop();
  coach.announce(2, '回正');
  coach.reset();
  coach.announce(2, '回正');
  assert.deepEqual(lines.map(line => line.text), ['慢慢倒退', '回正', '回正']);
  assert.equal(cancels, 2);
  assert.equal(lines[0].voice, voice);
});

test('a missing or failing speech service does not interrupt practice', () => {
  const unsupported = new CoachVoice(null, null);
  assert.equal(unsupported.available, false);
  assert.doesNotThrow(() => unsupported.announce(0, '確認周圍'));
  const failed = new CoachVoice({
    getVoices: () => [], speak: () => { throw Error('unavailable'); },
  }, class {});
  assert.doesNotThrow(() => failed.announce(0, '確認周圍'));
});
