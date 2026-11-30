import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { countIncidentArticles, stripCandidateIds } from '../scripts/edit.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('文章に混ざった候補IDを括弧ごと消す（2026-11-26 昼刊の編集長コメント）', () => {
  const ids = ['zenn-3dprinter-f0db9545', 'hackaday-30bc9f19'];
  const comment = '今週は「サポート材なし一体印刷の車モデル（zenn-3dprinter-f0db9545）」をA1 miniで試してみます。';
  assert.equal(stripCandidateIds(comment, ids), '今週は「サポート材なし一体印刷の車モデル」をA1 miniで試してみます。');
  assert.equal(stripCandidateIds('半角括弧 (hackaday-30bc9f19) も消える', ids), '半角括弧 も消える');
});

test('IDを含まない文章と、文字列以外はそのまま', () => {
  assert.equal(stripCandidateIds('IDなしの文章はそのまま。', ['zenn-3dprinter-f0db9545']), 'IDなしの文章はそのまま。');
  assert.equal(stripCandidateIds(undefined, ['x']), undefined);
});

test('事故・漏えい系の記事を数える（2026-11-23 朝刊は全体3本）', () => {
  const issue = readJson('public/data/issues/2026-11-23-morning.json');
  const edited = {
    top: issue.top,
    sections: issue.sections,
    byId: new Map(issue.articles.map((a) => [a.id, a])),
  };
  const counted = countIncidentArticles(edited);
  assert.equal(counted.total, 3);
});

test('漏えい系でない記事は数えない', () => {
  const byId = new Map([
    ['a', { title: '3Dプリンタの印刷中に電源断！途中から再開するG-codeリカバリ術' }],
    ['b', { title: 'Fixing a Dead Socket LGA 1851 Mainboard with a Resistor' }],
    ['c', { title: 'タワーレコード 不正アクセスで約1100万件の個人情報流出' }],
  ]);
  assert.deepEqual(countIncidentArticles({ top: ['a'], sections: [{ id: 's', articleIds: ['b', 'c'] }], byId }), { top: 0, total: 1 });
});
