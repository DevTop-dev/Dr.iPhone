// analyzer.js — "Scan a message": runs 100% in the browser. Nothing you paste is ever sent anywhere.
// Heuristics only: a high score = strong warning signs, a low score is NOT a guarantee of safety.

const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'ow.ly', 'buff.ly', 'tiny.cc', 'rebrand.ly', 'lnkd.in'];
const RISKY_TLDS = ['top', 'xyz', 'click', 'icu', 'cfd', 'sbs', 'rest', 'cyou', 'buzz', 'monster', 'tk', 'gq', 'ml', 'cf', 'ga', 'zip', 'mov', 'loan', 'work', 'men', 'country', 'kim', 'shop', 'live', 'support', 'watch', 'info', 'online', 'site', 'vip', 'bid', 'life'];
const BRANDS = ['paypal', 'amazon', 'apple', 'google', 'microsoft', 'netflix', 'facebook', 'instagram', 'whatsapp', 'usps', 'ups', 'fedex', 'dhl', 'chase', 'wellsfargo', 'bankofamerica', 'coinbase', 'binance', 'discord', 'steam', 'roblox', 'tiktok', 'spotify', 'revolut', 'hsbc', 'barclays', 'paypay', 'telegram', 'snapchat', 'outlook', 'dropbox', 'docusign'];
const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu']);

const RULES = [
  { id: 'urgency', sev: 2, title: 'Pressure to act fast', why: 'Scammers rush you so you don’t stop to check. Real organisations give you time.',
    re: /\b(urgent(ly)?|immediately|right away|act now|last chance|final notice|expires? (today|soon|tonight)|expires? in \d+ ?(hours?|hrs?)|within \d+ ?(hours?|hrs?|minutes?|mins?)|before it expires|by end of (the )?day|\beod\b|asap|before it'?s too late|today only|don'?t delay)\b/gi },
  { id: 'threat', sev: 2, title: 'Threat or fear', why: 'Fear (suspension, arrest, deletion) is used to switch off careful thinking.',
    re: /\b(suspend(ed)?|locked|limited|closed|permanent(ly)? (deleted|closed|disabled)|arrest|warrant|legal action|lawsuit|terminated|penalty|fine (of )?[£$€]\s?\d+|deactivat(ed|ion)|will be (deleted|disabled|blocked))\b/gi },
  { id: 'secrecy', sev: 3, title: 'Asks you to keep it secret', why: 'Secrecy stops the people who could talk you out of it.',
    re: /\b(don'?t tell|do not tell|keep (this|it) (between us|secret|confidential)|tell no ?one|our little secret)\b/gi },
  { id: 'payment', sev: 3, title: 'Untraceable or unusual payment method', why: 'Gift cards, crypto and wire transfers are favoured because they’re near-impossible to reverse.',
    re: /\b(gift ?cards?|itunes card|google play card|steam card|bitcoin|btc|usdt|ethereum|crypto(currency)?|wire transfer|western union|moneygram|bitcoin atm|bank transfer)\b/gi },
  { id: 'credentials', sev: 3, title: 'Asks for a secret (code, password, PIN)', why: 'Nobody legitimate ever needs your password, PIN or a code sent to your phone.',
    re: /\b(password|passcode|pin( code)?|otp|verification code|security code|one[- ]time (code|password)|2fa code|cvv|card number|social security|ssn|seed phrase|recovery phrase|private key|login details|(company|work|your) credentials)\b/gi },
  { id: 'prize', sev: 2, title: 'Too good to be true', why: 'Unexpected prizes, huge returns or “easy income” are bait.',
    re: /\b(you('ve)? won|winner|congratulations|prize|free (iphone|gift|nitro|robux|money)|guaranteed (profit|returns?)|risk[- ]free|double your|100% (profit|safe)|daily income|earn \$?\d+|passive income|no experience (needed|required)|work from home|get rich)\b/gi },
  { id: 'offplatform', sev: 2, title: 'Wants to move to another app', why: 'Scammers move you to private chats where there’s no moderation.',
    re: /\b(telegram|whatsapp me|text me on|chat on (whatsapp|telegram|signal)|add me on|move (this )?(chat )?to)\b/gi },
  { id: 'generic', sev: 1, title: 'Generic greeting', why: 'Companies you deal with usually use your name.',
    re: /\b(dear (customer|user|client|sir|madam|sir\/madam|account holder|valued (customer|member)))\b/gi },
  { id: 'newnumber', sev: 3, title: '“New number” from a family member', why: 'The most common family-impersonation opener.',
    re: /\b(new number|lost my phone|dropped my phone|phone (broke|fell|died)|this is my new)\b/gi },
  { id: 'remote', sev: 3, title: 'Remote access request', why: 'Installing remote-control software gives a stranger your whole computer.',
    re: /\b(anydesk|teamviewer|ultraviewer|remote (access|session|control)|install (this|the) (app|software))\b/gi },
  { id: 'fee', sev: 3, title: 'Fee to receive something', why: 'Genuine refunds, prizes and parcels never ask you to pay first.',
    re: /\b(processing fee|customs fee|release fee|shipping fee|redelivery fee|handling fee|small fee|advance fee|activation fee|pay (a )?(small )?(deposit|fee|tax) (first|to (claim|withdraw|release))|(pay|send) (the )?\d+% (tax|fee))\b/gi },
  { id: 'cta', sev: 1, title: 'Pushes you to click/verify', why: 'The point of most phishing is a single click on a link you didn’t expect.',
    re: /\b(scan to pay|click (the |this )?(link|here|below)|verify (your|now)|confirm your (account|identity|details)|update your (payment|card|billing|account)|re-?activate|log ?in (now|to (verify|confirm|secure)))\b/gi },
  { id: 'invest', sev: 2, title: 'Investment pitch with outsized returns', why: 'Real investments can’t promise multiples in weeks. “Insider teams” and fake dashboards are the pig-butchering script.',
    re: /\b(\d{1,3}x (in|returns?|profit)|\d+% (profit|returns?) (per|a|every) (day|week|month)|trading (team|signals|platform)|insider|investment opportunity|crypto (trading|platform)|withdraw(al)? (fee|tax))\b/gi },
  { id: 'overpay', sev: 3, title: 'Overpayment / “send the difference” pattern', why: 'A cheque or payment for more than the price, with the extra to be sent on, is a classic. The original bounces later.',
    re: /\b(check|cheque) for [£$€]?\s?[\d,]+|send (you )?(a )?(check|cheque)|wire me|extra [£$€]\s?[\d,]+|refund the (difference|extra)|my (mover|shipper|agent)\b|without seeing (it|the)/gi },
  { id: 'codeask', sev: 3, title: 'Asks you to read back a code', why: 'A verification code is a key to YOUR number. Someone “accidentally” sending you one wants it back.',
    re: /\b(code (was )?sent to you|sent (you )?a (4|5|6)[- ]digit code|send (it|the code) (to me|back)|accidentally (put|used|entered) your (number|phone))\b/gi },
  { id: 'bait', sev: 2, title: 'Curiosity bait', why: '“Is this you?”, leaked videos and confidential pay statements are built to make you click before thinking.',
    re: /\b(is this you|you won'?t believe|see who (viewed|visited)|video of you|leaked (video|photos?)|(salary|bonus|compensation) (statement|details|review)|confidential (document|statement))\b/gi },
  { id: 'refund', sev: 2, title: 'Unexpected refund or unclaimed money', why: 'Authorities and shops don’t text you refunds to claim by link.',
    re: /\b(eligible for (a |your )?refund|refund of [£$€]\s?[\d,.]+|claim (your )?refund|unclaimed (funds|refund|prize))\b/gi },
  { id: 'romance', sev: 2, title: 'Romance-scam opener', why: '“Wrong number” chats, quick flattery and a glamorous faraway job are the usual start.',
    re: /\b(wrong number|you seem (lovely|nice|sweet|interesting)|work(ing)? (in|on) (dubai|an? (oil rig|yacht|superyacht)|abroad|overseas)|oil rig|deployed overseas)\b/gi },
  { id: 'emergency', sev: 2, title: 'Family-emergency story', why: 'Arrest, accident or hospital plus “send money now” is the grandparent/impersonation script.',
    re: /\b(in jail|bail|police have me|been arrested|car accident|in the hospital)\b/gi },
  { id: 'advance', sev: 2, title: 'Money before a viewing or contract', why: 'Paying a deposit before seeing anything is how rental scams work.',
    re: /\b(once you pay|pay (the )?(deposit|first month)|deposit (first|before|upfront)|before (the )?viewing|currently abroad|out of the country|can'?t show (you )?the)\b/gi },
  { id: 'callback', sev: 2, title: 'Asks you to call a number', why: '“Callback” scams have no link at all – the phone call is the attack.',
    re: /\b(call (us|now|this number|our)|call .{0,25}\+?\d[\d\s().-]{7,})/gi },
];

const URL_RE = /\b((?:https?:\/\/)?(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}(?::\d+)?(?:\/[^\s<>"')]*)?)/gi;
const IP_RE = /\bhttps?:\/\/\d{1,3}(?:\.\d{1,3}){3}/i;

function hostOf(u) {
  let h = u.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
  h = h.replace(/:\d+$/, '');
  return h;
}
function registrable(host) {
  const parts = host.split('.');
  if (parts.length <= 2) return parts.join('.');
  const sl = parts[parts.length - 2];
  if (SECOND_LEVEL.has(sl) && parts[parts.length - 1].length === 2) return parts.slice(-3).join('.');
  return parts.slice(-2).join('.');
}
function normalizeLookalike(s) {
  return s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/-/g, '');
}

export function extractLinks(text) {
  const out = [];
  const seen = new Set();
  let m;
  for (const ip of text.match(/\bhttps?:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/[^\s<>"')]*)?/gi) || []) {
    const raw = ip.replace(/[.,;:!?]+$/, '');
    if (!seen.has(raw)) { seen.add(raw); out.push(raw); }
  }
  const re = new RegExp(URL_RE.source, 'gi');
  while ((m = re.exec(text))) {
    const before = text[m.index - 1];
    if (before === '@') continue; // email address
    const raw = m[1].replace(/[.,;:!?]+$/, '');
    const host = hostOf(raw);
    const tld = host.split('.').pop();
    if (!/\.[a-z]{2,24}$/.test(host) || /^\d+(\.\d+){3}$/.test(host)) continue;
    // ignore things like "e.g" "i.e" or file names with common extensions when no scheme/path
    if (!/^https?:\/\//i.test(raw) && !raw.includes('/') && /^(txt|pdf|jpg|png|doc|docx|gif|js|css|html|mp3|mp4)$/.test(tld)) continue;
    if (seen.has(raw)) continue;
    seen.add(raw);
    out.push(raw);
  }
  return out;
}

export function analyze(text) {
  const t = String(text || '').trim().slice(0, 5000);
  const findings = [];
  const highlights = new Set();

  if (t.length < 8) return { empty: true, score: 0, level: 'none', findings: [], advice: [], links: [], highlights: [] };

  const NEG = /(never|don'?t|do not|won'?t|will not|no one will|nobody will|not)\W+(\w+\W+){0,8}$/i;
  const GUARDED = new Set(['credentials', 'payment', 'remote', 'secrecy']);
  for (const rule of RULES) {
    const found = [];
    for (const m of t.matchAll(new RegExp(rule.re.source, rule.re.flags))) {
      const before = t.slice(Math.max(0, m.index - 48), m.index);
      if (GUARDED.has(rule.id) && NEG.test(before)) continue;          // “we will never ask for your PIN”
      if (rule.id === 'credentials' && /reset\W+(\w+\W+){0,3}$/i.test(before)) continue; // “reset your password”
      if (rule.id === 'credentials' && /^\W*reset/i.test(t.slice(m.index + m[0].length))) continue;
      if (rule.id === 'credentials' && /^password$/i.test(m[0]) && /(reset|forgot)\W+(\w+\W+){0,3}password|password reset/i.test(t)) continue; // a reset flow you started
      found.push(m[0].trim());
    }
    const matches = [...new Set(found)];
    if (matches.length) {
      findings.push({ id: rule.id, sev: rule.sev, title: rule.title, why: rule.why, matches: matches.slice(0, 4) });
      matches.forEach((m) => highlights.add(m));
    }
  }

  const links = extractLinks(t);
  for (const raw of links) {
    const host = hostOf(raw);
    const reg = registrable(host);
    const base = reg.split('.')[0];
    const tld = host.split('.').pop();
    const labels = host.split('.');

    if (IP_RE.test(raw)) findings.push({ id: 'ip', sev: 3, title: 'Link goes to a raw IP address', why: 'Legitimate services use names, not numbers.', matches: [raw] });
    if (SHORTENERS.includes(reg)) findings.push({ id: 'short', sev: 2, title: 'Shortened link hides the destination', why: 'You can’t see where it leads. Don’t open it from an unexpected message.', matches: [raw] });
    if (host.includes('xn--')) findings.push({ id: 'puny', sev: 3, title: 'Link uses look-alike characters (punycode)', why: 'Foreign letters can imitate real brands.', matches: [raw] });
    if (RISKY_TLDS.includes(tld) && !SHORTENERS.includes(reg)) findings.push({ id: 'tld', sev: 2, title: `Unusual domain ending “.${tld}”`, why: 'Cheap endings like this are heavily used for throwaway scam sites. Not proof, but a flag.', matches: [raw] });
    if (labels.length >= 4) findings.push({ id: 'sub', sev: 1, title: 'Lots of sub-domains', why: 'Read domains right-to-left: only the last two parts decide who owns the site.', matches: [raw] });
    if ((base.match(/-/g) || []).length >= 2) findings.push({ id: 'hyph', sev: 2, title: 'Domain full of hyphens', why: 'Strings like “secure-login-verify” are decoration around a fake.', matches: [raw] });

    const tokens = base.split(/[-_]/).concat(labels.slice(0, -1));
    for (const b of BRANDS) {
      if (base === b) break; // genuine-looking apex
      const norm = normalizeLookalike(base);
      const direct = tokens.includes(b) || (b.length >= 5 && host.includes(b));
      if (direct) {
        findings.push({ id: 'brand', sev: 3, title: `“${b}” appears in a domain that isn’t ${b}`, why: `The real owner of this link is “${reg}”, not ${b}. Read domains right-to-left.`, matches: [raw] });
        break;
      }
      const look = tokens.some((tk) => tk !== b && normalizeLookalike(tk) === b) || (b.length >= 5 && norm.includes(b) && !base.includes(b));
      if (look) {
        findings.push({ id: 'look', sev: 3, title: `Look-alike spelling of “${b}”`, why: `“${base}” imitates “${b}” with swapped characters (rn↔m, 0↔o, 1↔l).`, matches: [raw] });
        break;
      }
    }
    highlights.add(raw);
  }

  // combos make it worse
  const ids = new Set(findings.map((f) => f.id));
  let score = findings.reduce((s, f) => s + (f.sev === 3 ? 30 : f.sev === 2 ? 18 : 8), 0);
  const hasLink = links.length > 0;
  if (hasLink && (ids.has('urgency') || ids.has('threat'))) score += 12;
  if (ids.has('credentials') && hasLink) score += 15;
  if (ids.has('payment') && (ids.has('urgency') || ids.has('secrecy'))) score += 15;
  score = Math.min(100, score);

  const level = score >= 60 ? 'high' : score >= 30 ? 'medium' : score >= 10 ? 'low' : 'none';

  const advice = [];
  if (hasLink) advice.push('Don’t tap the link. Open the company’s app, or type its website yourself.');
  if (ids.has('credentials')) advice.push('Never share codes, PINs or passwords – legitimate staff will never ask.');
  if (ids.has('payment') || ids.has('fee')) advice.push('Don’t pay: gift cards, crypto and transfers can’t be recovered. Refunds and prizes never need a fee.');
  if (ids.has('newnumber') || ids.has('secrecy')) advice.push('Call the person on the number you already have, or use your family safe word.');
  if (ids.has('callback') || ids.has('remote')) advice.push('Don’t call numbers from messages or install remote-control software.');
  if (!advice.length && level !== 'none') advice.push('Verify through a channel you already trust (the official app, a number from your card).');
  if (level === 'high') advice.push('If you already clicked or paid: change the password, call your bank, and report it to your local fraud service.');

  findings.sort((a, b) => b.sev - a.sev);
  return { empty: false, score, level, findings, advice, links, highlights: [...highlights] };
}
