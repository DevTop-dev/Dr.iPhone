// views.js — all non-game screens.
import { SCENARIOS, CATEGORIES } from '../data/scenarios.js';
import { dayNumber, rankOf, RANKS, shareText, validUsername } from './shared.js';
import { state, patch, iq, effStreak, accuracy, resetAll } from './store.js';
import * as api from './api.js';
import { analyze } from './analyzer.js';
import { $, $$, esc, icon, logo, renderScenario, whyList, gauge, grid, toast, modal, copyText, countUp, fmtCountdown, msToNextDay } from './ui.js';
import { baseUrl, today, newDuel, startPractice } from './game.js';
import { openShare } from './share.js';

const app = () => $('#app');
let timers = [];
export const clearTimers = () => { timers.forEach(clearInterval); timers = []; };
const every = (fn, ms) => timers.push(setInterval(fn, ms));

/* =============================== HOME =============================== */
export function viewHome() {
  const s = state();
  const day = today();
  const played = s.days[day];
  const prog = s.prog && s.prog.day === day ? s.prog.answers.length : 0;
  const q = iq();
  const streak = effStreak(day);
  const cta = played
    ? `<div class="daily done">
         <div class="d-l"><span class="eyebrow">Today’s challenge · #${dayNumber(day)}</span>${grid(played.results)}<b class="d-score">${played.score}<small> pts</small></b></div>
         <div class="d-r"><div class="nextin"><span>Next in</span><b id="cd">${fmtCountdown(msToNextDay())}</b></div><a class="btn" href="#/result/daily">View result</a></div>
       </div>`
    : `<div class="daily">
         <div class="d-l"><span class="eyebrow"><i class="live"></i> Daily #${dayNumber(day)} · same 5 cards worldwide</span><h2>${prog ? `Continue today’s challenge (${prog}/5)` : 'Can you spot today’s scams?'}</h2><p>5 cards · about 60 seconds · resets at midnight UTC</p></div>
         <a class="btn primary lg pulse" href="#/play/daily">${icon('play', 18)} ${prog ? 'Continue' : 'Play now'}</a>
       </div>`;
  app().innerHTML = `
  <section class="home fade">
    <div class="hero">
      <div class="eyebrow"><i class="live"></i> Free forever · no premium · no ads</div>
      <h1>Spot the scam<br><em>before it spots you.</em></h1>
      <p class="lead">A 60-second daily game that trains your instincts against the tricks costing people billions every year — fake delivery texts, voice-cloned relatives, “investment friends”. Play, share, protect your family.</p>
    </div>
    ${cta}
    <div class="stats3 compact">
      <div class="stat"><small>Streak</small><b>${streak > 0 ? icon('flame', 20) + streak : '—'}</b></div>
      <div class="stat"><small>Scam IQ</small><b>${q == null ? '—' : q}</b><span>${rankOf(q)}</span></div>
      <div class="stat"><small>Accuracy</small><b>${accuracy() == null ? '—' : accuracy() + '%'}</b></div>
    </div>
    <div class="tiles">
      <a class="tile" href="#/play/practice"><i>${icon('dice', 24)}</i><b>Practice</b><span>Endless cards, no pressure</span></a>
      <button class="tile" data-go="duel"><i>${icon('swords', 24)}</i><b>Duel a friend</b><span>Same 5 cards, who spots more?</span></button>
      <a class="tile" href="#/scan"><i>${icon('scan', 24)}</i><b>Scan a message</b><span>Paste anything suspicious</span></a>
      <a class="tile" href="#/shield"><i>${icon('shield', 24)}</i><b>Family Shield</b><span>Safe word + rules for the ones you love</span></a>
      <a class="tile" href="#/playbook"><i>${icon('book', 24)}</i><b>Scam Playbook</b><span>${Object.keys(CATEGORIES).length - 1} tricks, decoded</span></a>
      <a class="tile" href="#/board"><i>${icon('board', 24)}</i><b>Leaderboard</b><span>Today &amp; longest streaks</span></a>
    </div>
    <div class="panel promise">
      <h3>Built to be free. Actually free.</h3>
      <div class="pgrid">
        <div><b>No Premium</b><span>Every card, tool and mode is open to everyone.</span></div>
        <div><b>No ads</b><span>Nobody pays for your attention here.</span></div>
        <div><b>No sign-up wall</b><span>Play instantly. An account is optional and needs no email.</span></div>
        <div><b>Your data stays yours</b><span>The message scanner runs on your device only.</span></div>
      </div>
    </div>
  </section>`;
  app().querySelector('[data-go="duel"]').addEventListener('click', newDuel);
  if (played) every(() => { const c = $('#cd'); if (c) c.textContent = fmtCountdown(msToNextDay()); }, 1000);
}

/* =============================== DUEL LANDING =============================== */
export function viewDuelLanding(seed, q) {
  const name = q.get('n') || 'A friend', score = q.get('s'), g = q.get('g') || '';
  const has = score != null && /^\d+$/.test(score);
  app().innerHTML = `
  <section class="narrow fade center">
    <div class="eyebrow center"><i class="live"></i> You’ve been challenged</div>
    <h1 class="mid"><em>${esc(name)}</em> thinks you can’t out-spot them.</h1>
    ${has ? `<div class="panel versus"><small>${esc(name)}’s score</small><b class="big">${esc(score)}</b>${g ? grid(g.slice(0, 8).split('').map((c) => ({ ok: c === '1' }))) : ''}</div>` : ''}
    <p class="lead">5 real-looking messages. Scam or legit? Same cards for both of you. 60 seconds.</p>
    <a class="btn primary lg" href="#/play/duel/${esc(seed)}?${has ? `n=${encodeURIComponent(name)}&s=${score}&g=${esc(g)}` : ''}">${icon('swords', 20)} Accept the duel</a>
  </section>`;
}

/* =============================== SCAN =============================== */
const LEVELS = {
  high: { t: 'Very likely a scam', tone: 'bad', d: 'Several classic scam signals at once. Do not click, pay or reply.' },
  medium: { t: 'Suspicious', tone: 'warn', d: 'Enough warning signs to stop and verify another way.' },
  low: { t: 'A few warning signs', tone: 'warn', d: 'Not conclusive, but worth a second look before acting.' },
  none: { t: 'No obvious red flags', tone: 'good', d: 'That is not a guarantee. If money, logins or codes are involved, verify through the official app or site.' },
};

function highlightText(text, hs) {
  const ranges = [];
  const low = text.toLowerCase();
  for (const h of hs) {
    const needle = h.toLowerCase(); if (!needle) continue;
    let at = 0;
    while ((at = low.indexOf(needle, at)) >= 0) { ranges.push([at, at + needle.length]); at += needle.length; }
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let out = '', pos = 0;
  for (const [s, e] of ranges) { if (s < pos) continue; out += esc(text.slice(pos, s)) + `<mark class="mk bad">${esc(text.slice(s, e))}</mark>`; pos = e; }
  return out + esc(text.slice(pos));
}

export function viewScan() {
  const examples = ['s01', 's11', 's02', 's13'].map((id) => SCENARIOS.find((x) => x.id === id));
  const asText = (sc) => (sc.body || '') + (sc.link ? '\n' + sc.link : '') + (sc.msgs ? sc.msgs.filter((m) => !m.me).map((m) => m.t).join('\n') : '');
  app().innerHTML = `
  <section class="narrow fade">
    <div class="eyebrow">Scam scanner</div>
    <h1 class="mid">Got a weird message?<br><em>Paste it. Know in a second.</em></h1>
    <p class="lead">Texts, emails, DMs, links. The scan runs <b>on your device</b> — nothing you paste is uploaded or stored.</p>
    <textarea id="scan-in" class="ta" rows="6" placeholder="Paste the suspicious message or link here…" spellcheck="false"></textarea>
    <div class="chips"><span class="muted small">Try an example:</span>${examples.map((e, i) => `<button class="chip" data-ex="${i}">${esc({ s01: 'Parcel fee text', s11: 'Boss wants gift cards', s02: 'Bank “alert”', s13: '“Accidental” code' }[e.id])}</button>`).join('')}</div>
    <div id="scan-out"></div>
  </section>`;
  const input = $('#scan-in'), out = $('#scan-out');
  const run = () => {
    const t = input.value;
    const r = analyze(t);
    if (r.empty) { out.innerHTML = ''; return; }
    const L = LEVELS[r.level];
    out.innerHTML = `
      <div class="scan-res pop">
        <div class="scan-top">${gauge(r.score, 'risk', L.tone)}<div><h2 class="${L.tone}">${L.t}</h2><p>${L.d}</p></div></div>
        <div class="panel"><h3 class="v-sub">What we noticed</h3><div class="hl">${highlightText(t, r.highlights)}</div></div>
        ${r.findings.length ? `<ol class="why bad">${r.findings.map((f) => `<li><i>${f.sev === 3 ? '!!' : f.sev === 2 ? '!' : '·'}</i><div><b>${esc(f.title)}</b><span>${esc(f.why)}</span></div></li>`).join('')}</ol>` : ''}
        ${r.advice.length ? `<div class="panel"><h3 class="v-sub">What to do</h3><ul class="plain">${r.advice.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
        <p class="muted small">Automated heuristics can miss things and occasionally over-warn. Treat it as a second opinion, not a verdict.</p>
      </div>`;
  };
  let t; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 250); });
  app().querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => { input.value = asText(examples[b.dataset.ex]); run(); input.focus(); }));
}

/* =============================== FAMILY SHIELD =============================== */
const WORDS = ['amber', 'anchor', 'apricot', 'arrow', 'badger', 'banjo', 'beacon', 'biscuit', 'bramble', 'cactus', 'canyon', 'cedar', 'cobalt', 'comet', 'copper', 'daisy', 'dolphin', 'ember', 'falcon', 'fern', 'ginger', 'glacier', 'harbor', 'hazel', 'indigo', 'jasmine', 'kettle', 'lantern', 'lemon', 'maple', 'marble', 'meadow', 'mango', 'nectar', 'olive', 'orchid', 'otter', 'paprika', 'pebble', 'pepper', 'pickle', 'quartz', 'raven', 'saffron', 'sailor', 'teapot', 'thistle', 'tractor', 'tulip', 'velvet', 'walnut', 'willow', 'yodel', 'zebra', 'puddle', 'rocket', 'sparrow', 'toffee', 'umbrella', 'violin', 'waffle', 'whistle', 'pumpkin', 'cinnamon'];
const rollWord = () => {
  const b = new Uint32Array(3); crypto.getRandomValues(b);
  return [...b].map((x) => WORDS[x % WORDS.length]).join(' ');
};

export function viewShield() {
  const word = rollWord();
  app().innerHTML = `
  <section class="narrow fade">
    <div class="eyebrow">Family Shield</div>
    <h1 class="mid">Voices can be cloned.<br><em>Agree a safe word today.</em></h1>
    <p class="lead">Scammers can fake a relative’s voice from a few seconds of video. A secret family word — agreed in person, never typed in chat — beats any AI.</p>
    <div class="panel word">
      <small>Your family safe word</small>
      <b id="sw">${esc(word)}</b>
      <div class="row-btns"><button class="btn" id="roll">${icon('dice', 18)} Roll another</button><button class="btn" id="cp">${icon('copy', 18)} Copy invite</button><button class="btn primary" id="shr">${icon('share', 18)} Send to family</button></div>
      <p class="muted small">Generated on your device and never sent anywhere. Share the idea — then tell them the word in person or on a call.</p>
    </div>
    <h3 class="v-sub">The 5 rules that stop most scams</h3>
    <ol class="rules">
      <li><b>Pause.</b><span>Urgency is the weapon. Nothing real needs money in the next 10 minutes.</span></li>
      <li><b>Hang up, call back.</b><span>Use a number you already have — not the one that called or texted.</span></li>
      <li><b>Never read out a code.</b><span>Not to the bank, not to “support”, not to a friend’s friend.</span></li>
      <li><b>No gift cards, crypto or wire transfers</b><span>for anything “official”. Ever.</span></li>
      <li><b>Tell someone.</b><span>Scams need secrecy. One conversation breaks most of them.</span></li>
    </ol>
    <div class="panel protect">
      <h3>Someone you want to protect?</h3>
      <p>Send them a challenge. It’s the friendliest way to teach what no lecture can.</p>
      <button class="btn primary lg" id="chal">${icon('swords', 20)} Challenge them to a duel</button>
    </div>
  </section>`;
  const sw = $('#sw');
  const msg = () => `Quick idea, because scammers can now fake voices: let’s pick a family safe word that we ONLY use to prove it’s really us in an emergency. Ours: “${sw.textContent}”. Don’t type it in chats — remember it. If anyone calls asking for money and can’t say it, hang up and call me back.`;
  $('#roll').addEventListener('click', () => { sw.textContent = rollWord(); sw.classList.remove('pop'); void sw.offsetWidth; sw.classList.add('pop'); });
  $('#cp').addEventListener('click', () => copyText(msg()));
  $('#shr').addEventListener('click', async () => { try { if (navigator.share) return await navigator.share({ text: msg() }); } catch { return; } copyText(msg()); });
  $('#chal').addEventListener('click', newDuel);
}

/* =============================== LEADERBOARD =============================== */
export async function viewBoard() {
  const s = state();
  let type = 'daily', scope = 'world';
  app().innerHTML = `<section class="narrow fade"><div class="eyebrow">Leaderboard</div><h1 class="mid">Who’s sharpest today?</h1>
    <div class="seg" id="seg-type"><button data-v="daily" class="on">Today</button><button data-v="streak">Streaks</button></div>
    <div class="seg small" id="seg-scope"><button data-v="world" class="on">World</button><button data-v="me">My country</button></div>
    <div id="board"></div></section>`;
  const board = $('#board');
  const load = async () => {
    board.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      if (!api.isOnline() && !(await api.ping())) throw { offline: true };
      const country = scope === 'me' ? (s.user && s.user.country) : null;
      if (scope === 'me' && !country) { board.innerHTML = '<div class="panel empty"><b>Country unknown yet</b><span>Finish a daily challenge to join your country’s board.</span></div>'; return; }
      const d = await api.leaderboard(type, country, type === 'daily' ? today() : null);
      if (!d.rows.length) { board.innerHTML = '<div class="panel empty"><b>No one here yet</b><span>Be the first on the board.</span><a class="btn primary" href="#/play/daily">Play today’s challenge</a></div>'; return; }
      const mine = s.user && s.user.username;
      board.innerHTML = `<div class="lb">${d.rows.map((r) => `<div class="lb-row ${mine && r.username.toLowerCase() === mine.toLowerCase() ? 'me' : ''} ${r.rank <= 3 ? 'top' + r.rank : ''}"><i class="rk">${r.rank}</i><div class="lb-n"><b>${esc(r.username)}</b><span>${r.country ? esc(r.country) : ''}${r.grid ? ' · ' + grid(r.grid.match(/🟩|🟥/g).map((c) => ({ ok: c === '🟩' }))).replace('class="sqs ', 'class="sqs mini ') : ''}</span></div><div class="lb-v">${type === 'streak' ? icon('flame', 16) + r.value : r.value}</div></div>`).join('')}</div>`;
    } catch (e) {
      board.innerHTML = `<div class="panel empty"><b>Leaderboard unavailable</b><span>${e && e.offline ? 'You’re in local mode (no server connection). Your scores are still saved on this device.' : 'Try again in a moment.'}</span></div>`;
    }
  };
  $('#seg-type').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.v; $$('#seg-type button').forEach((x) => x.classList.toggle('on', x === b)); load(); });
  $('#seg-scope').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; scope = b.dataset.v; $$('#seg-scope button').forEach((x) => x.classList.toggle('on', x === b)); load(); });
  load();
}

/* =============================== PLAYBOOK =============================== */
export function viewPlaybook(cat) {
  if (cat && CATEGORIES[cat]) {
    const c = CATEGORIES[cat];
    const cases = SCENARIOS.filter((x) => x.cat === cat);
    app().innerHTML = `
    <section class="narrow fade">
      <a class="back-link" href="#/playbook">‹ All scam types</a>
      <div class="eyebrow">Scam Playbook</div>
      <h1 class="mid">${esc(c.name)}</h1>
      <div class="panel"><h3 class="v-sub">The tell-tale signs</h3><ul class="plain big">${c.tells.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      ${cases.map((sc) => `<article class="case"><div class="case-h"><span class="tag ${sc.scam ? 'bad' : 'good'}">${sc.scam ? 'Scam' : 'Legit'}</span><span class="muted small">${esc(sc.verdict)}</span></div>${renderScenario(sc, true)}${whyList(sc)}<div class="tip"><b>${sc.scam ? 'What to do' : 'Remember'}</b><span>${esc(sc.tip)}</span></div></article>`).join('')}
      <a class="btn primary lg" href="#/play/practice">Test yourself</a>
    </section>`;
    return;
  }
  const items = Object.entries(CATEGORIES).map(([id, c]) => ({ id, ...c, n: SCENARIOS.filter((x) => x.cat === id).length })).filter((c) => c.n);
  app().innerHTML = `
  <section class="narrow fade">
    <div class="eyebrow">Scam Playbook</div>
    <h1 class="mid">Every trick has a pattern.<br><em>Learn the patterns.</em></h1>
    <div class="cats">${items.map((c) => `<a class="cat" href="#/playbook/${c.id}"><b>${esc(c.name)}</b><span>${esc(c.tells[0])}</span><i>${c.n} case${c.n > 1 ? 's' : ''} ›</i></a>`).join('')}</div>
  </section>`;
}

/* =============================== PROFILE =============================== */
export function viewMe() {
  const s = state();
  const q = iq();
  const hist = s.history.slice(-30);
  const spark = hist.length ? `<div class="spark">${hist.map((h) => `<i class="${h.ok ? 'ok' : 'no'}"></i>`).join('')}</div>` : '<p class="muted small">Play a few cards to see your form.</p>';
  const rankLadder = RANKS.slice().reverse().map((r) => `<span class="${q != null && rankOf(q) === r.name ? 'on' : ''}">${r.name}</span>`).join('');
  app().innerHTML = `
  <section class="narrow fade">
    <div class="eyebrow">Profile</div>
    <h1 class="mid">${s.user ? esc(s.user.username) : 'Your profile'}</h1>
    <div class="panel iqbox"><div>${q == null ? '<b class="big">—</b>' : `<b class="big" id="iqn">0</b>`}<small>Scam IQ</small></div><div class="rank"><b>${rankOf(q)}</b><div class="ladder">${rankLadder}</div></div></div>
    <div class="stats3"><div class="stat"><small>Streak</small><b>${effStreak() > 0 ? icon('flame', 22) + effStreak() : '—'}</b></div><div class="stat"><small>Best streak</small><b>${s.best || '—'}</b></div><div class="stat"><small>Daily plays</small><b>${s.plays || 0}</b></div></div>
    <div class="panel"><h3 class="v-sub">Last ${hist.length || 30} answers</h3>${spark}</div>
    <div class="panel" id="acct"></div>
    <div class="panel danger"><h3 class="v-sub">Data on this device</h3><p class="muted small">Your progress is stored in this browser. Resetting removes it (your server account, if any, stays — keep your recovery key).</p><button class="btn ghost" id="reset">Reset local data</button></div>
  </section>`;
  if (q != null) countUp($('#iqn'), q, 900);
  renderAccount();
  $('#reset').addEventListener('click', () => { if (confirm('Delete all progress stored on this device?')) { resetAll(); toast('Local data cleared'); viewMe(); } });
}

function renderAccount() {
  const s = state();
  const box = $('#acct');
  if (!s.key) {
    box.innerHTML = `<h3 class="v-sub">Account</h3><p class="muted">You’re playing as a guest. An account lets you appear on leaderboards and keep your streak across devices. <b>No email, no password.</b></p>
      <div class="row-btns"><button class="btn primary" id="mk">Create my account</button><button class="btn" id="hv">I already have a key</button></div><div id="login-slot"></div>`;
    $('#mk').addEventListener('click', async () => {
      try { const u = await api.ensureAccount(); toast('Welcome, ' + u.username); viewMe(); showKey(); } catch (e) { toast(e && e.offline ? 'Server not reachable — staying in local mode' : 'Could not create account'); }
    });
    $('#hv').addEventListener('click', () => loginForm());
    return;
  }
  box.innerHTML = `<h3 class="v-sub">Account</h3>
    <div class="kv"><span>Username</span><b>${esc(s.user.username)}</b><button class="link" id="rn">Change</button></div>
    <div class="kv"><span>Country</span><b>${esc(s.user.country || '—')}</b></div>
    <div class="kv"><span>Recovery key</span><b class="mono">FLG-•••••-•••••-•••••-•••••</b><button class="link" id="sk">Show</button></div>
    <p class="muted small">Your key IS your login (no email, no password). Save it somewhere safe — it moves your account to another device.</p>
    <div class="row-btns"><button class="btn" id="hv">Sign in with another key</button><button class="btn ghost" id="rot">Rotate key</button><button class="btn ghost" id="out">Sign out on this device</button></div><div id="login-slot"></div>`;
  $('#sk').addEventListener('click', showKey);
  $('#rn').addEventListener('click', () => {
    const v = prompt('New username (3–20 letters, numbers or _):', s.user.username);
    if (v == null) return;
    if (!validUsername(v)) return toast('3–20 letters, numbers or _ only');
    api.rename(v).then(() => { patch({ user: { ...s.user, username: v } }); toast('Renamed'); viewMe(); }).catch((e) => toast(e && e.error === 'username_taken' ? 'That name is taken' : 'Could not rename'));
  });
  $('#hv').addEventListener('click', () => loginForm());
  $('#rot').addEventListener('click', async () => { if (!confirm('Create a new key? The old one stops working immediately.')) return; try { const d = await api.rotateKey(); patch({ key: d.key }); showKey(); } catch { toast('Could not rotate key'); } });
  $('#out').addEventListener('click', () => { if (confirm('Sign out here? Make sure you have saved your recovery key — it is the only way back in.')) { patch({ key: null, user: null }); viewMe(); } });
}

function showKey() {
  const s = state(); if (!s.key) return;
  const m = modal(`<div class="sh-head"><b>Your recovery key</b></div><p class="muted">This is your login. Anyone with it can sign in as you — keep it private. We can’t recover it for you (we don’t store your email).</p><div class="keybox mono" id="kb">${esc(s.key)}</div><div class="row-btns"><button class="btn primary" id="kc">${icon('copy', 18)} Copy key</button><button class="btn" data-close>Done</button></div>`);
  m.el.querySelector('#kc').addEventListener('click', () => copyText(s.key));
}

function loginForm() {
  const slot = $('#login-slot');
  slot.innerHTML = `<div class="loginrow"><input class="inp mono" id="lk" placeholder="FLG-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" spellcheck="false"><button class="btn primary" id="lg">Sign in</button></div>`;
  $('#lg').addEventListener('click', async () => {
    try { const u = await api.login($('#lk').value); toast('Signed in as ' + u.username); const d = await api.me(); patch({ user: d.user, streak: Math.max(state().streak, d.user.streak), best: Math.max(state().best, d.user.best_streak) }); viewMe(); }
    catch (e) { toast(e && e.status === 401 ? 'That key isn’t valid' : e && e.offline ? 'Server not reachable' : 'Try again in a moment'); }
  });
}

/* =============================== ABOUT =============================== */
export function viewAbout() {
  app().innerHTML = `
  <section class="narrow fade">
    <div class="eyebrow">About FLAGGED</div>
    <h1 class="mid">Scams are a skill problem.<br><em>So we built a gym.</em></h1>
    <p class="lead">People lose billions every year to messages that look almost real. Warnings don’t work — practice does. FLAGGED turns scam-spotting into a daily one-minute habit that you can share with the people you care about.</p>
    <div class="panel"><h3 class="v-sub">The promise</h3><ul class="plain big">
      <li><b>Free means free.</b> No Premium, no Pro, no subscriptions, no paid features, no hidden costs. Nobody gets a better version than you.</li>
      <li><b>No ads, no data brokering.</b> We don’t sell attention or information.</li>
      <li><b>Private by design.</b> The scanner never uploads what you paste. Accounts need no email.</li>
      <li><b>All examples are fictional</b> — brand names are made up so nothing here can be mistaken for the real thing.</li>
    </ul></div>
    <div class="panel"><h3 class="v-sub">What we store</h3><p class="muted">On your device: your progress. On our server (only if you play the daily): a username, an anonymous country code, your daily scores and streak, and which cards were answered right or wrong (to show “63% fell for this”). That’s all.</p></div>
    <div class="panel"><h3 class="v-sub">If you were scammed</h3><p class="muted">It happens to smart people. Contact your bank immediately, change passwords, and report it to your national fraud service (e.g. FTC in the US, Action Fraud in the UK, local police elsewhere). Don’t be ashamed — be fast.</p></div>
  </section>`;
}
