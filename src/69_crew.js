/* ---------- 11e. Your teammates in the room ----------
   The bench sits on the bench on every career page. On the Team page the starters walk in as well, and whoever you point at steps up to the front. On the other tab it is the next opponent, in their own room.
   Everything here is in the room's own directions: x along the lockers, z toward the camera */
const crew8 = { key: '', g: null, who: [], wait: 0, front: '', still: 0, at: 0, ask: '', asked: 0 }, SEATS8 = [2.62, 1.47, .3, .78], ROWS8 = [[-.7, -.12], [.72, -.16], [-1.18, -.56], [1.2, -.6], [-.36, -.72], [.38, -.74]], AWAY8 = 3.7, STAND8 = ['cross', 'ready', null, 'cross', null, 'ready'], HELLO8 = ['fist', 'wave', 'flex', 'show', 'clap', 'dust'];
const point9 = () => career.fr ? $(screen.open)?.querySelector('.who9') : null, cap8 = q => crew8.cap && q.id === crew8.cap;      // Franchise: any page with a panel about somebody. The captain plays the part of "you"
const theirs8 = () => screen.open === 'fteam' && tabs.fteam === 2 && foeOf(career) >= 0 ? foeOf(career) : screen.open === 'squad' && tabs.squad === 1 && !marketOf(career) && foeOf(career) >= 0 ? foeOf(career) : career.team;      // whose room it is
function roomOf8(t) {                                        // for the opponent: a career that looks like theirs, with their best player in the lit locker
  const c = career; if (t === c.team) return c; const [a, ...rest] = c.clubs[t].list, clubs = []; clubs[t] = { ...c.clubs[t], list: rest };
  return { ...c, team: t, clubs, picks: null, number: a.no, name: a.n, look: faceOf(a).look, trophies: 0 };
}
const id8 = q => q.me || cap8(q) ? 'me' : String(q.id), rest8 = (c, t) => c.fr && t === c.team ? benchF(c) : t === c.team ? c.clubs[t].list.filter(q => !mates(c).includes(q)) : c.clubs[t].list.slice(c.size);
function dropCrew() { const K = crew8; if (!K.g) return; scene.remove(K.g); for (const m of K.who) free8(m.p); K.g = null; K.who = []; K.key = ''; }
const free8 = p => { p.root.removeFromParent(); p.root.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m?.map && m.map !== shadeTex) m.map.dispose(); }); };
function join8(q, t, x, z) {                                 // one more body in the room
  const c = career, T = TEAMS[t], p = makePlayer(q.t8 === -1 ? { jersey: '#fbf7e6', trim: '#7d88b8', sleeve: '#7d88b8', ...plainF(q) } : q.me || cap8(q) ? lookOf(c) : { ...kitOf(T, faceOf(q)), name: lastOf(q.n).slice(0, 12) }); p.side = 'home'; p.ring.visible = false; p.show(1); crew8.g.add(p.root); p.root.position.set(x, 0, z); p.pos.set(x, 0, z); p.root.rotation.y = p.face = x > 0 ? -1.2 : 1.2;
  const m = { id: id8(q), q, p, v: 0, seat: false, since: 9, hi: 9, n: q.me || cap8(q) ? 0 : +q.no || 0 }; crew8.who.push(m); return m;
}
function stepCrew(dt, mid, swing) {                          // mid: where the rug is
  const K = crew8, c = career, wide = innerWidth >= 1000, panel9 = point9(), ranks = screen.open === 'ranks' || !!panel9, onPage = screen.open === 'squad' || screen.open === 'fteam' && tabs.fteam % 2 === 0 || ranks, t = theirs8(), T = TEAMS[t]; if (!wide || quality > 2) { if (K.g) K.g.visible = false; if (model) model.root.visible = true; return; }
  const key = JSON.stringify([t, T.color, T.second, T.kit, c.season, t === c.team ? [wornLook(c), c.number, c.name, c.fr ? dressF.n : 0] : 0]); K.cap = c.fr ? lineF(c)[0]?.id : 0; if (K.key !== key) { dropCrew(); K.key = key; K.g = new THREE.Group(); scene.add(K.g); K.wait = .1; K.front = ''; }
  const g = K.g; g.visible = true; g.position.copy(den.g.position); g.rotation.y = den.g.rotation.y; g.updateMatrixWorld(true);

  /* Who should be where */
  const first = ranks ? [meOf(c)] : squad(c, t), subs = rest8(c, t).slice(0, SEATS8.length), M = onPage && !ranks && !c.fr && marketOf(c), mark = onPage && !ranks && $('squad').querySelector('.at'), deal = M && mark?.dataset.sign && M.list.find(q => String(q.id) === mark.dataset.sign), want = new Map();
  let far8 = null; if (ranks) { const k = (panel9 || $('r-who'))?.dataset.key || ''; if (k !== K.ask) { K.ask = k; K.asked = K.key8 === undefined ? 1 : 0; } K.asked += dt; if (K.asked > .22 || !K.key8) K.key8 = K.ask; const [a, b] = (K.key8 || '').split(':'); if (b && b !== 'me' && b !== String(K.cap)) { const q = c.fr ? findF(c, b) : c.clubs[+a]?.list.find(q => String(q.id) === b); if (q) far8 = { ...q, t8: +a }; } } else K.key8 = '';      // no new body while you are still scrolling past
  let front = !onPage ? c.fr && screen.open === 'create' ? String(near9.one) : '' : ranks ? far8 ? id8(far8) : 'me' : deal ? id8(deal) : ($('s-who')?.dataset.key || '').split(':')[1] || id8(first[0]); if (front && front === String(K.cap)) front = 'me'; const extra = onPage && !first.concat(subs).some(q => id8(q) === front) ? far8 || deal || rest8(c, t).find(q => id8(q) === front) : null; if (onPage && !extra && !first.concat(subs).some(q => id8(q) === front)) front = id8(first[0]);
  subs.forEach((q, i) => { if (id8(q) !== front) want.set(id8(q), { q, x: SEATS8[i], z: -1.36, seat: true }); });
  if (onPage) { const rest = first.slice(1), spot = i => [mid + ROWS8[i % 6][0], ROWS8[i % 6][1]], hole = rest.findIndex(q => id8(q) === front); rest.forEach((q, i) => { if (i !== hole) want.set(id8(q), { q, x: spot(i)[0], z: spot(i)[1] }); }); const you = id8(first[0]); if (front !== you) { const s = ranks ? [mid - .86, -.16] : hole >= 0 ? spot(hole) : [mid + .02, -.78]; want.set(you, { q: first[0], x: s[0], z: s[1] }); } const q = first.concat(subs).find(q => id8(q) === front) || extra; if (q) want.set(front, { q, x: ranks && far8 ? mid + .2 : mid, z: .3, front: true }); }
  for (const m of K.who) if (!want.has(m.id)) want.set(m.id, m.id === 'me' ? { q: m.q, x: mid, z: 0, gone: true } : { q: m.q, x: mid + (m.p.root.position.x < mid ? -AWAY8 : AWAY8), z: .1, gone: true });      // you go back to the middle, everybody else out of the door

  /* Build one of them now and then, never all at once. Whoever is up front comes first */
  K.wait -= dt; if (K.wait <= 0 && !act3.on) { const miss = [...want].filter(([id, w]) => !w.gone && !K.who.some(m => m.id === id)).sort((a, b) => !!b[1].front - !!a[1].front)[0]; if (miss) { const [id, w] = miss, me = !!w.q.me || cap8(w.q), side = w.x < mid ? -1 : 1; join8(w.q, w.q.t8 ?? t, w.seat || me && w.front && t === c.team ? w.x : mid + side * AWAY8, me && w.front ? 0 : w.z); if (w.seat) Object.assign(K.who[K.who.length - 1], { seat: true }); K.wait = onPage ? .11 : .3; } }
  if (K.front !== front) { K.front = front; K.still = 0; }

  /* Walk there, round each other, and turn to the camera */
  const now = performance.now() / 1000; let there = false;
  for (const m of K.who) {
    const w = want.get(m.id), p = m.p, o = p.root.position; let dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz), top = w.front ? 3 : 2.5; const slow = Math.sqrt(2 * 7 * d), go = d > .02 ? Math.min(top, slow) : 0; m.v += Math.max(-9 * dt, Math.min(9 * dt, go - m.v)); if (w.gone && m.id !== 'me' && Math.abs(o.x - mid) > AWAY8 - .4) { m.v = 0; d = 0; } else if (d <= m.v * dt || d < .022) { o.x = w.x; o.z = w.z; m.v = 0; d = 0; }
    if (d) {                                                 // whoever is in the way gets passed on the right, like in a corridor
      let ux = dx / d, uz = dz / d, sx = 0, sz = 0; for (const q of K.who) if (q !== m && q.p.root.visible) { const ax = o.x - q.p.root.position.x, az = o.z - q.p.root.position.z, r = Math.hypot(ax, az) || .01, ahead8 = -(ax * ux + az * uz), side = az * ux - ax * uz; if (ahead8 > 0 && ahead8 < 1.4 && ahead8 < d + .2 && Math.abs(side) < .56) { const k = (side < -.01 ? -1 : 1) * (1 - Math.abs(side) / .56) * (1 - ahead8 / 1.4) * 2.6; sx -= uz * k; sz += ux * k; } if (r < .44 && d > .3 && !w.gone) { const k = (.44 - r) * 5 * dt; o.x += ax / r * k; o.z += az / r * k; } }
      ux += sx; uz += sz; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; o.x += ux * m.v * dt; o.z = Math.max(m.id === 'me' || w.seat || o.z < -.9 ? -9 : -.86, o.z + uz * m.v * dt); p.vel.set(ux * m.v, 0, uz * m.v); } else p.vel.set(0, 0, 0);
    p.pos.copy(o); p.root.visible = !(w.gone && !d); if (!p.root.visible) { if (![...first, ...rest8(c, t)].some(q => id8(q) === m.id)) m.old = true; continue; }
    m.seat = !!w.seat && d < .3; const walking = m.v > .25; m.since = walking ? 0 : m.since + dt; if (w.front && !d) there = m; p.root.rotation.y = walking && !m.seat ? Math.atan2(p.vel.x, p.vel.z) : m.seat ? (m.n % 5 - 2) * .06 - .12 : swing + (w.front ? .16 * Math.sin(now * .7) : (mid - o.x) * .16);
    const wave = w.front && m.since > .12 && m.since < 1.5 && !w.q.me && !cap8(w.q), pose = m.seat ? 'sit' : walking ? '' : wave ? HELLO8[m.n % 6] : w.front ? 'cross' : STAND8[m.n % 6]; p.act = pose ? { type: pose, t: wave ? m.since : m.since + 1 + m.n * .31, dur: wave ? 1.5 : 99 } : null; p.animate(m.v, dt, now + m.n * .37, null);
  }
  for (const m of K.who.filter(m => m.old)) { free8(m.p); K.who.splice(K.who.indexOf(m), 1); }
const mine = K.who.find(m => m.id === 'me'); if (model) model.root.visible = !(mine && mine.p.root.visible) && (!onPage || t === c.team && front === 'me');      // on the Team page the character is one of the bodies here
}
greet8 = () => { const m = crew8.who.find(m => m.id === crew8.front); if (m && m.since > 1.6) { m.since = .13; m.n = m.n * 5 + 1; sound.cheer?.(); } };
