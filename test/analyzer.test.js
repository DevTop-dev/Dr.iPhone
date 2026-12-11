import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, extractLinks } from '../public/js/analyzer.js';
import { SCENARIOS } from '../public/data/scenarios.js';

const text = (s) => [s.from, s.subject, s.title, s.url, s.link, s.body, ...(s.msgs || []).filter((m) => !m.me).map((m) => m.t)].filter(Boolean).join('\n');

test('flags obvious scams as high', () => {
  const r = analyze('URGENT: your account is limited. Verify now at paypa1-secure-login.top/verify within 12 hours or it will be closed. Enter your password.');
  assert.equal(r.level, 'high');
  assert.ok(r.findings.some((f) => f.id === 'look' || f.id === 'brand'));
  assert.ok(r.advice.length > 0);
});

test('plain friendly text is not flagged', () => {
  const r = analyze('Running 10 min late, grab us a table? I will get the first round');
  assert.equal(r.level, 'none');
});

test('link extraction ignores emails and e.g.', () => {
  assert.deepEqual(extractLinks('mail me at tom@example.com e.g. tomorrow'), []);
  assert.deepEqual(extractLinks('go to https://bit.ly/abc123.'), ['https://bit.ly/abc123']);
});

test('detects IP links, shorteners and punycode', () => {
  assert.ok(analyze('open http://192.168.4.5/login now').findings.some((f) => f.id === 'ip'));
  assert.ok(analyze('see https://bit.ly/3xYz9 right away').findings.some((f) => f.id === 'short'));
  assert.ok(analyze('visit https://xn--pypal-4ve.com/login to continue please').findings.some((f) => f.id === 'puny'));
});

test('scanner agrees with the game: most scam cards score >= low, most legit cards stay quiet', () => {
  const scam = SCENARIOS.filter((s) => s.scam), legit = SCENARIOS.filter((s) => !s.scam);
  const caught = scam.filter((s) => analyze(text(s)).score >= 10).length;
  const quietLegit = legit.filter((s) => analyze(text(s)).level !== 'high').length;
  assert.ok(caught / scam.length >= 0.85, `caught ${caught}/${scam.length}`);
  assert.equal(quietLegit, legit.length, 'a legit card scored HIGH');
  const falsePos = legit.filter((s) => analyze(text(s)).level === 'medium').length;
  assert.ok(falsePos <= 2, 'too many legit cards at medium: ' + falsePos);
});
