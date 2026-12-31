/* ---------- 10h. Winner stays on, out on the court ---------- */
{ const was = newGame, side = lineUp2; newGame = (...a) => { was(...a); const m = match?.stay; if (m) { if (m.lead) { score.home = 1; showScore(); } if (m.first) lineUp('home'); } }; lineUp2 = s => side(match?.stay?.first ? 'home' : s); }
{ const was = clock7; clock7 = () => match?.stay ? `<b class="st9">${match.stay.big ? 'The big one' : `Match ${match.stay.n + 1}`}</b> · First to ${POINTS_TO_WIN} · ` : was(); }
{ const end9 = showResult; showResult = () => { const m = match?.stay, first = m && !m.done; if (first) endStay(score.home > score.away); end9(); if (m) sayStay(m); }; }
function sayStay(m) {
  const k = m.discs.at(-1), up = PRIZES9.find(p => best9() < p[0]), S = stay9(); $('r-title').textContent = m.won ? 'You stay on!' : m.over ? 'Knocked off' : 'Rematch!'; $('r-next').textContent = m.won ? 'Pick a card' : m.over ? 'Continue' : 'Rematch';
  $('r-me').innerHTML = `<div class="held9"><b>${m.total}</b><span>${m.total === 1 ? 'win' : 'wins'} in this run<small>${m.won && m.total > m.old ? 'Your longest run yet' : `Your longest run: ${best9()}`}</small></span>${S ? lifeRow(S) : ''}</div>${k ? `<div class="won7" data-disc7="${k}"><i style="background-image:url(${discPic(k)})"></i><div><small>New disc</small><b>${DISCS[k]}</b></div><button data-pick data-do="wear7">Use it</button></div>` : up ? `<p class="up7"><i style="background-image:url(${discPic(up[1])})"></i><span>${count(up[0], 'win')} in one run for the <b>${DISCS[up[1]]}</b> disc</span></p>` : ''}`;
  if (screen.open === 'result') { screen.at = screen.items().findIndex(el => el.id === 'r-next'); screen.mark(); }
}
{ const was = drawPause; drawPause = () => { const S = match?.stay && stay9(); if (!S) { was(); return; } $('p-now').innerHTML = `<div class="held9"><b>${S.n}</b><span>${S.n === 1 ? 'win' : 'wins'} in this run<small>${esc(match.us.nick)} ${score.home} – ${score.away} ${esc(match.foe.nick)}</small></span>${lifeRow(S)}</div>${S.own.length ? `<div class="own9">${chips9(S)}</div>` : ''}`; }; }
/* Company for your player on a menu page: your two mates on this one, the star of the other side at kick-off. Whoever has just come in says hello */
const pals9 = { who: [], wait: 0, had: {}, apart: 0 };
function palsFor() {                                         // who should be there, where (to the right, back), which way they turn and how they stand
  if (!model || innerWidth < 1000 || quality > 2) return [];
  if (screen.open === 'stay') { const S = stay9(), T = CREW9(); return S ? S.crew.map((q, i) => ({ id: q.n, spot: i, kit: { number: String(q.no), look: kitLook(q.s, q.n), jersey: '#fbf7e6', trim: T.color, sleeve: T.color, wear: wearOf(T) } })) : []; }
  if (screen.open === 'cup' && cup3.kit) return [{ id: 'cup:' + cup3.key, spot: 2, kit: cup3.kit }];
  if (screen.open === 'teams' && foe8.kit) return [{ id: 'foe:' + foe8.key, spot: 2, kit: foe8.kit }]; return [];
}
const SPOTS7 = [[-.98, .62, .2, 'cross'], [.98, .62, -.2, 'ready'], [.62, 0, -.62, 'cross']];
/* The trophy on the tournament page: on a stand between the two stars, or in the hands of whoever won it */
function stepCup3() {
  const on = screen.open === 'cup' && model && quality <= 3; if (!on) { if (cup3.g) { scene.remove(cup3.g); cup3.g.traverse(o => { o.geometry?.dispose(); }); cup3.g = null; } return; }
  if (cup3.g && cup3.g.kind !== cup3.kind) { scene.remove(cup3.g); cup3.g = null; }
  if (!cup3.g) { const g = cup3.g = new THREE.Group(), box9 = (r0, r1, h, y, c) => { const o = mesh(new THREE.CylinderGeometry(r0, r1, h, 40), mat(c)); o.position.y = y; o.castShadow = o.receiveShadow = true; g.stand.add(o); return o; }; g.kind = cup3.kind; g.stand = new THREE.Group(); g.add(g.stand); box9(.34, .38, .1, .05, '#141a45'); box9(.27, .3, .5, .33, '#fbf7e6'); box9(.285, .285, .07, .42, '#ffce3a'); box9(.32, .3, .07, .61, '#141a45'); g.cup = makeCup('#f7b51e', cup3.kind); g.cup.scale.setScalar(1.15); g.add(g.cup); scene.add(g); }
  const g = cup3.g, q = model.pos, t = performance.now() / 1000; g.stand.visible = !cup3.held; g.position.set(0, 0, 0);
  if (cup3.held) { const [a, b] = model.hands; model.root.updateWorldMatrix(true, true); a.getWorldPosition(tv); b.getWorldPosition(tv2); g.cup.position.copy(tv).add(tv2).multiplyScalar(.5); g.cup.position.y -= .1; g.cup.rotation.y = -Math.PI / 2 + .12 * Math.sin(t * 2); }
  else { g.stand.position.set(q.x - .5, 0, q.z); g.cup.position.set(q.x - .5, .645, q.z); g.cup.rotation.y = t * .5; }
}
function stepPals(dt) {
  const want = palsFor(), t = performance.now() / 1000, page = screen.open; pals9.wait -= dt; pals9.apart = want.some(q => q.spot === 2) || (page === 'teams' || page === 'cup' && cup3.kit) && innerWidth >= 1000 && quality <= 2 ? .62 : 0;
  for (const m of pals9.who.filter(m => !want.some(q => q.id === m.id))) { scene.remove(m.p.root); free8(m.p); pals9.who.splice(pals9.who.indexOf(m), 1); }
  const miss = want.find(q => !pals9.who.some(m => m.id === q.id)); if (miss && pals9.wait <= 0) {
    const p = makePlayer(miss.kit), old = pals9.had[page], used = pals9.who.map(m => m.spot); p.side = 'home'; p.ring.visible = false; p.show(1); scene.add(p.root); pals9.who.push({ id: miss.id, p, spot: used.includes(miss.spot) ? 1 - miss.spot : miss.spot, at: t, hello: !old || !old.includes(miss.id) }); pals9.wait = .1; }
  if (!miss && want.length) pals9.had[page] = want.map(q => q.id);
  for (const m of pals9.who) {
    const q = model.pos, p = m.p, o = p.root.position, [z, x, turn, pose] = SPOTS7[m.spot]; o.set(q.x + x, 0, q.z + z); p.pos.copy(o); p.vel.set(0, 0, 0); p.root.rotation.y = -Math.PI / 2 + turn + .07 * Math.sin(t * .6 + z); const u = t - m.at - .25, hi = m.hello && u > 0 && u < 1.6;
    p.act = hi ? { type: m.spot === 2 ? 'fist' : 'wave', t: u, dur: 1.6 } : { type: pose, t: 1 + (t + z) % 60, dur: 99 }; p.animate(0, dt, t + z * .8, null);
  }
}
