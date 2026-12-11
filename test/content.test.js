import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS, CATEGORIES } from '../public/data/scenarios.js';
import { dailySet, seededSet, scoreSet, scoreAnswer, computeIQ, rankOf, gridOf, todayUTC, dayNumber, addDays, LAUNCH_DAY } from '../public/js/shared.js';

const shown = (s) => [s.from, s.subject, s.title, s.url, s.link, s.note, s.app, s.body, ...(s.msgs || []).map((m) => m.t)].filter(Boolean).join('\n');

test('every scenario is well-formed and every mark exists verbatim', () => {
  const ids = new Set();
  for (const s of SCENARIOS) {
    assert.ok(!ids.has(s.id), 'duplicate id ' + s.id); ids.add(s.id);
    assert.ok(CATEGORIES[s.cat], 'unknown cat ' + s.cat + ' in ' + s.id);
    assert.ok(['sms', 'email', 'chat', 'call', 'site', 'qr'].includes(s.kind), s.id + ' kind');
    assert.ok([1, 2, 3].includes(s.d), s.id + ' difficulty');
    assert.equal(typeof s.scam, 'boolean');
    assert.ok(s.verdict && s.tip, s.id + ' verdict/tip');
    assert.ok(s.body || s.msgs, s.id + ' needs body or msgs');
    assert.ok(s.marks && s.marks.length >= 2, s.id + ' needs >=2 marks');
    const hay = shown(s);
    for (const m of s.marks) assert.ok(hay.includes(m.t), `${s.id}: mark not found -> "${m.t}"`);
  }
});

test('pool is balanced enough for a daily cycle', () => {
  const scam = SCENARIOS.filter((s) => s.scam).length, legit = SCENARIOS.length - scam;
  assert.ok(scam >= 24 && legit >= 16, `scam=${scam} legit=${legit}`);
});

test('daily set: deterministic, 5 cards, 3 scam + 2 legit, no repeats within a cycle', () => {
  const a = dailySet(SCENARIOS, '2026-12-12'), b = dailySet(SCENARIOS, '2026-12-12');
  assert.deepEqual(a.map((s) => s.id), b.map((s) => s.id));
  assert.equal(a.length, 5);
  assert.equal(a.filter((s) => s.scam).length, 3);
  const seen = new Set();
  for (let i = 0; i < 8; i++) for (const s of dailySet(SCENARIOS, addDays(LAUNCH_DAY, i))) { assert.ok(!seen.has(s.id), 'repeat ' + s.id); seen.add(s.id); }
  assert.notDeepEqual(a.map((s) => s.id), dailySet(SCENARIOS, '2026-12-13').map((s) => s.id));
});

test('seeded set is stable per seed', () => {
  assert.deepEqual(seededSet(SCENARIOS, 'abc123').map((s) => s.id), seededSet(SCENARIOS, 'abc123').map((s) => s.id));
  assert.notDeepEqual(seededSet(SCENARIOS, 'abc123').map((s) => s.id), seededSet(SCENARIOS, 'zzz999').map((s) => s.id));
});

test('scoring: speed bonus, wrong = 0, validation of answers', () => {
  const set = dailySet(SCENARIOS, '2026-12-12');
  const perfect = set.map((s) => ({ id: s.id, a: s.scam ? 'scam' : 'legit', ms: 800 }));
  const r = scoreSet(set, perfect);
  assert.equal(r.score, 750); assert.equal(r.correct, 5);
  const slow = set.map((s) => ({ id: s.id, a: s.scam ? 'scam' : 'legit', ms: 99999 }));
  assert.equal(scoreSet(set, slow).score, 500);
  const wrong = set.map((s) => ({ id: s.id, a: s.scam ? 'legit' : 'scam', ms: 800 }));
  const w = scoreSet(set, wrong); assert.equal(w.score, 0); assert.equal(w.fooled, 3);
  assert.equal(scoreSet(set, perfect.slice(1)), null);
  assert.equal(scoreSet(set, perfect.map((x) => ({ ...x, id: 'nope' }))), null);
  assert.equal(scoreAnswer({ scam: true }, 'scam', 'garbage').correct, true);
  assert.equal(gridOf(r.results), '🟩🟩🟩🟩🟩');
});

test('IQ needs data, rewards accuracy, punishes missed scams more', () => {
  assert.equal(computeIQ([{ d: 1, ok: true, scam: true }]), null);
  const mk = (ok, scam, n) => Array.from({ length: n }, () => ({ d: 2, ok, scam }));
  const great = computeIQ(mk(true, true, 40));
  const bad = computeIQ([...mk(true, true, 20), ...mk(false, true, 20)]);
  const falseAlarm = computeIQ([...mk(true, true, 20), ...mk(false, false, 20)]);
  assert.ok(great > 130 && bad < falseAlarm, `${great} ${bad} ${falseAlarm}`);
  assert.equal(rankOf(null), 'Unranked'); assert.equal(rankOf(150), 'Unscammable');
});

test('day helpers', () => {
  assert.equal(dayNumber(LAUNCH_DAY), 1); assert.equal(dayNumber('2026-12-22'), 11);
  assert.match(todayUTC(), /^\d{4}-\d{2}-\d{2}$/);
});
