// shared.js — pure, dependency-free logic used by the browser, the Worker and the tests.
// Keeping scoring and daily selection in ONE place means the server can re-verify
// everything the client claims (no trusting the client for leaderboard scores).

export const LAUNCH_DAY = '2026-12-12'; // daily #1
export const DAILY_SIZE = 5;            // cards per daily set (3 scam + 2 legit)

/* ---------- deterministic randomness ---------- */
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- days ---------- */
export function todayUTC(d = new Date()) {
  return d.toISOString().slice(0, 10);
}
const DAY_MS = 86400000;
export function dayIndex(day) {
  return Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(LAUNCH_DAY + 'T00:00:00Z')) / DAY_MS);
}
export function dayNumber(day) { return Math.max(1, dayIndex(day) + 1); }
export function addDays(day, n) {
  return new Date(Date.parse(day + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);
}
export function isDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)); }

/* ---------- set selection ---------- */
// Daily: every player in the world gets the same 5 cards, and the cards never
// repeat inside one "cycle" (cycle length grows automatically with the content pool).
export function dailySet(scenarios, day, size = DAILY_SIZE) {
  const nScam = Math.ceil(size * 0.6);
  const nLegit = size - nScam;
  const scam = scenarios.filter((s) => s.scam);
  const legit = scenarios.filter((s) => !s.scam);
  const perCycle = Math.max(1, Math.min(Math.floor(scam.length / nScam), Math.floor(legit.length / nLegit)));
  const idx = Math.max(0, dayIndex(day));
  const cycle = Math.floor(idx / perCycle);
  const slot = idx % perCycle;
  const rs = mulberry32(hashStr('cycle:' + cycle));
  const ps = shuffle(scam, rs);
  const pl = shuffle(legit, rs);
  const picked = [
    ...ps.slice(slot * nScam, slot * nScam + nScam),
    ...pl.slice(slot * nLegit, slot * nLegit + nLegit),
  ];
  return shuffle(picked, mulberry32(hashStr('order:' + day)));
}

// Duels / friend challenges: a short random seed string reproduces the same set.
export function seededSet(scenarios, seed, size = DAILY_SIZE) {
  const rnd = mulberry32(hashStr('seed:' + seed));
  const nScam = Math.ceil(size * 0.6);
  const scam = shuffle(scenarios.filter((s) => s.scam), rnd).slice(0, nScam);
  const legit = shuffle(scenarios.filter((s) => !s.scam), rnd).slice(0, size - nScam);
  return shuffle([...scam, ...legit], rnd);
}

export function randomSeed() {
  const c = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  const buf = new Uint32Array(6);
  (globalThis.crypto || {}).getRandomValues ? crypto.getRandomValues(buf) : buf.forEach((_, i) => (buf[i] = Math.random() * 4e9));
  for (let i = 0; i < 6; i++) s += c[buf[i] % c.length];
  return s;
}

/* ---------- scoring ---------- */
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function scoreAnswer(sc, answer, ms) {
  const correct = (answer === 'scam') === !!sc.scam;
  const t = clamp(Number(ms) || 30000, 800, 30000);
  const speed = correct ? Math.round(50 * Math.max(0, 1 - (t - 800) / 14200)) : 0;
  return { correct, speed, points: correct ? 100 + speed : 0 };
}

// answers: [{id, a:'scam'|'legit', ms}] — must match `set` order and length.
export function scoreSet(set, answers) {
  if (!Array.isArray(answers) || answers.length !== set.length) return null;
  let score = 0, correct = 0, fooled = 0;
  const results = [];
  for (let i = 0; i < set.length; i++) {
    const a = answers[i];
    if (!a || a.id !== set[i].id || (a.a !== 'scam' && a.a !== 'legit')) return null;
    const r = scoreAnswer(set[i], a.a, a.ms);
    score += r.points;
    if (r.correct) correct++;
    else if (set[i].scam) fooled++; // believed a scam was legit
    results.push({ id: set[i].id, ok: r.correct, points: r.points });
  }
  return { score, correct, fooled, total: set.length, results };
}

export function gridOf(results) {
  return results.map((r) => (r.ok ? '🟩' : '🟥')).join('');
}

/* ---------- Scam IQ ---------- */
// history: [{d:1..3, ok:boolean, scam:boolean}] (most recent 100 answers)
export function computeIQ(history) {
  const h = (history || []).slice(-100);
  const n = h.length;
  if (n < 10) return null;
  let got = 0, max = 0;
  for (const x of h) {
    const w = x.d || 1;
    max += w * (x.scam && !x.ok ? 1.5 : 1); // missing a real scam is the costly mistake
    if (x.ok) got += w;
  }
  const acc = max ? got / max : 0;
  const conf = Math.min(1, n / 30);
  return clamp(Math.round(100 + (acc - 0.75) * 160 * conf), 55, 160);
}

export const RANKS = [
  { min: 145, name: 'Unscammable' },
  { min: 130, name: 'Hawkeye' },
  { min: 115, name: 'Sentinel' },
  { min: 100, name: 'Skeptic' },
  { min: 85, name: 'Rookie' },
  { min: 0, name: 'Easy Target' },
];
export function rankOf(iq) {
  if (iq == null) return 'Unranked';
  return RANKS.find((r) => iq >= r.min).name;
}

/* ---------- sharing ---------- */
export function shareText({ n, correct, total, grid, streak, url }) {
  const fire = streak > 1 ? ` 🔥${streak}` : '';
  return `FLAGGED #${n} ${correct}/${total}${fire}\n${grid}\nCan you spot the scam? ${url}`;
}

export function validUsername(u) {
  return typeof u === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(u);
}
