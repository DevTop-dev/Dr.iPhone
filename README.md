# FLAGGED — Spot the scam before it spots you

A free 60-second daily game + real protection tools (message scanner, family safe word).
**No Premium, no Pro, no ads, no paid features.** Same 5 cards for the whole world every day (Wordle-style), duels with friends, shareable story images, leaderboards.

## Stack (all free tier, no credit card needed)
- Cloudflare Workers (API + static hosting) · Cloudflare D1 (SQLite) · vanilla JS PWA, no build step, no external fonts/CDNs.

## Deploy (about 5 minutes)
```
npm install
npx wrangler login
npx wrangler d1 create flagged-db        # copy the database_id into wrangler.toml
npm run db:init:remote
npm run deploy
```
Then in `public/index.html` make `og:image` an absolute URL (https://YOUR-DOMAIN/icons/og.png) for link previews.
Local dev: `npm run db:init && npm run dev` → http://localhost:8787. Tests: `npm test` (logic) and `node test/e2e-api.mjs` (API, needs dev server).

## Free-tier limits you should know (Cloudflare, Dec 2026 docs)
- Workers Free: 100,000 requests/day (API calls only: static files are served without invoking the Worker), 10 ms CPU/request.
- D1 Free: 5M rows read/day, 100k rows written/day, 5 GB. One daily submission writes ~10–15 rows → roughly 7–10k daily players before the write limit. Past that, Workers Paid ($5/month) removes it — **that is the first cost you'd hit at scale**; nothing is charged automatically on the free plan.
- Add one Cloudflare rate-limiting rule for `/api/*` (dashboard → Security → WAF; the free plan includes one).

## Design notes
- Accounts: instant guest + secret recovery key (100-bit). No email, no passwords (password hashing would exceed the 10 ms free CPU budget).
- Server re-scores every daily submission from the card IDs (clients can't forge scores); one submission per user per day (DB primary key).
- Daily day = UTC. Content: 40 cards in `public/data/scenarios.js` (cycle = 8 days; add cards and the cycle grows automatically — `npm test` validates every highlight).
- Scanner (`public/js/analyzer.js`) is 100% client-side.
- "powered by DevTop" footer included; the hidden "Post" button needs a `window.DEVTOP_POST` handler.
