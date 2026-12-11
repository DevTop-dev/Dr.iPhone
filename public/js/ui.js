// ui.js — small UI toolkit: escaping, toast/modal, icons, and the "phone/email/browser" scenario renderer.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- icons & brand ---------- */
const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const svg = (inner, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${Object.entries(P).map(([k, v]) => `${k}="${v}"`).join(' ')} aria-hidden="true">${inner}</svg>`;
export const icon = (n, size) => svg({
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 12h8"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  board: '<path d="M7 20V10M12 20V4M17 20v-7"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  swords: '<path d="M5 19l9-9M14 5h5v5M19 5l-9 9"/><path d="M5 5l4 4"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 15.5h.01M12 12h.01M8.5 15.5h.01M15.5 8.5h.01"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
}[n] || '', size);

export const logo = (size = 26) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#151518" stroke="#2a2a30"/><path d="M10 6v21" stroke="#f4f4f5" stroke-width="2.4" stroke-linecap="round"/><path d="M11.2 7.5h12.3l-3.1 4.6 3.1 4.6H11.2z" fill="#ff4a4a"/></svg>`;

/* ---------- toast & modal ---------- */
export function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), ms);
}

export function modal(html, { cls = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal';
  wrap.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('noscroll');
  const close = () => { wrap.remove(); document.body.classList.remove('noscroll'); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  requestAnimationFrame(() => wrap.classList.add('on'));
  return { el: wrap, close };
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove(); toast(ok ? 'Copied' : 'Copy failed'); return ok;
  }
}

/* ---------- misc helpers ---------- */
export function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
export function msToNextDay() {
  const n = new Date();
  return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - n.getTime();
}
export function countUp(el, to, ms = 900) {
  if (!el) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || to === 0) { el.textContent = to; return; }
  const t0 = performance.now();
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* ignore */ } };

export function gauge(pct, label, tone) {
  const r = 52, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return `<div class="gauge ${tone}"><svg viewBox="0 0 120 120" width="150" height="150"><circle cx="60" cy="60" r="${r}" class="g-bg"/><circle cx="60" cy="60" r="${r}" class="g-fg" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 60 60)"/></svg><div class="g-t"><b>${pct}</b><span>${esc(label)}</span></div></div>`;
}

/* ---------- scenario renderer ---------- */
function hl(sc, text, reveal) {
  if (!text) return '';
  if (!reveal) return esc(text);
  const ranges = [];
  sc.marks.forEach((m, i) => { const at = text.indexOf(m.t); if (at >= 0) ranges.push({ s: at, e: at + m.t.length, i }); });
  ranges.sort((a, b) => a.s - b.s);
  let out = '', pos = 0;
  for (const r of ranges) {
    if (r.s < pos) continue;
    out += esc(text.slice(pos, r.s));
    out += `<mark class="mk ${sc.scam ? 'bad' : 'good'}" style="--d:${r.i * 160}ms" data-n="${r.i + 1}">${esc(text.slice(r.s, r.e))}</mark>`;
    pos = r.e;
  }
  return out + esc(text.slice(pos));
}

function qrSVG(seed) {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const N = 21; let cells = '';
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  const inFinder = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y) && rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="none" stroke="#111" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  return `<svg viewBox="-1 -1 ${N + 2} ${N + 2}" class="qr-svg" aria-hidden="true"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/><g fill="#111">${cells}${finder(0.5, 0.5)}${finder(N - 7.5, 0.5)}${finder(0.5, N - 7.5)}</g></svg>`;
}

const initial = (s) => esc(String(s || '?').replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || '?');

export function renderScenario(sc, reveal = false) {
  const H = (t) => hl(sc, t, reveal);
  let dev = '';
  const bubbles = (msgs) => msgs.map((m) => `<div class="bub ${m.me ? 'me' : 'them'}">${H(m.t)}</div>`).join('');
  switch (sc.kind) {
    case 'sms':
      dev = `<div class="dev sms"><div class="dev-top"><span class="back">‹</span><div class="who"><i class="av">${initial(sc.from)}</i><b>${H(sc.from)}</b></div></div><div class="thread"><div class="stamp">Today</div><div class="bub them">${H(sc.body)}</div></div></div>`;
      break;
    case 'email':
      dev = `<div class="dev email"><div class="em-h"><div class="row"><span>From</span><b>${H(sc.from)}</b></div><div class="row"><span>Subject</span><b>${H(sc.subject)}</b></div></div><div class="em-b">${H(sc.body)}</div></div>`;
      break;
    case 'chat':
      dev = `<div class="dev chat"><div class="dev-top"><div class="app">${esc(sc.app || 'Chat')}</div><div class="who"><i class="av">${initial(sc.from)}</i><b>${H(sc.from)}</b></div></div><div class="thread">${bubbles(sc.msgs)}</div></div>`;
      break;
    case 'call':
      dev = `<div class="dev call"><div class="ring"><span>Incoming call</span><b>${H(sc.from)}</b></div><div class="thread">${sc.msgs.map((m) => `<div class="bub ${m.me ? 'me' : 'them'}"><small>${m.me ? 'You' : 'Caller'}</small>${H(m.t)}</div>`).join('')}</div></div>`;
      break;
    case 'site':
      dev = `<div class="dev site"><div class="bar"><i></i><i></i><i></i><div class="url">${H(sc.url)}</div></div><div class="page"><h4>${H(sc.title)}</h4><p>${H(sc.body)}</p></div></div>`;
      break;
    case 'qr':
      dev = `<div class="dev qr"><div class="sticker">${qrSVG(sc.id)}<div class="qt">${H(sc.body)}</div></div><div class="after"><small>Your phone opens</small><b class="url">${H(sc.link)}</b></div></div>`;
      break;
    default:
      dev = `<div class="dev"><div class="em-b">${H(sc.body || '')}</div></div>`;
  }
  const ctx = sc.note ? `<div class="ctx"><span>Context</span>${H(sc.note)}</div>` : '';
  return dev + ctx;
}

export function whyList(sc) {
  return `<ol class="why ${sc.scam ? 'bad' : 'good'}">${sc.marks.map((m, i) => `<li style="--d:${i * 160}ms"><i>${i + 1}</i><div><b>${esc(m.t)}</b><span>${esc(m.why)}</span></div></li>`).join('')}</ol>`;
}

export function grid(results, big = false) {
  return `<div class="sqs ${big ? 'big' : ''}">${results.map((r, i) => `<i class="sq ${r.ok ? 'ok' : 'no'}" style="--i:${i}"></i>`).join('')}</div>`;
}
