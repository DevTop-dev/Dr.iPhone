// api.js — thin client for the Worker API. If the API is unreachable the app silently runs in "local mode".
import { state, patch } from './store.js';

let online = null; // null = unknown yet
export const isOnline = () => online === true;

async function req(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'content-type': 'application/json' };
  const s = state();
  if (auth && s.key) headers.authorization = 'Bearer ' + s.key;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  let res;
  try {
    res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
  } catch {
    online = false;
    throw { offline: true };
  } finally {
    clearTimeout(timer);
  }
  if (!(res.headers.get('content-type') || '').includes('json')) { online = false; throw { offline: true }; }
  const data = await res.json();
  online = true;
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}

export async function ping() {
  try { return await req('/api/today', { auth: false }); } catch { return null; }
}

export async function ensureAccount() {
  const s = state();
  if (s.key && s.user) return s.user;
  const d = await req('/api/auth/guest', { method: 'POST', body: {}, auth: false });
  patch({ key: d.key, user: d.user });
  return { ...d.user, isNew: true };
}

export async function login(key) {
  const d = await req('/api/auth/login', { method: 'POST', body: { key }, auth: false });
  patch({ key: String(key).trim(), user: d.user });
  return d.user;
}

export const me = () => req('/api/me');
export const rename = (username) => req('/api/me', { method: 'PATCH', body: { username } });
export const rotateKey = () => req('/api/auth/rotate', { method: 'POST' });
export const submitDaily = (day, answers) => req('/api/daily', { method: 'POST', body: { day, answers } });
export const sendPractice = (answers) => req('/api/practice', { method: 'POST', body: { answers } });
export const leaderboard = (type, country, day) =>
  req(`/api/leaderboard?type=${type}${country ? '&country=' + country : ''}${day ? '&day=' + day : ''}`, { auth: false });
export const crowdStats = (ids) => req('/api/stats?ids=' + ids.join(','), { auth: false });
