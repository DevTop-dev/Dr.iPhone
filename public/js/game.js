// game.js — the play loop (daily / practice / duel), reveal screen, results and server sync.
import { SCENARIOS, CATEGORIES } from '../data/scenarios.js';
import { dailySet, seededSet, scoreAnswer, scoreSet, gridOf, shuffle, mulberry32, todayUTC, dayNumber, rankOf, shareText, randomSeed } from './shared.js';
import { state, patch, recordAnswers, completeDay, iq, effStreak } from './store.js';
import * as api from './api.js';
import { $, $$, esc, icon, renderScenario, whyList, grid, toast, countUp, vibrate, fmtCountdown, msToNextDay, copyText } from './ui.js';
import { openShare } from './share.js';

export const baseUrl = () => location.href.split('#')[0];
export let serverDay = null; // set at boot if the API answered
export const setServerDay = (d) => { serverDay = d; };
export const today = () => serverDay || todayUTC();

const app = () => $('#app');
let G = null;       // current game
let tickTimer = null;

export function stop() {
  document.removeEventListener('keydown', onKey);
  clearInterval(tickTimer);
  G = null;
}

/* ---------- starting games ---------- */
export function startDaily() {
  const day = today();
  const s = state();
  if (s.days[day]) { location.hash = '#/result/daily'; return; }
  const set = dailySet(SCENARIOS, day);
  const g = { mode: 'daily', day, n: dayNumber(day), set, i: 0, answers: [], results: [], score: 0 };
  if (s.prog && s.prog.day === day) { // resume after refresh: no do-overs, the answers are already seen
    g.answers = s.prog.answers.slice(0, set.length);
    g.results = g.answers.map((a, k) => { const r = scoreAnswer(set[k], a.a, a.ms); return { id: a.id, ok: r.correct, points: r.points, a: a.a }; });
    g.score = g.results.reduce((t, r) => t + r.points, 0);
    g.i = g.answers.length;
  }
  begin(g);
}
export function startPractice() {
  const set = shuffle(SCENARIOS, mulberry32((Math.random() * 4e9) >>> 0));
  begin({ mode: 'practice', set, i: 0, answers: [], results: [], score: 0 });
}
export function startDuel(seed, vs) {
  const set = seededSet(SCENARIOS, seed);
  begin({ mode: 'duel', seed, vs, set, i: 0, answers: [], results: [], score: 0 });
}
export function newDuel() { location.hash = '#/play/duel/' + randomSeed(); }

function begin(g) {
  stop();
  G = { ...g, locked: false, crowd: {}, unsent: [] };
  document.addEventListener('keydown', onKey);
  if (G.i >= G.set.length) return finish();
  renderQ();
  if (api.isOnline()) api.crowdStats(G.set.map((s) => s.id).slice(0, 12)).then((d) => { if (G) G.crowd = d.stats || {}; }).catch(() => {});
}

/* ---------- question screen ---------- */
function dots() {
  if (G.mode === 'practice') return `<div class="dots"><span class="dtxt">Card ${G.i + 1}</span></div>`;
  return `<div class="dots">${G.set.map((_, k) => `<i class="${k < G.results.length ? (G.results[k].ok ? 'ok' : 'no') : k === G.i ? 'cur' : ''}"></i>`).join('')}</div>`;
}
const modeLabel = () => (G.mode === 'daily' ? `Daily #${G.n}` : G.mode === 'duel' ? (G.vs ? `Duel vs ${esc(G.vs.name)}` : 'Duel') : 'Practice');

function renderQ() {
  const sc = G.set[G.i];
  app().innerHTML = `
  <section class="play fade">
    <div class="p-top">
      <button class="icon-btn" data-act="quit" aria-label="Quit">${icon('x', 20)}</button>
      <div class="p-mid"><span class="eyebrow">${modeLabel()}</span>${dots()}</div>
      <div class="pts"><b>${G.score}</b><small>pts</small></div>
    </div>
    <div class="timer"><i id="tbar"></i></div>
    <div class="stage">
      <div class="cardwrap" id="cw">${renderScenario(sc, false)}</div>
      <div class="stamp s-l">SCAM</div><div class="stamp s-r">LEGIT</div>
    </div>
    <h2 class="ask">Scam or legit?</h2>
    <div class="choices">
      <button class="ch scam" data-a="scam"><span>${icon('x', 20)}</span>SCAM</button>
      <button class="ch legit" data-a="legit"><span>${icon('check', 20)}</span>LEGIT</button>
    </div>
    <p class="hint">Swipe the card · or use ← →</p>
  </section>`;
  window.scrollTo(0, 0);
  G.t0 = performance.now();
  G.locked = false;
  const bar = $('#tbar');
  if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = 'drain 15s linear forwards'; }
  attachSwipe();
}

function attachSwipe() {
  const cw = $('#cw'), sl = $('.s-l'), sr = $('.s-r');
  if (!cw) return;
  let sx = 0, dx = 0, drag = false;
  cw.addEventListener('pointerdown', (e) => { if (G.locked || (e.button && e.button > 0)) return; drag = true; sx = e.clientX; dx = 0; try { cw.setPointerCapture(e.pointerId); } catch { /* ignore */ } cw.classList.add('drag'); });
  cw.addEventListener('pointermove', (e) => {
    if (!drag) return;
    dx = e.clientX - sx;
    cw.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`;
    const k = Math.min(1, Math.abs(dx) / 110);
    (dx < 0 ? sl : sr).style.opacity = k; (dx < 0 ? sr : sl).style.opacity = 0;
  });
  const end = () => {
    if (!drag) return;
    drag = false; cw.classList.remove('drag');
    if (Math.abs(dx) > 110) answer(dx < 0 ? 'scam' : 'legit');
    else { cw.style.transform = ''; sl.style.opacity = 0; sr.style.opacity = 0; }
  };
  cw.addEventListener('pointerup', end);
  cw.addEventListener('pointercancel', end);
}

function onKey(e) {
  if (!G || e.target.closest('input,textarea')) return;
  if (!G.locked) {
    if (e.key === 'ArrowLeft') answer('scam');
    else if (e.key === 'ArrowRight') answer('legit');
  } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
    const nx = $('[data-act="next"]'); if (nx) { e.preventDefault(); nx.click(); }
  }
}

/* ---------- answer + reveal ---------- */
function answer(a) {
  if (!G || G.locked) return;
  G.locked = true;
  const sc = G.set[G.i];
  const ms = Math.round(performance.now() - G.t0);
  const r = scoreAnswer(sc, a, ms);
  G.answers.push({ id: sc.id, a, ms });
  G.results.push({ id: sc.id, ok: r.correct, points: r.points, a });
  G.score += r.points;
  G.unsent.push({ id: sc.id, a });
  recordAnswers([{ d: sc.d, ok: r.correct, scam: sc.scam }]);
  if (G.mode === 'daily') patch({ prog: { day: G.day, answers: G.answers } });
  vibrate(r.correct ? 12 : [35, 50, 35]);
  renderReveal(sc, r, a);
}

function verdictTitle(sc, ok) {
  if (ok) return sc.scam ? 'Spotted it' : 'Good call — this one is real';
  return sc.scam ? 'You got fooled' : 'False alarm — this one is real';
}

function renderReveal(sc, r, a) {
  const crowd = G.crowd[sc.id];
  const crowdLine = crowd ? `<div class="crowd"><i></i>${crowd.wrongPct}% of ${crowd.n.toLocaleString()} players got this one wrong</div>` : '';
  const last = G.mode !== 'practice' && G.i === G.set.length - 1;
  const el = app();
  el.innerHTML = `
  <section class="play reveal">
    <div class="p-top">
      <button class="icon-btn" data-act="quit" aria-label="Quit">${icon('x', 20)}</button>
      <div class="p-mid"><span class="eyebrow">${modeLabel()}</span>${dots()}</div>
      <div class="pts"><b id="pts">${G.score - r.points}</b><small>pts</small></div>
    </div>
    <div class="stage"><div class="cardwrap revealed ${r.correct ? 'ok' : 'no'}" id="cw">${renderScenario(sc, true)}</div></div>
    <div class="verdict ${r.correct ? 'ok' : 'no'} pop" id="verdict">
      <div class="v-h"><span class="badge">${r.correct ? icon('check', 18) : icon('x', 18)}</span><b>${verdictTitle(sc, r.correct)}</b>${r.correct ? `<em>+${r.points}${r.speed ? ` <small>(${r.speed} speed)</small>` : ''}</em>` : ''}</div>
      <p class="v-line"><strong>${sc.scam ? 'This was a scam.' : 'This was legitimate.'}</strong> ${esc(sc.verdict)}</p>
      <h3 class="v-sub">${sc.scam ? 'Red flags' : 'Why it’s safe'}</h3>
      ${whyList(sc)}
      <div class="tip"><b>${sc.scam ? 'What to do' : 'Remember'}</b><span>${esc(sc.tip)}</span></div>
      ${crowdLine}
      <button class="btn primary lg block" data-act="next">${last ? 'See my result' : 'Next card'} →</button>
    </div>
  </section>`;
  const pts = $('#pts'); if (pts) countUp(pts, G.score, 600);
  setTimeout(() => { const v = $('#verdict'); if (v) v.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }, 120);
}

/* ---------- events (delegated from app.js) ---------- */
export function onClick(e) {
  const t = e.target.closest('[data-a],[data-act]');
  if (!t || !G) return false;
  if (t.dataset.a) { answer(t.dataset.a); return true; }
  const act = t.dataset.act;
  if (act === 'next') { G.i++; if (G.i >= G.set.length) finish(); else renderQ(); return true; }
  if (act === 'quit') { quit(); return true; }
  return false;
}

function quit() {
  if (G.mode === 'practice' && G.results.length) return finish();
  if (G.results.length && !confirm(G.mode === 'daily' ? 'Leave now? Your progress is saved — you can finish later today.' : 'Leave this game?')) return;
  const was = G.mode;
  stop();
  location.hash = was === 'daily' ? '#/' : '#/';
}

/* ---------- finishing ---------- */
function flushPractice() {
  if (!G || !G.unsent.length || G.mode === 'daily') return;
  if (api.isOnline() && state().key) api.sendPractice(G.unsent.slice(0, 10)).catch(() => {});
}

function finish() {
  const mode = G.mode;
  const set = G.set.slice(0, G.answers.length);
  const sc = scoreSet(set, G.answers);
  const res = { mode, score: sc.score, correct: sc.correct, total: sc.total, fooled: sc.fooled, results: sc.results, grid: gridOf(sc.results), answers: G.answers };
  if (mode === 'daily') {
    Object.assign(res, { day: G.day, n: G.n });
    completeDay(G.day, res);
    patch({ prog: null });
    stop();
    location.hash = '#/result/daily';
    syncDaily(res.day);
    return;
  }
  if (mode === 'duel') Object.assign(res, { seed: G.seed, vs: G.vs || null });
  flushPractice();
  window.__last = res;
  stop();
  renderResult(res);
  history.replaceState(null, '', '#/result/' + mode);
}

export function lastResult() { return window.__last || null; }

/* ---------- server sync (daily) ---------- */
export async function syncDaily(day) {
  const s = state();
  const res = s.days[day];
  if (!res || res.synced) return;
  try {
    if (!api.isOnline() && !(await api.ping())) return; // local mode: nothing to do
    const u = await api.ensureAccount();
    if (u.isNew) toast(`Account created: ${u.username} — your recovery key is in Profile`, 4200);
    const d = await api.submitDaily(day, res.answers);
    res.synced = true;
    res.server = { percentile: d.percentile, players: d.players, streak: d.streak, best: d.best_streak, score: d.score };
    patch({ days: s.days, streak: Math.max(s.streak, d.streak), lastDay: day });
  } catch (e) {
    if (e && (e.error === 'already_played' || e.error === 'wrong_day' || e.error === 'bad_answers')) { res.synced = true; patch({ days: s.days }); }
    else return;
  }
  if (location.hash.startsWith('#/result/daily')) viewDailyResult();
}

/* ---------- result screens ---------- */
function rankLine() { const q = iq(); return q == null ? { v: '—', r: 'play 10 cards' } : { v: String(q), r: rankOf(q) }; }

function missedList(res) {
  const miss = res.results.filter((r) => !r.ok).map((r) => SCENARIOS.find((s) => s.id === r.id)).filter(Boolean);
  if (!miss.length) return `<div class="panel perfect"><b>Flawless.</b><span>Nothing got past you.</span></div>`;
  return `<div class="panel"><h3 class="v-sub">Cards that got you</h3>${miss.map((s) => `<a class="miss" href="#/playbook/${s.cat}"><b>${esc(CATEGORIES[s.cat].name)}</b><span>${esc(s.verdict)}</span></a>`).join('')}</div>`;
}

export function viewDailyResult() {
  const day = today();
  const res = state().days[day] || state().days[Object.keys(state().days).sort().pop()];
  if (!res || !res.day) { location.hash = '#/'; return; }
  renderResult({ ...res, mode: 'daily' });
}

export function renderResult(res) {
  const s = state();
  const q = rankLine();
  const streak = res.mode === 'daily' ? ((res.server && res.server.streak) || effStreak()) : effStreak();
  const isDaily = res.mode === 'daily';
  const sv = res.server;
  let title = isDaily ? `Daily #${res.n} · complete` : res.mode === 'duel' ? 'Duel · complete' : 'Practice · finished';
  let versus = '';
  if (res.mode === 'duel' && res.vs) {
    const me = res.score, them = res.vs.score;
    const verdict = me > them ? 'You win' : me < them ? `${esc(res.vs.name)} wins` : 'Dead heat';
    versus = `<div class="panel versus ${me > them ? 'win' : me < them ? 'lose' : ''}"><div class="vs-row"><div><small>You</small><b>${me}</b>${grid(res.results)}</div><div class="vs-mid">VS</div><div><small>${esc(res.vs.name)}</small><b>${them}</b>${res.vs.grid ? grid(res.vs.grid.split('').map((c) => ({ ok: c === '1' }))) : ''}</div></div><h3>${verdict}</h3></div>`;
  }
  const pct = isDaily && sv && sv.percentile != null ? `<div class="pctline"><b>Better than ${sv.percentile}%</b> of today’s ${sv.players.toLocaleString()} players</div>` : '';
  const next = isDaily ? `<div class="nextin"><span>Next daily in</span><b id="cd">${fmtCountdown(msToNextDay())}</b></div>` : '';
  app().innerHTML = `
  <section class="result fade">
    <div class="eyebrow center">${title}</div>
    <div class="r-score"><span id="sc">0</span><small>pts</small></div>
    ${grid(res.results, true)}
    <div class="r-sub">${res.correct}/${res.total} spotted${res.fooled ? ` · fooled ${res.fooled}×` : ''}</div>
    ${pct}
    ${versus}
    <div class="stats3">
      <div class="stat"><small>Streak</small><b>${streak > 0 ? icon('flame', 22) + streak : '—'}</b></div>
      <div class="stat"><small>Scam IQ</small><b>${q.v}</b><span>${q.r}</span></div>
      <div class="stat"><small>Accuracy</small><b>${Math.round((res.correct / res.total) * 100)}%</b></div>
    </div>
    <div class="r-actions">
      <button class="btn primary lg" data-r="share">${icon('share', 20)} Share result</button>
      ${res.mode === 'duel' && !res.vs ? `<button class="btn lg" data-r="invite">${icon('swords', 20)} Send duel link</button>` : `<button class="btn lg" data-r="duel">${icon('swords', 20)} Challenge a friend</button>`}
      ${res.mode === 'practice' ? `<button class="btn" data-r="again">Play again</button>` : ''}
      <a class="btn ghost" href="#/">Home</a>
    </div>
    ${missedList(res)}
    ${next}
  </section>`;
  countUp($('#sc'), res.score, 1100);
  if (isDaily) {
    clearInterval(tickTimer);
    tickTimer = setInterval(() => { const c = $('#cd'); if (!c) return clearInterval(tickTimer); c.textContent = fmtCountdown(msToNextDay()); }, 1000);
  }
  app().querySelector('.r-actions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    const a = b.dataset.r;
    if (a === 'share') doShare(res, streak, q);
    if (a === 'duel') newDuel();
    if (a === 'again') startPractice();
    if (a === 'invite') inviteDuel(res);
  });
}

function doShare(res, streak, q) {
  const url = baseUrl();
  const name = state().user && state().user.username;
  const n = res.n || '';
  const text = res.mode === 'daily'
    ? shareText({ n, correct: res.correct, total: res.total, grid: res.grid, streak, url })
    : `FLAGGED ${res.correct}/${res.total} ${res.grid}\nCan you spot the scam? ${url}`;
  openShare({
    text, url,
    card: { eyebrow: res.mode === 'daily' ? `Daily #${n}` : res.mode === 'duel' ? 'Duel' : 'Practice', score: res.score, correct: res.correct, total: res.total, results: res.results, streak, iq: q.v === '—' ? null : Number(q.v), rank: q.v === '—' ? '' : q.r, name, host: location.host || 'flagged', tagline: 'Can you beat me?' },
  });
}

export function duelLink(res, nick) {
  const bits = res.results.map((r) => (r.ok ? '1' : '0')).join('');
  return `${baseUrl()}#/duel/${res.seed}?n=${encodeURIComponent(nick || 'A friend')}&s=${res.score}&g=${bits}`;
}

function inviteDuel(res) {
  const nick = (state().user && state().user.username) || state().nick || '';
  const url = duelLink(res, nick || 'A friend');
  const text = `I scored ${res.score} on FLAGGED ${res.grid} — can you spot more scams than me?\n${url}`;
  const done = async () => {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
    copyText(text);
  };
  done();
}
