// FLAGGED API — Cloudflare Worker + D1. No paid services, no secrets to manage.
// Auth model: "recovery key" (100-bit random). Play instantly as a guest, optionally move to another device with the key.
import { SCENARIOS } from '../public/data/scenarios.js';
import { dailySet, scoreSet, gridOf, todayUTC, addDays, isDay, validUsername, dayNumber } from '../public/js/shared.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, no 0/O/1/I
const ADJ = ['Silent', 'Sharp', 'Neon', 'Quiet', 'Iron', 'Lucky', 'Sly', 'Cosmic', 'Steady', 'Wary', 'Bold', 'Swift', 'Frosty', 'Calm', 'Pixel', 'Night'];
const ANIMAL = ['Fox', 'Owl', 'Wolf', 'Hawk', 'Lynx', 'Raven', 'Otter', 'Falcon', 'Badger', 'Panda', 'Viper', 'Heron', 'Cobra', 'Moth', 'Orca', 'Gecko'];

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });
const err = (status, code, extra = {}) => json({ error: code, ...extra }, status);

/* ---------- helpers ---------- */
async function sha256hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const raw = [...bytes].map((b) => ALPHABET[b % 32]).join('');
  return raw;
}
const prettyKey = (raw) => 'FLG-' + raw.match(/.{5}/g).join('-');
const normKey = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^FLG/, '');
const validRaw = (raw) => raw.length === 20 && [...raw].every((c) => ALPHABET.includes(c));

const hits = new Map(); // best-effort per-isolate limiter; add a Cloudflare rate-limit rule for real protection (see README)
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
const clientIp = (req) => req.headers.get('cf-connecting-ip') || 'local';

async function readBody(req, max = 20000) {
  const text = await req.text();
  if (text.length > max) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return text ? JSON.parse(text) : {}; } catch { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

async function authUser(req, env) {
  const h = req.headers.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) return null;
  const raw = normKey(m[1]);
  if (!validRaw(raw)) return null;
  return env.DB.prepare('SELECT * FROM users WHERE key_hash = ?').bind(await sha256hex(raw)).first();
}
const publicUser = (u) => ({ username: u.username, country: u.country, streak: effectiveStreak(u), best_streak: u.best_streak, plays: u.plays, total_score: u.total_score, last_day: u.last_day });
function effectiveStreak(u) { // a streak that was not continued yesterday/today is already over
  const t = todayUTC();
  return u.last_day && (u.last_day === t || u.last_day === addDays(t, -1)) ? u.streak : 0;
}

async function cached(req, ctx, ttl, make) {
  const cache = caches.default;
  const key = new Request(new URL(req.url).toString(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await make();
  if (res.status === 200) {
    res.headers.set('cache-control', `public, max-age=${ttl}`);
    ctx.waitUntil(cache.put(key, res.clone()));
  }
  return res;
}

function randomName() {
  const r = crypto.getRandomValues(new Uint8Array(3));
  return ADJ[r[0] % ADJ.length] + ANIMAL[r[1] % ANIMAL.length] + (100 + (r[2] % 900));
}

/* ---------- handlers ---------- */
async function createGuest(req, env) {
  if (limited('guest:' + clientIp(req), 8, 60_000)) return err(429, 'slow_down');
  const body = await readBody(req);
  const country = (req.cf && /^[A-Z]{2}$/.test(req.cf.country || '')) ? req.cf.country : null;
  let wanted = body.username && validUsername(body.username) ? body.username : null;
  for (let i = 0; i < 6; i++) {
    const username = wanted || randomName();
    const raw = newKey();
    try {
      await env.DB.prepare('INSERT INTO users (username, key_hash, country, created_at) VALUES (?,?,?,?)')
        .bind(username, await sha256hex(raw), country, Date.now()).run();
      const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
      return json({ key: prettyKey(raw), user: publicUser(user) }, 201);
    } catch (e) {
      if (!/UNIQUE/i.test(String(e))) throw e;
      if (wanted) return err(409, 'username_taken');
    }
  }
  return err(500, 'could_not_create');
}

async function login(req, env) {
  if (limited('login:' + clientIp(req), 10, 60_000)) return err(429, 'slow_down');
  const { key } = await readBody(req);
  const raw = normKey(key);
  if (!validRaw(raw)) return err(401, 'invalid_key');
  const user = await env.DB.prepare('SELECT * FROM users WHERE key_hash = ?').bind(await sha256hex(raw)).first();
  if (!user) return err(401, 'invalid_key');
  return json({ user: publicUser(user) });
}

async function rotateKey(req, env, user) {
  const raw = newKey();
  await env.DB.prepare('UPDATE users SET key_hash = ? WHERE id = ?').bind(await sha256hex(raw), user.id).run();
  return json({ key: prettyKey(raw) });
}

async function me(req, env, user) {
  const day = todayUTC();
  const r = await env.DB.prepare('SELECT score, correct, grid FROM daily_results WHERE user_id = ? AND day = ?').bind(user.id, day).first();
  return json({ user: publicUser(user), today: { day, n: dayNumber(day), result: r || null } });
}

async function rename(req, env, user) {
  const { username } = await readBody(req);
  if (!validUsername(username)) return err(400, 'bad_username');
  try {
    await env.DB.prepare('UPDATE users SET username = ? WHERE id = ?').bind(username, user.id).run();
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return err(409, 'username_taken');
    throw e;
  }
  return json({ ok: true, username });
}

async function submitDaily(req, env, user) {
  const body = await readBody(req);
  const serverDay = todayUTC();
  if (body.day !== serverDay) return err(409, 'wrong_day', { serverDay });
  const set = dailySet(SCENARIOS, serverDay);
  const r = scoreSet(set, body.answers);
  if (!r) return err(400, 'bad_answers');

  const prev = await env.DB.prepare('SELECT score, correct, grid FROM daily_results WHERE user_id = ? AND day = ?').bind(user.id, serverDay).first();
  if (prev) return err(409, 'already_played', { result: prev });

  const streak = user.last_day === addDays(serverDay, -1) ? user.streak + 1 : 1;
  const bucket = Math.min(15, Math.floor(r.score / 50));
  const grid = gridOf(r.results);
  const stmts = [
    env.DB.prepare('INSERT INTO daily_results (user_id, day, score, correct, grid, country, created_at) VALUES (?,?,?,?,?,?,?)')
      .bind(user.id, serverDay, r.score, r.correct, grid, user.country, Date.now()),
    env.DB.prepare('UPDATE users SET streak = ?, best_streak = MAX(best_streak, ?), last_day = ?, plays = plays + 1, total_score = total_score + ? WHERE id = ?')
      .bind(streak, streak, serverDay, r.score, user.id),
    env.DB.prepare('INSERT INTO day_hist (day, bucket, n) VALUES (?,?,1) ON CONFLICT(day, bucket) DO UPDATE SET n = n + 1').bind(serverDay, bucket),
    ...r.results.map((x) =>
      env.DB.prepare('INSERT INTO scenario_stats (id, shown, wrong) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET shown = shown + 1, wrong = wrong + excluded.wrong').bind(x.id, x.ok ? 0 : 1)),
  ];
  try {
    await env.DB.batch(stmts); // one transaction; the (user_id, day) primary key makes double-submits fail atomically
  } catch (e) {
    return err(409, 'already_played');
  }

  const { results: hist } = await env.DB.prepare('SELECT bucket, n FROM day_hist WHERE day = ?').bind(serverDay).all();
  const players = hist.reduce((s, h) => s + h.n, 0);
  const below = hist.reduce((s, h) => s + (h.bucket < bucket ? h.n : h.bucket === bucket ? h.n / 2 : 0), 0);
  const percentile = players > 1 ? Math.round((below / players) * 100) : null;
  return json({ score: r.score, correct: r.correct, fooled: r.fooled, total: r.total, results: r.results, grid, streak, best_streak: Math.max(user.best_streak, streak), percentile, players });
}

async function practice(req, env, user) {
  if (limited('practice:' + user.id, 12, 60_000)) return err(429, 'slow_down');
  const { answers } = await readBody(req);
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > 10) return err(400, 'bad_answers');
  const byId = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
  const stmts = [];
  for (const a of answers) {
    const sc = byId[a && a.id];
    if (!sc || (a.a !== 'scam' && a.a !== 'legit')) return err(400, 'bad_answers');
    const wrong = (a.a === 'scam') !== sc.scam ? 1 : 0;
    stmts.push(env.DB.prepare('INSERT INTO scenario_stats (id, shown, wrong) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET shown = shown + 1, wrong = wrong + excluded.wrong').bind(sc.id, wrong));
  }
  await env.DB.batch(stmts);
  return json({ ok: true });
}

async function leaderboard(req, env) {
  const u = new URL(req.url);
  const type = u.searchParams.get('type') === 'streak' ? 'streak' : 'daily';
  const country = /^[A-Z]{2}$/.test(u.searchParams.get('country') || '') ? u.searchParams.get('country') : null;
  if (type === 'streak') {
    const t = todayUTC();
    const q = country
      ? env.DB.prepare('SELECT username, country, streak AS value FROM users WHERE streak > 0 AND last_day >= ? AND country = ? ORDER BY streak DESC LIMIT 50').bind(addDays(t, -1), country)
      : env.DB.prepare('SELECT username, country, streak AS value FROM users WHERE streak > 0 AND last_day >= ? ORDER BY streak DESC LIMIT 50').bind(addDays(t, -1));
    const { results } = await q.all();
    return json({ type, rows: results.map((r, i) => ({ rank: i + 1, ...r })) });
  }
  let day = u.searchParams.get('day');
  if (!isDay(day)) day = todayUTC();
  const q = country
    ? env.DB.prepare('SELECT u.username, d.country, d.score AS value, d.correct, d.grid FROM daily_results d JOIN users u ON u.id = d.user_id WHERE d.day = ? AND d.country = ? ORDER BY d.score DESC, d.created_at ASC LIMIT 50').bind(day, country)
    : env.DB.prepare('SELECT u.username, d.country, d.score AS value, d.correct, d.grid FROM daily_results d JOIN users u ON u.id = d.user_id WHERE d.day = ? ORDER BY d.score DESC, d.created_at ASC LIMIT 50').bind(day);
  const { results } = await q.all();
  return json({ type, day, rows: results.map((r, i) => ({ rank: i + 1, ...r })) });
}

async function stats(req, env) {
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').filter((x) => /^[a-z]\d{2}$/.test(x)).slice(0, 12);
  if (!ids.length) return json({ stats: {} });
  const { results } = await env.DB.prepare(`SELECT id, shown, wrong FROM scenario_stats WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
  const out = {};
  for (const r of results) if (r.shown >= 20) out[r.id] = { n: r.shown, wrongPct: Math.round((r.wrong / r.shown) * 100) }; // show only once there's a real sample
  return json({ stats: out });
}

/* ---------- router ---------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '');
    try {
      if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
      const m = req.method;
      if (path === '/api/health') return json({ ok: true, day: todayUTC() });
      if (path === '/api/today' && m === 'GET') return json({ day: todayUTC(), n: dayNumber(todayUTC()) });
      if (path === '/api/auth/guest' && m === 'POST') return await createGuest(req, env);
      if (path === '/api/auth/login' && m === 'POST') return await login(req, env);
      if (path === '/api/leaderboard' && m === 'GET') return await cached(req, ctx, 30, () => leaderboard(req, env));
      if (path === '/api/stats' && m === 'GET') return await cached(req, ctx, 60, () => stats(req, env));

      const user = await authUser(req, env);
      if (!user) return err(401, 'unauthorized');
      if (path === '/api/me' && m === 'GET') return await me(req, env, user);
      if (path === '/api/me' && m === 'PATCH') return await rename(req, env, user);
      if (path === '/api/auth/rotate' && m === 'POST') return await rotateKey(req, env, user);
      if (path === '/api/daily' && m === 'POST') return await submitDaily(req, env, user);
      if (path === '/api/practice' && m === 'POST') return await practice(req, env, user);
      return err(404, 'not_found');
    } catch (e) {
      if (e && e.status) return err(e.status, e.message);
      console.error('api error', e && e.stack || e);
      return err(500, 'server_error');
    }
  },
};
