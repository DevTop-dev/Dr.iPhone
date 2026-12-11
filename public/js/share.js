// share.js — builds the vertical "story" image (1080×1920) for TikTok/Instagram/WhatsApp, entirely client-side.
import { modal, toast, copyText, esc, icon } from './ui.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function makeCard({ eyebrow, score, correct, total, results, streak, iq, rank, name, host, tagline }) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const font = (w, s) => `${w} ${s}px ui-sans-serif, -apple-system, "SF Pro Display", "Segoe UI", Inter, Roboto, Helvetica, Arial, sans-serif`;

  x.fillStyle = '#09090b'; x.fillRect(0, 0, W, H);
  let g = x.createRadialGradient(900, 100, 0, 900, 100, 900);
  g.addColorStop(0, 'rgba(255,74,74,0.20)'); g.addColorStop(1, 'rgba(255,74,74,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(100, 1800, 0, 100, 1800, 900);
  g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,0.035)'; x.lineWidth = 2;
  for (let i = 0; i <= W; i += 90) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 90) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }

  // brand
  x.fillStyle = '#151518'; rr(x, 90, 110, 96, 96, 28); x.fill();
  x.strokeStyle = '#2a2a30'; x.lineWidth = 3; x.stroke();
  x.strokeStyle = '#f4f4f5'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(121, 134); x.lineTo(121, 190); x.stroke();
  x.fillStyle = '#ff4a4a'; x.beginPath(); x.moveTo(126, 138); x.lineTo(167, 138); x.lineTo(157, 153); x.lineTo(167, 168); x.lineTo(126, 168); x.closePath(); x.fill();
  x.fillStyle = '#f4f4f5'; x.font = font(800, 64); x.textBaseline = 'middle'; x.fillText('FLAGGED', 214, 158);

  // eyebrow + score
  x.fillStyle = '#8e8e98'; x.font = font(700, 40); x.textAlign = 'left';
  x.fillText((eyebrow || '').toUpperCase().split('').join(' '), 90, 420);
  x.fillStyle = '#ffffff'; x.font = font(900, 360); x.textBaseline = 'alphabetic';
  x.fillText(String(score), 80, 760);
  x.fillStyle = '#8e8e98'; x.font = font(700, 64);
  x.font = font(900, 360); const w360 = x.measureText(String(score)).width;
  x.font = font(700, 64); x.fillStyle = '#8e8e98'; x.fillText('pts', 80 + w360 + 24, 760);

  // grid
  const n = results.length, size = 150, gap = 24, total0 = n * size + (n - 1) * gap;
  const gx = (W - total0) / 2;
  results.forEach((r, i) => {
    const px = gx + i * (size + gap), py = 860;
    x.fillStyle = r.ok ? '#35d49a' : '#ff4a4a';
    rr(x, px, py, size, size, 34); x.fill();
    x.strokeStyle = '#09090b'; x.lineWidth = 8; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    if (r.ok) { x.moveTo(px + 42, py + 78); x.lineTo(px + 66, py + 102); x.lineTo(px + 110, py + 52); } else { x.moveTo(px + 48, py + 48); x.lineTo(px + 102, py + 102); x.moveTo(px + 102, py + 48); x.lineTo(px + 48, py + 102); }
    x.stroke();
  });
  x.fillStyle = '#f4f4f5'; x.font = font(800, 64); x.textAlign = 'center';
  x.fillText(`${correct}/${total} spotted`, W / 2, 1120);

  // stats
  const tiles = [
    { k: 'STREAK', v: streak > 0 ? `${streak}` : '—', sub: streak > 1 ? 'days in a row' : 'start yours' },
    { k: 'SCAM IQ', v: iq == null ? '—' : String(iq), sub: rank || '' },
  ];
  tiles.forEach((t, i) => {
    const tw = 440, tx = 90 + i * (tw + 20), ty = 1200;
    x.fillStyle = '#151518'; rr(x, tx, ty, tw, 250, 36); x.fill();
    x.strokeStyle = '#27272c'; x.lineWidth = 3; x.stroke();
    x.textAlign = 'left'; x.fillStyle = '#8e8e98'; x.font = font(700, 32); x.fillText(t.k, tx + 40, ty + 70);
    x.fillStyle = '#fff'; x.font = font(900, 110); x.fillText(t.v, tx + 40, ty + 175);
    x.fillStyle = '#8e8e98'; x.font = font(600, 34); x.fillText(t.sub, tx + 40, ty + 220);
  });

  // CTA
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = font(900, 84);
  x.fillText(tagline || 'Can you beat me?', W / 2, 1640);
  x.fillStyle = '#8e8e98'; x.font = font(600, 40);
  x.fillText('Spot the scam before it spots you.', W / 2, 1710);
  x.fillStyle = '#ff4a4a'; x.font = font(800, 46);
  x.fillText(host || 'flagged', W / 2, 1800);
  x.fillStyle = '#5b5b64'; x.font = font(600, 30);
  x.fillText(`${name ? '@' + name + ' · ' : ''}100% free · no ads · no catch`, W / 2, 1860);
  return c;
}

export function openShare({ text, url, card }) {
  const canvas = makeCard(card);
  const dataUrl = canvas.toDataURL('image/png');
  const m = modal(`
    <div class="sh-head"><b>Share your result</b><button class="icon-btn" data-close aria-label="Close">${icon('x', 20)}</button></div>
    <img class="sh-img" src="${dataUrl}" alt="Your FLAGGED result card">
    <div class="sh-btns">
      <button class="btn primary" data-do="share">${icon('share', 18)} Share</button>
      <button class="btn" data-do="save">Save image</button>
      <button class="btn" data-do="copy">${icon('copy', 18)} Copy text</button>
    </div>
    <p class="muted small">Post it to TikTok / Stories / your group chat — then dare someone to beat it.</p>`, { cls: 'share' });
  const blobP = new Promise((res) => canvas.toBlob(res, 'image/png'));
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const act = b.dataset.do;
    if (act === 'copy') return copyText(`${text}`);
    const blob = await blobP;
    if (act === 'save') {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'flagged-result.png'; document.body.appendChild(a); a.click(); a.remove();
      return toast('Saved');
    }
    if (act === 'share') {
      const file = new File([blob], 'flagged-result.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text, url });
        else if (navigator.share) await navigator.share({ text, url });
        else { await copyText(text); }
      } catch { /* user cancelled */ }
    }
  });
}
