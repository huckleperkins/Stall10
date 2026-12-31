/* ---------- 6b. Career training drills ---------- */
const gates = [0, 1].map(i => { const o = new THREE.Group(), pole = new THREE.CylinderGeometry(.06, .06, 1.5, 10), flag = new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [.62, -.2], [0, -.42]].map(p => new THREE.Vector2(...p)))), skin = mat(i ? '#dfe5f2' : '#ffd21f'), cloth2 = mat(i ? '#f4f6ff' : '#ff4a2e', { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const p = mesh(pole, skin, s * 1.25, .75, 0), f = mesh(flag, cloth2, s * 1.25, 1.48, 0); f.scale.x = s; o.add(p, f); ink(p); } const lane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: i ? '#ffffff' : '#ffe03a', transparent: true, opacity: i ? .35 : .95, depthWrite: false })); lane.position.y = .04; o.add(lane); o.visible = false; scene.add(o); return o; });
const litRing = decal(new THREE.RingGeometry(1.1, 1.42, 48), '#ffd21f', .95), litBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 5, 28, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); litBeam.visible = false; scene.add(litBeam);
const gateArrow = decal(new THREE.ShapeGeometry(new THREE.Shape([[-.46, 0], [0, .85], [.46, 0], [0, .26]].map(([x, y]) => new THREE.Vector2(x, y + 1.5)))), '#ffd21f', .95), parkFoes = () => foes.forEach((p, i) => { p.pos.set(-halfW - 3.4, 0, (i - foes.length / 2) * 1.6); p.prev.copy(p.pos); p.vel.set(0, 0, 0); p.yaw = p.prevYaw = Math.PI / 2; });
const spot5 = new THREE.Vector3(), standAt = (p, x, z, yaw) => { p.pos.set(x, 0, z); p.prev.copy(p.pos); p.vel.set(0, 0, 0); p.yaw = p.prevYaw = yaw; p.act = p.cut = p.home = null; p.follow = 0; p.holding = p.charging = p.stance = p.run = false; };
function nextGate(from, way) {                              // a run of 6 to 11 metres and a turn, always on the grass
  let best = null; for (let i = 0; i < 24; i++) { const a = way + (Math.random() - .5) * (i < 12 ? 2.5 : 6.3), d = 6 + Math.random() * 5, x = from.x + Math.sin(a) * d, z = from.z + Math.cos(a) * d; best = { x, z, a }; if (Math.abs(x) < halfW - 2.2 && Math.abs(z) < goalZ - 1) break; }
  best.x = THREE.MathUtils.clamp(best.x, 2 - halfW, halfW - 2); best.z = THREE.MathUtils.clamp(best.z, 2 - goalZ, goalZ - 2); return best;
}
const placeGate = (o, g) => { o.position.set(g.x, 0, g.z); o.rotation.y = g.a; o.visible = true; };
beginTest = k => {
  const T = TESTS[k], dir = -1; attackDir = dir; drill = { test: k, pts: 0, left: T.secs || 0, n5: 0, ready: 2.1, wait: 0, lit: 1 }; showDrill(); lineUp(k === 'marks' ? 'away' : 'home', true); drill.spot = { x: 0, z: -dir * (goalZ - 1.5) }; const out = dir < 0 ? Math.PI : 0;
  if (k === 'legs') { offDisc(); standAt(player, 0, 6, out); drill.gate = { x: 0, z: -2, a: out }; drill.then = nextGate(drill.gate, out); team.slice(1).forEach((p, i) => standAt(p, halfW - 1 - .2 * i, 3 - i * 1.6, -Math.PI / 2)); }
  if (k === 'arm') { standAt(player, drill.spot.x, drill.spot.z, out); giveDisc(player); team.slice(1).forEach((p, i) => { const [x, d] = [[5.5, 9], [-4.6, 14], [6.5, 20], [-3.6, 27]][i]; p.post = { x, z: drill.spot.z + dir * d, d, to: 1 }; standAt(p, x, p.post.z, out + Math.PI); }); }
  if (k === 'hands') { standAt(team[1], 0, drill.spot.z, out); standAt(player, 2.5, drill.spot.z + dir * 9, out); standAt(team[2], halfW - 1, drill.spot.z, -Math.PI / 2); feedOut(); }
  if (T.alone) parkFoes(); cam.focus.copy(player.pos); cam.yaw = viewYaw(); cam.turn = 0; call('Get ready');
};
function offDisc() { cancelCharge(); disc.removeFromParent(); play.mode = 'off'; play.side = 'home'; play.holder = null; for (const p of all) p.holding = p.charging = false; setRole('move'); }
function feedOut() { play.side = 'home'; play.flight = play.contact = play.tryAt = null; giveDisc(team[1]); drill.throwIn = .75; setRole('support'); }
function throwFar(p) {                                      // somewhere you can just about reach, and a little farther every time
  const hard = .4 + .5 * drill.n5 / 9, top = 7.4 * my(player, 'speed', .22); let D = 0, loft = 1, best = null, off = 99;
  for (let i = 0; i < 70 && off > 0; i++) { const a = Math.random() * 6.3; const lo = Math.random() < .5 ? .8 : 1, guess = 8 + Math.random() * 14; spot5.set(player.pos.x + Math.sin(a) * guess, 0, player.pos.z + Math.cos(a) * guess); D = flatDist(spot5, p.pos); if (Math.abs(spot5.x) > halfW - 1.6 || Math.abs(spot5.z) > backZ - 1.6 || D < 9 || D > 31) continue; const need = guess / Math.max(.2, airTime(D, 'X', lo) - .35), miss = Math.max(0, need - top * hard, top * hard * .62 - need); if (miss < off) { off = miss; best = [spot5.x, spot5.z, lo]; } }
  if (best) { spot5.set(best[0], 0, best[1]); loft = best[2]; }
  spot5.x = THREE.MathUtils.clamp(spot5.x, 1.6 - halfW, halfW - 1.6); spot5.z = THREE.MathUtils.clamp(spot5.z, 1.6 - backZ, backZ - 1.6); D = flatDist(spot5, p.pos); p.throwType = 'X'; launch(p, Math.atan2(spot5.x - p.pos.x, spot5.z - p.pos.z), D, player, spot5, 0, { type: 'X', loft }); setRole('catch');
}
function testMate(p, dt) {                                  // what everyone else does in a drill. True: nothing more to do for them
  const k = drill.test; if (k === 'marks') return false; if (p.side === 'away') return true; if (committed(p)) { glide(p, dt); return true; }
  const face = Math.atan2(player.pos.x - p.pos.x, player.pos.z - p.pos.z);
  if (k === 'arm') { if (play.mode === 'flight' && p === play.flight.target) { aiCatch(p, dt); return true; } const P = p.post, jog = drill.left < 30 ? 1 : 0; if (P) { spot5.set(P.x + (jog ? P.to * 2.6 : 0), 0, P.z); if (jog && flatDist(p.pos, spot5) < .4) P.to *= -1; go.copy(spot5).sub(p.pos).setY(0); const d = go.length(); movePlayer(p, go.multiplyScalar(d < .15 ? 0 : Math.min(1, d) * (jog ? .75 : 1) / Math.max(d, .01)), false, dt, jog && d > .5 ? undefined : face); } return true; }
  if (k === 'hands' && p === play.holder) { movePlayer(p, go.set(0, 0, 0), false, dt); p.yaw += angleTo(p.yaw, face) * (1 - Math.exp(-7 * dt)); drill.throwIn -= dt; p.charging = drill.throwIn < .45; if (drill.throwIn <= 0) { p.charging = false; throwFar(p); } return true; }
  movePlayer(p, go.set(0, 0, 0), false, dt, face); return true;
}
function gain(n, text) { if (n) { drill.pts += n; pop(player.pos.clone().setY(1.7), '#ffe03a', .3); sound.cheer(n > 2); } if (text) drill.shout = n ? `${text} +${n}` : text; drawTest(); }
function noteTest(kind, f, how, p) {
  const k = drill.test; if (drill.wait) return;
  if (k === 'arm' && kind === 'complete' && f.thrower === player && f.target?.post) { const d = f.target.post.d, n = d < 12 ? 1 : d < 18 ? 2 : d < 24 ? 3 : 4, lit = f.target === team[drill.lit]; gain(lit ? n * 2 : n, lit ? 'Double!' : 'Caught'); drill.wait = .3; }
  if (k === 'hands' && kind === 'complete' && p === player) { const show = how && how !== 'catch'; gain(show ? 2 : 1, show ? 'Style!' : 'Got it'); drill.wait = .7; }
  if (k === 'marks' && /block|layout|swat|steal/.test(kind)) { gain(p === player ? 3 : 1, p === player ? 'Shut down!' : 'Good help'); drill.wait = 1.2; }
}
function stepTest(dt) {
  const k = drill.test, T = TESTS[k]; if (drill.device !== input.device) drawTest();
  if (drill.shout) { call(drill.shout); drill.shout = ''; }
  if (T.alone) parkFoes();
  if (T.secs) { drill.left -= dt; const s = Math.ceil(drill.left); if (s !== drill.sec) { drill.sec = s; if (s <= 5 && s > 0) sound.tick(); drawTest(); } if (drill.left <= 0 && play.mode !== 'flight') { finishTest(); return; } }
  if (k === 'legs') { const g = drill.gate; if (flatDist(player.pos, spot5.set(g.x, 0, g.z)) < 1.25) { gain(1, ''); sound.tick(); drill.gate = drill.then; drill.then = nextGate(drill.gate, drill.gate.a); } return; }
  if (play.side === 'home') { play.stall = STALL; shake.used = 0; }
  if (k === 'arm') {
    if (play.mode !== 'held') { player.vel.set(0, 0, 0); player.pos.set(drill.spot.x, 0, drill.spot.z); }
    const done = play.mode !== 'flight' && play.holder !== player; if (done && !drill.wait) { drill.wait = .45; } if (drill.wait && (drill.wait -= dt) <= 0) { drill.wait = 0; let n = drill.lit; while (n === drill.lit) n = 1 + Math.floor(Math.random() * (team.length - 1)); drill.lit = n; play.side = 'home'; play.flight = play.contact = play.tryAt = null; player.run = false; giveDisc(player); setRole('aim'); }
    return;
  }
  if (k === 'hands') {
    if (play.mode === 'flight' || play.mode === 'held' && play.holder === team[1]) return; if (!drill.wait) { drill.wait = .8; } if ((drill.wait -= dt) > 0) return;
    drill.wait = 0; if (++drill.n5 >= T.tries) { finishTest(); return; } play.passes = 0; feedOut(); drawTest(); return;
  }
  const lost = play.side !== 'away' || play.mode === 'ground' || play.mode === 'loose', beaten = play.passes > 2 || play.holder && play.holder.side === 'away' && play.holder.pos.z * dirOf('away') > goalZ;
  if ((lost || beaten) && !drill.wait) { if (lost) gain(1, 'They lost it'); else call('Too easy'); drill.wait = 1.2; } if (!drill.wait || (drill.wait -= dt) > 0) return;
  drill.wait = 0; if (++drill.n5 >= T.tries) { finishTest(); return; } lineUp('away', true); drawTest();
}
function finishTest() { cancelCharge(); play.mode = 'over'; play.holder = null; for (const g of gates) g.visible = false; sound.whistle(2); endTest(); }
function drawDrill(now) {
  const t = drill && drill.test; if (drill?.gate) { placeGate(gates[0], drill.gate); placeGate(gates[1], drill.then); const r = player.root.position; gateArrow.position.set(r.x, .05, r.z); gateArrow.rotation.y = Math.atan2(drill.gate.x - r.x, drill.gate.z - r.z) + Math.PI; } else for (const g of gates) g.visible = false; gateArrow.visible = !!drill?.gate; const m = t === 'arm' ? team[drill.lit] : null; litRing.visible = litBeam.visible = !!m; if (!m) return; const p = m.root.position, b = 1 + .07 * Math.sin(now / 130); litRing.position.set(p.x, .045, p.z); litRing.scale.setScalar(b); litBeam.position.set(p.x, 0, p.z); litBeam.material.opacity = .13 + .05 * Math.sin(now / 200);
}
