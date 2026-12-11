// store.js — everything the player owns lives on their device first (localStorage).
// The server only adds: leaderboards, crowd stats and moving to another device.
import { computeIQ, todayUTC, addDays } from './shared.js';

const KEY = 'flagged:v1';
const fresh = () => ({ v: 1, key: null, user: null, days: {}, history: [], streak: 0, best: 0, lastDay: null, plays: 0, pending: null, serverStreak: null });

let S = fresh();
try {
  const j = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (j && j.v === 1) S = { ...fresh(), ...j };
} catch { /* storage may be blocked (private mode / sandbox): we keep working in memory */ }

export const state = () => S;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } }
export function patch(o) { Object.assign(S, o); save(); }

export function recordAnswers(items) {
  S.history = [...S.history, ...items].slice(-100);
  save();
}
export const iq = () => computeIQ(S.history);

export function effStreak(today = todayUTC()) {
  return S.lastDay && (S.lastDay === today || S.lastDay === addDays(today, -1)) ? S.streak : 0;
}

export function accuracy() {
  const h = S.history;
  return h.length ? Math.round((h.filter((x) => x.ok).length / h.length) * 100) : null;
}

export function completeDay(day, res) {
  S.days[day] = res;
  const keys = Object.keys(S.days).sort();
  while (keys.length > 14) delete S.days[keys.shift()];
  if (S.lastDay !== day) {
    S.streak = S.lastDay === addDays(day, -1) ? S.streak + 1 : 1;
    S.lastDay = day;
    S.best = Math.max(S.best, S.streak);
    S.plays += 1;
  }
  save();
}

export function resetAll() {
  S = fresh();
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
