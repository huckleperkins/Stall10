/* ---------- 3p. Challenges: twelve short situations to play your way out of, three stars in each, and new discs for the stars ----------
   An aim is [words, kind, test, how far along, out of]. do: counts the moment it happens. win: the match itself. keep: must still be true when you win.
   hold: must still be true when the time is up. The test gets the running count kept by 69_dares.js */
const DARES = [
  { id: 'last', n: 'Last point', say: '4–4. The next goal wins, and you start with the disc.', v: { place: 'park', sky: 'day' }, size: 3, lvl: 30, us: 'c0', foe: 'c1', from: [4, 4], to: 5, first: 'home',
    aims: [['Win the point', 'win'], ['Never lose the disc', 'keep', D => D.lost === 0], ['Score after 4 passes or more', 'do', D => D.run >= 4, D => D.now, 4]] },
  { id: 'steal', n: 'Break them', say: '4–4 again, but this time they have the disc. Take it off them.', v: { place: 'park', sky: 'sunset' }, size: 3, lvl: 45, us: 'c2', foe: 'c5', from: [4, 4], to: 5, first: 'away',
    aims: [['Win the point', 'win'], ['Block or intercept a pass', 'do', D => D.stops >= 1], ['Win within 60 seconds', 'keep', D => D.secs <= 60]] },
  { id: 'move', n: 'Keep it moving', say: 'Street rules. Swing it round until somebody is all alone.', v: { place: 'street', sky: 'day' }, size: 3, lvl: 45, us: 'c3', foe: 'c4', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Score after 6 passes or more', 'do', D => D.run >= 6, D => D.now, 6], ['Score after 10 passes or more', 'do', D => D.run >= 10, D => D.now, 10]] },
  { id: 'hammer', n: 'Hammer time', say: 'Over the top: it flies upside down and drops behind the defense.', tip: k => `${k.RT} + ${k.LT} for a hammer`, v: { place: 'street', sky: 'sunset' }, size: 3, lvl: 50, us: 'c7', foe: 'c6', from: [0, 0], to: 3, first: 'home',
    aims: [['Score with a hammer', 'do', D => D.hammers >= 1], ['Score with two hammers', 'do', D => D.hammers >= 2, D => D.hammers, 2], ['Win the match', 'win']] },
  { id: 'wind', n: 'Into the wind', say: 'A gale on the beach. Keep it low, or let the wind carry it.', v: { place: 'beach', sky: 'day', wind: 2 }, size: 3, lvl: 65, us: 'c12', foe: 'c10', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Lose the disc 3 times at most', 'keep', D => D.lost <= 3, D => D.lost, 3], ['Score from 20 metres or more', 'do', D => D.far >= 20]] },
  { id: 'snow', n: 'Snow day', say: 'Soft landings everywhere. Nobody goes home dry.', tip: k => `${k.X} to dive, on both ends`, v: { place: 'park', sky: 'sunset', snow: true }, size: 5, lvl: 70, us: 'c13', foe: 'c11', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Make a diving catch or block', 'do', D => D.dives >= 1], ['Let in 1 goal at most', 'keep', D => D.foe <= 1, D => D.foe, 1]] },
  { id: 'sky', n: 'Go up and get it', say: 'Chest high or higher, you can go up for it, even when you do not have to.', tip: k => `${k.B} to jump as the disc comes in`, v: { place: 'street', sky: 'night' }, size: 3, lvl: 75, us: 'c14', foe: 'c15', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Make 3 jumping catches', 'do', D => D.jumps >= 3, D => D.jumps, 3], ['Score with a jumping catch', 'do', D => D.skied >= 1]] },
  { id: 'back', n: 'Comeback', say: '2–4 down in the rain. One more goal for them and it is over.', v: { place: 'park', sky: 'sunset', wet: true }, size: 3, lvl: 70, us: 'c8', foe: 'c9', from: [2, 4], to: 5, first: 'home',
    aims: [['Pull one back', 'do', D => D.us >= 3], ['Make it 4–4', 'do', D => D.us >= 4], ['Win the match', 'win']] },
  { id: 'wall', n: 'Lockdown', say: '90 seconds. They get the disc after every goal.', tip: k => `${k.B} to swat, ${k.X} to dive, ${k.A} to intercept`, v: { place: 'stadium', sky: 'sunset' }, size: 5, lvl: 95, us: 'c20', foe: 'c17', from: [0, 0], to: 99, first: 'away', time: 90, won: D => D.foe <= 1,
    aims: [['Let in 1 goal at most', 'hold', D => D.foe <= 1, D => D.foe, 1], ['Let in no goals at all', 'hold', D => D.foe === 0], ['3 blocks or interceptions', 'do', D => D.stops >= 3, D => D.stops, 3]] },
  { id: 'bombs', n: 'Bombs away', say: 'Full-size field, big arms. Send somebody deep and let it fly.', v: { place: 'stadium', sky: 'day' }, size: 7, lvl: 80, us: 'c17', foe: 'c23', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Score from 30 metres or more', 'do', D => D.far >= 30], ['Score from 40 metres or more', 'do', D => D.far >= 40]] },
  { id: 'clean', n: 'Perfect game', say: 'A strong side and no room for mistakes.', v: { place: 'beach', sky: 'sunset' }, size: 3, lvl: 104, us: 'c21', foe: 'c22', from: [0, 0], to: 3, first: 'home',
    aims: [['Win the match', 'win'], ['Win 3–0', 'keep', D => D.foe === 0], ['Win without losing the disc', 'keep', D => D.lost === 0]] },
  { id: 'final', n: 'The final', say: '3–3 under the lights against the best defense there is.', v: { place: 'stadium', sky: 'night' }, size: 7, lvl: 112, us: 'c18', foe: 'c19', from: [3, 3], to: 5, first: 'home',
    aims: [['Win the final', 'win'], ['Win it 5–3', 'keep', D => D.foe === 3], ['Your own player scores or sets one up', 'do', D => D.mine >= 1]] }
];
const PRIZES7 = [[6, 12], [12, 13], [20, 14], [28, 15], [36, 16]], ALL7 = DARES.length * 3;      // [stars, which disc]
const bitsOf = id => { const s = prefs.stars && typeof prefs.stars === 'object' ? +prefs.stars[id] : 0; return Number.isInteger(s) && s > 0 ? s & 7 : 0; }, ones = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), starSum = () => DARES.reduce((n, d) => n + ones(bitsOf(d.id)), 0);
const lock7 = i => { const q = PRIZES7.find(p => p[1] === i); return q && starSum() < q[0] ? q[0] : 0; };      // how many stars a disc still needs, or 0
const star7 = (on, cls = '') => `<svg class="star7${on ? ' on' : ''}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l3 6.300 6.900.9-5 4.800 1.300 6.900L12 17.700l-6.200 3.400 1.300-6.900-5-4.800 6.900-.9z"/></svg>`;
const three7 = b => `<span class="three7" role="img" aria-label="${count(ones(b), 'star')} of 3">${[0, 1, 2].map(i => star7(i < ones(b))).join('')}</span>`;
const PLACE7 = { park: 'The park', stadium: 'The stadium', beach: 'The beach', street: 'The cage' }, HARD7 = l => l < 50 ? 'Easy' : l <= 80 ? 'Medium' : l < 110 ? 'Hard' : 'Pro';
const dareOn = () => match?.dare ? DARES[match.dare.i] : null, nextDare = () => { const i = DARES.findIndex(d => !bitsOf(d.id)); if (i >= 0) return i; const k = DARES.findIndex(d => ones(bitsOf(d.id)) < 3); return Math.max(0, k); };
$('setup').insertAdjacentHTML('afterend', '<section id="dares" class="screen side" aria-label="Challenges" hidden><h1>Challenges</h1><p id="d-sum"></p><div id="d-now"></div><div class="desk" id="d-list"></div><div class="acts"><button data-pick data-dare="" id="d-go" class="big"></button><button data-pick data-do="menu">Main menu</button></div></section>');
let seen7 = -1;
function showDare(i) {                                      // the one you are pointing at, in full
  if (i === seen7 || !DARES[i]) return; seen7 = i; const d = DARES[i], b = bitsOf(d.id);
  $('d-now').innerHTML = `${viewOf2(d.v)}<div><small>${PLACE7[d.v.place]}, ${d.size}v${d.size}, ${HARD7(d.lvl)}</small><b>${d.n}</b><span>${d.say}</span>${d.tip ? `<span class="tip7">${d.tip(keysNow())}</span>` : ''}</div><ul>${d.aims.map((a, k) => `<li class="${b >> k & 1 ? 'on' : ''}">${star7(b >> k & 1)}${a[0]}</li>`).join('')}</ul>`;
}
function drawDares() {
  const sum = starSum(), n = nextDare(), up = PRIZES7.find(p => sum < p[0]); seen7 = -1; showDare(n);
  $('d-sum').innerHTML = `<b>${star7(true)}${sum}<em>/${ALL7}</em></b><span class="road7" aria-label="${up ? `${count(up[0] - sum, 'more star')} to the ${DISCS[up[1]]} disc` : 'All discs won'}"><i style="width:${sum / ALL7 * 100}%"></i>${PRIZES7.map(([s, k]) => `<u class="${sum >= s ? 'on' : ''}${up && up[0] === s ? ' up' : ''}" style="left:${s / ALL7 * 100}%"><i style="background-image:url(${discPic(k)})"></i><small>${s}</small></u>`).join('')}</span>`;
  $('d-list').innerHTML = `<div class="dares7">${DARES.map((d, i) => `<button data-pick data-dare="${i}">${viewOf2(d.v)}<span><b>${d.n}</b>${three7(bitsOf(d.id))}</span></button>`).join('')}</div>`;
  $('d-go').dataset.dare = n; $('d-go').textContent = `Play: ${DARES[n].n}`;
}
{ const was = onMark; onMark = (o, el) => { was(o, el); if (o === 'dares' && el?.dataset.dare) showDare(+el.dataset.dare); }; }
function goDare(i) {                                        // build the match for it. Your size on the menu stays what it was
  const d = DARES[i]; if (!d) return; const was = teamSize; let m; teamSize = d.size;
  try {
    const A = sideOf2(d.us), B = sideOf2(d.foe), mine = meIn(A, true), own = d.v.place === 'street' || d.v.place === 'beach', wear = (q, k) => ({ number: String(q.no), who: q.n, look: q.me ? { ...PLAIN, ...HERO, ...prefs.look } : { ...kitLook(q.s, q.n), ...(own ? ownClothes(q.s, k) : {}) } }), line = (l, e) => l.map(q => { const st = named(q.st); if (e) st[e] = clip(st[e] + EDGE, 15, TOP); return { name: q.n, number: q.no, kind: q.k, st }; });
    BEACHWEAR = d.v.place === 'beach';
    m = { friendly: true, dare: { i }, side: { kind: 'dare' }, career: { perks: [], goals: null, team: -1 }, size: d.size, points: d.to, venue: { wind: 0, ...d.v, host: 0, name: d.n }, skill: d.lvl, us: { nick: A.nick, name: A.name, color: A.color, style: A.style, ...kitBits(A) }, foe: { nick: B.nick, name: B.name, color: apart(A, B), style: B.style, ...kitBits(B), ...(apart(A, B) === B.second ? { second: B.color } : {}) },
      sheet: null, squads: [line(mine, A.edge), line(B.list, B.edge)], looks: [mine.map(wear), B.list.map(wear)] };
  } finally { teamSize = was; }
  screen.hide(); stage(null); dress(m);
}
const aims7 = (d, D, over) => d.aims.map(([, kind, f], i) => { if (D.got >> i & 1) return 1; if (kind === 'do') return f(D) ? 1 : over ? -1 : 0; if (kind === 'win') return over ? D.won ? 1 : -1 : 0; if (!f(D)) return -1; return over ? kind === 'hold' || D.won ? 1 : -1 : 0; });      // 1: earned, 0: still open, -1: gone
function keepStars(id, bits) {                              // write them down, and say which discs that opens
  const old = bitsOf(id), was = starSum(); if ((old | bits) === old) return []; prefs.stars = { ...(prefs.stars && typeof prefs.stars === 'object' && prefs.stars), [id]: old | bits }; savePrefs(); const now = starSum(); return PRIZES7.filter(p => p[0] > was && p[0] <= now).map(p => p[1]);
}
/* What you are after, under the score. Short after a few seconds, long again when something changes */
const dare7 = { key: '', until: 0 };
$('dare').addEventListener('animationend', e => e.target.closest('span')?.classList.remove('new'));
function drawDare(now, mode) {
  const el = $('dare'), d = dareOn(); if (!d || !match.dare.d || screen.open || mode === 'over') { if (!el.hidden) el.hidden = true; dare7.key = ''; return; }
  const D = match.dare.d, st = aims7(d, D, false), key = st.join() + d.aims.map(a => a[3] ? Math.min(a[4], a[3](D)) : '').join() + input.device;
  if (key !== dare7.key) { dare7.until = now + (dare7.key ? 4500 : 7500); dare7.key = key;
    el.innerHTML = `<b>${d.n}</b>${d.tip ? `<small>${d.tip(keysNow())}</small>` : ''}${d.aims.map((a, i) => `<span class="${st[i] > 0 ? 'on' : st[i] < 0 ? 'no' : ''}${st[i] > 0 && !(el.was >> i & 1) ? ' new' : ''}">${star7(st[i] > 0)}<i>${a[0]}${a[3] && a[4] > 1 && !st[i] ? ` <em>${Math.min(a[4], a[3](D))}/${a[4]}</em>` : ''}</i></span>`).join('')}`; el.was = st.reduce((n, s, i) => n | (s > 0 ? 1 << i : 0), 0); }
  const wide = now < dare7.until || mode === 'pull' || mode === 'scored'; if (el.classList.contains('short') === wide) el.classList.toggle('short', !wide); if (el.hidden) el.hidden = false;
}
Object.assign(actions, { dares() { stage(null); screen.show('dares'); drawDares(); screen.at = screen.items().findIndex(el => el.id === 'd-go'); screen.mark(); },
  wear7() { const k = +$('r-me').querySelector('[data-disc7]')?.dataset.disc7; if (!(k < DISCS.length)) return; prefs.look = { ...PLAIN, ...HERO, ...prefs.look, disc: k }; savePrefs(); const b = $('r-me').querySelector('[data-do="wear7"]'); b.textContent = 'In use'; b.disabled = true; } });
{ const goOn = actions.cnext, leave = actions.menu, off = () => { dress(null); stage(null); newGame(); actions.dares(); };
  actions.cnext = () => dareOn() ? off() : goOn(); actions.menu = () => dareOn() && screen.open !== 'dares' ? off() : leave(); }
