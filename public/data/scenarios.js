// FLAGGED content pack. Brand names in scenarios are fictional on purpose.
// Schema:
//  id, cat, kind: sms | email | chat | call | site | qr, d: difficulty 1..3, scam: boolean
//  from, subject, app, url/link, note (context line), body | msgs:[{me,t}]
//  marks: [{t, why}]  -> `t` must be an exact substring of any shown field.
//  For scams marks are RED flags; for legit messages they are GREEN signs.
const them = (t) => ({ me: false, t });
const me = (t) => ({ me: true, t });

export const CATEGORIES = {
  delivery: { name: 'Delivery & parcels', tells: ['A fee or "redelivery" payment by link', 'A countdown of hours', 'A domain that is not the courier’s own'] },
  bank: { name: 'Banks & cards', tells: ['"Suspicious activity" + a login link', 'Threat of closure or limits', 'Asks you to verify via a link, never via the app'] },
  family: { name: 'Family emergencies', tells: ['"New number" from a "relative"', 'Secrecy: "don’t tell Mom"', 'Money by gift card, crypto or transfer – today'] },
  job: { name: 'Fake jobs', tells: ['Huge pay for tiny effort', 'Move to Telegram/WhatsApp fast', 'You must deposit money to "start"'] },
  invest: { name: 'Investment & crypto', tells: ['Guaranteed or huge returns', 'A new online friend with "a team"', 'A "tax" or fee to withdraw your profit'] },
  market: { name: 'Marketplace', tells: ['Buyer pays more than asked', 'Checks, wires or "my mover"', 'Refuses to see the item'] },
  housing: { name: 'Rentals', tells: ['Price far below market', 'Owner is "abroad"', 'Deposit before a viewing'] },
  tech: { name: 'Tech support & invoices', tells: ['Pop-ups you can’t close', 'A phone number to "cancel"', 'Remote-access software requests'] },
  giveaway: { name: 'Prizes & giveaways', tells: ['You "won" something you never entered', 'Pay shipping to claim', 'Expires in minutes'] },
  workplace: { name: 'Workplace & boss', tells: ['Boss wants gift cards, secretly', 'Free-mail address of a "CEO"', 'A "confidential" document behind a login'] },
  romance: { name: 'Romance & wrong numbers', tells: ['"Wrong number" that becomes a chat', 'Instant intimacy', 'Lives or works far away'] },
  account: { name: 'Accounts & logins', tells: ['Look-alike domains (rn vs m)', 'Asks for a code you received', 'Deadline to avoid deletion'] },
  shop: { name: 'Shops & prices', tells: ['90% off, only 3 left', 'Bank transfer or crypto only', 'Brand-new domain'] },
  gaming: { name: 'Gaming & Discord', tells: ['"Free Nitro/Robux" links', 'Real domain hidden in the middle', 'DMs from strangers or friends\' hacked accounts'] },
  gov: { name: 'Government & police', tells: ['Arrest or refund + link', 'Hold the line, don’t hang up', 'Payment in gift cards'] },
  qr: { name: 'QR codes', tells: ['A sticker over the real sign', 'Unfamiliar payment domain', 'Fine/penalty text to rush you'] },
  charity: { name: 'Fake charities', tells: ['Pressure to give now', 'Crypto or gift cards only', 'Vague who/where'] },
  life: { name: 'Everyday & legit', tells: ['No money ask, no link needed', 'Specific details you can verify', 'Points you to the app or site you already use'] },
};

export const SCENARIOS = [
  /* ===================== SCAMS ===================== */
  { id: 's01', cat: 'delivery', kind: 'sms', d: 1, scam: true,
    from: '+1 (332) 555-0148',
    body: `ParcelPoint: Your package could not be delivered. A $1.99 redelivery fee is required within 12 hours or it will be returned. Pay here: parcelpoint-redeliver.top/track`,
    marks: [
      { t: '$1.99 redelivery fee', why: 'A tiny fee is the bait. Couriers don’t text you to collect card details.' },
      { t: 'within 12 hours', why: 'Manufactured urgency stops you from thinking.' },
      { t: 'parcelpoint-redeliver.top/track', why: 'Not the courier’s own domain – and “.top” is a favourite of throwaway scam sites.' },
    ],
    verdict: 'The $1.99 is not the point. Your card number and 3-D Secure code are.',
    tip: 'Never pay through a texted link. Open the courier’s app or type their site yourself.' },

  { id: 's02', cat: 'bank', kind: 'sms', d: 1, scam: true,
    from: 'NORTHBANK',
    body: `NorthBank ALERT: Your account has been limited due to suspicious activity. Verify your identity now to avoid permanent closure: nb-secure-verify.com/login`,
    marks: [
      { t: 'limited due to suspicious activity', why: 'Fear first, facts never. Real banks name the transaction.' },
      { t: 'avoid permanent closure', why: 'A threat to rush you into clicking.' },
      { t: 'nb-secure-verify.com/login', why: 'The bank’s real domain is not this. “secure” and “verify” in a domain are red flags, not reassurance.' },
    ],
    verdict: 'Spoofed sender names can appear in the same thread as your real bank texts – that makes it look legit.',
    tip: 'Call the number on the back of your card, or open your banking app directly.' },

  { id: 's03', cat: 'family', kind: 'chat', app: 'WhatsApp', from: '+44 7911 123456', note: 'Unknown number', d: 2, scam: true,
    msgs: [
      them(`Hi Mum, my phone fell in the toilet 😭 this is my new number. Can you save it?`),
      me(`Oh no! Who is this?`),
      them(`It’s me, your son! My banking app is locked on the new phone and I need to pay a bill today. Can you send £850 to this account for me? I’ll pay you back tonight.`),
    ],
    marks: [
      { t: 'this is my new number', why: 'The classic opener: it explains why the number is unknown.' },
      { t: 'banking app is locked', why: 'A neat excuse for why they can’t pay themselves.' },
      { t: 'send £850 to this account', why: 'Money to a stranger’s account, same day. That’s the whole scam.' },
    ],
    verdict: 'Scammers pick numbers from data leaks and just type “Mum”. The reply “who is this?” often gets answered with a guess.',
    tip: 'Call your child on the OLD number, or ask something only they would know.' },

  { id: 's04', cat: 'family', kind: 'call', from: 'Unknown caller', d: 3, scam: true,
    msgs: [
      them(`Grandma? It’s me. Please don’t panic. I’ve been in an accident and the police have me.`),
      me(`Oh my god, is that you, Jake? You sound strange.`),
      them(`My nose is broken, that’s why. Please don’t tell Mom and Dad. A lawyer will call in a minute, you need to pay bail today. He only takes crypto or gift cards.`),
    ],
    marks: [
      { t: 'My nose is broken, that’s why', why: 'A ready-made excuse for a voice that doesn’t quite match – cloned voices are rarely perfect.' },
      { t: 'don’t tell Mom and Dad', why: 'Secrecy isolates you from the people who would stop it.' },
      { t: 'only takes crypto or gift cards', why: 'No court, lawyer or police force takes bail in gift cards.' },
    ],
    verdict: 'AI voice cloning needs only a few seconds of audio from social media. The emotion is the weapon.',
    tip: 'Hang up and call your grandchild on their real number. Agree a family safe word today.' },

  { id: 's05', cat: 'job', kind: 'chat', app: 'WhatsApp', from: 'Recruiter Emma', note: 'Unknown number', d: 1, scam: true,
    msgs: [
      them(`Hello! We found your CV online. Remote role, 30 minutes a day, earn $300–$800 daily by boosting product ratings. No experience needed. Interested?`),
      me(`Maybe, what do I do?`),
      them(`Great! Add our manager on Telegram @JobsManager_Emma to start today. You’ll deposit a small starter amount that’s refunded with your first commission.`),
    ],
    marks: [
      { t: '$300–$800 daily', why: 'Pay that’s wildly out of proportion to the work.' },
      { t: 'No experience needed', why: 'Real employers screen. Scammers want everyone.' },
      { t: 'deposit a small starter amount', why: 'Legit jobs never charge you to work. The “refund” is the hook for bigger deposits.' },
    ],
    verdict: 'This is a “task scam”: small payouts first to build trust, then bigger deposits you never get back.',
    tip: 'Real recruiters email from a company domain and never ask you to pay.' },

  { id: 's06', cat: 'invest', kind: 'chat', app: 'Instagram', from: 'sophie.travels_', note: 'Followed you 9 days ago', d: 3, scam: true,
    msgs: [
      them(`Good morning 😊 my uncle’s trading team just got me 11x in two weeks. I can show you, no pressure`),
      them(`You only need to start with $200 to see how it works, withdraw anytime`),
      them(`The app shows your balance is $1,940! To withdraw you just need to pay the 20% tax first.`),
    ],
    marks: [
      { t: 'my uncle’s trading team', why: 'An “insider” source you can’t verify. A relationship is used to sell trust.' },
      { t: '11x in two weeks', why: 'No legitimate investment returns this. Ever.' },
      { t: 'pay the 20% tax first', why: 'The fake dashboard shows fake profits. The “tax” is the final theft.' },
    ],
    verdict: 'Known as “pig butchering”: weeks of friendliness, a fake app with fake gains, then a fee to withdraw.',
    tip: 'Never invest through an app a new online friend sends you. Taxes are never paid to the platform.' },

  { id: 's07', cat: 'market', kind: 'chat', app: 'Marketplace', from: 'Greg D.', note: 'Listing: Grey sofa – $800', d: 2, scam: true,
    msgs: [
      them(`Hi, interested in the couch. I’ll take it for $800 without seeing it.`),
      me(`Sure, when would you collect?`),
      them(`My mover will collect. I’ll send a check for $1,200 and you wire me the extra $400 to pay him.`),
    ],
    marks: [
      { t: 'without seeing it', why: 'Nobody buys a couch unseen.' },
      { t: 'send a check for $1,200', why: 'Overpayment is the classic: the check bounces days after you’ve wired real money.' },
      { t: 'wire me the extra $400', why: 'Wire transfers are almost impossible to reverse.' },
    ],
    verdict: 'The check looks real, even clears provisionally. Then it bounces – and the $400 is gone.',
    tip: 'Cash in person, or a payment method you can verify instantly.' },

  { id: 's08', cat: 'housing', kind: 'email', from: 'Daniel Moore <d.moore.owner@gmail.com>', subject: 'Re: 2-bed flat – available now', d: 2, scam: true,
    body: `Thank you for your interest. I’m the owner but currently abroad on missionary work, so I can’t show the flat. I will send you the keys by courier once you pay the deposit and first month by bank transfer. That’s why the rent is so low.`,
    marks: [
      { t: 'currently abroad', why: 'Owners who can’t meet you are a scam staple.' },
      { t: 'send you the keys by courier once you pay the deposit', why: 'Money before a viewing or a contract. Always a stop sign.' },
      { t: 'the rent is so low', why: 'A too-good price is the lure. Honest landlords price at market.' },
    ],
    verdict: 'The photos are stolen from a real listing. The flat is not theirs to rent.',
    tip: 'See it in person (or via someone you trust) and sign before you pay.' },

  { id: 's09', cat: 'tech', kind: 'site', url: 'windows-defender-alert.support', title: 'WARNING: 5 viruses found!', d: 1, scam: true,
    body: `Your computer is infected! Your data is being stolen.\nDo NOT close this window.\nCall Microsoft Support now: 1-888-555-0199`,
    marks: [
      { t: 'windows-defender-alert.support', why: 'A website can’t scan your PC. And this isn’t a Microsoft domain.' },
      { t: 'Do NOT close this window', why: 'Panic tactic. You can always close a tab.' },
      { t: 'Call Microsoft Support now', why: 'The “support” line will ask for remote access to your computer – and money.' },
    ],
    verdict: 'It’s just a web page with scary text. Nothing on your computer is infected.',
    tip: 'Close the browser (Ctrl+Shift+Esc / Force Quit if needed). Never call numbers from pop-ups.' },

  { id: 's10', cat: 'giveaway', kind: 'chat', app: 'Instagram', from: 'official.giveaways.team', note: 'Not verified • 214 followers', d: 1, scam: true,
    msgs: [
      them(`🎉 Congrats! You were randomly selected to win a new iPhone 16 Pro! To claim, pay $4.99 shipping at giftclaim-now.xyz. Expires in 1 hour!`),
    ],
    marks: [
      { t: 'randomly selected', why: 'You can’t win a contest you didn’t enter.' },
      { t: 'pay $4.99 shipping', why: 'Real prizes cost you nothing. The goal is your card details.' },
      { t: 'Expires in 1 hour', why: 'Urgency again.' },
      { t: 'giftclaim-now.xyz', why: 'A throwaway domain.' },
    ],
    verdict: 'The fee is tiny so you don’t think twice. Then they charge you again and again.',
    tip: 'Winners are never asked to pay. Block and report.' },

  { id: 's11', cat: 'workplace', kind: 'email', from: 'Linda Parker (CEO) <linda.parker.ceo@outlook.com>', subject: 'Quick favor', d: 2, scam: true,
    body: `Hi, are you at your desk? I’m in a meeting and can’t talk. I need you to buy 5 gift cards ($200 each) for a client surprise. Keep this between us for now and send me the codes by email. I’ll reimburse you today.\n\nSent from my iPhone`,
    marks: [
      { t: 'linda.parker.ceo@outlook.com', why: 'The CEO’s name on a free mail account. Check the actual address, not the display name.' },
      { t: 'buy 5 gift cards', why: 'Gift cards are untraceable cash. No company pays this way.' },
      { t: 'Keep this between us', why: 'Secrecy blocks you from checking with anyone.' },
      { t: 'send me the codes', why: 'Once they have the codes, the money is gone.' },
    ],
    verdict: 'It’s “business email compromise”-lite. It works because nobody wants to say no to the boss.',
    tip: 'Verify via a second channel (call, Slack, in person). Real executives understand.' },

  { id: 's12', cat: 'tech', kind: 'email', from: 'Billing <billing@secure-invoices-desk.com>', subject: 'Invoice #88213 – $499.99 charged', d: 2, scam: true,
    body: `Thank you for your purchase of Premium Antivirus Pro (1 year). $499.99 has been charged to your card.\n\nIf you did not authorize this charge, call 1-855-555-0123 immediately to cancel.`,
    marks: [
      { t: 'billing@secure-invoices-desk.com', why: 'A generic invoice domain, not a company you know.' },
      { t: '$499.99 has been charged', why: 'You never bought it. The shock is meant to make you call.' },
      { t: 'call 1-855-555-0123 immediately', why: 'There’s no link to click, so spam filters don’t catch it. The “agent” will ask for remote access.' },
    ],
    verdict: 'A “callback scam”: there’s no malicious link – the phone call is the attack.',
    tip: 'Check your bank statement directly. If nothing was charged, delete it.' },

  { id: 's13', cat: 'account', kind: 'sms', from: '+1 (415) 555-0172', d: 3, scam: true,
    body: `Hey, sorry! I accidentally put your number when verifying my account and a 6-digit code was sent to you. Can you send it to me real quick? Thanks!!`,
    marks: [
      { t: 'accidentally put your number', why: 'A plausible mistake – that’s why it works.' },
      { t: 'send it to me', why: 'Codes are keys. Reading one out hands over a door in your name.' },
    ],
    verdict: 'They tied your number to an account they’re setting up (or taking over). The code proves “you” agreed.',
    tip: 'Never share a verification code with anyone, ever – not even someone you know.' },

  { id: 's14', cat: 'shop', kind: 'site', url: 'strideoutlet-sale.shop', title: 'MEGA CLEARANCE – 90% OFF', d: 2, scam: true,
    body: `Air Runner Pro – was $220, now $19.99!\nOnly 3 left in stock! Sale ends in 04:59\nPay by bank transfer or crypto for an extra 10% off\nNo returns on clearance items`,
    marks: [
      { t: 'strideoutlet-sale.shop', why: 'A brand-new “.shop” domain with “sale” in the name.' },
      { t: '90% OFF', why: 'Nobody sells popular shoes at 90% off.' },
      { t: 'Only 3 left in stock', why: 'Fake scarcity.' },
      { t: 'bank transfer or crypto', why: 'Payment you can’t dispute. Real shops accept cards.' },
    ],
    verdict: 'You pay, nothing arrives (or a knock-off does). A card chargeback is your only protection – they steer you away from it.',
    tip: 'Check the domain age and reviews off-site. Pay by card or a protected method.' },

  { id: 's15', cat: 'qr', kind: 'qr', d: 2, scam: true,
    note: 'A sticker placed over the original meter plate',
    body: `PARKING – SCAN TO PAY\nZone 4 • Card only • Fine £60 if unpaid`,
    link: 'pay-parkzone4.com/pay',
    marks: [
      { t: 'A sticker placed over the original meter plate', why: 'Scammers cover real signs with their own QR code.' },
      { t: 'pay-parkzone4.com/pay', why: 'Not the council’s domain. Check where the code leads BEFORE entering anything.' },
      { t: 'Fine £60 if unpaid', why: 'A scare to make you hurry.' },
    ],
    verdict: '“Quishing”: a QR code is just a link you can’t read. Always preview it.',
    tip: 'Use the official parking app or type the council address yourself.' },

  { id: 's16', cat: 'account', kind: 'chat', app: 'Instagram', from: 'tom_ryan_', note: 'Your friend • account acting oddly', d: 2, scam: true,
    msgs: [
      them(`omg is this you in this video??? 😭😭`),
      them(`http://vid-leak.watch/tr?u=you`),
    ],
    marks: [
      { t: 'is this you in this video', why: 'Curiosity and a little fear – a perfect click trigger.' },
      { t: 'vid-leak.watch/tr?u=you', why: 'A strange link with a tracking-looking tail. Real friends don’t send mystery URLs.' },
    ],
    verdict: 'Your friend’s account has been hijacked. Clicking steals YOUR login, and the cycle continues.',
    tip: 'Message the friend on another app. Don’t click.' },

  { id: 's17', cat: 'gov', kind: 'sms', from: 'TAX-OFFICE', d: 1, scam: true,
    body: `Tax Office: You are eligible for a refund of £412.55. Claim before it expires: taxrefund-claim.info/ref`,
    marks: [
      { t: 'eligible for a refund of £412.55', why: 'Tax authorities don’t text refunds. Free money is bait.' },
      { t: 'Claim before it expires', why: 'Artificial deadline.' },
      { t: 'taxrefund-claim.info/ref', why: 'Government sites use their own official domain, not “.info”.' },
    ],
    verdict: 'The form asks for your name, address, card number and bank login – everything a thief needs.',
    tip: 'Check your tax status through the official government site you type in yourself.' },

  { id: 's18', cat: 'gov', kind: 'call', from: '+1 (202) 555-0166  “Police Dept”', note: 'Caller ID can be faked', d: 2, scam: true,
    msgs: [
      them(`This is Officer Davis. A warrant has been issued for your arrest for tax fraud. To avoid arrest, you must pay $2,400 today. Do not hang up, do not tell anyone. We accept gift cards or a Bitcoin ATM.`),
    ],
    marks: [
      { t: 'warrant has been issued for your arrest', why: 'Real police don’t phone to warn you before an arrest.' },
      { t: 'Do not hang up, do not tell anyone', why: 'They keep you isolated so no one can talk sense into you.' },
      { t: 'gift cards or a Bitcoin ATM', why: 'No government on Earth accepts these.' },
    ],
    verdict: 'Fear + authority + secrecy + untraceable payment = the entire formula.',
    tip: 'Hang up. Call the department on its public number if you’re worried.' },

  { id: 's19', cat: 'account', kind: 'email', from: 'Snapgram Support <no-reply@snapgram-appeals.com>', subject: 'Copyright violation – account will be disabled in 24h', d: 2, scam: true,
    body: `Hello,\n\nWe received a copyright report about your recent post. Your account will be permanently deleted within 24 hours unless you submit an appeal: snapgram-appeals.com/form\n\nPlease enter your username, password and email.`,
    marks: [
      { t: 'will be permanently deleted within 24 hours', why: 'Fear of losing your account (or a business) is the hook.' },
      { t: 'snapgram-appeals.com/form', why: 'The platform’s real domain is not this.' },
      { t: 'username, password and email', why: 'Real appeals live inside the app and never ask for your password.' },
    ],
    verdict: 'Creators and small businesses get this daily. It’s built to steal accounts.',
    tip: 'Open the app and check “Account status” – real violations show up there.' },

  { id: 's20', cat: 'romance', kind: 'chat', app: 'WhatsApp', from: '+61 400 555 019', note: 'Unknown number', d: 2, scam: true,
    msgs: [
      them(`Hi Anna, is that you? We met at Josh’s party.`),
      me(`Sorry, wrong number!`),
      them(`Oh, my bad 😅 You seem lovely though. I’m Mark, I work in Dubai on superyachts. Tell me about yourself?`),
    ],
    marks: [
      { t: 'We met at Josh’s party', why: 'A wrong-number “mistake” starts the chat – no suspicion yet.' },
      { t: 'You seem lovely though', why: 'Instant flattery after one line.' },
      { t: 'work in Dubai on superyachts', why: 'Glamorous and far away – they can never meet in person.' },
    ],
    verdict: 'It begins innocently. Weeks later comes the “emergency” and the request for money.',
    tip: 'Don’t continue the chat. Block and delete.' },

  { id: 's21', cat: 'workplace', kind: 'email', from: 'HR Team <hr-updates@company-benefits-portal.co>', subject: 'Action required: 2027 salary & bonus statement', d: 3, scam: true,
    body: `Hi,\n\nYour confidential compensation statement for 2027 is ready. View it now with your company credentials: company-benefits-portal.co/sso\n\nPlease review by end of day.`,
    marks: [
      { t: 'hr-updates@company-benefits-portal.co', why: 'Looks internal, but it’s a lookalike outside domain.' },
      { t: 'confidential compensation statement', why: 'Curiosity about pay is irresistible – that’s the lure.' },
      { t: 'company credentials', why: 'A fake login page that harvests your work password.' },
      { t: 'by end of day', why: 'Same pressure, softer tone.' },
    ],
    verdict: 'Targeted phishing that goes after work accounts is how many companies get breached.',
    tip: 'Open HR systems from your intranet bookmark, not an email. Report it to IT.' },

  { id: 's22', cat: 'account', kind: 'email', from: 'Streamly Billing <billing@strearnly-support.com>', subject: 'Payment declined – account on hold', d: 2, scam: true,
    body: `We couldn’t process your last payment. Update your card within 48 hours to keep watching: strearnly.com/billing`,
    marks: [
      { t: 'billing@strearnly-support.com', why: 'Read slowly: “strearnly”. An r and an n are posing as an m.' },
      { t: 'within 48 hours', why: 'A deadline for your “own good”.' },
      { t: 'strearnly.com/billing', why: 'Same look-alike trick in the link.' },
    ],
    verdict: 'Look-alike domains are why “check the sender” means reading the letters, not skimming.',
    tip: 'Go to the app or type the service’s address yourself to see if anything is actually wrong.' },

  { id: 's23', cat: 'gaming', kind: 'chat', app: 'Discord', from: 'Nitro Gifts', note: 'Direct message from a stranger', d: 1, scam: true,
    msgs: [
      them(`yo bro, Discord is giving 3 months of free Nitro to active members, claim it here before it runs out`),
      them(`discord-nitro.gift-claim.xyz`),
    ],
    marks: [
      { t: 'free Nitro', why: 'Free premium stuff in a DM is the oldest trick in gaming.' },
      { t: 'before it runs out', why: 'Urgency.' },
      { t: 'discord-nitro.gift-claim.xyz', why: 'The REAL domain is the last part before the first “/” – here that’s gift-claim.xyz. “discord” at the front is decoration.' },
    ],
    verdict: 'You’ll be asked to “log in with Discord” – on a fake page. Then your account spams your friends.',
    tip: 'Read domains right-to-left. Real offers live inside the official app.' },

  { id: 's24', cat: 'charity', kind: 'email', from: 'Hope Relief Fund <donate@hope-relief-now.org>', subject: 'Urgent: families lost everything', d: 3, scam: true,
    body: `Every minute counts. Due to banking disruptions we can only accept donations in Bitcoin or gift cards right now. Send today to the wallet below and save a family.`,
    marks: [
      { t: 'Every minute counts', why: 'Emotional urgency overrides checking.' },
      { t: 'only accept donations in Bitcoin or gift cards', why: 'Real charities take cards and bank payments, with receipts.' },
      { t: 'banking disruptions', why: 'An excuse for why normal methods “don’t work”.' },
    ],
    verdict: 'After disasters, scam charities appear within hours. Good intentions are the target.',
    tip: 'Give through charities you can verify on a regulator’s register.' },

  /* ===================== LEGIT ===================== */
  { id: 'l01', cat: 'bank', kind: 'sms', d: 3, scam: false,
    from: 'NORTHBANK',
    body: `NorthBank: Card ending 4471 was used for $62.10 at FreshMart. If this wasn’t you, call the number on the back of your card. We will never ask for your PIN or full card number by text.`,
    marks: [
      { t: 'Card ending 4471', why: 'Specific, partial detail – the sort a real bank shows.' },
      { t: 'call the number on the back of your card', why: 'It sends you to a number you already trust, not one in the message.' },
      { t: 'We will never ask for your PIN', why: 'No link, no login, no request for secrets.' },
    ],
    verdict: 'No link, no pressure, no ask. Compare with the fake bank text: it’s the absence of a “click here” that makes this safe.',
    tip: 'Even here, don’t reply with details. If unsure, call the number on your card.' },

  { id: 'l02', cat: 'delivery', kind: 'sms', d: 2, scam: false,
    from: 'ParcelPoint',
    body: `ParcelPoint: Your order from BookNook (#BN-20917) is out for delivery today between 13:00–16:00. Track it in the ParcelPoint app. No action needed.`,
    marks: [
      { t: 'order from BookNook (#BN-20917)', why: 'A shop and order number you can match to something you bought.' },
      { t: 'Track it in the ParcelPoint app', why: 'It points to an app, not a payment link.' },
      { t: 'No action needed', why: 'Real delivery messages rarely need anything from you.' },
    ],
    verdict: 'Information, not action. No fee, no deadline, no link.',
    tip: 'Match the order number to your own records.' },

  { id: 'l03', cat: 'account', kind: 'sms', d: 1, scam: false,
    from: '27881', note: 'You just tried to log in on your laptop.',
    body: `Your NorthBank code is 482913. It expires in 10 minutes. Never share this code with anyone – we will never call to ask for it.`,
    marks: [
      { t: 'You just tried to log in on your laptop.', why: 'You started this – the code is a reply to YOUR action.' },
      { t: 'Never share this code', why: 'The warning is reminding you not to give it away.' },
    ],
    verdict: 'A code you didn’t request is a red flag. One you did, and that you keep to yourself, is how security should work.',
    tip: 'If a code arrives out of the blue, someone is trying to get into your account – change your password.' },

  { id: 'l04', cat: 'account', kind: 'email', d: 2, scam: false,
    from: 'Streamly <no-reply@streamly.com>', subject: 'Reset your password', note: 'You tapped “Forgot password?” two minutes ago.',
    body: `We received a request to reset your Streamly password. If you didn’t make this request, you can ignore this email – your password won’t change.\n\nReset link (valid for 1 hour): streamly.com/reset`,
    marks: [
      { t: 'You tapped “Forgot password?” two minutes ago.', why: 'You triggered it. Unexpected reset emails are the suspicious ones.' },
      { t: 'you can ignore this email', why: 'No pressure, and a safe way out.' },
      { t: 'streamly.com/reset', why: 'The exact domain of the service you use.' },
    ],
    verdict: 'Context is everything: the same email you didn’t request would be an alarm bell.',
    tip: 'When in doubt, ignore the link and go to the site by typing it.' },

  { id: 'l05', cat: 'life', kind: 'sms', d: 1, scam: false,
    from: 'Smile Dental',
    body: `Reminder: your check-up is tomorrow at 10:30 with Dr. Patel. Reply C to confirm or R to reschedule, or call the clinic on the number on your booking card.`,
    marks: [
      { t: 'tomorrow at 10:30 with Dr. Patel', why: 'Details that match a booking you made.' },
      { t: 'Reply C to confirm or R to reschedule', why: 'No link, no money.' },
    ],
    verdict: 'Plain, specific and asking for nothing risky.',
    tip: 'Being suspicious of everything is tiring – look for the money/login/urgency combo.' },

  { id: 'l06', cat: 'job', kind: 'email', d: 2, scam: false,
    from: 'Maria Santos <m.santos@brightwave.com>', subject: 'Interview – Product Designer – Thu 15 Jan, 14:00 CET',
    body: `Hi Alex,\n\nThank you for applying for the Product Designer role (ref PD-1182) at Brightwave. We’d like to invite you to a 45-minute video interview on Thursday 15 January at 14:00 CET. You’ll receive a calendar invite from this address.\n\nIf the time doesn’t suit, just reply with a few alternatives. There’s nothing to pay or install – just bring your portfolio.`,
    marks: [
      { t: '(ref PD-1182)', why: 'A reference tied to a job you actually applied for.' },
      { t: 'm.santos@brightwave.com', why: 'A company address that matches the company’s website.' },
      { t: 'reply with a few alternatives', why: 'Ordinary human flexibility, no pressure.' },
      { t: 'nothing to pay or install', why: 'Legit hiring costs you nothing.' },
    ],
    verdict: 'You applied, the details match, and nothing is asked of you except your time.',
    tip: 'Look up the recruiter on the company’s site if you want extra reassurance.' },

  { id: 'l07', cat: 'shop', kind: 'email', d: 1, scam: false,
    from: 'BookNook <orders@booknook.com>', subject: 'Your order #BN-20917', note: 'You placed this order an hour ago.',
    body: `Thanks for your order! 2 items • €31.80 • Estimated delivery 14–16 Dec.\n\nView your order any time in your account at booknook.com/account.`,
    marks: [
      { t: 'You placed this order an hour ago.', why: 'It follows something you did.' },
      { t: 'Estimated delivery 14–16 Dec', why: 'Normal, specific information.' },
      { t: 'booknook.com/account', why: 'The real domain of the shop you used.' },
    ],
    verdict: 'A receipt for something you bought. The mismatch would be a receipt for something you DIDN’T.',
    tip: 'If you don’t recognise the purchase, check your bank – don’t call numbers in the email.' },

  { id: 'l08', cat: 'housing', kind: 'email', d: 2, scam: false,
    from: 'Priya Shah <priya@oakview-lettings.co.uk>', subject: 'Viewing – 2-bed, Elm Road',
    body: `Hi, thanks for your enquiry. The flat is £1,350 pcm, in line with others on the street. I can show you around on Saturday at 11:00. Please bring ID.\n\nIf you’d like to proceed, we’ll draw up a tenancy agreement, and the deposit is paid once you’ve signed it – protected in a government scheme.`,
    marks: [
      { t: 'in line with others on the street', why: 'Market-rate price: no bait.' },
      { t: 'I can show you around on Saturday at 11:00', why: 'A real, in-person viewing.' },
      { t: 'the deposit is paid once you’ve signed it', why: 'Contract first, money second. That’s the right order.' },
    ],
    verdict: 'Normal price, in-person viewing, contract before money.',
    tip: 'Still verify the agency’s registration before paying anything.' },

  { id: 'l09', cat: 'market', kind: 'chat', app: 'Marketplace', from: 'Hannah W.', note: 'Listing: Oak desk – $120', d: 1, scam: false,
    msgs: [
      them(`Hi, is the desk still available?`),
      me(`Yes!`),
      them(`Great. Could I pick it up Saturday after lunch? I’ll bring cash and check it first.`),
    ],
    marks: [
      { t: 'pick it up Saturday', why: 'They intend to meet in person.' },
      { t: 'bring cash and check it first', why: 'Normal, boring, and exactly how safe sales go.' },
    ],
    verdict: 'No overpayment, no shipping, no mystery. Meet in a public place, bring a friend.',
    tip: 'Normal behaviour doesn’t need a lecture – it needs a sensible place to meet.' },

  { id: 'l10', cat: 'account', kind: 'email', d: 3, scam: false,
    from: 'Streamly Security <security@streamly.com>', subject: 'New sign-in to your account',
    body: `We noticed a sign-in from Chrome on Windows near Berlin. If this was you, you don’t need to do anything. If not, open the Streamly app → Settings → Security and sign out of all devices.`,
    marks: [
      { t: 'If this was you, you don’t need to do anything', why: 'It doesn’t force a click.' },
      { t: 'open the Streamly app → Settings → Security', why: 'It tells you how to act inside the app you already use, with no link.' },
    ],
    verdict: 'It informs and offers a path you control – no link, no deadline.',
    tip: 'If it wasn’t you, change your password in the app and turn on 2-step verification.' },

  { id: 'l11', cat: 'account', kind: 'email', d: 2, scam: false,
    from: 'Streamly <info@streamly.com>', subject: 'Price update from 1 February',
    body: `From 1 February your plan changes from $11.99 to $12.99 per month. You don’t need to do anything. You can review or change your plan anytime under Account → Plan. Questions? Visit our Help Centre.`,
    marks: [
      { t: 'From 1 February', why: 'Advance notice, not a countdown.' },
      { t: 'You don’t need to do anything', why: 'No ask at all.' },
      { t: 'Account → Plan', why: 'Directs you to your own account.' },
    ],
    verdict: 'Mundane and a bit annoying – which is a good sign.',
    tip: 'Scams create emotion. Boring notices rarely do.' },

  { id: 'l12', cat: 'gov', kind: 'sms', d: 3, scam: false,
    from: 'AquaCity', note: 'You live on Oak Street.',
    body: `AquaCity: Planned maintenance on Oak Street 14 Jan, 09:00–13:00. Your water may be off. No action needed. More at aquacity.org/outages.`,
    marks: [
      { t: 'Planned maintenance on Oak Street', why: 'It concerns your actual street.' },
      { t: 'No action needed', why: 'Nothing is asked of you.' },
    ],
    verdict: 'A service notice with nothing to pay and nothing to enter. A link to info is fine if the message asks you for nothing.',
    tip: 'Rule of thumb: the risk isn’t the link, it’s link + urgency + a request for money or login.' },

  { id: 'l13', cat: 'shop', kind: 'email', d: 2, scam: false,
    from: 'SkyLine <noreply@skyline-air.com>', subject: 'Schedule change – booking K7P4QX',
    body: `Your flight SL214 on 20 Dec now departs 09:10 instead of 08:40. No action is needed if the new time works. If not, you can change or cancel at no cost via Manage Booking on our website or app, using your booking reference K7P4QX.`,
    marks: [
      { t: 'booking K7P4QX', why: 'A booking reference you can match to your confirmation.' },
      { t: 'No action is needed if the new time works', why: 'No pressure.' },
      { t: 'Manage Booking on our website or app', why: 'You go to them, not through a link.' },
    ],
    verdict: 'Specific, verifiable and calm.',
    tip: 'Confirm the booking reference in your own records.' },

  { id: 'l14', cat: 'life', kind: 'sms', d: 1, scam: false,
    from: 'Tom (saved contact)',
    body: `Running 10 min late, grab us a table? I’ll get the first round 🍻`,
    marks: [
      { t: 'Running 10 min late', why: 'Everyday, low stakes.' },
      { t: 'I’ll get the first round', why: 'Offers something, asks for nothing.' },
    ],
    verdict: 'A normal text from a saved contact. Not everything is a scam.',
    tip: 'Healthy scepticism isn’t paranoia – it’s noticing when money, links or urgency appear.' },

  { id: 'l15', cat: 'life', kind: 'email', d: 2, scam: false,
    from: 'Westfield Primary <office@westfieldprimary.org.uk>', subject: 'Parents’ evening – book your slot',
    body: `Parents’ evening is on Wed 21 Jan. Slots can be booked via the school app (Parents → Events) from Monday. Paper copies are available at the office.`,
    marks: [
      { t: 'via the school app (Parents → Events)', why: 'Points to a channel you already use.' },
      { t: 'Paper copies are available at the office', why: 'Offers an offline option.' },
    ],
    verdict: 'No money, no login by link, no pressure.',
    tip: 'If a school email asks for payment by link, call the office.' },

  { id: 'l16', cat: 'account', kind: 'email', d: 3, scam: false,
    from: 'Streamly <billing@streamly.com>', subject: 'We couldn’t process your payment',
    body: `Your last payment didn’t go through. We’ll try again in 3 days. To update your card, go to the Streamly app or visit streamly.com and sign in as you normally would. Your account stays active in the meantime.`,
    marks: [
      { t: 'We’ll try again in 3 days', why: 'A calm timeline, not a threat.' },
      { t: 'sign in as you normally would', why: 'It sends you to the real site you already know.' },
      { t: 'Your account stays active in the meantime', why: 'No panic.' },
    ],
    verdict: 'Compare with the fake “payment declined” email. Same topic, opposite approach: no link, no deadline, no threat.',
    tip: 'The real version rarely scares you. The fake version always does.' },
];

export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
