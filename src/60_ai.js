/* ---------- 6d. Computer players ---------- */
/* What players shout to each other. It shows what they are up to: a word or two over the head, never more than a couple at once */
const talk = { list: [], wait: 0, said: new Map(), art: new Map() };
function bubble(text, blue) {
  const id = text + blue; let t = talk.art.get(id); if (t) return t; const [c, k] = canvas2d(320, 120); k.font = '800 58px "Barlow Condensed", Impact, sans-serif'; const w = Math.min(300, k.measureText(text).width + 52), x = 160 - w / 2; k.lineJoin = 'round'; k.lineWidth = 9; k.strokeStyle = '#1b2350'; k.fillStyle = '#fffdf2';
  k.beginPath(); k.roundRect(x, 8, w, 76, 26); k.moveTo(146, 80); k.lineTo(160, 108); k.lineTo(176, 80); k.stroke(); k.beginPath(); k.roundRect(x, 8, w, 76, 26); k.fill(); k.beginPath(); k.moveTo(144, 78); k.lineTo(160, 106); k.lineTo(178, 78); k.fill();
  k.fillStyle = blue ? COLORS.away : COLORS.home; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 160, 48, w - 30); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; talk.art.set(id, t); return t;
}
for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })); s.visible = false; s.renderOrder = 30; s.raycast = () => {}; scene.add(s); talk.list.push({ s, p: null, t: 0 }); }
function shout(p, text, again = 6, loud = false) {                        // again: seconds before the same words may be heard from that side
  if (hush || prefs.talk === false || lesson() || play.replay || !loud && (led9(p) || talk.wait > 0)) return; const id = p.side + text, now = play.clock + play.thrown * .001; if (performance.now() - (talk.said.get(id) || -1e9) < again * 1000) return;
  const q = loud && talk.list.find(o => o.p === p) || talk.list.find(q => !q.p); if (!q || !loud && talk.list.some(o => o.p === p)) return; talk.said.set(id, performance.now()); talk.wait = .7; q.p = p; q.t = 0; q.count = /^(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)\b/.test(text); q.s.material.map = bubble(text, p.side === 'away'); q.s.material.needsUpdate = true; q.s.visible = true;
}
function drawTalk(dt) {
  talk.wait -= dt; for (const q of talk.list) { if (!q.p) continue; q.t += dt; if (q.count && play.mode !== 'held') q.t = Math.max(q.t, 1.05); if (q.t > 1.25 || play.replay || play.mode === 'pull' || play.mode === 'over') { q.p = null; q.s.visible = false; continue; }
    const r = q.p.root.position, d = Math.hypot(camera.position.x - r.x, camera.position.z - r.z), size = lim(d * .052, .2, 1.9), k = size * Math.min(1, q.t * 7) * (1 + .22 * Math.max(0, .2 - Math.abs(q.t - .16)) * 5); q.s.position.set(r.x, r.y + 2.05 + .5 * size, r.z); q.s.scale.set(k * 2.6, k * .98, 1); const at = go.copy(q.s.position).project(camera), hid = !$('radar').hidden && at.x > 1 - (map.w + 110) / innerWidth * 2 && at.y > 1 - (map.h + 60) / innerHeight * 2; q.s.material.opacity = hid ? 0 : lim((1.25 - q.t) * 5, 0, 1) * lim((d - 1.7) / 1.1, 0, 1); }
}
const go = new THREE.Vector3();
const crowd = (m, x, z) => Math.min(...sideOf(m).map(q => q === m ? 99 : Math.min(Math.hypot(q.pos.x - x, q.pos.z - z), q.cut && q !== play.holder ? Math.hypot(q.cut.x - x, q.cut.z - z) : 99)));
const rivals = m => m.side === 'home' ? foes : team;
function laneGap(ax, az, bx, bz, list) {                    // how far the closest opponent is from the line a throw would take
  let best = 99; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  for (const q of list) { const u = THREE.MathUtils.clamp(((q.pos.x - ax) * dx + (q.pos.z - az) * dz) / l2, 0, 1); if (u > .12) best = Math.min(best, Math.hypot(q.pos.x - ax - dx * u, q.pos.z - az - dz * u)); }
  return best;
}
function cutPattern(m) {                                    // where this formation sends its cutters: one goes deep while the other comes in, on opposite sides
  const kind = play.sets[m.side], dir = dirOf(m.side), at = play.holder ? play.holder.pos : play.pos, mate = play.hot.find(q => q !== m && q.cut), R = (a, b) => a + Math.random() * (b - a);
  const deep = mate ? dir * (mate.cut.z - at.z) < 14 : Math.random() < .4, turn = mate ? -Math.sign(mate.cut.x || 1) : Math.random() < .5 ? -1 : 1;
  if (kind === 'hex') return deep && (!mate || play.passes > 1) ? () => [turn * R(.1, .85) * halfW, R(15, 28)] : () => { const a = R(-1.9, 1.9), l = R(6, 12); return [at.x + Math.sin(a) * l, Math.cos(a) * l]; };                      // short and quick, any direction, then one over the top
  if (kind === 'vertical') return () => [turn * R(.4, .88) * halfW, deep ? R(17, 30) : R(2, 12)];                                                  // from the stack out to either side
  if (kind === 'split') return () => deep ? [Math.sign(m.pos.x || 1) * R(.1, .85) * halfW, R(17, 30)] : [turn * R(-.1, .5) * halfW, R(3, 13)];                                                    // into the empty middle, or long down your own side
  const lane = m.home ? m.home.x : m.pos.x; return () => [lane + R(-5, 5), deep ? R(17, 30) : R(1, 9)];                                               // horizontal: straight up or down your own lane
}
/* ---------- 6c. Your team's offense ----------
   Everything starts from where the next throw will leave: the thrower, or while a pass is in the air, the spot where it will be caught.
   Around that spot the team keeps the shape of the play you called, and a few at a time cut out of it. Every cut is planned: the player tries
   a few dozen runs in fast forward against the way their defender reacts, and takes the one that gets them open soonest and furthest upfield. */
/* Whoever has the disc gets the same brain. atk: the side on offense, US its players, THEM the defense. On Easy, blue only has the simple one further down */
let atk = 'home', US = team, THEM = foes;
const brainy = side => side === 'home' || (!lesson() && skill() > .3), smart = p => { const k = lim((defSkill(p) + edge(p, 'awareness') - .3) / .3, 0, 1); return lesson() ? 0 : k; };      // field sense counts for everyone: reading a cut, seeing the right pass, picking the right run
const hunch = m => { const n = lim((atk === 'home' ? .07 : .05 + .4 * (1 - skill())) - (m ? edge(m, 'awareness') * .6 : 0), .02, .6); return 1 - n + Math.random() * 2 * n; };      // how far off a guess about the next few seconds can be
const shapeNow = () => { const u = goalZ - dirOf(atk) * off.at.z; return atk === 'away' && teamSize > 3 && u > .5 && u < 13 ? 'red' : play.sets[atk]; };      // close to the end zone, blue sets up for the last throw
const aimedAt = () => { const h = play.mode === 'held' ? play.holder : null; const T = h && mind9(h); return !h ? null : T ? (T.charging ? T.target : null) : h.charging && play.ai.to !== h ? play.ai.to : null; };
/* Blue remembers what you do with the disc and leans against it: a lot of deep throws and they back off, always the same side and the marker takes that side away */
const habit = { deep: .3, side: 0, to: new Map(), n: 0, told: '', reach: 0, warned: false };
const forget = () => { habit.deep = .3; habit.side = habit.n = 0; habit.to.clear(); habit.told = ''; habit.reach = .55 * skill(); habit.warned = false; };
const wary = () => atk === 'away' && brainy('away') ? habit.reach : 0;      // metres blue adds to how far you can get to a pass. It goes up with every pass you dive for, swat or steal, and slowly back down with every one that arrives
function burnt(k) {
  if (lesson() || play.side !== 'away') return; const was = habit.reach; habit.reach = lim(was + k * lim(skill() * 1.2, .3, 1), 0, 2.4);
  if (k > 0 && !habit.warned && habit.reach > 1.5) { habit.warned = true; toast('They have seen how far you dive. Expect safer passes'); }
}
function learn(p, yaw, D, to) {
  if (p.side !== 'home' || lesson() || play.mode === 'pull') return; const dir = dirOf('home'), up = Math.cos(yaw) * dir * D, x = Math.sin(yaw) * dir; habit.n++;
  habit.deep += ((up > 17 ? 1 : 0) - habit.deep) * .16; if (Math.abs(x) > .25) habit.side += (Math.sign(x) - habit.side) * .16;
  for (const [k, v] of habit.to) habit.to.set(k, v * .88); if (to) habit.to.set(to, (habit.to.get(to) || 0) + 1);
}
function useHabits() {                                      // when you get the disc: pick the side to take away, and let you know they have noticed
  const w = smart(foes[0]), p = play.holder; if (!w || habit.n < 6 || duo.vs) return; const dir = dirOf('home'); let say = '';
  if (Math.abs(habit.side) > .42 && Math.abs(p.pos.x) < halfW * .62) { play.force = -Math.sign(habit.side) * dir; say = 'They are taking away your favorite side'; }
  if (habit.deep > .5) say = 'They are backing off to stop your deep throws'; else if (habit.deep < .07 && habit.n > 12) say = 'They are sitting on your short passes. Go deep!';
  if (say && say !== habit.told) { habit.told = say; toast(say); } if (say && Math.random() < .5) shout(nearest(foes, tv.set(0, 0, dir * goalZ)), habit.deep > .5 ? 'No deep!' : habit.deep < .07 ? 'Get tight!' : play.force * dir > 0 ? 'Force right!' : 'Force left!', 14);
}
/* What kind of club is this? Its style decides the defense it plays, the shape it likes, where its cutters run and which throws it prefers. In a career yours comes from the game plan */
const styleOf = side => match ? (side === 'home' ? match.plan || match.us.style : match.foe.style) || null : null;
const yen = side => { const s = styleOf(side); return s && !lesson() ? lim((+s.deep || 0) - .5, -.4, .45) : 0; };      // how much they love the long ball: below 0 they would rather play it short
const taste = (side, up) => { const y = yen(side); return y ? 1 + y * 1.5 * lim((up - 11) / 9, -1, 1) : 1; };
const sit = p => p.side === 'away' && habit.n > 5 ? lim((habit.deep - .3) * 2.2, -.6, 1) * smart(p) : 0;      // how much deeper than usual they play you
/* Where to stand when guarding someone at sx, sz. Coaches teach it like this: guard a handler from the downfield side so they cannot go up the line, stay under
   the front of the stack and a step toward the open side, and stay behind whoever is last. Close in once they run. sk: how much of that this defender knows */
function guardSpot(sx, sz, vx, vz, hx, hz, dir, force, sk, last, late, out, back = 0) {
  const l = Math.max(.1, Math.hypot(hx - sx, hz - sz)), up = dir * (sz - hz), toEnd = backZ - dir * sz, w = lesson() ? 0 : lim((sk - .3) / .3, 0, 1), go = dir * vz, idle = lim(1 - Math.hypot(vx, vz) / 3.5, 0, 1);
  let front = late ? 1.05 : .7, deep = late ? -.1 : toEnd < 8 ? .4 : lim(.7 + up * .05, .6, 1.9), side = .45;
  if (w && !late) {
    let f = .8, d = .3, s = .5;
    if (up < 4 && l < 13) { f = .85; d = 1.1; s = .55; }
    else if (toEnd < 8) { f = .95; d = .15; s = .5; }
    else if (last) { f = .35; d = lim(1.5 + up * .03, 1.5, 2.4); s = .35; }
    else { f = .95 + 1.35 * idle; d = .25; s = .6 + .7 * idle; }
    if (up >= 4 && toEnd >= 8) { if (go > 2) { d += Math.min(1.3, .2 * (go - 2)); f -= .25; } else if (go < -2) f += .3; d += 1.3 * Math.max(0, back) * (last ? 1.4 : 1); f += (last ? .3 : .5) * Math.max(0, -back) - .35 * Math.max(0, back); }
    front += (f - front) * w; deep += (d - deep) * w; side += (s - side) * w;
  }
  out.x = lim(sx + (hx - sx) / l * front + force * side, -halfW, halfW); out.z = lim(sz + (hz - sz) / l * front + dir * deep, .5 - backZ, backZ - .5); return out;
}
const CUTS = { most: 2, zone: 2, gap: .25, span: 1.3, again: .2, bad: .56, sit: 1.6 };      // cutters at a time (and against a zone), seconds between them, how long a look should last, how good a second cut has to be, how covered is too covered, and how long to wait in a hole in the zone
const PLAN = .1, off = { key: null, kind: '', at: new THREE.Vector3(), wait: 0, retry: 0, setUp: 0, since: 0, clock: 0, prime: 0, force: 1, markX: 0, markZ: 0 };
function nextThrow() {                                      // sets off.at, and says in how many seconds that throw can leave
  const h = play.holder, f = play.mode === 'flight' ? play.flight : null, dir = dirOf(atk);
  if (h) { off.at.copy(h.pos).addScaledVector(h.vel, .1); return 0; }
  if (f) { off.at.copy(f.meet); return Math.max(0, f.time - f.t); }
  off.at.copy(play.pos); if (play.brick) { if (play.lineSpot) off.at.set(Math.sign(play.lineSpot.x) * (halfW - .3), 0, play.lineSpot.z); else off.at.set(0, 0, -dir * (goalZ - FIELD.brick)); }
  off.at.set(lim(off.at.x, -halfW, halfW), 0, dir * lim(dir * off.at.z, -goalZ, goalZ)); return Math.max(0, play.mode === 'ground' ? play.wait : 0) + flatDist(nearest(US, off.at).pos, off.at) / 6.5 + .4;
}
function assign(list, spots) {                              // who goes where, with the least running in total
  const far = list.map(m => spots.map(s => Math.hypot(s.x - m.pos.x, s.z - m.pos.z) ** 1.3)), used = [], best = { sum: Infinity, of: [] };
  const place = (i, sum, of) => { if (sum >= best.sum) return; if (i === list.length) { best.sum = sum; best.of = [...of]; return; } for (let k = 0; k < spots.length; k++) if (!used[k]) { used[k] = true; of[i] = k; place(i + 1, sum + far[i][k], of); used[k] = false; } };
  place(0, 0, []); return best;
}
function takeShape() {                                      // everyone without the disc gets a spot. Small moves of the disc do not shift the whole US
  const kind = shapeNow(), who = play.holder || (play.mode === 'flight' ? play.flight.target : atk === 'away' || solo() ? nearest(US, off.at) : player), list = US.filter(m => m !== who).slice(0, teamSize - 1); if (who) who.home = null;
  if (kind === 'free') { for (const m of list) m.home = null; return; }
  let best = null, spots = null; for (let turn = 0; turn < 3; turn++) { const s = formation(kind, list.length, off.at, dirOf(atk), turn); if (!s) continue; const b = assign(list, s); if (!best || b.sum + 14 < best.sum) { best = b; spots = s; } if (kind !== 'hex') break; }
  list.forEach((m, i) => { const s = spots[best.of[i]], w = m.home; m.home = w && w.kind === kind && w.back === s.back && Math.hypot(w.x - s.x, w.z - s.z) < 2.5 ? w : { x: s.x, z: s.z, back: s.back, kind }; });
}
/* Fast forward. Two runners as plain numbers: A the cutter, B the defender. Each tick is close to what movePlayer does */
const A = { x: 0, z: 0, vx: 0, vz: 0 }, B = { x: 0, z: 0, vx: 0, vz: 0 }, spy = { x: 0, z: 0, D: 0 };
function stride(o, tx, tz, top, slow) {
  const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), v = Math.hypot(o.vx, o.vz);
  if (d < .05) { const k = v ? Math.max(0, v - 36 * PLAN) / v : 0; o.vx *= k; o.vz *= k; }
  else {
    const nx = dx / d, nz = dz / d, goal = top * Math.min(1, d / slow); let along = o.vx * nx + o.vz * nz, slide = o.vx * nz - o.vz * nx;
    const lose = Math.min(Math.abs(slide), 58 * (1 - .42 * Math.min(1, v / 8.4)) * PLAN); slide -= Math.sign(slide) * lose; if (along >= 0 && along < goal) along = Math.min(goal, along + lose * ACCEL.carry);
    const rate = (along < 0 || along > goal ? ACCEL.brake : ACCEL.jog + (ACCEL.top - ACCEL.jog) * Math.min(1, along / 8.4)) * PLAN; along += lim(goal - along, -rate, rate); o.vx = nx * along + nz * slide; o.vz = nz * along - nx * slide;
  }
  o.x += o.vx * PLAN; o.z += o.vz * PLAN;
}
function willBe(m, t, out) {                                // a teammate, t seconds from now: along their cut, or on the way to their spot
  const c = m.cut; if (c && c.path) { pathAt(c, c.t, pa); pathAt(c, Math.min(c.t + t, c.path.length / 2 * PLAN), pb); out.x = m.pos.x + pb.x - pa.x; out.z = m.pos.z + pb.z - pa.z; return out; }
  const g = m.home, dx = g ? g.x - m.pos.x : m.vel.x, dz = g ? g.z - m.pos.z : m.vel.z, d = Math.hypot(dx, dz), k = d > .5 ? Math.min(1, t * 4.6 / d) : 0; out.x = m.pos.x + dx * k; out.z = m.pos.z + dz * k; return out;
}
const pc = { x: 0, z: 0 };
function zoneSpot(r, at, dir, x, z, held, out) {            // where a zone defender wants to stand with the disc at `at`, going by a player at x, z. held: they are the one this defender is watching
  const [name, dx = 0, up = 0, mid = 0] = r.job, cx = at.x + dx * slack('wide') - at.x * mid, cz = dir * Math.min(backZ - 3, dir * at.z + up * slack('up')); out.x = cx; out.z = cz;
  if (name === 'deep') { out.x += (x - cx) * deepPull(dir * (z - at.z)); out.z = dir * Math.min(backZ - 1.5, Math.max(dir * cz - 4, dir * z + 2.2)); }
  else if (held) { const l = Math.max(.1, Math.hypot(at.x - x, at.z - z)), k = zoneHold(); out.x += (x + (at.x - x) / l * 1.1 - cx) * k; out.z += (z + (at.z - z) / l * 1.1 + dir * .5 - cz) * k; }
  return out;
}
function expectZone(at) {                                   // the same against a zone: everyone goes to their patch and leans toward whoever is most dangerous in it
  const dir = dirOf(atk), who = play.mode === 'flight' ? play.flight.target : play.holder, up = US.filter(m => m !== who), took = new Uint8Array(64);
  for (const m of up) { const ux = m.ux ||= new Float32Array(68), uz = m.uz ||= new Float32Array(68); for (let k = 0; k < 68; k++) { willBe(m, k * PLAN, pb2); ux[k] = pb2.x; uz[k] = pb2.z; } }
  for (const r of [...THEM].sort((a, b) => !!b.watch - !!a.watch)) {
    const fx = r.fx ||= new Float32Array(64), fz = r.fz ||= new Float32Array(64), near = r.near ||= new Float32Array(64), next = r.next ||= new Float32Array(64), whose = r.whose ||= new Int8Array(64), name = r.job ? r.job[0] : '';      // near and next: how close the two most dangerous players are to the middle of this patch
    r.marks = name === 'mark'; let x = r.pos.x, z = r.pos.z, vx = r.vel.x, vz = r.vel.z;
    for (let k = 0; k < 64; k++) {
      fx[k] = x; fz[k] = z; near[k] = next[k] = name === 'deep' ? -99 : 8.5; whose[k] = -1; let gx = x, gz = z;
      if (r.marks) { gx = at.x + off.markX * 2.1; gz = at.z + off.markZ * 2.1; }
      else if (name) {
        zoneSpot(r, at, dir, 0, -dir * 99, false, pc); gx = pc.x; gz = pc.z; const cx = gx, cz = gz;
        if (name === 'deep') up.forEach((m, i) => { const u = dir * m.uz[k]; if (u > near[k]) { next[k] = near[k]; near[k] = u; whose[k] = i; } else if (u > next[k]) next[k] = u; });
        else if (name !== 'cup') { up.forEach((m, i) => { if (took[k] >> i & 1) return; const d = Math.hypot(m.ux[k + 3] - cx, m.uz[k + 3] - cz) - (m === r.watch ? 1.5 : 0); if (d < near[k]) { next[k] = near[k]; near[k] = d; whose[k] = i; } else if (d < next[k]) next[k] = d; }); if (whose[k] >= 0) took[k] |= 1 << whose[k]; }
        if (whose[k] >= 0) { const m = up[whose[k]]; zoneSpot(r, at, dir, m.ux[k], m.uz[k], true, pc); gx = pc.x; gz = pc.z; }
      }
      const dx = gx - x, dz = gz - z, d = Math.hypot(dx, dz) || 1, v = Math.min(d / 1.1, 1) * (d > 1.8 ? tune.sprint : tune.jog) * .9, g = PLAN * 7; vx += (dx / d * v - vx) * g; vz += (dz / d * v - vz) * g; x += vx * PLAN; z += vz * PLAN;
    }
  }
  off.up = up;
}
const pb2 = { x: 0, z: 0 };
function expect(at, wait) {                                 // where every defender will be over the next few seconds, going by where the player they guard is headed. The one on the thrower stands on the force side, arms out
  const dir = dirOf(atk); off.force = play.mode === 'held' ? play.force : at.x > 0 ? 1 : -1; const a = (dir < 0 ? Math.PI : 0) - off.force * dir * .55, who = play.mode === 'flight' ? play.flight.target : play.holder; off.markX = Math.sin(a); off.markZ = Math.cos(a); if (zoneOn()) { expectZone(at); return; }
  const you = THEM.includes(player) ? player : duo.vs && THEM.includes(duo.p) ? duo.p : null; if (you && at === off.at && play.mode === 'held' && flatDist(you.pos, at) < 3.4) { const l = flatDist(you.pos, at) || 1; off.markX = (you.pos.x - at.x) / l; off.markZ = (you.pos.z - at.z) / l; }      // you are the marker: they throw round where you really stand
  for (const r of THEM) {
    const m = r.man, c = m && m.cut, fx = r.fx ||= new Float32Array(64), fz = r.fz ||= new Float32Array(64), sx = r.pos.x, sz = r.pos.z; r.marks = m === who;
    for (let k = 0; k < 64; k++) {
      const t = k * PLAN; let x = sx + r.vel.x * Math.min(t, .3), z = sz + r.vel.z * Math.min(t, .3);
      if (r.marks) { const g = lim((t - wait + .3) / .8, 0, 1); x += (at.x + off.markX * 2.1 - x) * g; z += (at.z + off.markZ * 2.1 - z) * g; }
      else if (c && c.path) { pathAt(c, c.t, pa); pathAt(c, Math.min(c.t + Math.max(0, t - .2), c.path.length / 2 * PLAN), pb); x = sx + pb.x - pa.x; z = sz + pb.z - pa.z; }
      else if (m && m.home) { const dx = m.home.x - m.pos.x, dz = m.home.z - m.pos.z, d = Math.hypot(dx, dz), g = d > .5 ? Math.min(1, Math.max(0, t - .3) * 4.6 / d) : 0; x += dx * g; z += dz * g; }
      fx[k] = x; fz[k] = z;
    }
  }
}
function openAt(at, man, k) {                               // how open A is against B and the rest, k ticks from now: the same sums as catchChance(), for a moment that has not happened yet
  let x = A.x, z = A.z, D = 0, air = 0;
  for (let i = 0; i < 3; i++) { D = Math.max(THROW.min, Math.hypot(x - at.x, z - at.z)); air = airTime(D); x = lim(A.x + A.vx * (air + WHIP), .6 - halfW, halfW - .6); z = lim(A.z + A.vz * (air + WHIP), .6 - backZ, backZ - .6); }
  spy.x = x; spy.z = z; spy.D = D; if (D < 4 || D > 37) return 0;
  const reach = 1.2 + wary() + 8 * Math.max(.1, air - .3), dx = x - at.x, dz = z - at.z, l2 = dx * dx + dz * dz || 1; let ok = .97 - Math.max(0, D - 12) * .007, lane = 9;
  const k2 = Math.min(63, k + 2), l1 = Math.sqrt(l2);
  for (const r of THEM) {
    const mine = r === man; if (r.marks && !mine) { if ((off.markX * dx + off.markZ * dz) / l1 > .955) ok *= .88 - .33 * skill(); continue; }      // through the marker's arms
    ok *= 1 - .42 / (1 + Math.exp((Math.hypot((mine ? B.x + B.vx * .2 : r.fx[k2]) - x, (mine ? B.z + B.vz * .2 : r.fz[k2]) - z) - reach) * 1.4));
    const qx = mine ? B.x : r.fx[k], qz = mine ? B.z : r.fz[k]; if (Math.hypot(qx - at.x, qz - at.z) > 3.6) { const u = lim(((qx - at.x) * dx + (qz - at.z) * dz) / l2, 0, 1); if (u > .12) lane = Math.min(lane, Math.hypot(qx - at.x - dx * u, qz - at.z - dz * u)); }
  }
  if (lane < 1.4) ok *= .75; if (halfW - Math.abs(x) < 1.6 || backZ - Math.abs(z) < 1.6) ok *= .82; return ok;
}
const pathAt = (c, t, out) => { const P = c.path, n = P.length / 2 - 1, i = Math.max(0, t / PLAN), k = Math.min(n - 1, Math.floor(i)), f = i - k; out.x = P[k * 2] + (P[k * 2 + 2] - P[k * 2]) * f; out.z = P[k * 2 + 1] + (P[k * 2 + 3] - P[k * 2 + 1]) * f; return out; };      // past the end: straight on
const pa = { x: 0, z: 0 }, pb = { x: 0, z: 0 };
function foresee(m, q, at, dir, legs, from, to, duty, path, zoned) {      // run it. The score is how good the looks are between `from` and `to` seconds from now, the early ones counting most
  const ds = defSkill(q), lag = 1 - Math.exp(-PLAN / (.5 - .38 * ds)), k = my(m, 'speed', .1) * pace(m), qk = my(q, 'speed', .1) * pace(q) * (.86 + .14 * ds), late = Math.max(0, m.follow - .25) * .5; let leg = 0, score = 0, sx = q.seen.x, sz = q.seen.z; const self = zoned ? off.up.indexOf(m) : -1; let rear = -99; for (const o of US) if (o !== m && o !== play.holder) rear = Math.max(rear, dir * o.pos.z);
  A.x = m.pos.x; A.z = m.pos.z; A.vx = m.vel.x; A.vz = m.vel.z; B.x = q.pos.x; B.z = q.pos.z; B.vx = q.vel.x; B.vz = q.vel.z; if (path) path.push(A.x, A.z);
  for (let t = PLAN; t <= to + .001; t += PLAN) {
    let L = legs[leg]; const last = leg === legs.length - 1;
    if (L.hold !== undefined) { if (t > L.hold) L = legs[++leg]; } else if (!last && Math.hypot(L.x - A.x, L.z - A.z) < 1) L = legs[++leg];
    if (t <= late || L.hold !== undefined) stride(A, A.x, A.z, 0, 1); else { if (path && !zoned && leg === legs.length - 1 && Math.hypot(L.x - A.x, L.z - A.z) < 1) break; stride(A, L.x, L.z, (L.easy ? tune.jog : tune.sprint) * k, zoned && last ? 2.2 : .3); }
    if (path) { path.push(A.x, A.z); continue; }
    if (zoned) {                                            // the zone defender whose patch it is. If someone else is closer to the middle of it, they have to choose
      const i = Math.min(63, Math.round(t / PLAN)), was = q.whose[i] === self, rival = was ? q.next[i] : q.near[i]; zoneSpot(q, at, dir, 0, -dir * 99, false, pc);
      const held = q.job[0] === 'deep' ? dir * A.z > rival : Math.hypot(A.x + A.vx * .3 - pc.x, A.z + A.vz * .3 - pc.z) < rival + (was ? 1.5 : 0);
      if (held) zoneSpot(q, at, dir, A.x, A.z, true, pc); else if (!was) { pc.x = q.fx[i]; pc.z = q.fz[i]; }
      stride(B, pc.x, pc.z, (Math.hypot(pc.x - B.x, pc.z - B.z) > 1.8 ? tune.sprint : tune.jog) * qk, 1.1);
    } else {
    sx += (A.x + A.vx * .12 - sx) * lag; sz += (A.z + A.vz * .12 - sz) * lag;
    guardSpot(sx, sz, A.vx, A.vz, at.x, at.z, dir, off.force, ds, dir * sz > rear, false, pc, sit(q)); const gx = pc.x, gz = pc.z;
    stride(B, gx, gz, (Math.hypot(gx - B.x, gz - B.z) > 1.3 ? tune.sprint : tune.jog) * qk, 1.1);
    }
    if (t < from) continue; const ok = openAt(at, q, Math.round(t / PLAN)); if (ok < .6) continue;
    const up = dir * (spy.z - at.z); let v = (ok - .6) * 2.7 * (duty === 'reset' ? 1 - Math.abs(up) * .03 : (dir * spy.z > goalZ + .5 ? 1.5 : .22 + .036 * lim(up, -5, 26)) * taste(atk, up));
    for (const h of play.hot) if (h !== m && h.cut && h.cut.path) { pathAt(h.cut, h.cut.t + t, pa); const d = Math.hypot(pa.x - A.x, pa.z - A.z); if (d < 7) v *= .3 + .1 * d; }      // two cutters in one place are one defender's work
    score += v * PLAN / (1 + .8 * (t - from));
  }
  return score;
}
function routes(m, at, dir, kind, duty) {                   // places worth running to in this shape: across the pitch, and metres upfield of the disc
  const W = halfW - 1.3, room = backZ - 1.5 - dir * at.z, goal = goalZ - dir * at.z, R = (a, b) => a + Math.random() * (b - a), S = () => Math.random() < .5 ? -1 : 1, own = m.home ? m.home.x : m.pos.x, list = [], put = (x, u) => list.push([lim(x, -W, W), Math.min(u, room)]);
  if (duty === 'reset') { for (const s of [-1, 1]) { put(at.x + s * R(6, 9), R(-3, 1)); put(at.x + s * R(8, 12), R(-5, 0)); put(at.x + s * R(4, 9), R(5, 10)); } put(at.x + R(-3, 3), R(-9, -6)); return list; }
  if (kind === 'vertical') for (const s of [-1, 1]) { put(s * R(.45, .92) * W, R(2, 8)); put(s * R(.4, .85) * W, R(6, 12)); put(s * R(.1, .8) * W, R(20, 34)); put(s * R(.3, .9) * W, R(15, 26)); }
  else if (kind === 'horizontal') { for (let i = 0; i < 3; i++) { put(own + R(-4.5, 4.5), R(1, 8)); put(own + R(-6, 6), R(20, 35)); } put(own + S() * R(6, 9), R(4, 12)); put(own * .5, R(16, 26)); }
  else if (kind === 'split') { for (let i = 0; i < 4; i++) put(R(-.4, .4) * W, R(3, 13)); for (let i = 0; i < 2; i++) { put(R(-.5, .5) * W, R(18, 33)); put(Math.sign(own || 1) * R(.5, .95) * W, R(20, 34)); } }
  else if (kind === 'hex') { for (let i = 0; i < 6; i++) { const a = R(-1.8, 1.8), l = R(6.5, 12.5); put(at.x + Math.sin(a) * l, Math.cos(a) * l); } for (let i = 0; i < 3; i++) put(R(-.85, .85) * W, R(16, 28)); }
  else for (const s of [-1, 1]) { put(s * R(.2, .95) * W, R(2, 9)); put(s * R(.1, .9) * W, R(8, 16)); put(s * R(.1, .85) * W, R(18, 34)); put(m.pos.x + s * R(5, 10), dir * (m.pos.z - at.z) + R(-3, 8)); }
  if (goal < 17 && goal > -goalZ * 2) for (let i = 0; i < 5; i++) put((i % 2 ? 1 : -1) * R(.15, .97) * W, goal + R(1.2, FIELD.endZone - 2));      // close to the end zone: every corner of it
  return list;
}
function thinkZone(m, from) {                               // against a zone: look for the holes between the patches, get there, and wait in it
  const at = off.at, dir = dirOf(atk), R = (a, b) => a + Math.random() * (b - a), W = halfW - 1.7, room = backZ - 1.7 - dir * at.z, goal = goalZ - dir * at.z, own = m.home ? m.home.x : m.pos.x, best = { v: 0, legs: null, m, duty: 'cut', zoned: true }, keep = THEM.filter(q => q.job && q.job[0] !== 'mark' && q.job[0] !== 'cup');
  for (let i = 0; i < 22; i++) {
    const x = i < 8 ? lim(own + R(-9, 9), -W, W) : R(-W, W), u = Math.min(room, goal < 24 && i % 4 === 0 ? goal + R(1.2, FIELD.endZone - 2) : i % 3 ? R(4, 17) : R(14, 30)), z = at.z + dir * u, d = Math.hypot(x - m.pos.x, z - m.pos.z); if (d < 2 || d > 26 || Math.hypot(x - at.x, z - at.z) < 5) continue;
    let q = keep[0], near = 99; for (const r of keep) { zoneSpot(r, at, dir, x, z, false, pc); const l = Math.hypot(pc.x - x, pc.z - z) - (r.job[0] === 'deep' ? 2 : 0); if (l < near) { near = l; q = r; } } if (!q) break;
    const end = { x, z }, tries = [[end]]; if (from > .5) tries.push([{ hold: from * R(.3, .8) }, end]);
    for (const legs of tries) { const v = foresee(m, q, at, dir, legs, from, from + CUTS.span, 'cut', null, true) * hunch(m); if (v > best.v) { best.v = v; best.legs = legs; } }
  }
  return best;
}
function think(m, from, duty) {                             // the best cut this player can see, or nothing
  if (duty !== 'reset' && zoneOn()) return thinkZone(m, from);
  const at = off.at, dir = dirOf(atk), q = THEM.find(q => q.man === m) || nearest(THEM, m.pos), R = (a, b) => a + Math.random() * (b - a), tight = flatDist(q.pos, m.pos) < 5, best = { v: 0, legs: null, m, duty };
  for (const [x, u] of routes(m, at, dir, play.sets[atk], duty)) {
    const z = at.z + dir * u, dx = x - m.pos.x, dz = z - m.pos.z, d = Math.hypot(dx, dz); if (d < 4 || d > 36 || Math.hypot(x - at.x, z - at.z) < 4.5) continue; const end = { x, z };
    const tries = [[end]], sell = (len, a, easy) => { const c = Math.cos(a), s = Math.sin(a); tries.push([{ x: lim(m.pos.x - (dx * c - dz * s) / d * len, 1 - halfW, halfW - 1), z: lim(m.pos.z - (dz * c + dx * s) / d * len, 1 - backZ, backZ - 1), easy }, end]); };
    if (tight) { sell(R(2.4, 4), R(-.6, .6)); if (from > .6 || Math.random() < .4) sell(R(4, 6.5), R(-.5, .5)); sell(R(2.2, 3.6), (Math.random() < .5 ? -1 : 1) * R(1, 1.7)); }      // sell it the other way first, or to the side
    if (from > .45) { tries.push([{ hold: from * R(.25, .6) }, end]); if (from > 1) tries.push([{ hold: from * R(.6, .95) }, end]); }      // or wait for the right moment
    for (const legs of tries) { const v = foresee(m, q, at, dir, legs, from, from + CUTS.span, duty) * hunch(m); if (v > best.v) { best.v = v; best.legs = legs; } }
  }
  return best;
}
function setOff(m, idea, from, tries = 0) {
  const end = idea.legs[idea.legs.length - 1], path = []; foresee(m, THEM[0], off.at, dirOf(atk), idea.legs, 0, 6, idea.duty, path, idea.zoned); if (path.length < 4) return;
  m.cut = { legs: idea.legs, leg: 0, t: 0, path, x: end.x, z: end.z, rest: 0, duty: idea.duty, bad: 0, tries, zoned: idea.zoned, prime: off.clock + from, sprint: true }; m.idle = 0; if (!play.hot.includes(m)) play.hot.push(m); off.prime = off.clock + from; if (dirOf(atk) * (end.z - off.at.z) > 17 && Math.random() < .3) shout(m, 'Going deep!', 9); else if (idea.duty === 'reset' && Math.random() < .5) shout(m, 'Reset!', 9);
}
const homeward = (q, dt) => q.back9 > 0 && ((q.back9 -= dt), !(q.home && Math.hypot(q.home.x - q.pos.x, q.home.z - q.pos.z) < 3.5) || (q.back9 = 0));      // on the way back from a deep run nobody threw to
function runOffense(dt) {
  atk = play.side; US = atk === 'home' ? team : foes; THEM = atk === 'home' ? foes : team;
  const wait = off.wait = nextThrow(), key = play.holder || play.flight || play.mode; off.clock += dt; off.since += dt;
  if (off.key !== key || off.of !== atk || (off.kind !== play.sets[atk])) { off.key = key; off.of = atk; off.kind = play.sets[atk]; off.since = 0; off.retry = 0; takeShape(); }
  const thrown = play.mode === 'flight' ? play.flight.target : null, aimed = aimedAt(), idle = US.filter(q => q !== play.holder && !led9(q) && q !== thrown && !committed(q) && q.follow <= .3 && !homeward(q, dt));
  play.hot = play.hot.filter(q => q.cut && q !== play.holder && !led9(q) && q !== thrown); const ready = idle.filter(q => !play.hot.includes(q) && q !== aimed), big = teamSize > 3;
  if (off.setUp > 0 && ((off.setUp -= dt) < .9 && idle.every(q => !q.home || Math.hypot(q.home.x - q.pos.x, q.home.z - q.pos.z) < 3))) off.setUp = 0;      // a new play was called: let the shape form first
  if (lesson() && lessonNow().crowd) { pickCutters('home'); return; }
  if (off.setUp > 0 || wait > 1.9 || play.mode === 'ground' || (off.retry -= dt) > 0) return;
  expect(off.at, wait); const late = play.mode === 'held' && timeLeft() < 4.5, back = play.hot.some(q => q.cut.duty === 'reset');
  if (ready.length && !back && (late || (big && play.mode === 'held' && off.since > 1.3 && ready.some(q => q.home && q.home.back)))) {      // somebody to fall back on: a handler breaks for an easy pass
    const ideas = ready.filter(q => late || (q.home && q.home.back)).sort((a, b) => flatDist(a.pos, off.at) - flatDist(b.pos, off.at)).slice(0, 2).map(q => think(q, .15, 'reset')).sort((a, b) => b.v - a.v); if (ideas[0] && ideas[0].legs) { setOff(ideas[0].m, ideas[0], .15); return; }
  }
  if (late && !back && !ready.length) { const q = play.hot.filter(q => q !== aimed && !committed(q) && !(q.cut.duty === 'deep' && q.cut.t < 3.5)).sort((a, b) => flatDist(a.pos, off.at) - flatDist(b.pos, off.at))[0], i = q && think(q, .15, 'reset'); if (i && i.legs) setOff(q, i, .15); return; }
  const deep = play.hot.filter(q => q.cut.duty !== 'reset' && q.cut.duty !== 'deep'), most = zoneOn() ? CUTS.zone : CUTS.most; if (deep.length >= most || !ready.length) return;
  const from = Math.max(.15, wait + .1, off.prime + CUTS.gap + (atk === 'away' ? .8 * (1 - skill()) : 0) - off.clock); if (from > wait + 1) return;
  let best = null; for (const q of ready) { if (q.home && q.home.back && ready.length + play.hot.length > 2 && !ready.some(p => p !== q && p.home && p.home.back)) continue; const i = think(q, from, 'cut'); if (!i.legs) continue; i.v *= (q.home && q.home.back ? .7 : 1) * (1 + Math.min(.3, q.idle * .04)); if (!best || i.v > best.v) best = i; }
  if (best && best.v > .1) setOff(best.m, best, from); off.retry = best && best.v > .1 ? .05 : .22;
}
/* L3: one more teammate takes off for the end zone with every press. They run it out whatever the defense does. No pass by the end of it: back into the shape */
let sendDeep = () => {
  const up = play.side === player.side && (play.mode === 'held' && play.holder === player || play.mode === 'flight' && !play.flight.pull && play.flight.target === player); if (!up) return false;
  const side = sideOf(player), dir = dirOf(player.side), at = play.mode === 'flight' ? play.flight.meet : player.pos, gone = side.filter(q => q.cut && q.cut.duty === 'deep'), free = side.filter(q => q !== player && !led9(q) && !committed(q) && !gone.includes(q) && q !== aimedAt());
  if (!free.length) { call(gone.length ? 'Everybody is deep already' : 'Nobody is free to run'); return false; } if (off.of !== play.side) return false;
  const lanes = [-.62, .62, 0].map(k => k * halfW), room = x => Math.min(9, ...gone.map(q => Math.abs(q.cut.x - x))), rate = q => { const d = nearest(rivals(q), q.pos), x = lanes.map(x => ({ x, v: Math.abs(x - q.pos.x) * .45 - room(x) * 1.1 })).sort((a, b) => a.v - b.v)[0]; return { q, x: x.x, v: x.v - lim(dir * (q.pos.z - at.z), -8, 16) * .3 - my(q, 'speed', .1) * 12 - Math.min(3, flatDist(d.pos, q.pos)) * .8 - q.stam * 3 }; };
  const { q, x } = free.map(rate).sort((a, b) => a.v - b.v)[0], z = dir * Math.min(backZ - 3, Math.max(Math.min(dir * at.z + 40, goalZ + FIELD.endZone * .6), dir * q.pos.z + 12)); q.home = null; q.back9 = 0;
  setOff(q, { legs: [{ x: lim(x + (q.pos.x - x) * .35, 1.5 - halfW, halfW - 1.5), z }], duty: 'deep' }, .15); if (!q.cut) return false; shout(q, 'Going deep!', 0); sound.move(); if (drill) note('deep'); return true;
};
/* Nobody can throw it farther than their arm. A deep runner who gets near the end of that range turns across the field and keeps running along the edge of it, toward the open side */
function bendWay(m, c, x, z, q) {                           // which way a deep runner at x, z goes next. False: straight on
  const h = play.holder, L = c.legs[c.leg]; if (!h || !L) return false; const X = x - h.pos.x, Z = z - h.pos.z, g = Math.hypot(X, Z) || 1, rx = X / g, rz = Z / g, d = Math.hypot(L.x - x, L.z - z) || 1, ux = (L.x - x) / d, uz = (L.z - z) / d;
  const v = lim(((h === player && play.charging ? farthest() : THROWS.B.max + arm(h)) - 3 - g) / 7, -.6, 1); if (!c.turned && v >= ux * rx + uz * rz) { q.set(ux, 0, uz); return false; }
  if (!c.bend9) { const f = nearest(THEM, m.pos), room = s => (s > 0 ? halfW - x : halfW + x) + (Math.sign(m.pos.x - f.pos.x) === s ? 5 : 0); c.bend9 = room(1) > room(-1) ? 1 : -1; }
  const w = Math.sqrt(1 - v * v) * c.bend9 * (Math.sign(rz) || 1); q.set(rx * v + rz * w, 0, rz * v - rx * w); return c.turned = true;      // once they have turned they stay with it
}
const bent9 = new THREE.Vector3(), deepPace = m => my(m, 'speed', .1) * tune.sprint * pace(m);
function bendIn(m, c, dt) {
  if (!bendWay(m, c, m.pos.x, m.pos.z, bent9)) return false; c.t = Math.max(c.t, 4);
  if (c.bend9 * m.pos.x > halfW - 2.5) { if (aimedAt() !== m) { m.cut = null; m.back9 = 7; holdSpot(m, dt); return true; } c.bend9 = -c.bend9; }
  movePlayer(m, go.copy(bent9), true, dt); return true;
}
function deepAhead(m, t, out) {                             // the same run, looked at in advance, so a throw leads them round the bend
  const c = m.cut, v = deepPace(m), keep = c.bend9, was = c.turned; let x = m.pos.x, z = m.pos.z, vx = m.vel.x, vz = m.vel.z; for (let left = t; left > .001; left -= .15) { const h = Math.min(.15, left); bendWay(m, c, x, z, bent9); const k = Math.min(1, h * 5); vx += (bent9.x * v - vx) * k; vz += (bent9.z * v - vz) * k; x += vx * h; z += vz * h; if (c.bend9 * x > halfW - 2.5) c.bend9 = -c.bend9; }
  c.bend9 = keep || c.bend9; c.turned = was; out.x = x; out.z = z; return out;
}
function runCut(m, dt) {
  const c = m.cut; let L = c.legs[c.leg]; c.t += dt; const aimed = aimedAt() === m;
  if (L.hold !== undefined) { if (c.t < L.hold || aimed) { holdSpot(m, dt, true); return; } L = c.legs[++c.leg]; }
  let dx = L.x - m.pos.x, dz = L.z - m.pos.z, d = Math.hypot(dx, dz) || .01;
  if (c.leg < c.legs.length - 1 && d < 1) {                 // plant, and away
    L = c.legs[++c.leg]; dx = L.x - m.pos.x; dz = L.z - m.pos.z; d = Math.hypot(dx, dz) || .01;
    if (flatDist(nearest(THEM, m.pos).pos, m.pos) < 2.8 && m.stam > .3 && Math.random() < .55) { juke(m, tv.set(dx / d, 0, dz / d)); if (m.act && m.act.type === 'juke') { glide(m, dt); return; } }
  }
  if (c.zoned && c.leg === c.legs.length - 1 && d < 1.2) {  // in the hole: stop and show for it, for as long as it stays one
    if (!c.sit) { c.sit = .01; c.path = null; } c.sit += dt; const h = play.mode === 'held' ? play.holder : null; if ((c.look = (c.look || .12) - dt) <= 0) { c.look = .12; if (h && Math.max(catchChance(h, m, 'X', 0), catchChance(h, m, 'B', 0)) < .7) c.bad += .12; else c.bad = 0; }
    if (aimed || (c.bad < .24 && c.sit < CUTS.sit + off.wait)) { movePlayer(m, go.set(dx, 0, dz).multiplyScalar(d < .35 ? 0 : .35 / d), false, dt, Math.atan2(off.at.x - m.pos.x, off.at.z - m.pos.z)); return; }
    let i = null; if (c.tries < 3 && m.stam > .3 && off.wait < 1) { expect(off.at, off.wait); i = think(m, .15, 'cut'); } if (i && i.legs && i.v > CUTS.again * .7) { setOff(m, i, .15, c.tries + 1); return; } m.cut = null; holdSpot(m, dt); return;
  }
  if (c.leg === c.legs.length - 1) {
    if (c.duty === 'deep' && !aimed && (d < 1.2 || c.t > 9)) { m.cut = null; m.back9 = 7; holdSpot(m, dt); return; }
    if (d < 1) { if (!aimed) { let i = null; if (c.duty !== 'reset' && c.tries < 2 && m.stam > .35 && off.wait < 1) { expect(off.at, off.wait); i = think(m, .15, 'cut'); } if (i && i.legs && i.v > CUTS.again) { setOff(m, i, .15, c.tries + 1); return; } m.cut = null; holdSpot(m, dt); return; } const v = m.vel.length() || 1, x = lim(m.pos.x + m.vel.x / v * 6, 1.2 - halfW, halfW - 1.2), z = lim(m.pos.z + m.vel.z / v * 6, 1.2 - backZ, backZ - 1.2); L.x = c.x = x; L.z = c.z = z; if (Math.hypot(x - m.pos.x, z - m.pos.z) < 1.5) { m.cut = null; holdSpot(m, dt, true); return; } }      // you are throwing to them: keep running
    if (c.duty !== 'deep' && (c.look = (c.look || .12) - dt) <= 0) {             // shut down? Plant and go another way, or clear out and let someone else try
      c.look = .12; const h = play.mode === 'held' ? play.holder : null; if (h && !aimed && c.t > .8 && off.clock > c.prime - .2) { c.bad = Math.max(catchChance(h, m, 'X', 0), catchChance(h, m, 'B', 0)) < CUTS.bad ? c.bad + .12 : 0;
        if (c.bad > .3) { if (c.tries < 2) expect(off.at, off.wait); const i = c.tries < 2 ? think(m, .2, c.duty) : null; if (i && i.legs && i.v > .16) setOff(m, i, .2, c.tries + 1); else m.cut = null; if (!m.cut) { holdSpot(m, dt); return; } } } }
  }
  if (c.duty === 'deep' && play.mode === 'held' && bendIn(m, c, dt)) return;
  movePlayer(m, go.set(dx / d, 0, dz / d).multiplyScalar(c.zoned && c.leg === c.legs.length - 1 ? Math.min(1, Math.max(.2, d / 2.2)) : 1), !L.easy, dt);
}
function holdSpot(m, dt, still) {                           // in the shape, facing the disc. Behind the play or a long way off: run
  if (!still) m.idle += dt; if (!m.home) pickHome(m); const dir = dirOf(atk), at = off.at, dx = m.home.x - m.pos.x, dz = m.home.z - m.pos.z, d = Math.hypot(dx, dz) || .01, rush = off.setUp > 0 || dir * (m.pos.z - at.z) < (m.home.back ? -8 : 2) || d > 9;
  const face = d < 1.2 && m.vel.length() < 2 ? Math.atan2(at.x - m.pos.x, at.z - m.pos.z) : undefined; movePlayer(m, go.set(dx, 0, dz).multiplyScalar(d < .6 ? 0 : Math.min(1, d / 2.4) * (rush ? 1 : .85) / d), rush && d > 2.5, dt, face);
}
function ahead(m, t, out) {                                 // where a player will be t seconds from now. A teammate's cut is known, so a pass can go to where they are about to break
  const c = m.cut; if (c && c.duty === 'deep' && play.mode === 'held' && !led9(m)) return deepAhead(m, t, out);
  if (c && c.path && !led9(m)) { pathAt(c, c.t, pa); pathAt(c, c.t + t, pb); out.x = m.pos.x + pb.x - pa.x; out.z = m.pos.z + pb.z - pa.z; } else { out.x = m.pos.x + m.vel.x * t; out.z = m.pos.z + m.vel.z * t; } return out;
}
function newCut(m, reset) {                                 // look at a few dozen places to run and take the most open one
  const dir = dirOf(m.side), at = m.side === 'home' && play.mode !== 'off' ? off.at : play.holder ? play.holder.pos : play.pos, foe = nearest(rivals(m), m.pos), zoned = m.side === 'home' && zoneOn(), shape = !reset && !zoned && play.sets[m.side] !== 'free' && cutPattern(m); let best = null, top = -Infinity;   // against a zone, look for the holes and sit in them
  for (let i = 0; i < 36; i++) {
    const to = shape && i < 28 ? shape() : [(Math.random() * 2 - 1) * (halfW - 2), reset ? -5 + Math.random() * 7 : -2 + Math.random() * 30];      // a few looks elsewhere, in case the pattern is covered
    const x = THREE.MathUtils.clamp(to[0], 2 - halfW, halfW - 2), z = THREE.MathUtils.clamp(at.z + dir * to[1], -backZ + 1.5, backZ - 1.5);
    const run = Math.hypot(x - m.pos.x, z - m.pos.z), gap = Math.hypot(x - at.x, z - at.z);
    if (run < 5 || run > 24 || gap < 5.5 || gap > (reset ? 13 : 32)) continue;
    const free = zoned ? Math.min(7, ...rivals(m).map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) * 1.5 - run * .12 : Math.hypot(foe.pos.x - x, foe.pos.z - z) - run;                    // your defender has further to go than you
    const set = PLAYS[play.sets[m.side]], v = set.lane * (Math.abs(x) / halfW - .5) * 5 - (set.short && !(shape && i < 28) ? Math.max(0, gap - 11) * .5 : 0) + free * 1.3 + Math.min(18, dir * (z - at.z)) * .13 + Math.min(8, crowd(m, x, z)) * .4 + Math.min(2.5, laneGap(at.x, at.z, x, z, rivals(m).filter(q => q !== foe))) * .8 + (dir * z > goalZ ? 2.2 : 0) + (shape && i < 28 ? 1.2 : 0) - run * .06 + Math.random() * 2.5;
    if (v > top) { top = v; best = { x, z, sprint: true, rest: (zoned ? .8 : .15) + Math.random() * .3 }; }
  }
  if (!best) best = { x: THREE.MathUtils.clamp(m.pos.x + (Math.random() - .5) * 14, -halfW + 2, halfW - 2), z: THREE.MathUtils.clamp(at.z + dir * 9, -backZ + 2, backZ - 2), sprint: true, rest: .2 };
  if (!reset && Math.random() < .45) { const dx = m.pos.x - best.x, dz = m.pos.z - best.z, l = Math.hypot(dx, dz) || 1; best.via = { x: THREE.MathUtils.clamp(m.pos.x + dx / l * 2.6, -halfW, halfW), z: m.pos.z + dz / l * 2.6 }; }   // sell it the other way first
  m.cut = best;
}
play.sets = { home: teamSize > 3 ? 'vertical' : 'free', away: 'free' }; play.showSet = 0;
const setSpots = m => playSpots(play.sets[m.side], sideOf(m).length - 1);      // blue's
currentPlay = () => play.sets.home; play.flash = 0;
const readyFor = () => play.side === 'home' && play.mode !== 'scored' && play.mode !== 'over' && !play.replay;      // you have the disc, or are about to
choosePlay = k => {                                         // works at any moment. With the other team on the disc it is kept for when you get it
  play.sets.home = k; if (drill) note('play'); play.showSet = 3.5; play.flash = 2.6; if (!readyFor()) { call('Next: ' + PLAYS[k].name); return; }
  const keep = play.mode === 'flight' ? play.flight.target : play.charging ? play.target : null; for (const m of team) if (m !== play.holder && m !== keep) m.home = m.cut = null;
  play.hot = play.hot.filter(m => m === keep); if (play.mode !== 'pull') { off.wait = nextThrow(); off.key = null; off.setUp = 1.7; } call(PLAYS[k].name); };
function pickHome(m) {                                      // out of the way, so the cutter has room
  const dir = dirOf(m.side), at = m.side === 'home' && play.mode !== 'off' ? off.at : play.holder ? play.holder.pos : play.pos; let top = -Infinity;
  if (m.side === 'away' && play.sets.away !== 'free') {     // blue: take the nearest free spot in the formation
    const used = sideOf(m).filter(q => q !== m && q.home && q.home.from === play.holder).map(q => q.home.spot); let best = null, near = 1e9;
    setSpots(m).forEach(([sx, u], i) => { if (used.includes(i)) return; const x = sx * (halfW - 2), z = THREE.MathUtils.clamp(at.z + dir * u, -backZ + 2, backZ - 2), d = Math.hypot(x - m.pos.x, z - m.pos.z); if (d < near) { near = d; best = { x, z, spot: i, from: play.holder }; } });
    if (best) { m.home = best; m.spot = best.spot; return; }
  }
  for (let i = 0; i < 16; i++) {
    const x = (Math.random() * 2 - 1) * (halfW - 2), z = THREE.MathUtils.clamp(at.z + dir * (4 + Math.random() * 20), -backZ + 3, backZ - 3);
    const v = Math.min(12, crowd(m, x, z)) + Math.min(9, Math.hypot(x - at.x, z - at.z)) * .7 - Math.hypot(x - m.pos.x, z - m.pos.z) * .35 + Math.random() * 1.5;
    if (v > top) { top = v; m.home = { x, z, from: play.holder }; }
  }
}
function cutTurn(m) {                                       // who goes next: whoever has waited longest, the back of a stack first, and the two behind the disc stay as the safe pass
  const kind = play.sets[m.side], n = sideOf(m).length - 1, up = n - (n >= 6 ? 2 : n >= 4 ? 1 : 0);
  return kind === 'free' || kind === 'hex' ? m.idle : m.idle + (m.spot >= up ? -4 : kind === 'horizontal' ? 0 : (m.spot || 0) * .5);
}
function pickCutters(side) {                                // take turns: one runs, the others make space (two at once in bigger teams)
  const list = (side === 'home' ? team : foes).filter(q => q !== play.holder && !led9(q) && !committed(q) && q.follow <= .25), n = (list.length > 3 ? 2 : 1) + (side === 'away' && !lesson() && skill() > .4 ? 1 : 0);      // blue keeps one more player on the move from Medium up
  play.hot = play.hot.filter(q => list.includes(q) && q.cut);
  const late = play.mode === 'held' && timeLeft() < 4.5;
  if (late && !play.reset) { play.reset = true; const q = nearest(list.length ? list : [player], play.holder.pos); if (list.includes(q)) { newCut(q, true); if (!play.hot.includes(q)) play.hot.push(q); } }   // count getting high: someone comes back for an easy pass
  while (play.hot.length < Math.min(n, list.length)) {
    const q = list.filter(q => !play.hot.includes(q)).sort((a, b) => cutTurn(b) - cutTurn(a))[0]; if (!q) break;
    if (!q.cut) newCut(q); q.idle = 0; play.hot.push(q);
  }
}
function stepCutter(m, dt) {
  if (m.follow > .25) { if (m.run) coast(m, dt, m.sent); else movePlayer(m, go.set(0, 0, 0), false, dt); return; }   // finish the throw before running
  if (brainy(m.side) && play.mode !== 'off') { if (m.cut && m.cut.legs) { runCut(m, dt); return; } if (!m.cut) { holdSpot(m, dt); return; } }
  if (m.cut) {
    const to = m.cut.via || m.cut; go.set(to.x - m.pos.x, 0, to.z - m.pos.z); const d = go.length();
    if (m.cut.via) { if (d < .5) m.cut.via = null; movePlayer(m, go.multiplyScalar(d < .1 ? 0 : .95 / d), false, dt); return; }
    if (d > 4 && m.cool <= 0 && Math.random() < dt * (m.side === 'away' ? .9 : .5)) { const q = nearest(rivals(m), m.pos); if (flatDist(q.pos, m.pos) < 2) { juke(m, tv.set(go.z, 0, -go.x).multiplyScalar((Math.random() < .5 ? 1 : -1) / d)); if (m.act) { m.spin = m.side === 'away' && m.stam > .4 && Math.random() < .4 + .4 * skill(); glide(m, dt); return; } } }
    if (d < 1) { m.cut.rest -= dt; go.set(0, 0, 0); if (m.cut.rest <= 0) m.cut = m.home = null; } else go.divideScalar(d);
    movePlayer(m, go, !!m.cut && m.cut.sprint, dt); return;
  }
  m.idle += dt; if (!m.home || m.home.from !== play.holder) pickHome(m);
  go.set(m.home.x - m.pos.x, 0, m.home.z - m.pos.z); const d = go.length(); movePlayer(m, go.multiplyScalar(d < .6 ? 0 : Math.min(1, d / 3) * .8 / d), false, dt);
}
function matchUp() {                                        // each defender takes the nearest free opponent
  const [o, d] = play.side === 'home' ? [team, foes] : [foes, team], free = [...o];
  const you = d.find(led9), order = you ? [you, ...d.filter(p => p !== you)] : d;
  for (const p of order) { const m = nearest(free, p.pos); p.man = m; free.splice(free.indexOf(m), 1); }
}
const facing = (p, q) => Math.atan2(q.pos.x - p.pos.x, q.pos.z - p.pos.z);
function stepDefender(p, dt) {
  const zoned = p.job && zoneOn();
  const f = play.mode === 'flight' ? play.flight : null, dir = dirOf(play.side), m = p.man || (play.side === 'home' ? team : foes)[0];
  if (!(p.fooled > 0)) p.seen.lerp(tv.copy(m.pos).addScaledVector(m.vel, .12 + .2 * smart(p)), 1 - Math.exp(-dt / (.5 - .38 * defSkill(p))));      // sees a cut a moment late
  if (f && !f.pull && f.t > .15 + .35 * (1 - defSkill(p)) + (zoned && p.side === 'home' ? ROOMY.late : 0) && ((f.target === m && !zoned) || (p === nearest(sideOf(p).filter(q => !led9(q)), f.spot) && flatDist(p.pos, f.spot) < Math.max(zoned ? p.side === 'home' ? ROOMY.near : 9 : 7, (zoned && p.side === 'home' ? 0 : smart(p)) * Math.min(18, 7.6 * (f.time - f.t) + 2))))) { if (f.t < .7 && f.target !== m) shout(p, 'Mine!', 8); aiContest(p, dt); return; }
  if (zoned && p.job[0] !== 'mark') { stepZone(p, dt); return; }
  if (f && f.pull && f.rush === p) { const go2 = Math.max(.1, flatDist(p.pos, f.spot)); moveCover(p, f.spot.x + (p.pos.x - f.spot.x) / go2 * 2.2, f.spot.z + (p.pos.z - f.spot.z) / go2 * 2.2, dt, .5); return; }
  if (m === play.holder && p.bit > 0) { movePlayer(p, go.set(Math.sin(p.bitDir), 0, Math.cos(p.bitDir)).multiplyScalar(.75), false, dt, facing(p, m)); return; }      // bought the fake: leaning the wrong way
  const you = p.side === player.side ? player : duo.vs ? duo.p : null; if (m === play.holder && you && p !== you && you.man && flatDist(you.pos, m.pos) < MARK) { p.man = you.man; you.man = m; p.seen.copy(p.man.pos); coverMan(p, p.man, dir, dt); return; }      // you have the thrower: take yours
  if (m === play.holder) {                                  // mark the thrower: arms out, taking away one side
    const base = (dir < 0 ? Math.PI : 0) + play.force * dir * -.55, T = mind9(m), aim = T ? (T.charging ? T.aim : base) : m.charging && play.ai.to && play.ai.to !== m ? Math.atan2(play.ai.lead.x - m.pos.x, play.ai.lead.z - m.pos.z) : base;
    p.shade = (p.shade || 0) + (lim(angleTo(base, aim), -.8, .8) * .55 * smart(p) - (p.shade || 0)) * (1 - Math.exp(-3.2 * dt)); const a = base + p.shade, tx = m.pos.x + Math.sin(a) * 2.1, tz = m.pos.z + Math.cos(a) * 2.1;
    go.set(tx - p.pos.x, 0, tz - p.pos.z); const d = go.length(), close = d < 2.2; p.stance = close; p.arms = Math.sin(play.clock * 1.7) * .25;
    if (close && T && T.charging && T.power > .3 && !lesson() && p.cool <= 0 && Math.random() < dt * (.05 + .2 * skill()) * 3 / teamSize) {      // blue gambles on a diving block. Pump fake and they are on the floor
      const lane = tv.set(m.pos.x + Math.sin(T.aim) * 1.3 - p.pos.x, 0, m.pos.z + Math.cos(T.aim) * 1.3 - p.pos.z), l = lane.length();
      if (l > .8) { p.cool = 5; p.act = { type: 'dive', t: 0, dur: DIVE.time, live: true, speed: 6.5, dir: lane.clone().divideScalar(l) }; glide(p, dt); return; }
    }
    movePlayer(p, go.multiplyScalar(d < .1 ? 0 : Math.min(1, d) / d * (close ? .6 : 1)), !close, dt, facing(p, m)); return;
  }
  coverMan(p, m, dir, dt);
}
const spotG = { x: 0, z: 0 };
function coverMan(p, m, dir, dt) {                          // stay between your player and trouble
  const h = play.mode === 'flight' ? play.flight.spot : play.holder ? play.holder.pos : play.pos, s = p.seen, l = Math.max(.1, flatDist(h, s)), late = play.mode === 'held' && play.stall < 3.5 && l < 10; let rear = -99; for (const o of rivals(p)) if (o !== m && o !== play.holder) rear = Math.max(rear, dir * o.pos.z);
  guardSpot(s.x, s.z, m.vel.x, m.vel.z, h.x, h.z, dir, play.force, defSkill(p), dir * s.z > rear, late, spotG, sit(p)); let { x, z } = spotG;
  if (l > 11 && !play.hot.includes(m) && play.hot.length && !late) { const c = play.hot[0], k = .28 * defSkill(p); x += ((c.pos.x + h.x) / 2 - x) * k; z += ((c.pos.z * .7 + h.z * .3) - z) * k; }   // your player is standing still: lean in to help
  moveCover(p, x, z, dt);
}
function moveCover(p, x, z, dt, far = 1.3) {
  const h = play.mode === 'held' && play.holder; if (h && p.man !== h && !guards(p)) { const l = Math.hypot(x - h.pos.x, z - h.pos.z) || .01, k = MARK + .5; if (l < k) { x = h.pos.x + (x - h.pos.x) / l * k; z = h.pos.z + (z - h.pos.z) / l * k; } }      // no double teams
  go.set(THREE.MathUtils.clamp(x, -halfW, halfW) - p.pos.x, 0, THREE.MathUtils.clamp(z, -backZ + .5, backZ - .5) - p.pos.z); const d = go.length();
  movePlayer(p, go.multiplyScalar(d < .2 ? 0 : Math.min(1, d / 1.1) / d * (.86 + .14 * defSkill(p))), d > far, dt);
}

/* Team defense. Man: everyone has a player, and they trade when a cut leaves one of them behind.
   Zone: a marker, a cup in front of the disc, wings and deeps who guard space. */
const ZONES = {                                             // [name, metres to the side of the disc, metres upfield, share of the way to the middle of the pitch]
  3: [['mark'], ['mid', 0, 9, .35], ['deep', 0, 20, .6]],    // only when you call it
  5: [['mark'], ['wing', -6.5, 8, .55], ['wing', 6.5, 8, .55], ['mid', 0, 13, .5], ['deep', 0, 23, .6]],
  7: [['mark'], ['cup', -3.6, 3.6, 0], ['cup', 3.6, 3.6, 0], ['wing', -10, 10, .75], ['wing', 10, 10, .75], ['mid', 0, 12, .45], ['deep', 0, 25, .65]]
};
const calling = () => lesson() && !!lessonNow().calls, called = k => play.guard === k && (!lesson() || calling()), guarding = () => play.side === 'home' ? foes : team;      // your call on defense, and whoever is defending now
currentGuard = () => play.guard;
const canGuard = () => play.side === 'away' && (!drill || calling() && !drill.wait) && !play.replay && ['held', 'flight', 'loose', 'ground', 'pull'].includes(play.mode);
function chooseGuard(k) {
  play.guard = k; play.showGuard = 3; if (calling()) { const g = k === 'right' ? 'left' : k, T = drill.tried ||= {}, fresh = !T[g]; T[g] = 1; note('guard', { fresh }); } call(GUARDS4[k].name); sound.move(); const s = Math.cos(cam.yaw), look = Math.abs(s) > .25 ? Math.sign(s) : dirOf('away'); play.lean = (k === 'left' ? look : k === 'right' ? -look : 0) * dirOf('away'); if (play.holder) play.force = play.lean ? play.lean * dirOf('away') : play.holder.pos.x > 0 ? 1 : -1;      // lean: left or right as you see it now, kept the same way round when the teams change ends
  play.jobAt = null; const near = nearest(team.filter(p => p !== player), player.pos); if (near) shout(near, { man: 'Man up!', zone: 'Zone!', left: 'Force left!', right: 'Force right!' }[k], 2);
}
const postOf = p => {                                       // the spot on the ground this defender should hold in the defense you called: { x, z }
  const h = play.mode === 'held' ? play.holder : null; if (!h) return null; const dir = dirOf(play.side), force = h.pos.x > 0 ? 1 : -1, a = (dir < 0 ? Math.PI : 0) + (called('zone') ? force : play.force) * dir * -.55;
  if (called('zone') ? p.job?.[0] === 'mark' : p.man === h) return { x: h.pos.x + Math.sin(a) * 2.1, z: h.pos.z + Math.cos(a) * 2.1 }; if (!called('zone') || !p.job) return null;
  const last = p.job[0] === 'deep' ? team === guarding() && foes.filter(q => q !== h).reduce((a, b) => dir * b.pos.z > dir * a.pos.z ? b : a) : null; return { ...zoneSpot(p, h.pos, dir, last ? last.pos.x : 0, last ? last.pos.z : 0, false, pc) };
};
play.guard = match?.plan?.def === 'zone' && ZONES[teamSize] ? 'zone' : 'man'; play.showGuard = 0;
const ROOMY = { wide: 1.08, up: 1.1, hold: .55, late: .25, near: 7, back: .01, reach: 1.8, lane: .6, by: 2.4 }, slack = k => play.side === 'away' ? ROOMY[k] : 1, zoneHold = () => play.side === 'away' ? ROOMY.hold : .55 + .3 * skill();      // yours leaves more room between the patches than blue's: short passes are there, long ones are not
const zoneOn = () => (play.side === 'home' ? play.scheme === 'zone' && (teamSize > 3 || duo.vs) : called('zone')) && ZONES[teamSize] && dirOf(play.side) * (play.holder || play).pos.z < goalZ - 11;   // man to man near the end zone
const deepPull = up => .6 + .32 * lim((up - 9) / 9, 0, 1);                 // how much of the way across the last defender goes with the deepest runner: nearly all of it once they are far upfield
const burned = { man: 0, zone: 0 };                         // points you have scored against each, so blue goes with what is working
function pickScheme() {
  const own = match ? { man: 'man', mix: 'mix', zone: 'zone' }[styleOf('away')?.def] : null, want = prefs.scheme, chance = (own === 'man' ? .06 : own === 'zone' ? .78 : .22 + .22 * skill()) + (own === 'man' || own === 'zone' ? .08 : .16) * THREE.MathUtils.clamp(burned.man - burned.zone, -2, 2);
  play.scheme = lesson() || teamSize < 5 || want === 'man' ? 'man' : want === 'zone' || Math.random() < chance ? 'zone' : 'man'; for (const p of all) p.job = null; play.jobAt = null;
}
function zoneJobs(at) {                                     // whoever is closest takes each job; the deep player goes last so nobody abandons the back
  const dir = dirOf(play.side), jobs = ZONES[teamSize], free = guarding().filter(p => !committed(p) || p.job); play.jobAt = play.holder || play.flight; play.jobAge = 0;
  const deep = free.reduce((a, b) => dir * b.pos.z > dir * a.pos.z ? b : a, free[0]), rest = free.filter(p => p !== deep); if (deep) deep.job = jobs[jobs.length - 1];
  for (const j of jobs.slice(0, -1)) { const x = at.x + (j[1] || 0) - at.x * (j[3] || 0), z = at.z + dir * (j[2] || 1.5); let best = null, near = 1e9; for (const p of rest) { const d = Math.hypot(p.pos.x - x, p.pos.z - z) - (p.job === j ? 2.5 : 0); if (d < near) { near = d; best = p; } } if (!best) break; best.job = j; rest.splice(rest.indexOf(best), 1); }
}
function stepZone(p, dt) {
  const dir = dirOf(play.side), at = play.mode === 'flight' ? play.flight.spot : play.holder ? play.holder.pos : play.pos, [name, dx = 0, up = 0, mid = 0] = p.job, own = guarding(), sk = p.side === 'home' ? .5 : skill();
  let x = at.x + dx * slack('wide') - at.x * mid, z = at.z + dir * up * slack('up'); const zMax = backZ - 3; if (dir * z > zMax) z = dir * zMax;
  if (name === 'cup') { const T = play.holder && mind9(play.holder), lead = play.holder ? angleTo(dir < 0 ? Math.PI : 0, (T || play).aim) : 0; x += THREE.MathUtils.clamp(lead * -dir, -1, 1) * -1.2 * sk; }      // the cup slides with your eyes
  const mates = sideOf(play.side === 'home' ? team[0] : foes[0]).filter(q => q !== play.holder);
  if (name === 'deep') { const last = mates.reduce((a, b) => dir * b.pos.z > dir * a.pos.z ? b : a, mates[0]); let sum = 0, w = 0; for (const q of mates) { const k = Math.exp(dir * (q.pos.z + q.vel.z * .4 - last.pos.z - last.vel.z * .4) / 2.2); sum += (q.pos.x + q.vel.x * .4) * k; w += k; } x += (sum / w - x) * deepPull(dir * (last.pos.z - at.z));      /* two of them deep: stand between */ z = dir * Math.min(backZ - 1.5, Math.max(dir * z - 4, dir * last.pos.z + 2.2)); }   // nobody gets behind you
  else if (name !== 'cup') {                                // guard the most dangerous player in your patch
    let best = null, top = 8.5; for (const q of mates) { if (own.some(o => o !== p && o.job && o.job[0] !== 'cup' && o.watch === q)) continue; const d = Math.hypot(q.pos.x + q.vel.x * .3 - x, q.pos.z + q.vel.z * .3 - z) - (q === p.watch ? 1.5 : 0); if (d < top) { top = d; best = q; } }
    p.watch = best; if (best) { const l = Math.max(.1, flatDist(at, best.pos)), k = zoneHold(); x += (best.pos.x + (at.x - best.pos.x) / l * 1.1 - x) * k; z += (best.pos.z + (at.z - best.pos.z) / l * 1.1 + dir * .5 - z) * k; }
  }
  if (name === 'cup' && play.holder) { const l = Math.hypot(x - at.x, z - at.z); if (l < 3.3) { x = at.x + (x - at.x) / l * 3.3; z = at.z + (z - at.z) / l * 3.3; } }      // only the marker may stand within 3 metres
  moveCover(p, x, z, dt, 1.8);
}
let schemeWait = 0;
function stepScheme(dt) {
  play.showGuard -= dt;
  if (['held', 'flight', 'loose'].includes(play.mode)) {
    const own = guarding(), zone = zoneOn(), was = own.some(p => p.job); if (zone && own === team && (play.jobAge += dt) > .7 && play.mode === 'held') play.jobAt = null;      /* yours flows round you: wherever you go, the others fill in */ if (zone) { if (play.jobAt !== (play.holder || play.flight)) zoneJobs(play.mode === 'flight' ? play.flight.spot : (play.holder || play).pos); } else if (was) { for (const p of own) p.job = null; play.jobAt = null; matchUp(); }
    if (zone) { const mark = own.find(p => p.job && p.job[0] === 'mark'); if (mark && play.holder) mark.man = play.holder; return; }
  }
  if ((schemeWait -= dt) > 0 || play.mode !== 'held') return; schemeWait = .5 - .3 * skill();      // man to man: trade players when it saves a beaten defender
  const d = (play.side === 'home' ? foes : team).filter(p => !committed(p) && p.man && p.man !== play.holder);
  for (const a of d) { if (flatDist(a.pos, a.man.pos) < 3.2 - .9 * smart(a)) continue; for (const b of d) { if (a === b) continue; const now = Math.max(flatDist(a.pos, a.man.pos), flatDist(b.pos, b.man.pos)), swap = Math.max(flatDist(a.pos, b.man.pos), flatDist(b.pos, a.man.pos)); if (swap < now - 1.6) { const m = a.man; a.man = b.man; b.man = m; if (flatDist(a.pos, a.man.pos) < 5) shout(a, 'Switch!'); a.seen.copy(a.man.pos); b.seen.copy(b.man.pos); return; } } }
}
/* Blue with the disc. Every look weighs each receiver against each throw: how likely is the catch, and what is it worth? */
const LOOKS_AT = [['X', 0], ['B', 0], ['X', .85], ['X', -.85], ['B', .85], ['B', -.85], ['Y', 0]], trial = { from: null, dir: new THREE.Vector3() }, spotAt = new THREE.Vector3();
const fieldValue = (side, z) => { const u = (dirOf(side) * z + goalZ) / (goalZ * 2); return u > 1 ? 1 : .2 + .42 * Math.max(0, u); };      // a goal is 1; the closer to it, the better
function armsInWay(p, yaw, D, type, bend) {                 // would the disc pass through a marker's arms on this path?
  Object.assign(trial, flightShape(D, type, bend, 0)); trial.from = p.pos; trial.rise = 0; trial.dir.set(Math.sin(yaw), 0, Math.cos(yaw)); let wide = 9;
  for (const d of rivals(p)) if (d.stance && !d.act && flatDist(d.pos, p.pos) < 4.5) for (let q = .03; q < .4; q += .03) wide = Math.min(wide, flatDist(flightAt(trial, q, fp), d.pos));
  return wide < (p.side === 'home' ? BLOCK_WIDTH * .7 : BLOCK_WIDTH + .1);
}
const proLevel = () => lim(((match ? match.skill : tune.skill) - 102) / 16, 0, 1);      // above Hard, blue also reads who will be there when the disc arrives
function catchChance(p, m, type, bend) {                    // leaves the landing spot in spotAt
  const D = leadFor(p, m, spotAt, type), air = airTime(D, type), yaw = Math.atan2(spotAt.x - p.pos.x, spotAt.z - p.pos.z); let ok = .97 - Math.max(0, D - 12) * (.007 + (airy() ? .003 * gale.on : 0));
  if (D < 4 || D > 38 || (type === 'Y' && (D < 9 || D > 26))) return 0;
  const sharp = p.side === 'home' ? 0 : zoneOn() ? 1 : proLevel(), you = p.side !== 'away' ? null : solo() || !sharp ? player : rivals(p).reduce((a, b) => Math.hypot(a.pos.x - spotAt.x, a.pos.z - spotAt.z) < Math.hypot(b.pos.x - spotAt.x, b.pos.z - spotAt.z) ? a : b);      // whoever is closest is about to be you, and you reach further than they do
  const shy = p.side === 'away' ? wary() : 0;
  for (const q of rivals(p)) {                                   // who gets there in time, and by how much
    const spare = 1.2 + shy + (q === you ? (1.2 + (ROOMY.reach - 1.2) * sharp) * lim((skill() - .4) / .3, 0, 1) : 0) + 8 * Math.max(.1, air - .3) - Math.hypot(q.pos.x + q.vel.x * .2 - spotAt.x, q.pos.z + q.vel.z * .2 - spotAt.z); ok *= 1 - .42 / (1 + Math.exp(-spare * 1.4));
  }
  if (type !== 'Y') { const mid = rivals(p).filter(q => flatDist(q.pos, p.pos) > 3.6); const gap = laneGap(p.pos.x, p.pos.z, spotAt.x, spotAt.z, mid); if (sharp) ok *= 1 - (.25 + (.75 - ROOMY.lane) * sharp) * (bend ? .6 : 1) * lim((ROOMY.by - gap) / Math.max(.01, ROOMY.by - 1.4), 0, 1); else if (gap < 1.4) ok *= bend ? .85 : .75; }      // someone standing in the lane
  if (halfW - Math.abs(spotAt.x) < 1.6 || backZ - Math.abs(spotAt.z) < 1.6) ok *= .82;
  if (!lesson() && armsInWay(p, yaw, D, type, bend)) ok *= type === 'Y' ? .85 : p.side === 'home' ? .88 - .33 * skill() : .4;      // blue’s markers get a hand to fewer throws than you do
  return ok * (type === 'Y' ? .9 : bend ? .97 : 1);
}
const throwSkill = p => THREE.MathUtils.clamp((p.side === 'home' || duo.vs ? .55 : passSkill()) + edge(p, 'throwing'), 0, 1);
const passSkill = () => THREE.MathUtils.clamp((skill() - .12) * 1.2, 0, 1);      // spreads Easy, Medium and Hard further apart on offense
function planThrow(p) {
  const ai = play.ai, sk = throwSkill(p), here = fieldValue(p.side, p.pos.z), zoned = p.side === 'away' && zoneOn(), time = THREE.MathUtils.clamp((timeLeft() - 1.8) / 5.5, 0, 1); let top = -9; ai.to = null;      // time: patient at first, less and less choosy as the count runs
  for (const m of sideOf(p)) if (m !== p && !committed(m)) for (const [type, bend] of LOOKS_AT) {
    const ok = catchChance(p, m, type, bend); if (!ok) continue;
    const seen = THREE.MathUtils.clamp(ok + gauss() * .2 * lim(1 - sk - edge(p, 'awareness') * 1.5, 0, 1.2), 0, 1) ** (p.side === 'away' && brainy('away') ? 1 + .5 * passSkill() : 1);      /* a pass that looks 80% safe gets there 70% of the time: they know */
    const wide = brainy(p.side) ? 1 - .07 * lim((Math.abs(spotAt.x) - halfW + 4.5) / 3.5, 0, 1) : 1, lose = brainy(p.side) ? .1 + .42 * fieldValue(p.side === 'home' ? 'away' : 'home', spotAt.z) : .3; let v = seen * fieldValue(p.side, spotAt.z) * wide * taste(p.side, dirOf(p.side) * (spotAt.z - p.pos.z)) - (1 - seen) * lose;      // a weaker team misjudges more
    if (lesson() && lessonNow().near && armsInWay(p, Math.atan2(spotAt.x - p.pos.x, spotAt.z - p.pos.z), flatDist(p.pos, spotAt), type, bend)) v += .5;      // the blocking lesson throws within your reach
    if (zoned) v -= ROOMY.back * time * lim(dirOf(p.side) * (p.pos.z - spotAt.z) + 2, 0, 12);      // against a zone, going backward is for when the count runs out
    if (p.side === 'home' && m === player && ok > .25) v += play.ask > 0 ? .3 : .05;      // you called for it
    if (v > top) { top = v; ai.to = m; ai.type = type; ai.bend = bend; ai.ok = ok; }
  }
  return top - (here * (.62 + .3 * sk) * time - .35 * (1 - time) * (play.stall < 2.4 ? 9 : 1));
}
function stepThrower(p, dt) {
  const ai = play.ai, m = ai.to && ai.to !== p ? ai.to : nearest(sideOf(p).filter(q => q !== p), p.pos), sk = throwSkill(p);
  ai.dist = leadFor(p, m, ai.lead, p.charging ? p.throwType : 'X'); const yaw = Math.atan2(ai.lead.x - p.pos.x, ai.lead.z - p.pos.z);
  if (p.carry && !p.run && !committed(p) && !p.act && carryOut(p, dt)) return;
  if (p.run && !committed(p)) coast(p, dt, yaw); else { movePlayer(p, go.set(0, 0, 0), false, dt); p.yaw += angleTo(p.yaw, yaw) * (1 - Math.exp(-9 * dt)); }
  if (committed(p) || p.act) return;
  const late = play.stall < 2.2, pump = () => { ai.fake = p.charging = false; ai.charge = 0; p.act = { type: 'pump', t: 0, dur: .4, side: 1 }; ai.wait = .25 + Math.random() * .3; };      // did you bite?
  if (ai.charge > 0) {                                      // winding up: this is your cue
    p.charging = true; if ((ai.charge -= dt) > 0) { if (ai.charge > .22) p.throwType = gripFor(p, yaw, ai.dist, p.throwType, p.bendPlan, 0); return; }
    if (ai.fake) { pump(); return; }
    if (!late && !lesson() && (ai.fakes || 0) < 4 && Math.random() < .35 + .4 * sk && catchChance(p, m, p.throwType, p.bendPlan) < ai.ok * .72) { ai.fakes = (ai.fakes || 0) + 1; pump(); return; }      // you closed it off: pull it back and look again
    const mark = rivals(p).some(d => d.stance && flatDist(d.pos, p.pos) < 3.5), type = p.throwType, wild = .35 + (1 - sk) * 1.1 + (mark ? .7 : 0);
    const asked = play.ask > -1.5, fancy = type === 'X' && p.rise === 0 && play.heldFor < 4 && Math.random() < (p.side === 'away' ? .5 : .2); const w = trimFor(p.pos, ai.lead, type, p.bendPlan, 0, senseOf(p)); launch(p, w.yaw + gauss() * (.015 + .02 * wild), Math.max(THROW.min, w.D + gauss() * wild), m, ai.lead, 0, { type, rise: type === 'Y' ? 0 : p.rise, bend: p.bendPlan, loft: 0 }); ai.to = null; if (fancy) { p.fancy = true; sound.flick(heard(p)); wow(.5, p.side); } if (p.side === 'home') { play.flight.asked = m === player && asked; stats.thrown++; setRole(m === player ? 'catch' : 'support'); } else setRole('steal'); return;
  }
  if ((ai.wait -= dt) > 0) return;
  ai.wait = .12; if (planThrow(p) < 0 && !late || !ai.to) return;
  // Windup. With arms in the way it goes high or low, and the disc shows which: match it with the right stick
  ai.fake = !late && (ai.fakes || 0) < 3 && Math.random() < .16; if (ai.fake) ai.fakes = (ai.fakes || 0) + 1;
  p.throwType = gripFor(p, yaw, ai.dist, ai.type, ai.bend, 0); p.bendPlan = ai.bend; ai.charge = ai.fake ? .3 : .72 - .24 * sk + Math.random() * .15; p.rise = laneBlocked(p, yaw) || Math.random() < .3 ? (Math.random() < .5 ? 1 : -1) : 0;
}
function laneBlocked(p, yaw) { return rivals(p).some(d => { if (!d.stance) return false; const rx = d.pos.x - p.pos.x, rz = d.pos.z - p.pos.z, a = rx * Math.sin(yaw) + rz * Math.cos(yaw); return a > .4 && a < 3.6 && Math.abs(rx * Math.cos(yaw) - rz * Math.sin(yaw)) < BLOCK_WIDTH; }); }
const tv2 = new THREE.Vector3();

function callForIt(p, dt) {                                 // anyone clearly open puts a hand up. Blue does it too, so you can read who is free
  if (play.mode !== 'held' || p.side !== play.side || p === play.holder || p.act) { p.calling = false; return; }
  if ((p.askAt -= dt) > 0) return; p.askAt = .18; const h = play.holder; if (!p.calling && p.hail < .1) p.hailArm = angleTo(p.yaw, Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z)) > 0 ? 1 : 0;      // the arm on the thrower's side
  const ok = Math.max(catchChance(h, p, 'X', 0), catchChance(h, p, 'B', 0)), was = p.calling;
  p.calling = ok > (p.calling ? .68 : .78) && flatDist(p.pos, h.pos) > 5 && Math.min(...rivals(p).map(q => flatDist(q.pos, p.pos))) > (p.calling ? 1.9 : 2.6); if (p.calling && !was && Math.random() < .3) shout(p, Math.random() < .5 ? 'Open!' : 'Here!', 7);
}
function stepComputer(p, dt) {
  if (p.spin && !(p.act && p.act.type === 'juke' && p.act.t < .1)) { if (p.act && p.act.type === 'juke') juke(p, p.act.dir); p.spin = false; }      // blue: a sidestep that turns into a spin
  if (committed(p)) { glide(p, dt); return; }
  if (play.mode === 'off') { if (p.side === 'home') { if (!p.cut) newCut(p); stepCutter(p, dt); } else movePlayer(p, go.set(0, 0, 0), false, dt); return; }
  if (p.side !== play.side) { stepDefender(p, dt); return; }
  if (p === play.holder) { stepThrower(p, dt); return; }
  if (play.mode === 'flight' && p === play.flight.target) { aiCatch(p, dt); return; }
  if (play.mode === 'loose' && (p.side === 'away' ? !guest9() && p === nearest(foes, play.pos) : solo() && p === nearest(others(), play.pos) && (play.looseFor > 2.5 || flatDist(player.pos, play.pos) > flatDist(p.pos, play.pos) + 1))) { runTo(p, play.pos, .1, dt); return; }
  stepCutter(p, dt);
}
function stepPlayer(dt) {                                   // the player you control
  const p = player, defending = play.side !== seatSide && play.mode !== 'off', mine = play.mode === 'held' && play.holder === p, flicked = !closeUp() && readFlick() || padJuke(p, defending, mine);
  if (solo() && play.mode === 'held' && play.side === 'home' && play.holder !== p) { if (input.pressed.A || input.pressed.LB) { play.ask = 1.6; play.ai.wait = Math.min(play.ai.wait, .12); sound.move(); p.hailArm = 1; } }
  play.ask -= dt;
  if (flicked && !mine && !(defending && input.held.LT)) juke(p, flick);
  if (defending && (!p.act || (p.act.type === 'lunge' && p.act.t > .34) || p.act.type === 'swat')) { if (input.pressed.X || input.pressed.RB) layOut(p); else if (input.pressed.B) lunge(p); }      // any time at all
  if (mine && !committed(p)) {   // feet planted, stick aims
    // Close camera: you aim by turning, but there is no time to turn just after a catch, so the stick picks the target
    if (!p.run) readShake(dt); if (closeUp()) play.aim = steer.length() > .5 && (play.charging ? play.onRun && play.power * tune.charge < QUICK.tap : play.fresh < QUICK.window) ? Math.atan2(steer.x, steer.z) : cam.yaw; else if (steer.length() > .25) play.aim = Math.atan2(steer.x, steer.z);
    if (p.run) { coast(p, dt, play.aim); return; }
    if (p.carry && carryOut(p, dt)) return;
    movePlayer(p, go.set(0, 0, 0), false, dt); p.yaw += angleTo(p.yaw, throwYaw()) * (1 - Math.exp(-14 * dt)); return;
  }
  if (defending && input.held.LT && !p.act && !(play.mode === 'flight' && play.flight.t > .3)) {   // stance: shuffle, face the disc, right stick moves your arms. Leave it alone and they follow the thrower's arm
    const h = play.holder, at = h ? h.pos : play.pos, y = input.look.y, near = h && h.charging && flatDist(at, p.pos) < 4, want2 = Math.abs(y) > .15 ? y : near ? (h.rise || 0) * aid(.1, 1) : 0; p.stance = true; p.arms += (THREE.MathUtils.clamp(want2, -1, 1) - p.arms) * (1 - Math.exp(-(Math.abs(y) > .15 ? 14 : 9) * dt));
    movePlayer(p, go.copy(steer).multiplyScalar(.72), false, dt, Math.atan2(at.x - p.pos.x, at.z - p.pos.z));
    return;
  }
  if (play.mode === 'flight' && !(play.flight.pull && defending)) stepChase(dt); else if (committed(p)) glide(p, dt); else if (play.mode === 'loose' && play.side === seatSide && !drill && steer.length() < .2 && play.looseFor > (flatDist(p.pos, play.pos) < 4 ? .6 : 1.6) && (!solo() || nearest(team, play.pos) === p)) runTo(p, play.pos, .1, dt); else movePlayer(p, steer, input.held.RT, dt);      // leave the stick alone and you walk to the disc by yourself
}

