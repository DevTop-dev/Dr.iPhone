// app.js — router, boot, global events.
import * as game from './game.js';
import * as v from './views.js';
import { state, patch } from './store.js';
import * as api from './api.js';
import { $, $$, icon, logo, toast, modal } from './ui.js';

const NAV = { '': 'home', play: 'home', result: 'home', duel: 'home', scan: 'scan', shield: 'shield', board: 'board', me: 'me', playbook: 'playbook', about: 'me' };

function route() {
  game.stop();
  v.clearTimers();
  const raw = location.hash.slice(1) || '/';
  const [path, qs] = raw.split('?');
  const q = new URLSearchParams(qs || '');
  const seg = path.split('/').filter(Boolean);
  const key = NAV[seg[0] || ''];
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === key));
  document.body.dataset.view = seg[0] || 'home';
  window.scrollTo(0, 0);
  switch (seg[0]) {
    case undefined: return v.viewHome();
    case 'play':
      if (seg[1] === 'daily') return game.startDaily();
      if (seg[1] === 'practice') return game.startPractice();
      if (seg[1] === 'duel' && seg[2]) {
        const s = q.get('s');
        return game.startDuel(seg[2].replace(/[^a-z0-9]/gi, '').slice(0, 12), s != null && /^\d+$/.test(s) ? { name: q.get('n') || 'A friend', score: Number(s), grid: (q.get('g') || '').replace(/[^01]/g, '').slice(0, 8) } : null);
      }
      return v.viewHome();
    case 'result':
      if (seg[1] === 'daily') return game.viewDailyResult();
      if (game.lastResult()) return game.renderResult(game.lastResult());
      return v.viewHome();
    case 'duel': return seg[1] ? v.viewDuelLanding(seg[1].replace(/[^a-z0-9]/gi, '').slice(0, 12), q) : v.viewHome();
    case 'scan': return v.viewScan();
    case 'shield': return v.viewShield();
    case 'board': return v.viewBoard();
    case 'playbook': return v.viewPlaybook(seg[1]);
    case 'me': return v.viewMe();
    case 'about': return v.viewAbout();
    default: return v.viewHome();
  }
}

function setupChrome() {
  $('#brand-logo').innerHTML = logo(30);
  $$('[data-ic]').forEach((el) => { el.innerHTML = icon(el.dataset.ic, 22); });
  // "powered by DevTop" bar: a small dash reveals "Post".
  $('#dt-dash').addEventListener('click', () => { $('#dt-post').hidden = !$('#dt-post').hidden; });
  $('#dt-post').addEventListener('click', () => {
    if (typeof window.DEVTOP_POST === 'function') return window.DEVTOP_POST();
    modal('<div class="sh-head"><b>Post to DevTop</b></div><p class="muted">Publishing to the DevTop main site isn’t connected in this build yet. Add a <code>window.DEVTOP_POST</code> handler (admin code check + publish) to enable it.</p><button class="btn" data-close>OK</button>');
  });
}

async function boot() {
  setupChrome();
  document.addEventListener('click', (e) => { game.onClick(e); });
  window.addEventListener('hashchange', route);
  route();

  // connect to the server in the background; the app is fully usable without it
  const t = await api.ping();
  if (!t) return;
  game.setServerDay(t.day);
  const s = state();
  if (s.key) {
    try {
      const d = await api.me();
      const upd = { user: d.user };
      if (d.user.streak > s.streak) { upd.streak = d.user.streak; upd.lastDay = d.user.last_day; }
      if (d.user.best_streak > s.best) upd.best = d.user.best_streak;
      patch(upd);
      const r = d.today.result;
      if (r && !state().days[d.today.day]) { // already played on another device
        const results = [...r.grid.matchAll(/🟩|🟥/g)].map((m, i) => ({ id: 'x' + i, ok: m[0] === '🟩', points: 0 }));
        const days = { ...state().days, [d.today.day]: { mode: 'daily', day: d.today.day, n: d.today.n, score: r.score, correct: r.correct, total: results.length, fooled: results.filter((x) => !x.ok).length, results, grid: r.grid, answers: [], synced: true, server: { streak: d.user.streak, percentile: null, players: 0 } } };
        patch({ days });
      }
    } catch (e) {
      if (e && e.status === 401) patch({ key: null, user: null }); // key was rotated elsewhere
    }
  }
  for (const day of Object.keys(state().days)) if (!state().days[day].synced) game.syncDaily(day);
  const h = location.hash;
  if (!h || h === '#/' || h === '#') route(); // refresh home with server day/state
}

boot();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
