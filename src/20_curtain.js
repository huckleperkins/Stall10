/* ---------- 3n. The curtain: two panels in club colors close over the screen, the next place gets built behind them, and they open again ---------- */
const curtain = { on: false, off: false, turn: 0,
  wants(b) {                                                // the presses that lead somewhere else, and whose colors they get. Everything else happens right away
    const d = b.dataset, c = career, CORAL = [{ color: '#ff4a2e' }, { color: '#1c74ff' }]; if (this.off || matchMedia('(prefers-reduced-motion:reduce)').matches) return null;
    const two = (a, z) => { const A = sideOf2(a), B = sideOf2(z); return [A, { ...B, color: apart(A, B) }]; }, own = T => [T, { color: T.color }], now = match ? own(match.us) : CORAL;
    if (d.do === 'kickoff' || d.do === 'play' && clash().on) { const F = clash(); return two(F.us, F.foe); }
    if (d.do === 'play' || d.learn) return CORAL; if (d.dare) return two(DARES[+d.dare].us, DARES[+d.dare].foe); if (d.do === 'restart') return match ? [match.us, match.foe] : CORAL;
    if (d.do === 'cupplay') { const T = cup8(), g = T && !T.over && mine8(T); return g ? two(T.me, g.a === T.me ? g.b : g.a) : null; }
    if (d.do === 'stayplay') { const S = stay9(), T = CREW9(), B = S && foeOf9(S); return B ? [T, { ...B, color: apart(T, B) }] : null; }
    if (d.do === 'cnext' || d.do === 'menu') return match ? now : null; if (!c || !c.clubs) return null; const mine = TEAMS[c.team];
    if (d.do === 'cplay') return c.phase === 'done' || foeOf(c) < 0 ? null : [mine, foeKit(c, foeOf(c))];
    return d.stars && starNight(c) || d.cup || d.world || !c.did && (d.week === 'street' || TESTS[d.week] && prefs.drills !== false) ? own(mine) : null; },
  close(sides, work) {
    const el = $('curtain'), turn = ++this.turn, logo = $('c-logo'); this.on = true; if (!logo.src) logo.src = document.querySelector('.logo img').src;
    el.querySelectorAll('div').forEach((q, i) => { const T = sides[i]; q.style.setProperty('--c', T.color); q.innerHTML = T.flag || Number.isInteger(T.logo) ? iconOf(T) : ''; });
    el.className = ''; el.hidden = false; void el.offsetWidth; el.className = 'shut'; sound.scuff();
    setTimeout(() => { sound.thud(); try { work(); } finally { setTimeout(() => { this.on = false; el.className = 'open'; sound.scuff(); setTimeout(() => { if (turn === this.turn) el.hidden = true; }, 460); }, 190); } }, 360); },
  press(b) { if (this.on) return; const sides = this.wants(b); if (!sides) { pressed3(b); return; } sound.pick(); this.close(sides, () => pressed3(b)); } };
