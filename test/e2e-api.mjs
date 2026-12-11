// Run against a local `wrangler dev` (npm run dev):  node test/e2e-api.mjs [http://localhost:8787]
import assert from 'node:assert/strict';
import { SCENARIOS } from '../public/data/scenarios.js';
import { dailySet, todayUTC } from '../public/js/shared.js';
const B = process.argv[2] || 'http://localhost:8787';
const call = async (path, { method = 'GET', body, key } = {}) => {
  const r = await fetch(B + path, { method, headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => null) };
};
let n = 0; const ok = (m) => console.log(`ok ${++n} - ${m}`);

let r = await call('/api/auth/guest', { method: 'POST', body: {} });
assert.equal(r.status, 201); const key = r.data.key; const name = r.data.user.username;
assert.match(key, /^FLG-[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/); ok('guest account created: ' + name);

r = await call('/api/me', { key }); assert.equal(r.status, 200); assert.equal(r.data.user.username, name); assert.equal(r.data.today.result, null); ok('me');
r = await call('/api/me'); assert.equal(r.status, 401); ok('unauthenticated rejected');
r = await call('/api/me', { key: 'FLG-AAAAA-BBBBB-CCCCC-DDDDD' }); assert.equal(r.status, 401); ok('wrong key rejected');

const day = todayUTC(); const set = dailySet(SCENARIOS, day);
const answers = set.map((s) => ({ id: s.id, a: s.scam ? 'scam' : 'legit', ms: 2500 }));

r = await call('/api/daily', { method: 'POST', key, body: { day: '2020-01-01', answers } }); assert.equal(r.status, 409); assert.equal(r.data.error, 'wrong_day'); ok('wrong day rejected');
r = await call('/api/daily', { method: 'POST', key, body: { day, answers: answers.slice(1) } }); assert.equal(r.status, 400); ok('short answers rejected');
r = await call('/api/daily', { method: 'POST', key, body: { day, answers: answers.map((a) => ({ ...a, id: 's01' })) } }); assert.equal(r.status, 400); ok('forged card ids rejected');

r = await call('/api/daily', { method: 'POST', key, body: { day, answers: answers.map((a) => ({ ...a, ms: 1 })) } });
assert.equal(r.status, 200); assert.equal(r.data.correct, 5); assert.equal(r.data.streak, 1);
assert.ok(r.data.score === 750, 'score ' + r.data.score); ok('daily scored server-side: ' + r.data.score + ' ' + r.data.grid);

r = await call('/api/daily', { method: 'POST', key, body: { day, answers } }); assert.equal(r.status, 409); assert.equal(r.data.error, 'already_played'); ok('second submission blocked');

// race: two parallel submits from a brand-new user -> exactly one wins
const g2 = await call('/api/auth/guest', { method: 'POST', body: { username: 'RaceTest_' + Math.floor(Math.random() * 9999) } });
const rs = await Promise.all([1, 2, 3].map(() => call('/api/daily', { method: 'POST', key: g2.data.key, body: { day, answers } })));
assert.equal(rs.filter((x) => x.status === 200).length, 1); ok('parallel double-submit: exactly one accepted');

r = await call('/api/leaderboard?type=daily'); assert.equal(r.status, 200); assert.ok(r.data.rows.length >= 2); assert.equal(r.data.rows[0].rank, 1); ok('daily leaderboard: ' + r.data.rows.length + ' rows');
r = await call('/api/leaderboard?type=streak'); assert.equal(r.status, 200); assert.ok(r.data.rows[0].value >= 1); ok('streak leaderboard');

r = await call('/api/auth/login', { method: 'POST', body: { key: key.toLowerCase().replace(/-/g, ' ') } }); assert.equal(r.status, 200); assert.equal(r.data.user.username, name); ok('login with sloppy-typed key');
r = await call('/api/auth/login', { method: 'POST', body: { key: 'nope' } }); assert.equal(r.status, 401); ok('bad login rejected');

r = await call('/api/me', { method: 'PATCH', key, body: { username: 'bad name!' } }); assert.equal(r.status, 400); ok('invalid username rejected');
r = await call('/api/me', { method: 'PATCH', key, body: { username: g2.data.user.username } }); assert.equal(r.status, 409); ok('duplicate username rejected');
const nn = 'Renamed_' + Math.floor(Math.random() * 9999);
r = await call('/api/me', { method: 'PATCH', key, body: { username: nn } }); assert.equal(r.status, 200); ok('rename');

r = await call('/api/practice', { method: 'POST', key, body: { answers: [{ id: 's01', a: 'legit' }, { id: 'l01', a: 'legit' }] } }); assert.equal(r.status, 200); ok('practice stats accepted');
r = await call('/api/practice', { method: 'POST', key, body: { answers: [{ id: 'zzz', a: 'legit' }] } }); assert.equal(r.status, 400); ok('practice rejects unknown cards');
r = await call('/api/stats?ids=s01,l01'); assert.equal(r.status, 200); ok('stats endpoint (hidden until n>=20): ' + JSON.stringify(r.data.stats));

const old = key; r = await call('/api/auth/rotate', { method: 'POST', key }); assert.equal(r.status, 200); const nk = r.data.key;
assert.equal((await call('/api/me', { key: old })).status, 401); assert.equal((await call('/api/me', { key: nk })).status, 200); ok('key rotation invalidates old key');
r = await call('/api/nothing', { key: nk }); assert.equal(r.status, 404); ok('404');
console.log('\nALL API CHECKS PASSED');
