import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { rank } from '../scripts/rank.mjs';
import { loadRecentPublishedUrls } from '../scripts/store.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const sourcesConfig = readJson('sources.json');
const editionConfig = readJson('editions/midday.json');
const now = new Date('2026-11-29T02:47:00Z');

const item = (sourceId, url, title) => ({ sourceId, url, title, publishedAt: '2026-11-28T12:00:00Z', signals: {} });

test('直近の号に載せた記事は候補から外れ、ほかの記事は残る', () => {
  const items = [
    item('hackaday-repair', 'https://hackaday.com/2026/11/13/fixing-a-dead-socket-lga-1851-mainboard-with-a-resistor/', 'Fixing a Dead Socket'),
    item('hackaday-repair', 'https://hackaday.com/2026/11/28/a-new-repair/', 'A New Repair'),
  ];
  const { candidates, excludedCount } = rank(items, {
    sourcesConfig,
    editionConfig,
    gemHistoryEntries: [],
    now,
    // 末尾スラッシュ無し・追跡パラメータ付きでも同じ記事として扱う
    excludeUrls: ['https://hackaday.com/2026/11/13/fixing-a-dead-socket-lga-1851-mainboard-with-a-resistor?utm_source=rss'],
  });
  assert.deepEqual(candidates.map((c) => c.title), ['A New Repair']);
  assert.equal(excludedCount, 1);
});

test('excludeUrls を渡さなければ従来どおり', () => {
  const items = [item('hackaday-repair', 'https://hackaday.com/2026/11/28/a-new-repair/', 'A New Repair')];
  const { candidates, excludedCount } = rank(items, { sourcesConfig, editionConfig, gemHistoryEntries: [], now });
  assert.equal(candidates.length, 1);
  assert.equal(excludedCount, 0);
});

test('過去30日の号の記事URLを集める（同日の朝刊を含み、上書き発行する自分の版は含まない）', () => {
  const urls = loadRecentPublishedUrls({ date: '2026-11-29', edition: 'midday' });
  // 11/20 以降に何度も再掲されていた修理記事
  assert.ok(urls.includes('https://hackaday.com/2026/11/13/fixing-a-dead-socket-lga-1851-mainboard-with-a-resistor/'));
  // 同じ日の朝刊の記事も外す対象
  const morning = readJson('public/data/issues/2026-11-29-morning.json');
  for (const a of morning.articles) assert.ok(urls.includes(a.url), a.url);
  // 自分の版（11/29 昼刊）だけに載った記事は含まない
  const self = readJson('public/data/issues/2026-11-29-midday.json');
  const onlySelf = self.articles.filter((a) => !loadRecentPublishedUrls({ date: '2026-11-28', edition: 'midday' }).includes(a.url)
    && !morning.articles.some((m) => m.url === a.url));
  assert.ok(onlySelf.length > 0, '自分の版だけに載った記事が少なくとも1本ある前提');
  for (const a of onlySelf) assert.ok(!urls.includes(a.url), a.url);
});

test('30日より前の号と、指定日より後の号は含まない', () => {
  const urls = loadRecentPublishedUrls({ date: '2026-11-10', edition: 'midday', days: 1 });
  const later = readJson('public/data/issues/2026-11-29-morning.json');
  for (const a of later.articles) assert.ok(!urls.includes(a.url), a.url);
  const old = readJson('public/data/issues/2026-11-01-morning.json');
  const recent = new Set([
    ...readJson('public/data/issues/2026-11-09-morning.json').articles,
    ...readJson('public/data/issues/2026-11-09-midday.json').articles,
    ...readJson('public/data/issues/2026-11-10-morning.json').articles,
  ].map((a) => a.url));
  for (const a of old.articles) if (!recent.has(a.url)) assert.ok(!urls.includes(a.url), a.url);
});
