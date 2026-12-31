/* ---------- 10g. Challenges out on the pitch: the starting score, the clock, and everything that can earn a star ---------- */
function openDare() {
  const d = dareOn(); match.dare.d = { us: d.from[0], foe: d.from[1], lost: 0, stops: 0, hammers: 0, far: 0, jumps: 0, skied: 0, dives: 0, run: 0, now: 0, mine: 0, secs: 0, got: 0, won: false, out: 0, fresh: 0, discs: [] };
  [score.home, score.away] = d.from; lineUp(d.first); showScore();
}
{ const was = newGame, side = lineUp2; newGame = (...a) => { was(...a); if (dareOn()) openDare(); }; lineUp2 = s => { if (dareOn()) lineUp(dareOn().first); else side(s); }; }
nextUp = p => dareOn()?.time ? 'away' : p.side === 'home' ? 'away' : 'home';                  // against the clock they always start
function tellDare() {                                       // what has happened so far. Stars for a feat count at once, whatever happens later
  const d = dareOn(), D = match.dare.d; if (!D || D.out) return; Object.assign(D, { us: score.home, foe: score.away, lost: stats.lost, stops: stats.blocks + stats.takes, mine: match.sheet.home[0].g + match.sheet.home[0].a, now: play.side === 'home' && play.mode !== 'scored' ? play.passes : D.now });
  d.aims.forEach(([text, kind, f], i) => { if (kind !== 'do' || D.got >> i & 1 || !f(D)) return; D.got |= 1 << i; if (!(bitsOf(d.id) >> i & 1)) D.fresh |= 1 << i; D.discs.push(...keepStars(d.id, 1 << i)); sound.star(); rumble(.3, .5, 160); });
}
{ const was = note; note = (kind, f, how, p) => { was(kind, f, how, p); const D = match?.dare?.d; if (!D || D.out) return; if (how === 'jump') D.jumps++; if (how === 'dive' || kind === 'layout' || p?.act?.type === 'dive') D.dives++; tellDare(); };
  const goal9 = goalScored; goalScored = (p, steal) => { const D = match?.dare?.d, f = play.flight, n = play.passes; if (D && !D.out && p.side === 'home') { if (!steal) { if (f.type === 'Y') D.hammers++; D.far = Math.max(D.far, flatDist(f.from, p.pos)); } if (play.lastCatch?.type === 'jump') D.skied++; D.run = Math.max(D.run, n); D.now = 0; } goal9(p, steal); if (D) tellDare(); };
  const lost9 = turnover; turnover = why => { lost9(why); if (match?.dare?.d) { match.dare.d.now = 0; tellDare(); } };
  const end9 = showResult; showResult = () => { const d = dareOn(); if (d) closeDare(d); end9(); if (d) sayDare(d); }; }
let tock7 = -1;
function stepDare(dt) {                                     // the clock runs while the disc is in play
  const d = dareOn(), D = d && match.dare.d; if (!D) return; if (D.out > 0) { if ((D.out -= dt) <= 0) { D.out = -1; showResult(); } return; } if (D.out || play.mode === 'pull' || play.mode === 'scored' || play.mode === 'over' || play.flight?.pull && play.mode === 'flight') return;
  D.secs += dt; if (play.side === 'home' && D.now !== play.passes) tellDare(); if (!d.time) return; const left = Math.ceil(d.time - D.secs); if (left !== tock7) { tock7 = left; showScore(); if (left <= 5 && left > 0) sound.tick(); }
  if (D.secs >= d.time) { tellDare(); D.out = 1.7; D.won = d.won(D); sound.whistle(3); if (D.won) { sound.cheer(true); rumble(.6, .6, 400); } else sound.groan(); goalWord('Time!', D.won ? 'home' : 'away'); }
}
clock7 = () => { const d = dareOn(); if (!d?.time || !match.dare.d) return ''; const s = Math.max(0, Math.ceil(d.time - match.dare.d.secs)); return `<b class="${s <= 10 ? 'late' : ''}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b> `; };
function closeDare(d) {
  const D = match.dare.d; if (!D.out) tellDare(); D.won = d.won ? d.won(D) : score.home > score.away; D.out = -1; const st = aims7(d, D, true), bits = st.reduce((n, s, i) => n | (s > 0 ? 1 << i : 0), 0); D.end = st; D.fresh |= bits & ~bitsOf(d.id); D.discs.push(...keepStars(d.id, bits)); D.got = bits;
}
function sayDare(d) {                                       // the result page: your stars first
  const D = match.dare.d, n = ones(D.got), all = bitsOf(d.id), k = D.discs.at(-1), up = PRIZES7.find(p => starSum() < p[0]);
  $('r-title').textContent = n === 3 ? 'All 3 stars!' : n ? count(n, 'star') : D.won ? 'You win!' : 'So close';
  $('r-me').innerHTML = `<div class="done7">${D.end.map((s, i) => `<p class="${s > 0 ? 'on' : 'no'}" style="--i:${i}">${star7(s > 0)}<b>${d.aims[i][0]}</b><small>${s > 0 ? D.fresh >> i & 1 ? 'New star' : 'Again' : all >> i & 1 ? 'Earned before' : 'Not yet'}</small></p>`).join('')}</div>${k ? `<div class="won7" data-disc7="${k}"><i style="background-image:url(${discPic(k)})"></i><div><small>New disc</small><b>${DISCS[k]}</b></div><button data-pick data-do="wear7">Use it</button></div>` : up ? `<p class="up7"><i style="background-image:url(${discPic(up[1])})"></i><span>${count(up[0] - starSum(), 'more star')} for the <b>${DISCS[up[1]]}</b> disc</span></p>` : ''}`;
  if (screen.open === 'result') { screen.at = screen.items().findIndex(el => el.id === (n === 3 ? 'r-next' : 'again')); screen.mark(); }
}
{ const was = drawPause; drawPause = () => { const d = dareOn(); if (!d || !match.dare.d) { was(); return; } const D = match.dare.d, st = aims7(d, D, false); $('p-now').innerHTML = `<div class="done7 now7"><p class="say7"><b>${d.n}</b><small>${score.home} – ${score.away}</small></p>${st.map((s, i) => `<p class="${s > 0 ? 'on' : s < 0 ? 'no' : ''}">${star7(s > 0)}<b>${d.aims[i][0]}</b><small>${s > 0 ? 'Got it' : s < 0 ? 'Gone this time' : ''}</small></p>`).join('')}</div>`; }; }
