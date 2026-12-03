import assert from 'node:assert/strict';
import { test } from 'node:test';

import { scheduleWindowCheck } from '../scripts/schedule-window.mjs';

const utc = (s) => new Date(`${s}Z`);

test('schedule起動: 実際に起きた遅延発行の時刻はスキップ', () => {
  // 2026-12-03 朝刊は 01:04 JST、昼刊は 10:05 JST に遅延したschedule起動で発行されていた
  assert.equal(scheduleWindowCheck('morning', utc('2026-12-02T16:04:46'), 'schedule').allowed, false);
  assert.equal(scheduleWindowCheck('midday', utc('2026-12-03T01:05:17'), 'schedule').allowed, false);
});

test('schedule起動: 予備cronの定刻（5:17・7:47・11:47・13:17 JST）は発行できる', () => {
  assert.equal(scheduleWindowCheck('morning', utc('2026-12-02T20:17:00'), 'schedule').allowed, true);
  assert.equal(scheduleWindowCheck('morning', utc('2026-12-02T22:47:00'), 'schedule').allowed, true);
  assert.equal(scheduleWindowCheck('midday', utc('2026-12-03T02:47:00'), 'schedule').allowed, true);
  assert.equal(scheduleWindowCheck('midday', utc('2026-12-03T04:17:00'), 'schedule').allowed, true);
});

test('schedule起動: 窓の端（終了時刻ちょうどは不可）', () => {
  assert.equal(scheduleWindowCheck('morning', utc('2026-12-02T20:00:00'), 'schedule').allowed, true);
  assert.equal(scheduleWindowCheck('morning', utc('2026-12-03T00:00:00'), 'schedule').allowed, false);
  assert.equal(scheduleWindowCheck('midday', utc('2026-12-03T06:00:00'), 'schedule').allowed, false);
});

test('Cloudflareからのworkflow_dispatch・手動・ローカルは時刻を問わず発行できる', () => {
  for (const ev of ['workflow_dispatch', undefined, '']) {
    assert.equal(scheduleWindowCheck('morning', utc('2026-12-02T16:04:46'), ev).allowed, true);
  }
});
