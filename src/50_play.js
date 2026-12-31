/* ---------- 6. Movement: runs at a fixed 120 steps a second ---------- */
const STEP = 1 / 120, limX = halfW + FIELD.apron - .5, limZ = backZ + FIELD.apron - .5;
const angleTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const want = new THREE.Vector3(), dv = new THREE.Vector3();
function movePlayer(p, dir, sprint, dt, face) {                   // dir: world direction, length 0 to 1. AI players can use this too
  p.prev.copy(p.pos); p.prevYaw = p.yaw;
  const push = dir.length();
  p.sprinting = sprint && push > .3 && !p.tired;
  p.stam = THREE.MathUtils.clamp(p.stam + (p.sprinting && p.vel.length() > tune.jog && !fun('turbo') ? -STAMINA.drain / my(p, 'stamina', .45) / (perk(p, 'lungs') ? 1.33 : 1) : STAMINA.fill * my(p, 'stamina', .3) * (push < .05 ? 1.6 : 1)) * dt, 0, 1); if (p.stam <= 0) p.tired = true; else if (p.stam > STAMINA.ready) p.tired = false;
  want.copy(dir).multiplyScalar((p.sprinting ? Math.max(tune.sprint, tune.jog) : tune.jog) * my(p, 'speed', .1) * pace(p));
  // Split the current run into speed along the new direction and sideways slide, and fix each on its own
  if (fun('turbo')) want.multiplyScalar(1.3); const grip = tune.agility / 100 * my(p, 'agility', .35) * (fun('turbo') ? 1.35 : 1) * dt, top = want.length(), vx = p.vel.x, vz = p.vel.z;
  if (push < .05) {                                         // stick let go: stop
    const v = Math.hypot(vx, vz); p.vel.multiplyScalar(v ? Math.max(0, v - ACCEL.brake * (p.thru > 0 ? .2 : 1) * grip) / v : 0);      // thru: running on after a pull
  } else {
    const nx = dir.x / push, nz = dir.z / push;
    let along = vx * nx + vz * nz, slide = vx * nz - vz * nx;
    if ((Math.abs(slide) > 4 || along < -3) && !(p.puff > 0)) { p.puff = .25; kick(p.pos, 7); if (p === player) sound.scuff(); }
    const lose = Math.min(Math.abs(slide), ACCEL.grip * (1 - .42 * Math.min(1, Math.hypot(vx, vz) / 8.4)) * grip); slide -= Math.sign(slide) * lose;
    if (along >= 0 && along < top) along = Math.min(top, along + lose * ACCEL.carry); // a cut keeps most of your speed
    const quick2 = Math.max(0, along) / 8.4, rate = (along < 0 || along > top ? ACCEL.brake : THREE.MathUtils.lerp(ACCEL.jog, ACCEL.top, Math.min(1, quick2))) * grip;      // explosive off the mark, and harder to find more the faster you go
    along += THREE.MathUtils.clamp(top - along, -rate, rate);
    p.vel.set(nx * along + nz * slide, 0, nz * along - nx * slide);
  }
  p.puff -= dt; if (p.thru > 0) p.thru -= dt;
  dv.set(p.vel.x - vx, 0, p.vel.z - vz); p.pos.addScaledVector(p.vel, dt);
  if (Math.abs(p.pos.x) > limX) { p.pos.x = Math.sign(p.pos.x) * limX; p.vel.x = 0; }
  if (Math.abs(p.pos.z) > limZ) { p.pos.z = Math.sign(p.pos.z) * limZ; p.vel.z = 0; }
  // Face where you push; lean into starts, stops and turns
  let turn = 0;
  if (face !== undefined) p.yaw += angleTo(p.yaw, face) * (1 - Math.exp(-16 * dt));
  else if (push > .05) { turn = angleTo(p.yaw, Math.atan2(dir.x, dir.z)); p.yaw += turn * (1 - Math.exp(-(19 - 6 * Math.min(1, p.vel.length() / 8.4)) * dt)); }
  const fwd = (dv.x * Math.sin(p.yaw) + dv.z * Math.cos(p.yaw)) / dt, side = (dv.x * Math.cos(p.yaw) - dv.z * Math.sin(p.yaw)) / dt;
  const ease = 1 - Math.exp(-13 * dt);
  p.lean += (THREE.MathUtils.clamp(fwd * .0115, -.32, .3) - p.lean) * ease;
  p.bank += (THREE.MathUtils.clamp(-side * .0115, -.36, .36) - p.bank) * ease;
}
/* After a catch: a couple of steps to slow down. Never over a sideline or a goal line; close to one, the player digs in or curves along it */
function lineRoom(at, v, line) { return Math.abs(at) < line && at * v > 0 ? Math.max(line - .3 - Math.abs(at), (line - Math.abs(at)) * .5) : Infinity; }
const roomX = p => lineRoom(p.pos.x, p.vel.x, halfW), roomZ = p => lineRoom(p.pos.z, p.vel.z, Math.abs(p.pos.z) < goalZ ? goalZ : backZ);
function coast(p, dt, aim) {                                 // aim: where they are looking to throw. The legs keep running, the chest turns
  p.prev.copy(p.pos); p.prevYaw = p.yaw; p.sprinting = false; p.stam = Math.min(1, p.stam + STAMINA.fill * dt);
  const vx = p.vel.x, vz = p.vel.z, v = Math.hypot(vx, vz), way = v > .3 ? Math.atan2(vx, vz) : p.yaw;
  p.slow ||= v / (.35 + .35 * Math.min(1, v / 6));           // braking worked out once, so the stop is even
  const ax = Math.max(p.slow * Math.abs(vx) / (v || 1), vx * vx / 2 / roomX(p)), az = Math.max(p.slow * Math.abs(vz) / (v || 1), vz * vz / 2 / roomZ(p));
  if (Math.max(ax, az) > 24 && v > 3 && !(p.puff > 0)) { p.puff = .3; kick(p.pos, 7); if (p === player) sound.scuff(); }
  p.puff -= dt; p.vel.set(Math.sign(vx) * Math.max(0, Math.abs(vx) - ax * dt), 0, Math.sign(vz) * Math.max(0, Math.abs(vz) - az * dt)); p.pos.addScaledVector(p.vel, dt);
  const limit = 1.2 * Math.min(1, v / 2.5), body = aim - THREE.MathUtils.clamp(angleTo(way, aim), -limit, limit);   // the feet follow the run, and come round to the throw as it ends
  p.yaw += angleTo(p.yaw, body) * (1 - Math.exp(-13 * dt)); p.twist = THREE.MathUtils.clamp(angleTo(p.yaw, aim), -1.2, 1.2);
  const fx = (p.vel.x - vx) / dt, fz = (p.vel.z - vz) / dt, ease = 1 - Math.exp(-13 * dt), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
  p.lean += (THREE.MathUtils.clamp((fx * sn + fz * cs) * .014, -.28, .2) - p.lean) * ease; p.bank += (THREE.MathUtils.clamp(-(fx * cs - fz * sn) * .009, -.25, .25) - p.bank) * ease;
  if (Math.hypot(p.vel.x, p.vel.z) < .12) { p.vel.set(0, 0, 0); p.run = false; }
}
const diveSpeed = a => a.speed ?? 5.6 + 2 * (a.pow || 0);              // a dive off a sprint carries further. One at the disc goes as fast as it needs to
function glide(p, dt) {                                      // diving, in the air, lunging or mid-juke: no steering
  const a = p.act, V = THREE.MathUtils; if (a.type === 'juke') { stepJuke(p, dt); return; }
  p.prev.copy(p.pos); p.prevYaw = p.yaw;
  if (a.type === 'dive') {
    if (a.pow === undefined) { a.pow = V.clamp((p.vel.length() - 5) / 3.4, 0, 1); if (a.at !== undefined && play.mode === 'flight') aimDive(p, a); sound.leap(heard(p)); }
    if (a.t >= DIVE.air && a.t < DIVE.air + dt) { kick(p.pos, 16, 1.2); sound.thud(); sound.slide(a.pow || 0, heard(p)); if (p === player) rumble(.6, .2, 140); }
    if (a.t < DIVE.air) p.vel.lerp(tv2.copy(a.dir).multiplyScalar(diveSpeed(a)), 1 - Math.exp(-34 * dt)); else { p.vel.multiplyScalar(Math.exp((3.5 * a.pow - 8.5) * SLIP * dt)); plough(p, dt); }
    p.yaw += angleTo(p.yaw, Math.atan2(a.dir.x, a.dir.z)) * (1 - Math.exp(-24 * dt));
  } else if (a.type === 'lunge') { if (a.t < LUNGE.go) p.vel.lerp(tv2.copy(a.dir).multiplyScalar(LUNGE.speed), 1 - Math.exp(-40 * dt)); else p.vel.multiplyScalar(Math.exp(-12 * dt)); p.yaw += angleTo(p.yaw, a.yaw) * (1 - Math.exp(-20 * dt)); }
  else if (a.type === 'jump' && a.go && a.t < a.until) p.vel.lerp(a.go, 1 - Math.exp(-13 * dt));      // up to where the disc will be
  if (a.type === 'jump' && a.t >= JUMP.off + JUMP.air) { p.vel.multiplyScalar(Math.exp(-7 * dt)); if (a.t < JUMP.off + JUMP.air + dt) { kick(p.pos, 7, .7); if (p === player) rumble(.35, .1, 90); } }
  p.lean *= Math.exp(-10 * dt); p.bank *= Math.exp(-10 * dt);
  if (p.holding && (p.air = (p.air || 0) - dt) <= 0) { const x = roomX(p) * 14, z = roomZ(p) * 14; p.vel.x = V.clamp(p.vel.x, -x, x); p.vel.z = V.clamp(p.vel.z, -z, z); }      // disc in hand: a slide stops short of the line too
  p.pos.addScaledVector(p.vel, dt); p.pos.x = V.clamp(p.pos.x, -limX, limX); p.pos.z = V.clamp(p.pos.z, -limZ, limZ);
}
/* Moves that go and get the disc. Each one works out where it will be, and sets off so that hands and disc arrive together */
function aimDive(p, a) {
  const f = play.flight, s = Math.max(.08, a.at - f.t); flightAt(f, a.at, fp); const dx = fp.x - p.pos.x, dz = fp.z - p.pos.z, d = Math.hypot(dx, dz);
  if (d > .25) a.dir.set(dx / d, 0, dz / d); a.speed = THREE.MathUtils.clamp((d - DIVE.reach) / s, 3.6, DIVE.speed * (perk(p, 'layout') ? 1.12 : 1));
}
const so = { x: 0, z: 0, t: 0, ux: 0, uz: 0 }, fq = new THREE.Vector3(), spotNow = new THREE.Vector3();
const waitOn = (p, f) => p.past && p.past.f === f ? p.past : (p.past = { f, side: 0, run: undefined });
function settleOn(p, f, need) {                             // turn round and wait for it, or take it on the run? Decided early, and only changed for a good reason
  const w = waitOn(p, f); if (w.run === undefined) w.run = need > 1.9; else if (w.run ? need < 1.2 : need > 2.8) w.run = !w.run; return w;
}
function sweet(p, f, s) {                                   // where the disc should be, seen from the body, as the hands close: in front of a player who faces it, over the shoulder and ahead of one running away. t: how long after it passes closest
  const t = Math.max(.04, f.t + s), V = THREE.MathUtils, past = waitOn(p, f); flightAt(f, t, fp); flightAt(f, t - .03, fq); let ux = (fp.x - fq.x) / .03 - p.vel.x, uz = (fp.z - fq.z) / .03 - p.vel.z; const v = Math.max(3, Math.hypot(ux, uz)); ux /= v; uz /= v;
  const yaw = past.run ? (p.vel.lengthSq() > 1 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw) : Math.atan2(-ux, -uz), sn = Math.sin(yaw), cs = Math.cos(yaw), k = V.clamp(ux * sn + uz * cs, -1, 1), q = sn * uz - cs * ux;
  if (Math.abs(q) > .3) past.side = Math.sign(q); else past.side ||= Math.sign((fp.x - p.pos.x) * uz - (fp.z - p.pos.z) * ux) || 1;      // which side of its path to be on: with the disc in front of you
  const high = V.smoothstep(fp.y, 1.7, 2.1), across = (Math.max(0, k) * .3 + Math.sqrt(1 - k * k) * .4) * (1 - .6 * high) * past.side, along = .36 * k * (1 - .5 * high);
  so.x = uz * across + ux * along; so.z = -ux * across + uz * along; so.t = V.clamp(along / v, -.09, .09); so.ux = ux; so.uz = uz; return so;
}
function standFor(p, f) {                                    // where to run so that the disc arrives in the hands and not in the ribs
  const left = f.time - f.t; if (left > .16) settleOn(p, f, flatDist(f.meet, p.pos) / Math.max(.3, left)); const o = sweet(p, f, left); return spotNow.set(THREE.MathUtils.clamp(f.meet.x - o.x, -halfW + .35, halfW - .35), 0, THREE.MathUtils.clamp(f.meet.z - o.z, -backZ + .35, backZ - .35));
}
function reachFor(p, b, c) {                                // the move for this catch, already far enough along to meet the disc on time
  const f = play.flight, k = CATCHES[b], s = Math.max(0, c.g ?? c.s), dir = faceDisc(p, f, s), a = b === 'O' ? snagAct(p, c, dir) : { type: k.type, t: 0, dur: k.time, dir }; flightAt(f, f.t + s, fp);
  a.at = f.t + s; a.t = s > k.soon ? Math.min(0, k.soon + k.slack - s) : k.soon - s;
  if (b === 'Y') { a.high = THREE.MathUtils.clamp((fp.y - 2.0) * 1.08, .2, 1.1 + Math.max(0, lift(p))); a.until = a.t + s; const dx = fp.x - dir.x * .2 - p.pos.x, dz = fp.z - dir.z * .2 - p.pos.z; a.go = new THREE.Vector3(dx, 0, dz).divideScalar(Math.max(.14, s)).clampLength(0, Math.max(5.5, p.vel.length() + 1)); }
  p.meets = { f, at: a.at, how: b === 'A' ? 'two' : 'right' }; return a;
}
function drawIn(p, f, c, dt, most) {                        // the last step or two: drift so the disc comes to the hands instead of past the shoulder
  const s = c.g; if (s > .42 || s < .02 || c.dist > 2 || committed(p)) return; const o = sweet(p, f, c.s); flightAt(f, f.t + s, fp);
  const x = fp.x - p.pos.x - p.vel.x * s - o.x, z = fp.z - p.pos.z - p.vel.z * s - o.z, d = Math.hypot(x, z); if (d < .04) return;
  const k = Math.min(most, d / s) * dt / d; p.pos.x += x * k; p.pos.z += z * k;
}
function watchIn(p, f, c) {                                  // hands and eyes: remember where the disc is going to arrive, and turn towards it
  if (c.dist === Infinity || c.s > .5 || c.dist > 1.7 || c.y > 2.75) return undefined;
  const v = p.vel.length(); if (p === player && steer.length() >= .25 && c.s > .12) settleOn(p, f, v); const o = sweet(p, f, c.s), to = Math.atan2(-o.ux, -o.uz); if (!(p.act && p.act.at !== undefined)) p.meets = { f, at: f.t + c.s + o.t, how: c.y > 2.05 ? 'right' : 'two' }; if (!waitOn(p, f).run || v < .6) return to;
  const run = Math.atan2(p.vel.x, p.vel.z), off = angleTo(run, to), most = v > 6 ? .5 : 1; return Math.abs(off) > 2.1 ? run : run + THREE.MathUtils.clamp(off, -most, most);
}
const committed = p => p.act && p.act.t >= 0 && (p.act.type === 'dive' || p.act.type === 'jump' || p.act.type === 'juke' || p.act.type === 'lunge');
const steer = new THREE.Vector3();

/* Jukes: flick the right stick. Sideways is a side step, forward a burst, back a stop and cut */
let flickReady = true;
const flick = new THREE.Vector3();
function readFlick() {                                      // true once per flick, with its world direction in `flick`
  const { x, y } = input.look, m = Math.hypot(x, y); if (m < .35) { flickReady = true; return false; }
  if (!flickReady || m < .7) return false; flickReady = false;
  const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw); flick.set(sx * y - sz * x, 0, sz * y + sx * x).normalize(); return true;
}
function padJuke(p, defending, mine) {                       // without the disc, B jukes the way you push. On defense it is your swat, and with a pass on the way it is your jumping catch
  const c = play.contact; if (!input.pressed.B || defending || mine || (play.mode === 'flight' && p !== play.flight.thrower && (play.flight.target === p || (c && c.dist < 2)))) return false;
  if (steer.length() > .25) flick.copy(steer).normalize(); else flick.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); return true;
}
const sly = p => perk(p, 'ankles') ? .25 : 0;
function juke(p, dir) {
  const j = p.act; if ((led9(p) || p.spin) && j && j.type === 'juke' && j.kind !== 'spin' && j.t > .03 && p.stam > STAMINA.juke * .7) {      // a second press on top of the first: spin right round and keep going
    p.act = { ...j, kind: 'spin', t: 0, dur: .44, dir: dir.clone(), side: j.side || 1 }; p.stam -= STAMINA.juke * .7; kick(p.pos, 12); sound.scuff(); sound.whirl(heard(p)); if (rivals(p).some(q => flatDist(q.pos, p.pos) < 3)) wow(.45, p.side);
    for (const q of all) if (q.side !== p.side && flatDist(q.pos, p.pos) < 4 && Math.random() < .95 - .35 * defSkill(q) + sly(p)) q.fooled = perk(p, 'ankles') ? 1.05 : .8; return;
  }
  if (p.cool > 0 || p.act || p.stam < STAMINA.juke) return;
  const v = p.vel.length(), hx = v > 1 ? p.vel.x / v : Math.sin(p.yaw), hz = v > 1 ? p.vel.z / v : Math.cos(p.yaw), ahead = dir.x * hx + dir.z * hz, kind = ahead > .7 ? 'burst' : ahead < -.7 ? 'stop' : 'side';
  p.act = { type: 'juke', kind, t: 0, dur: kind === 'burst' ? .4 : kind === 'side' ? .24 : .2, dir: dir.clone(), hx, hz, v, side: Math.sign(dir.x * Math.cos(p.yaw) - dir.z * Math.sin(p.yaw)) };
  p.cool = JUKE.cool / my(p, 'agility', .35); p.stam = Math.max(0, p.stam - STAMINA.juke); kick(p.pos, 9);
  for (const q of all) if (q.side !== p.side && !led9(q) && flatDist(q.pos, p.pos) < 3.6 && Math.random() < .85 - .4 * defSkill(q) + sly(p)) q.fooled = (kind === 'burst' ? .3 : .5) * (perk(p, 'ankles') ? 1.3 : 1);      // nearby defenders lose track of you for a moment
}
function stepJuke(p, dt) {
  p.prev.copy(p.pos); p.prevYaw = p.yaw; const a = p.act;
  if (a.kind === 'side') p.vel.set(a.dir.x * JUKE.side + a.hx * a.v * .45, 0, a.dir.z * JUKE.side + a.hz * a.v * .45);
  else if (a.kind === 'spin') p.vel.set(a.dir.x * 3 + a.hx * a.v * .75, 0, a.dir.z * 3 + a.hz * a.v * .75).clampLength(0, tune.sprint);
  else if (a.kind === 'burst') p.vel.set(a.dir.x, 0, a.dir.z).multiplyScalar(tune.sprint * JUKE.burst);
  else p.vel.multiplyScalar(Math.exp(-22 * dt));
  if (a.kind === 'burst') p.yaw += angleTo(p.yaw, Math.atan2(a.dir.x, a.dir.z)) * (1 - Math.exp(-18 * dt));
  p.pos.addScaledVector(p.vel, dt); p.pos.x = THREE.MathUtils.clamp(p.pos.x, -limX, limX); p.pos.z = THREE.MathUtils.clamp(p.pos.z, -limZ, limZ);
}

/* Fakes: flick the left stick hard one way, then the other. Markers bite less each time */
const shake = { yaw: 0, at: -9, clock: 0, used: 0 };
function readShake(dt) {
  shake.clock += dt; const m = Math.hypot(input.move.x, input.move.y); if (m < .85) return;
  const yaw = Math.atan2(steer.x, steer.z);
  if (shake.clock - shake.at < .32 && Math.abs(angleTo(shake.yaw, yaw)) > 1.9) { fake(player, shake.yaw); shake.at = -9; return; }
  shake.yaw = yaw; shake.at = shake.clock;
}
function fake(p, yaw, pump) {
  if (p.act) return; p.act = { type: pump ? 'pump' : 'fake', t: 0, dur: pump ? .4 : .38, side: Math.sign(angleTo(p.yaw, yaw)) || 1 };
  const chance = Math.max(.12, (.95 - .3 * skill()) - .3 * shake.used++) + sly(p); let bites = 0;
  for (const q of all) if (q.side !== p.side && !led9(q) && Math.random() < chance) {
    if (flatDist(q.pos, p.pos) < 3.6) { q.bit = .65; q.bitDir = yaw; bites++; } else if (pump && flatDist(q.pos, p.pos) < 25) q.fooled = .3; }
  if (bites) { call('Faked out!'); if (p.side === 'home') note('fooled'); }
}

/* ---------- 6b. Disc and throwing ---------- */
const disc = new THREE.Group(), spinner = new THREE.Group(); disc.add(spinner);   // disc tilts, spinner turns inside it
{
  const pts = [[0, .03], [.13, .03], [.18, .018], [.2, -.015], [.185, -.022]].map(([x, y]) => new THREE.Vector2(x, y));
  const top = mesh(new THREE.LatheGeometry(pts, 32), mat('#ffffff', { side: THREE.DoubleSide, emissive: '#5a5a55' })), at = top.geometry.attributes.position, uv = top.geometry.attributes.uv; for (let i = 0; i < at.count; i++) uv.setXY(i, .5 + at.getX(i) / .41, .5 - at.getZ(i) / .41);      // painted from straight above
  const band = new THREE.Mesh(new THREE.RingGeometry(.08, .12, 28, 1, 0, 5), new THREE.MeshBasicMaterial({ color: COLORS.home })); band.rotation.x = -Math.PI / 2; band.position.y = .034;
  const rim = new THREE.Mesh(new THREE.RingGeometry(.165, .18, 32), band.material); rim.rotation.x = -Math.PI / 2; rim.position.y = .0235;
  spinner.add(top, band, rim); ink(top); spinner.scale.setScalar(1.3); spinner.userData = { top, marks: [band, rim] };
}
/* The designs, painted on a round canvas. Each one leaves its own trail */
const TRAILS = ['#ffe03a', '#ff5a3c', 'rainbow', '#ff8a1f', 'rainbow', '#ffe03a', '#ffe03a', '#fffdf2', '#ffb02e', '#5cff4a', '#d8e6ff', '#ffd23a', '#ff8ac8', '#ff5a3c', '#b98cff', 'rainbow', '#ffe03a', '#fffdf2', '#ffe03a', '#ffc83a'], arts = [];
function discArt(kind) {
  if (!kind) return null; if (arts[kind]) return arts[kind]; const [c, g] = canvas2d(512, 512), T = Math.PI * 2, C = 256, ring = (r, w, s) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.arc(C, C, r, 0, T); g.stroke(); }, dot = (x, y, r, s) => { g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); }, fill = s => { g.fillStyle = s; g.fillRect(0, 0, 512, 512); }, words = (t, y, size, s) => { g.font = `800 ${size}px "Barlow Condensed",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s; g.fillText(t, C, y); }, r = dice(kind * 977), wheel = (n, f) => { for (let i = 0; i < n; i++) { g.fillStyle = f(i / n); g.beginPath(); g.moveTo(C, C); g.arc(C, C, 300, i / n * T, (i + 1.3) / n * T); g.fill(); } };
  if (kind === 1) { fill('#17161c'); for (let i = 0; i < 26; i++) ring(100 + i * 5.6, 1.6, i % 7 === 3 ? '#4d4b58' : '#2d2b35'); for (const a of [.5, .5 + Math.PI]) { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(C, C); g.arc(C, C, 250, a, a + .5); g.fill(); } dot(C, C, 92, '#ff5a2e'); ring(80, 4, '#ffe03a'); words('STALL 10', C - 32, 44, '#fffdf2'); words('SIDE A', C + 40, 26, '#fffdf2'); dot(C, C, 10, '#17161c'); }
  else if (kind === 2) { wheel(180, u => `hsl(${(u * 1080) % 360} 85% ${76 + 12 * Math.sin(u * T * 4)}%)`); g.globalAlpha = .45; wheel(90, u => `hsl(0 0% ${70 + 30 * Math.abs(Math.sin(u * T))}%)`); g.globalAlpha = 1; ring(238, 10, '#dfe6f2'); dot(C, C, 74, '#eef2fa'); ring(74, 5, '#a9b4cc'); dot(C, C, 34, '#8f9ab5'); ring(34, 5, '#fff'); }
  else if (kind === 3) { fill('#18151a'); for (const [n, a, b, s] of [[15, 250, 118, '#e2301c'], [15, 252, 152, '#ff7a1a'], [15, 254, 190, '#ffd23a']]) { g.fillStyle = s; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const t = i / n / 2 * T, q = i % 2 ? b + r(26) : a - 14, t0 = (i - .5) / n / 2 * T; if (!i) g.moveTo(C + Math.cos(t) * q, C + Math.sin(t) * q); else g.quadraticCurveTo(C + Math.cos(t0 + .1) * (i % 2 ? a - 30 : b + 40), C + Math.sin(t0 + .1) * (i % 2 ? a - 30 : b + 40), C + Math.cos(t) * q, C + Math.sin(t) * q); } g.arc(C, C, 300, T, 0, true); g.fill('evenodd'); } words('10', C + 6, 150, '#fffdf2'); }
  else if (kind === 4) { const H = ['#ff4f7b', '#ff9a2e', '#ffe03a', '#3ecf6a', '#2d9bff', '#8a4dff'], img = g.createImageData(512, 512), rgb = H.map(h => new THREE.Color(h).convertLinearToSRGB()); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const dx = x - C, dy = y - C, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), v = ((a / T * 6 + l * .017 + .28 * Math.sin(a * 9 + l * .06) + .1 * Math.sin(l * .19)) % 6 + 6) % 6, i = Math.floor(v), u = Math.min(1, Math.max(0, (v - i - .3) / .5)), p = rgb[i], q = rgb[(i + 1) % 6], w = .1 + .16 * Math.max(0, Math.sin(a * 13 - l * .09)), o = (y * 512 + x) * 4; for (const [k, m] of [[0, 'r'], [1, 'g'], [2, 'b']]) img.data[o + k] = 255 * ((p[m] + (q[m] - p[m]) * u) * (1 - w) + w); img.data[o + 3] = 255; } g.putImageData(img, 0, 0); }
  else if (kind === 5) { fill('#ffd91f'); ring(236, 14, '#1c1a14'); for (const s of [-1, 1]) { g.fillStyle = '#1c1a14'; g.beginPath(); g.ellipse(C + s * 62, C - 62, 21, 44, 0, 0, T); g.fill(); } g.lineCap = 'round'; g.lineWidth = 20; g.strokeStyle = '#1c1a14'; g.beginPath(); g.arc(C, C + 4, 132, .25, Math.PI - .25); g.stroke(); }
  else if (kind === 6) { fill('#fffdf2'); ring(232, 22, '#1b2350'); g.fillStyle = '#ff4a2e'; g.beginPath(); g.moveTo(C, C); g.arc(C, C, 214, -Math.PI / 2 - T / 10, -Math.PI / 2); g.fill(); for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + (i - .5) / 10 * T; g.save(); g.translate(C + Math.cos(a) * 172, C + Math.sin(a) * 172); g.rotate(a + Math.PI / 2); g.font = '800 62px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = i === 10 ? '#fffdf2' : '#1b2350'; g.fillText(i, 0, 0); g.restore(); } dot(C, C, 96, '#1b2350'); words('STALL', C + 4, 74, '#ffe03a'); }
  else if (kind === 7) { fill('#fffdf2'); g.fillStyle = '#17161c'; for (let k = 0; k < 6; k++) for (let i = 0; i < 16; i++) if ((i + k) % 2) { const a = 70 + k * 31, b = a + 31; g.beginPath(); g.arc(C, C, b, i / 16 * T, (i + 1) / 16 * T); g.arc(C, C, a, (i + 1) / 16 * T, i / 16 * T, true); g.fill(); } dot(C, C, 70, '#ff4a2e'); words('10', C + 4, 96, '#fffdf2'); }
  else if (kind === 8) { fill('#c97a35'); dot(C, C, 218, '#e2502a'); dot(C, C, 206, '#ffcf52'); for (let i = 0; i < 60; i++) { const a = r(628) / 100, l = r(196); dot(C + Math.cos(a) * l, C + Math.sin(a) * l, 6 + r(16), ['#ffe08a', '#ffc23a', '#f7b02e'][i % 3]); } for (let i = 0; i < 13; i++) { const a = i * 2.4, l = 52 + (i * 47) % 128, x = C + Math.cos(a) * l, y = C + Math.sin(a) * l; dot(x, y, 28, '#a52a1c'); dot(x, y, 24, '#cf3a26'); dot(x - 7, y - 6, 5, '#e8694c'); } for (let i = 0; i < 16; i++) { g.fillStyle = '#3f9b3a'; g.save(); g.translate(C + Math.cos(i * 1.9) * (40 + (i * 61) % 150), C + Math.sin(i * 1.9) * (40 + (i * 61) % 150)); g.rotate(i); g.fillRect(-12, -4, 24, 8); g.restore(); } }
  else if (kind === 9) { fill('#0f2417'); for (const q of [236, 196, 156]) { ring(q, 20, '#2fdd35'); ring(q, 8, '#c9ffb8'); } dot(C, C, 112, '#38ee3c'); words('10', C + 6, 150, '#0f2417'); }
  else if (kind === 10) { wheel(120, u => `hsl(215 14% ${58 + 30 * Math.abs(Math.sin(u * T * 1.5))}%)`); dot(C, C, 196, '#262a33'); for (let i = 0; i < 5; i++) { const a = i / 5 * T - Math.PI / 2; g.save(); g.translate(C, C); g.rotate(a); const q = g.createLinearGradient(0, -34, 0, 34); q.addColorStop(0, '#ffffff'); q.addColorStop(.5, '#aeb8c9'); q.addColorStop(1, '#6c7688'); g.fillStyle = q; g.beginPath(); g.moveTo(30, -20); g.lineTo(204, -40); g.lineTo(204, 40); g.lineTo(30, 20); g.fill(); g.restore(); } ring(204, 18, '#e9eef7'); ring(192, 3, '#5a6374'); dot(C, C, 58, '#dfe5ef'); ring(58, 6, '#6c7688'); words('10', C + 3, 74, '#1b2350'); }
  else if (kind === 12) { fill('#c98a4a'); dot(C, C, 250, '#d79a58'); g.fillStyle = '#ff7fbe'; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * T, q = 218 + 9 * Math.sin(a * 9 + 1) + 6 * Math.sin(a * 5); g[i ? 'lineTo' : 'moveTo'](C + Math.cos(a) * q, C + Math.sin(a) * q); } g.fill(); g.globalAlpha = .35; g.lineWidth = 16; g.strokeStyle = '#fff'; g.beginPath(); g.arc(C, C, 168, 3.6, 5.1); g.stroke(); g.globalAlpha = 1; for (let i = 0; i < 74; i++) { const a = i * 2.399, l = 104 + r(100); g.save(); g.translate(C + Math.cos(a) * l, C + Math.sin(a) * l); g.rotate(r(628) / 100); g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = ['#fffdf2', '#ffe03a', '#38c8ff', '#7a3fe0', '#37d26a'][i % 5]; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); g.restore(); } dot(C, C, 78, '#d79a58'); dot(C, C, 62, '#fffdf2'); words('10', C + 4, 80, '#e0408f'); }
  else if (kind === 13) { fill('#23232b'); ring(238, 26, '#3a3a46'); for (let i = 0; i < 8; i++) { const a = i / 8 * T; dot(C + Math.cos(a) * 236, C + Math.sin(a) * 236, 9, '#c9ced9'); dot(C + Math.cos(a) * 236, C + Math.sin(a) * 236, 4, '#5b6070'); } ring(208, 24, '#ff4a2e'); dot(C, C, 192, '#17171d'); for (let i = 0; i < 9; i++) ring(98 + i * 11, 4, i % 2 ? '#34343f' : '#24242d'); g.globalAlpha = .16; for (const a of [-2.3, .84]) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(C, C); g.arc(C, C, 190, a, a + .55); g.fill(); } g.globalAlpha = 1; dot(C, C, 84, '#d9dee8'); dot(C, C, 76, '#ffd23a'); words('10', C + 5, 104, '#17171d'); }
  else if (kind === 14) { fill('#140b38'); for (let i = 0; i < 260; i++) { const u = i / 260, arm = i % 2 * Math.PI, a = u * 7.6 + arm, l = 24 + u * 226; const q = g.createRadialGradient(C + Math.cos(a) * l, C + Math.sin(a) * l, 0, C + Math.cos(a) * l, C + Math.sin(a) * l, 46); q.addColorStop(0, ['rgba(255,110,205,.24)', 'rgba(120,120,255,.24)', 'rgba(70,205,255,.2)'][Math.floor(u * 2.99)]); q.addColorStop(1, 'rgba(20,11,56,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); } for (let i = 0; i < 150; i++) { const a = r(628) / 100, l = 30 + r(216); dot(C + Math.cos(a) * l, C + Math.sin(a) * l, 1 + r(4) * .8, i % 6 ? '#ffffff' : '#ffe9a8'); } const q = g.createRadialGradient(C, C, 0, C, C, 92); q.addColorStop(0, '#fffdf2'); q.addColorStop(.35, '#ffd9f2'); q.addColorStop(1, 'rgba(255,150,230,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); words('10', C + 4, 88, '#3a1a7a'); }
  else if (kind === 15) { fill('#5c6680'); const rows = [[248, 26], [212, 22], [176, 19], [140, 15], [104, 11], [68, 7]]; rows.forEach(([o, n], k) => { const off = k * .13; for (let i = 0; i < n; i++) { const a = i / n * T + off, b = a + T / n * .9, m = (a + b) / 2, glow = Math.max(0, Math.cos(m - 3.9)) * .55 + .45 * (r(100) / 100), hue = r(10) < 3 ? [320, 195, 48, 270][r(4)] : 0; g.fillStyle = hue ? `hsl(${hue} 88% ${58 + glow * 24}%)` : `hsl(222 ${18 - glow * 10}% ${48 + glow * 50}%)`; g.beginPath(); g.arc(C, C, o, a, b); g.arc(C, C, o - 32, b, a, true); g.fill(); } }); dot(C, C, 33, '#f4f7ff'); g.fillStyle = '#fff'; for (const [x, y, z] of [[150, 150, 34], [372, 208, 22], [212, 392, 18]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * T, q = i % 2 ? z * .16 : z; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); } }
  else if (kind === 16) { wheel(20, u => Math.round(u * 20) % 2 ? '#2a1a8a' : '#3a26b4'); ring(236, 20, '#ffd23a'); const star = (R, q, s) => { g.fillStyle = s; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * T - Math.PI / 2, l = i % 2 ? R * q : R; g[i ? 'lineTo' : 'moveTo'](C + Math.cos(a) * l, C + Math.sin(a) * l); } g.closePath(); g.fill(); }; star(214, .46, '#ff4a2e'); star(186, .46, '#ffd23a'); star(150, .46, '#fff3b0'); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * T - Math.PI / 2; g.save(); g.translate(C + Math.cos(a) * 182, C + Math.sin(a) * 182); g.fillStyle = '#fffdf2'; g.beginPath(); for (let k = 0; k < 10; k++) { const b = k / 10 * T - Math.PI / 2, l = k % 2 ? 11 : 25; g[k ? 'lineTo' : 'moveTo'](Math.cos(b) * l, Math.sin(b) * l); } g.fill(); g.restore(); } words('10', C + 8, 118, '#2a1a8a'); }
  else if (kind === 17) { fill('#15151b'); for (let i = 0; i < 5; i++) ring(246 - i * 7, 5, i % 2 ? '#22222b' : '#1b1b23'); g.globalAlpha = .2; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(168, 128, 92, 44, -.7, 0, T); g.fill(); g.globalAlpha = 1; dot(C, C, 118, '#fffdf2'); ring(118, 5, '#2b2b36'); g.save(); g.lineWidth = 21; g.strokeStyle = '#15151b'; for (const [y, q] of [[C - 36, 29], [C + 33, 37]]) { g.beginPath(); g.ellipse(C, y, q, q * .92, 0, 0, T); g.stroke(); } g.restore(); }
  else if (kind === 18) { wheel(24, u => Math.round(u * 24) % 2 ? '#3d1d9e' : '#4a26bb'); ring(238, 16, '#ffe03a'); for (const [k, s, w] of [[1.13, '#1c0c58', 0], [1, '#ffe03a', 0], [.7, '#fff6b8', 0]]) { g.fillStyle = s; g.beginPath(); [[34, -214], [-108, 30], [-14, 30], [-46, 214], [112, -44], [18, -44], [84, -214]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](C + x * k, C + y * k)); g.closePath(); g.fill(); } for (const [x, y, z] of [[118, 170, .5], [392, 330, .62]]) { g.fillStyle = '#7fe9ff'; g.beginPath(); [[14, -80], [-40, 12], [-6, 12], [-18, 80], [42, -16], [8, -16], [32, -80]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * z, y + b * z)); g.fill(); } }
  else if (kind === 19) { wheel(16, u => Math.round(u * 16) % 2 ? '#8f1230' : '#a4173a'); ring(236, 20, '#ffc83a'); ring(214, 4, '#ffe9a0'); for (const [k, s] of [[1.12, '#5a0a1e'], [1, '#ffc83a']]) { g.fillStyle = s; g.beginPath(); [[-140, 88], [-156, -76], [-78, 4], [0, -124], [78, 4], [156, -76], [140, 88]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](C + x * k, C + 8 + y * k)); g.closePath(); g.fill(); } g.fillStyle = '#fff0b4'; g.fillRect(C - 138, C + 62, 276, 22); for (const [x, y, q, s] of [[-156, -78, 17, '#fff0b4'], [0, -126, 20, '#fff0b4'], [156, -78, 17, '#fff0b4'], [0, 34, 19, '#ff3e5f'], [-72, 42, 13, '#38c8ff'], [72, 42, 13, '#38c8ff']]) dot(C + x, C + 8 + y, q, s); }
  else { wheel(120, u => `hsl(44 88% ${48 + 26 * Math.abs(Math.sin(u * T * 2))}%)`); ring(226, 8, '#fff3b0'); ring(150, 5, '#a86c10'); words('STALL', C - 46, 96, '#7a4a06'); words('10', C + 50, 116, '#7a4a06'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return arts[kind] = t;
}
const discPics = []; discPic = kind => { if (discPics[kind]) return discPics[kind]; const [c, g] = canvas2d(144, 144), t = discArt(kind);      // the picture in the wardrobe
  if (t) g.drawImage(t.image, 0, 0, 144, 144); else { g.fillStyle = '#fffdf2'; g.fillRect(0, 0, 144, 144); g.strokeStyle = COLORS.home; g.lineWidth = 9; g.beginPath(); g.arc(72, 72, 58, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#d9d6c6'; for (const r of [44, 38, 32]) { g.beginPath(); g.arc(72, 72, r, 0, 7); g.stroke(); } } return discPics[kind] = c.toDataURL('image/webp', .9); };
let trailHue = TRAILS[0];
function dressDisc(kind, who = spinner) { const { top, marks } = who.userData, m = top.material, t = discArt(kind); m.map = m.emissiveMap = t; m.emissive.set(kind === 9 ? '#b8b8b8' : '#5a5a55'); m.needsUpdate = true; for (const q of marks) q.visible = !t; if (who === spinner) trailHue = TRAILS[kind]; }
const showDisc = new THREE.Group(); showDisc.visible = false; scene.add(showDisc);      // the one that turns next to you while you choose
{ const s = spinner.clone(true), [top, band, rim] = s.children; top.material = top.material.clone(); s.userData = { top, marks: [band, rim] }; showDisc.add(s); showDisc.scale.setScalar(1.9); showDisc.rotation.order = 'YXZ'; }
document.fonts?.ready?.then(() => { arts.length = 0; dressDisc(myDisc()); });      // the lettering, once it is there
const myDisc = () => fullLook((match ? match.looks[0][0].look : prefs.look) || {}).disc; dressDisc(myDisc());
const decal = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; };
const targetRing = decal(new THREE.RingGeometry(.62, .82, 40), '#35e0ff', .95);   // teammate you would throw to
const leadMark = decal(new THREE.RingGeometry(.28, .4, 28), '#35e0ff', .75);      // where the disc would meet them
/* The disc in the air: a ring straight below it with a thin line up to it, arrows on the grass along the way it is going, and a target where it comes down */
const COURSE = 28, flatMark = (size, draw) => { const [c, k] = canvas2d(256, 256); k.translate(128, 128); draw(k, (r, w, color) => { k.lineWidth = w; k.strokeStyle = color; k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke(); }); const m = decal(new THREE.PlaneGeometry(size, size), '#ffffff', 1), t = m.material.map = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return m; };
const under = flatMark(1.2, (k, hoop) => { hoop(88, 52, COLORS.ink); hoop(88, 30, '#fff'); k.fillStyle = COLORS.ink; k.beginPath(); k.arc(0, 0, 32, 0, 7); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.arc(0, 0, 21, 0, 7); k.fill(); });
const airTarget = flatMark(2.7, (k, hoop) => { hoop(98, 34, COLORS.ink); hoop(98, 21, '#fff'); k.lineJoin = 'round'; for (let i = 0; i < 4; i++) { k.rotate(Math.PI / 2); k.beginPath(); k.moveTo(-17, -72); k.lineTo(17, -72); k.lineTo(0, -38); k.closePath(); k.lineWidth = 11; k.strokeStyle = COLORS.ink; k.stroke(); k.fillStyle = '#fff'; k.fill(); } });
const airRing = flatMark(2.7, (k, hoop) => { hoop(112, 11, COLORS.ink); hoop(112, 6, '#fff'); });
const airLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); airLine.visible = false; scene.add(airLine);
const airGlow = (() => { const [c, k] = canvas2d(64, 64), g = k.createLinearGradient(0, 0, 0, 64), e = k.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); for (const [at, a] of [[0, 0], [.32, 1], [.68, 1], [1, 0]]) e.addColorStop(at, `rgba(0,0,0,${a})`); k.globalCompositeOperation = 'destination-in'; k.fillStyle = e; k.fillRect(0, 0, 64, 64);      // a soft beam that always faces you
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.6).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; })();
const airArrows = (() => { const [c, k] = canvas2d(128, 128); k.lineJoin = k.lineCap = 'round'; for (const [w, color] of [[46, COLORS.ink], [26, '#fff']]) { k.lineWidth = w; k.strokeStyle = color; k.beginPath(); k.moveTo(28, 86); k.lineTo(64, 46); k.lineTo(100, 86); k.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.95, .95).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .92, depthWrite: false }), COURSE); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
const airPath = { of: null, n: 0, x: [], z: [], yaw: [], t: [] }, wayP = new THREE.Vector3(), wayS = new THREE.Vector3(), wayQ = new THREE.Quaternion(), wayM = new THREE.Matrix4(), airMarks = [under, airTarget, airRing, airLine, airGlow, airArrows];
function planPath(f) {                                    // arrows every metre and a half, counted back from where it comes down
  airPath.of = f; airPath.n = 0; let x = 0, z = 0, run = -.6; const N = 90, step2 = Math.max(1.5, (f.D || 10) / (COURSE - 3));
  for (let i = N; i >= 0; i--) { const t = f.time * i / N; flightAt(f, t, wayP); if (i < N) { const dx = x - wayP.x, dz = z - wayP.z, l = Math.hypot(dx, dz); run += l; if (run >= step2 && airPath.n < COURSE) { run = 0; const j = airPath.n++; airPath.x[j] = wayP.x; airPath.z[j] = wayP.z; airPath.yaw[j] = Math.atan2(dx, dz); airPath.t[j] = t; } } x = wayP.x; z = wayP.z; }
}
function drawAir(now) {
  const f = play.mode === 'flight' ? play.flight : null; for (const m of airMarks) m.visible = !!f; if (!f) return;
  if (airPath.of !== f) planPath(f); const p = disc.position, left = f.time - f.t, home = f.thrower.side === 'home', color = home ? '#ffe03a' : '#7fe9ff', h = Math.max(.02, p.y - .1), ahead2 = left > -.05;
  under.position.set(p.x, .085, p.z); under.scale.setScalar(.85 + Math.min(.5, h * .13)); airLine.position.set(p.x, .08, p.z); airLine.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); airLine.scale.set(Math.max(.02, camera.position.distanceTo(p) * .0026), h, 1); airLine.visible = h > .25;
  airTarget.visible = airRing.visible = airGlow.visible = airArrows.visible = ahead2; if (!ahead2) return;
  const come = lim(left / 1.3, 0, 1), beat = 1 + .04 * Math.sin(now / 90); airTarget.position.set(f.spot.x, .075, f.spot.z); airTarget.scale.setScalar(beat); airTarget.material.color.set(color); airRing.position.set(f.spot.x, .08, f.spot.z); airRing.scale.setScalar(1 + 1.25 * come); airRing.material.opacity = left < 1.3 ? .95 : 0; airGlow.position.set(f.spot.x, .06, f.spot.z); airGlow.rotation.y = Math.atan2(camera.position.x - f.spot.x, camera.position.z - f.spot.z); airGlow.material.color.set(color); airGlow.material.opacity = (.34 + .16 * (1 - come)) * lim((flatDist(player.pos, f.spot) - .7) / 3.2, .1, 1);      /* the glow clears as you get there, so you can see the catch */
  airArrows.material.color.set(color); for (let i = 0; i < COURSE; i++) { const s = i < airPath.n ? lim((airPath.t[i] - f.t - .02) * 9, 0, 1) : 0; airArrows.setMatrixAt(i, wayM.compose(wayP.set(airPath.x[i] || 0, .07, airPath.z[i] || 0), wayQ.setFromAxisAngle(UP, airPath.yaw[i] || 0), wayS.setScalar(s || .0001))); } airArrows.instanceMatrix.needsUpdate = true;
}
const spotRings = Array.from({ length: 7 }, () => decal(new THREE.RingGeometry(.5, .72, 32), '#ffe03a', .95)), spotArrow = new THREE.Shape([[-.09, 0], [-.09, .82], [-.3, .82], [0, 1], [.3, .82], [.09, .82], [.09, 0]].map(([x, y]) => new THREE.Vector2(x, y))), spotArrows = spotRings.map(() => decal(new THREE.ShapeGeometry(spotArrow), '#ffe03a', .6));
const aimArrow = (() => {                                 // where you are pointing: chevrons that run outward from your feet into an arrowhead
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, extensions: { derivatives: true }, uniforms: { clock: { value: 0 }, tone: { value: new THREE.Color(SNOW ? '#ff8a00' : '#ffe45c') }, line: { value: new THREE.Color(COLORS.ink) } },
    vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float clock; uniform vec3 tone, line; varying vec2 q;
void main() {
  float x = abs(q.x), w = .012 + fwidth(q.y), head = max((q.y - 5.) * .42 + x * .908, 4.05 + x * .42 - q.y), body = fract((q.y + x * .75 - clock * 2.4) / .62), wide = .13 + .045 * (q.y - .8);      // head: how far outside the arrowhead you are
  float chevron = smoothstep(.0, w * 2., body) * (1. - smoothstep(.5 - w * 2., .5, body)) * (1. - smoothstep(wide - w, wide + w, x)) * smoothstep(.9, 2.6, q.y) * (1. - smoothstep(3.75, 3.95, q.y + x * .4));
  float inside = 1. - smoothstep(-w, w, head), rim = 1. - smoothstep(.055 - w, .055 + w, head); vec3 c = mix(line, mix(tone, vec3(1.), .25 * smoothstep(4.1, 4.9, q.y)), max(inside, chevron)); float a = max(rim * .95, chevron * .85); if (a < .01) discard; gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.6).translate(0, 2.9, 0), m), g = new THREE.Group(); o.rotation.x = -Math.PI / 2; o.scale.set(1.35, 1.25, 1); o.renderOrder = 2; g.add(o); g.visible = false; g.clock = m.uniforms.clock; scene.add(g); return g; })();

const DOTS = 18, dots = new THREE.InstancedMesh(airArrows.geometry, airArrows.material.clone(), DOTS); dots.frustumCulled = false; dots.visible = false; scene.add(dots);
const shape = { from: null, dir: new THREE.Vector3() }, dotTurn = new THREE.Quaternion(), dotQ = new THREE.Vector3(), dotM = new THREE.Matrix4(), dotS = new THREE.Vector3(), dotP = new THREE.Vector3();
function drawPath(on) {                                     // arrows along the ground: where this throw would fly right now, bend included
  dots.visible = on; if (!on) return;
  const t = play.target, D = t ? play.leadDist : Math.max(8, powerToDist(play.power)), yaw = t ? play.leadYaw : play.aim;
  Object.assign(shape, flightShape(D, play.type, play.bend, play.loft)); shape.from = player.root.position; shape.dir.set(Math.sin(yaw), 0, Math.cos(yaw));
  const n = Math.min(DOTS, Math.max(4, Math.round(D / 1.7))), slide = performance.now() / 420 % 1; for (let i = 0; i < DOTS; i++) { const u = (i + .6 + slide) / (n + .6); if (u > 1) { dots.setMatrixAt(i, dotM.makeScale(0, 0, 0)); continue; } flightAt(shape, shape.time * Math.min(1, u + .02), dotQ); flightAt(shape, shape.time * u, dotP); const y = dotP.y; dotP.y = .06; dotTurn.setFromAxisAngle(UP, Math.atan2(dotQ.x - dotP.x, dotQ.z - dotP.z)); dots.setMatrixAt(i, dotM.compose(dotP, dotTurn, dotS.setScalar((.5 + Math.min(.5, y * .16)) * Math.min(1, u * 7, (1 - u) * 9)))); }   // bigger: the disc is higher there
  dots.material.color.set(t ? '#7fe9ff' : SNOW ? '#ff8a00' : '#ffe45c'); dots.instanceMatrix.needsUpdate = true;
}

const TRAIL = 22, trailPts = [], trailPos = new Float32Array(TRAIL * 6), trailCol = new Float32Array(TRAIL * 8);
const trailGeo = new THREE.BufferGeometry(), trailIdx = [];
for (let i = 0; i < TRAIL - 1; i++) { const n = i * 2; trailIdx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
for (let i = 0; i < TRAIL; i++) trailCol.set([1, 1, 1, .85 * (1 - i / (TRAIL - 1)), 1, 1, 1, .85 * (1 - i / (TRAIL - 1))], i * 8);
trailGeo.setIndex(trailIdx); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 4));
const trailUv = new Float32Array(TRAIL * 4); for (let i = 0; i < TRAIL; i++) trailUv.set([-1, i / (TRAIL - 1), 1, i / (TRAIL - 1)], i * 4); trailGeo.setAttribute('way', new THREE.BufferAttribute(trailUv, 2));
const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); trailMat.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 way; varying vec2 vWay;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = way;');      // air streaming off the rim: two bright lines with a thin veil between them, white at the disc and fading behind it
  sh.fragmentShader = 'varying vec2 vWay;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'float e9 = abs(vWay.x), k9 = 1. - vWay.y; diffuseColor.rgb = mix(diffuse, vec3(1.), .75 * k9 * k9 * k9); diffuseColor.a = k9 * (.16 + .74 * smoothstep(.42, .8, e9) * (1. - smoothstep(.86, 1., e9)));'); };
const trail = new THREE.Mesh(trailGeo, trailMat); trail.frustumCulled = false; scene.add(trail);

// mode: held (someone has it), flight, ground (just went dead), loose (go and pick it up), scored, off (running without the disc)
const play = { mode: 'off', side: 'home', holder: null, wait: 0, power: 0, charging: false, aim: player.yaw, target: null, lead: new THREE.Vector3(), leadDist: 0, showMeter: 0,
  pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), flight: null, contact: null, contested: false, hot: [], early: new Set(), easy: null, flair: false, took: 0, stopped: 0, asked: 0, linger: 0, fresh: 9, wound: 0, let: false, quick: false, tryAt: null, why: '', snap: 0, snapFrom: new THREE.Vector3(),
  lookAt: 0, lookOn: null, stall: STALL, stallPaused: false,                         // stallPaused: for the play screen and the pull later
  thrown: 0, complete: 0, turnovers: 0, passes: 0, clock: 0, settle: 0, dropped: false, spiked: false, scorer: null, fade: 0, force: 1,
  type: 'X', bend: 0, loft: 0,                              // the throw being charged, and what the right stick is doing to it
  ai: { wait: 1, charge: 0, lead: new THREE.Vector3(), dist: 0 } };
const level = () => { if (duo.vs) return .6; const s = (match ? match.skill : tune.skill) / 100; return s > .6 ? Math.min(1.4, .6 + (s - .6) * (teamSize > 5 ? .6 : teamSize > 3 ? .78 : 1.2)) : s; };      // Easy .25, Medium .6, Hard 1
const aid = (hard, easy) => hard + (easy - hard) * (level() < .6 ? .35 + .65 * THREE.MathUtils.clamp((1 - level()) / .75, 0, 1) : THREE.MathUtils.clamp(.697 - (level() - .6) * 1.1, 0, 1));      // how much the game helps you out: `easy` on Easy, and close to `hard` on Hard
const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), skill = () => { const s = level(); return .04 + .92 * s - .21 * s * s; },
   pace = p => p.side === 'away' && !duo.vs && !lesson() ? .865 + .125 * skill() : 1, defSkill = p => THREE.MathUtils.clamp((p.side === 'home' || duo.vs ? aid(.5, .72) : skill()) + edge(p, 'defense'), 0, 1),
   gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
const nearest = (list, spot) => list.reduce((a, b) => flatDist(a.pos, spot) <= flatDist(b.pos, spot) ? a : b);

const HELD = .8, REST = new THREE.Vector3(0, 0, .275);              // where the disc sits in the hand
function giveDisc(p, from) {
  if (p.side !== play.side) { play.side = p.side; play.passes = play.clock = 0; }
  if (p.side === 'home') control(p);
  for (const q of all) { q.holding = q === p; q.charging = false; }
  p.hand.add(disc); disc.scale.setScalar(HELD / BODY); disc.position.copy(REST); disc.rotation.set(0, 0, 0);
  play.snap = 0;
  if (from) { p.root.updateWorldMatrix(true, true); play.snapFrom.copy(p.root.worldToLocal(from.clone())); play.snap = 1; play.snapHow = p.act && /dive|jump/.test(p.act.type) ? 'hand' : p.meets && p.meets.how !== 'slap' ? p.meets.how : 'right'; p.rw = Math.max(p.rw, .6); }  // the hands have it where it was caught, and bring it in from there
  play.mode = 'held'; play.holder = p; play.aim = p.yaw; play.charging = false; play.power = 0; shake.used = 0; shake.at = -9; play.tick = 4; play.pull = null; play.stall = STALL; play.heldFor = play.alone = play.crowded = 0; play.counting = play.toldCrowd = false; for (const q of all) q.carry = false; play.target = null; play.type = 'X'; play.bend = play.loft = 0;
  play.force = p.pos.x > 0 ? 1 : -1;                        // which side the marker takes away
  if (p.side === 'home') useHabits(); else if ((called('left') || called('right')) && play.lean) play.force = play.lean * dirOf('away');
  play.ai.wait = .5 + Math.random() * .6 + .5 * (1 - skill()); play.ai.to = null; play.ai.charge = play.ai.fakes = 0; play.hot.length = 0; play.reset = false; matchUp();
  if (p !== player) play.early.clear(); play.fresh = 9; play.let = false; p.run = false;
  for (const b of ['A', 'B', 'X', 'Y']) if (!play.early.has(b)) input.requireRelease(b);
  play.ask = -9; play.looseFor = 0; if (closeUp() && p === player) cam.auto = 1;
  setRole(p === player ? 'aim' : p.side === 'home' ? 'support' : 'defend'); showScore();
}

// Flight. A throw is set by its length D: it comes back down to catching height after exactly D metres.
// It leaves the hand fast and slows as it glides. It flies straight unless the right stick bends it.
/* Wind. It blows one way for a whole match and pushes the disc sideways, back or on, more the longer it is in the air. Everybody aims off for it, good throwers better than others.
   Into the wind a throw needs more on it and has less range; with the wind it carries */
const gale = { on: [0, 1, 2].includes(VENUE.wind) ? VENUE.wind : 0, x: 0, z: 0, way: 0 };
function blow() { gale.way = Math.random() * Math.PI * 2; const s = [0, .5, .95][gale.on] * (BIG ? .7 : 1); gale.x = Math.sin(gale.way) * s; gale.z = Math.cos(gale.way) * s; }
const airy = () => gale.on > 0 && !drill, trimmed = { yaw: 0, D: 0 }, senseOf = p => p.st ? clamp1(.84 + .14 * rating(p.st.throwing), .6, .98) : p === player ? aid(.86, .96) : .9, clamp1 = (v, a, b) => Math.max(a, Math.min(b, v));
function trimFor(from, spot, type, bend, loft, sense) {     // which way and how far to throw so that the wind brings it to `spot`. sense 1 allows for all of it
  let dx = spot.x - from.x, dz = spot.z - from.z, D = Math.hypot(dx, dz); if (airy()) for (let i = 0; i < 3; i++) { const s = flightShape(Math.max(THROW.min, D), type, bend, loft); dx = spot.x - from.x - s.px * sense; dz = spot.z - from.z - s.pz * sense; D = Math.hypot(dx, dz); }
  trimmed.yaw = Math.atan2(dx, dz); trimmed.D = D; return trimmed;
}
const loftTime = l => l > 0 ? 1 + .4 * l : 1 + .2 * l;      // floated throws hang, driven ones get there sooner
const airTime = (D, type = 'X', loft = 0) => D / ((12.8 + D * .15) * tune.discSpeed / 100) * THROWS[type].time * loftTime(loft);
const farthest = () => THROWS[play.charging && play.base || play.type].max + arm(player), powerToDist = p => THROW.min + (farthest() - THROW.min) * p, distToPower = d => THREE.MathUtils.clamp((d - THROW.min) / (farthest() - THROW.min), 0, 1);
function flightAt(f, t, out) {
  const u = Math.max(0, t) / f.time, along = f.D * (1.45 * u - .45 * u * u), arc = f.arc, swing = f.D * f.curve * 4 * (u - u * u), w = f.px === undefined ? 0 : u * u, wx = w * (f.px || 0), wz = w * (f.pz || 0);
  return out.set(f.from.x + f.dir.x * along - f.dir.z * swing + wx, THROW.height + (f.rise || 0) * .75 * Math.max(0, 1 - u) + 4 * arc * (u - u * u), f.from.z + f.dir.z * along + f.dir.x * swing + wz);
}
function leadFor(from, m, out, type, loft) {                            // where a running teammate will be when a disc thrown now arrives
  const at = t => { ahead(m, t, out); out.x = THREE.MathUtils.clamp(out.x, -halfW + .6, halfW - .6); out.y = m.pos.y; out.z = THREE.MathUtils.clamp(out.z, -backZ + .6, backZ - .6); return WHIP + airTime(Math.max(THROW.min, flatDist(out, from.pos)), type, loft) - t; };
  let lo = 0, hi = .15; while (hi < 5 && at(hi) > 0) { lo = hi; hi += .15; }      // the first moment the disc can be where they are
  for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (at(mid) > 0) lo = mid; else hi = mid; }
  at(hi); return flatDist(out, from.pos);
}
function nearestTo(way, most) { let best = null; for (const m of others()) { const a = Math.abs(angleTo(way, Math.atan2(m.pos.x - player.pos.x, m.pos.z - player.pos.z))); if (a <= most) { best = m; most = a; } } return best; }
function findTarget(cone = tune.cone) {                                     // the teammate closest to the way you aim. The cone sets how far off that may be, and the easier the game, the further
  play.target = nearestTo(play.aim, THREE.MathUtils.degToRad(Math.max(cone, tune.cone * aid(1.5, 2.5)))) || (level() < .9 && tune.assist > 50 ? nearestTo(steer.length() > .5 ? Math.atan2(steer.x, steer.z) : play.aim, 9) : null);      // nobody there: whoever you push toward, before it goes into empty grass
  if (play.target) { play.leadDist = leadFor(player, play.target, play.lead, play.type, play.loft); const q = trimFor(player.pos, play.lead, play.type, 0, play.loft, senseOf(player)); play.leadDist = q.D; play.leadYaw = q.yaw; }
}
/* Round a defender you reach as far as you can, so the side decides: past their right (yours) is a forehand, past their left a backhand. Your button only counts when they
   are not in the way, or stand dead ahead. `round9` says which side the disc goes by, in metres: right is above 0, null is nobody there */
const path9 = { dir: new THREE.Vector3() }, lane9 = new THREE.Vector3(), ROUND = .2;
function round9(p, yaw, D, type, bend, loft = 0) {
  let m = null, near = 4.2; const s = Math.sin(yaw), c = Math.cos(yaw); for (const q of rivals(p)) { const d = flatDist(q.pos, p.pos), up = (q.pos.x - p.pos.x) * s + (q.pos.z - p.pos.z) * c; if (d < near && up > .3 * d) { m = q; near = d; } }
  if (!m || D < 3) return null; Object.assign(path9, flightShape(D, type, bend, loft)); path9.from = p.pos; path9.rise = 0; path9.dir.set(s, 0, c); const up = (m.pos.x - p.pos.x) * s + (m.pos.z - p.pos.z) * c;
  for (let t = .02; t < 1.2; t += .02) { flightAt(path9, t, lane9); if ((lane9.x - p.pos.x) * s + (lane9.z - p.pos.z) * c >= up) break; } return (lane9.z - m.pos.z) * s - (lane9.x - m.pos.x) * c;
}
const gripFor = (p, yaw, D, type, bend, loft) => { if (type === 'Y') return type; let by = round9(p, yaw, D, type, bend, loft); if (by === null) return type; by -= bend * .6; return Math.abs(by) < ROUND ? type : by > 0 ? 'B' : 'X'; };      // a hard curve counts for the way it bows out
const throwYaw = () => { if (!play.target || !play.charging) return play.aim; const to = play.leadYaw; return Math.abs(angleTo(play.aim, to)) > THREE.MathUtils.degToRad(tune.cone) ? to : play.aim; };      // passing well off to the side: turn the body to it as well

const greenZone = () => tune.green * my(player, 'throwing', .45) * (perk(player, 'clutch') && nervy() ? 1.4 : 1), timing = () => tune.window * my(player, play.side !== seatSide ? 'defense' : 'catching', .4) * (play.side !== seatSide && perk(player, 'lock') ? 1.25 : 1);
function throwDisc() {                                      // your throw
  const help = Math.min(1, tune.assist / 100 * (solo() ? .92 : 1)), t = play.target;      // more of the aim is yours in Player mode
  let yaw = play.aim, D = powerToDist(play.power), miss = 0;
  if (t) {
    const turn = angleTo(yaw, play.leadYaw), sure2 = Math.max(0, Math.abs(turn) - THREE.MathUtils.degToRad(tune.cone)); yaw += turn * help + Math.sign(turn) * sure2 * (1 - help);
    const off = D - play.leadDist, green = greenZone();
    if (play.quick) { D = Math.min(play.leadDist, QUICK.reach); miss = D < play.leadDist - green ? -1 : 0; }
    else if (Math.abs(off) <= green) D -= off * help; else { miss = Math.sign(off); D = play.leadDist + miss * (green * (1 - help) + (Math.abs(off) - green) * aid(1, .45)); }      // just outside the green is only a little off
  }
  const thrower = player, fancy = play.quick && play.type === 'X' && (Math.abs(angleTo(player.yaw, yaw)) > 1 || Math.random() < .3); player.rise = 0;
  const deep9 = play.target?.cut?.duty === 'deep', by9 = round9(thrower, yaw, D, play.type, play.bend, play.loft); launch(thrower, yaw, D, t, play.lead, miss, { type: play.type, bend: play.bend, loft: play.loft }); play.base = null; if (play.flight) { play.flight.round = by9; play.flight.deep9 = deep9; play.flight.held9 = !play.quick; play.flight.bent = Math.abs(play.bend); play.flight.quick = play.onRun; } play.showMeter = .7;
  if (fancy) { thrower.fancy = true; if (play.flight) play.flight.fancy = true; call('Behind the back!'); sound.flick(); wow(.5, thrower.side); }
  // You take over the receiver. With no target, that is whoever is closest to where it comes down.
  play.aimStick = stickAt();
  let to = t; const f = play.flight, close = nearest(others(), f.spot);
  if (!t || (miss && flatDist(close.pos, f.spot) < flatDist(t.pos, f.spot) - 1.5)) { to = close; if (t) f.meet.set(THREE.MathUtils.clamp(f.spot.x, -halfW + .6, halfW - .6), 0, THREE.MathUtils.clamp(f.spot.z, -backZ + .6, backZ - .6)); }      // a stray throw goes to whoever it lands near
  f.target = to; play.hand = null;
  if (closeUp() && !solo()) play.hand = { to, at: Math.min(.4, f.time * .4) }; else if (!solo()) { control(to); play.took = .45; }      // close camera: watch it leave your hand, then you are the receiver
  for (const b of ['A', 'B', 'X', 'Y']) input.requireRelease(b);                   // nothing fires until buttons are let go
  setRole(solo() ? 'support' : 'catch');
}
const flightShape = (D, type, bend, loft) => { const time = airTime(D, type, loft), hang = airy() ? Math.min(7, time * time * (type === 'Y' ? 1.3 : 1) * (1 + .6 * Math.max(0, loft))) : 0; return { D, type, px: gale.x * hang, pz: gale.z * hang, time, curve: .028 * THROWS[type].side - bend * BEND, arc: (.3 + D * .045) * THROWS[type].arc * (loft > 0 ? 1 + 1.5 * loft : 1 + .65 * loft) + (type === 'Y' ? 1.1 : 0) }; };
function launch(p, yaw, D, t, lead, miss, { type = 'X', bend = 0, loft = 0, rise = 0 } = {}) {                 // any throw, yours or theirs
  const from = p.pos.clone(), f = play.flight = { from, dir: new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), ...flightShape(D, type, bend, loft), rise, t: -WHIP, target: t, meet: lead.clone(), miss, spot: new THREE.Vector3(), thrower: p, passed: null, claims: [] };
  f.spot.copy(from).addScaledVector(f.dir, D); f.spot.x += f.px; f.spot.z += f.pz; learn(p, yaw, D, t); { const q = rivals(p).find(q => q.stance) || nearest(rivals(p), p.pos); if (D > 19 && q && play.mode !== 'pull') shout(q, 'Up!', 5); }
  if (!t) f.meet.set(THREE.MathUtils.clamp(f.spot.x, -halfW + .6, halfW - .6), 0, THREE.MathUtils.clamp(f.spot.z, -backZ + .6, backZ - .6));
  else f.meet.add(tv.copy(f.spot).sub(lead).clampLength(0, !miss ? 1.5 : p.side === 'home' || duo.vs ? aid(1.2, 5) : 0));       // they adjust a step or two to where it is really going, and your teammates chase down a stray one
  scene.add(disc); disc.scale.setScalar(HELD); disc.rotation.set(0, 0, 0);
  flightAt(f, 0, play.pos); play.prev.copy(play.pos);
  sound.throw(Math.min(1, D / 45)); if (p === player) rumble(.1, .35, 90);
  play.mode = 'flight'; play.holder = null; play.charging = false; play.showMeter = 0; play.thrown++; if (p.side === 'home') { stats.thrown++; if (p === player) stats.myThrown++; } trailPts.length = 0;
  play.tryAt = null; play.contact = null; play.why = ''; play.easy = null; play.flair = false; p.cut = null; play.early.clear();
  p.holding = p.charging = p.fancy = false; p.follow = 1; p.big = THREE.MathUtils.clamp((D - 7) / 24, 0, 1); if (Math.random() < .55) p.idle += 6; showScore(); p.throwType = type; p.sent = yaw; if (!p.run) p.yaw += angleTo(p.yaw, yaw) * .6;
  // Point block: a defender in the stance gets a hand to anything thrown through their arms
  for (const d of all) if (d.side !== p.side && d.stance && !d.act) {
    let s = 0, wide = 9;                                    // where the disc passes closest to this defender, following its real path
    for (let q = .01; q < .4; q += 1 / 120) { const g = flatDist(flightAt(f, q, fp), d.pos); if (g < wide) { wide = g; s = q; } }
    if (!s || s > .38) continue; flightAt(f, s, fp);
    const armsAt = 1.25 + d.arms * .65, good = led9(d) ? wide < BLOCK_WIDTH * aid(1, 1.35) * my(d, 'defense', .3) * (perk(d, 'lock') ? 1.25 : 1) && Math.abs(fp.y - armsAt) < aid(.42, .7) : wide < BLOCK_WIDTH * .7 && Math.random() < (type === 'Y' ? .25 : 1) * (d.side === 'away' && !duo.vs ? (.04 + .41 * defSkill(d)) * aid(.65, .35) : .12 + .33 * defSkill(d));
    if (good) f.claims.push({ p: d, kind: 'block', when: s });
  }
}
const shown = { home: 0, away: 0, html: '' }; let clock7 = () => '';      // the time left, in a challenge against the clock
function showScore() {
  drawBoard(); const mine = play.side === 'home', side = (k, name, T) => `<b style="--c:${COLORS[k]};--co:${wordsOn(COLORS[k])}"${score[k] > shown[k] ? ' class="up"' : ''}><span>${iconOf(T, 'bug')}${esc(name)}</span><em>${score[k]}</em></b>`, pulls = play.mode === 'pull', ours = pulls ? !mine : mine;
  const html = `<div>${side('home', match ? match.us.nick : 'Coral', match?.us)}${side('away', match ? match.foe.nick : 'Blue', match?.foe)}</div><small style="--c:${COLORS[ours ? 'home' : 'away']}"><i></i>${{ universe: '<b>Universe point</b>', home: '<b>Match point</b>', away: '<b>Match point</b>' }[stakes()] || clock7() || `First to ${POINTS_TO_WIN} · `}${pulls ? (mine ? them('pulls', 'pull') : you9('Your pull', 'pulls', 'pull')) : mine ? (duo.vs ? you9('', 'has', 'have') + ' the disc' : play.scheme === 'zone' ? `Your disc · ${them('in', 'in')} zone` : 'Your disc') : them('has', 'have') + ' the disc' + (play.sets.away === 'free' ? '' : ' · ' + PLAYS[play.sets.away].name)}</small>`;
  if (html !== shown.html) $('score').innerHTML = shown.html = html; if (play.mode !== 'scored') { shown.home = score.home; shown.away = score.away; }
}
cancelCharge = () => { play.let = false; play.charging = player.charging = false; play.power = 0; };

/* Possession */
function turnover(why) {
  credit(play.mode === 'held' ? play.holder : play.flight?.thrower, 'l'); if (play.side === 'home') { stats.lost++; if ((play.mode === 'held' ? play.holder : play.flight && play.flight.thrower) === player || play.dropper === player) stats.myLost++; play.dropper = null; if (play.mode === 'held') sound.whistle(); }
  const mine = play.side === 'home'; play.turnovers++; call((duo.vs ? nick9(mine ? 'away' : 'home') + ' disc: ' : mine ? 'Turnover: ' : 'Your disc: ') + why);
  if (play.mode === 'held') {                               // stalled out: put the disc down where they stand
    const p = play.holder; cancelCharge(); scene.add(disc); disc.scale.setScalar(1); disc.rotation.set(0, 0, 0); p.holding = p.charging = false;
    play.pos.set(p.pos.x + Math.sin(p.yaw) * .6, .05, p.pos.z + Math.cos(p.yaw) * .6); play.vel.set(0, 0, 0);
  }
  play.side = mine ? 'away' : 'home'; play.holder = null; play.passes = play.clock = 0; if (!mine) pickScheme(); play.prev.copy(play.pos); play.mode = 'ground'; play.settle = 0; play.wait = 1.1;
  for (const p of all) p.cut = null; matchUp(); control(nearest(team, play.pos)); setRole(mine ? 'defend' : 'move'); showScore();
}
const isOut = (x, z) => Math.abs(x) > halfW - .12 || Math.abs(z) > backZ - .12;      // the line itself is out
const landing = new THREE.Vector3();
function landsAt(p) {                                       // caught in the air: what counts is where they come down
  const a = p.act, left = !a || a.t < 0 ? 0 : a.type === 'dive' ? Math.max(0, DIVE.air - a.t) : a.type === 'jump' ? Math.max(0, JUMP.off + JUMP.air - a.t) : 0;
  if (a && a.type === 'jump') { p.vel.multiplyScalar(.5); a.go = null; }   // the catch takes most of the run out of the jump
  if (a && a.type === 'dive' && left) { const v = diveSpeed(a), room = Math.min(Math.abs(a.dir.x) > .05 ? lineRoom(p.pos.x, a.dir.x, halfW) / Math.abs(a.dir.x) : 99, Math.abs(a.dir.z) > .05 ? lineRoom(p.pos.z, a.dir.z, backZ) / Math.abs(a.dir.z) : 99); if (room < v * left && room > v * left * aid(.8, .35)) a.speed = room / left; }      // close to a line: tuck in and land just inside it
  p.air = left; return landing.copy(p.pos).addScaledVector(a && a.type === 'dive' && left ? tv2.copy(a.dir).multiplyScalar(diveSpeed(a)) : p.vel, left);
}
function caught(c) {
  const p = c.p, steal = p.side !== play.side, at = landsAt(p), out = isOut(at.x, at.z);
  const pulled = play.flight.pull; if (pulled && out) { play.vel.set(0, 0, 0); landPull(false); call('Touched out of bounds: play from the line'); return; }
  if (out) { play.vel.set(0, 0, 0); turnover(isOut(p.pos.x, p.pos.z) ? 'caught out of bounds' : 'landed out of bounds'); return; }
  if (!steal && !pulled) { credit(play.flight?.thrower, 'p'); play.passes++; if (p.side === 'home') { play.complete++; stats.caught++; if (play.flight.thrower === player) stats.myDone++; } }
  if (p.side === 'home' ? steal : !steal && !pulled) burnt(steal ? .55 : -.1);
  if (steal) { credit(p, 'b'); if (at.z * dirOf(p.side) <= goalZ + .1) tvCard(p, c.type === 'dive' ? 'Diving interception' : 'Interception'); } sound.catch(p.side === 'home' && c.err < .05); pop(play.pos, p.side === 'home' && c.err < .05 ? '#ffe03a' : '#ffffff', .3, p); if (p.side === 'home') rumble(.3, .6, 110); if (steal && p.side === 'home') { stats.takes++; if (p === player) stats.myTakes++; sound.cheer(); }
  const how = { catch: 'catch', dive: 'diving catch', jump: 'jumping catch', snag: c.style === 'back' ? 'behind-the-back catch' : 'one-handed catch' }[c.type], cap = s => s[0].toUpperCase() + s.slice(1);
  const f = play.flight; f.auto = !!c.auto; giveDisc(p, play.pos); p.run = true; p.slow = 0; play.fresh = 0; if (p.side === 'away' && Math.random() < (.15 + .35 * passSkill()) * (teamSize > 3 ? 1.7 : 1)) play.ai.wait = .1 + Math.random() * .3;      // now and then blue moves it on right away
  if (pulled) { if (p.side === 'away') note('pull', f); } else if (p.side === 'home') note(steal ? 'steal' : 'complete', f, c.type, p);
  play.lastCatch = c; if (at.z * dirOf(p.side) > goalZ + .1) { goalScored(p, steal); return; }
  if (steal) weigh(p, 2.2 + ({ dive: 2.6, jump: 1.4, snag: 1.4 }[c.type] || 0) + (p === player ? .9 : 0) - (p.side === 'home' ? 0 : 1.2), `${c.type === 'dive' ? 'Layout interception' : 'Interception'}`, 'catch');
  if ((steal || pulled) && p.pos.z * dirOf(p.side) < -goalZ) p.carry = true;
  if (!pulled && (steal || c.type !== 'catch')) wow(steal ? .85 : { dive: .9, jump: .6, snag: .6 }[c.type] || .5, p.side);
  if (steal) call(p.side === 'home' ? 'Interception!' : (match ? `Intercepted by the ${match.foe.nick}` : 'Intercepted by blue')); else if (pulled) { if (p.side === 'home') call('Pull caught'); } else if ((p.side === 'home' || duo.vs) && !(c.auto && c.type === 'catch')) call(c.err < .05 ? 'Perfect ' + how : cap(how));
}
function fumble(easy) {                                         // off the end of the hand and away
  const d = play.flight.dir, k = Math.random() - .5; sound.swat(); rumble(.3, .2, 90); play.vel.set(d.x * 2.4 - d.z * k * 3, 1.6, d.z * 2.4 + d.x * k * 3); turnover(easy ? 'dropped it' : 'off the fingertips');
}
function knockDown(c) {
  if (c.p.side !== play.side) { credit(c.p, 'b'); tvCard(c.p, c.kind === 'layout' || c.type === 'dive' ? 'Diving block' : 'Block'); } sound.swat(); pop(play.pos, '#ff7a1a', .55); rumble(.8, .5, 160); if (c.p.side === 'home') { stats.blocks++; if (c.p === player) stats.myBlocks++; sound.cheer(); }                                     // swat or block: the disc drops, and the other team gets it
  if (c.p.side === 'home' && c.kind !== 'block') burnt(.6);
  const flat = c.kind === 'layout' || c.type === 'dive'; weigh(c.p, (flat ? 4.4 : c.kind === 'block' ? 2.6 : 1.8) + (c.p === player ? .9 : 0) - (c.p.side === 'home' ? 0 : 1.2), flat ? 'Layout block' : c.kind === 'block' ? 'Block at the throw' : 'Swatted out of the air', 'swat');
  wow(flat ? 1 : .6, c.p.side); const d = play.flight.dir, k = Math.random() - .5; c.p.act ||= { type: 'swat', t: .1, dur: .5 };
  play.vel.set(d.x * 1.5 - d.z * k * 4, 1.2, d.z * 1.5 + d.x * k * 4);
  if (c.p.side === 'home') note(c.kind === 'block' || c.kind === 'layout' ? c.kind : 'swat', play.flight, '', c.p);
  turnover(c.kind === 'block' ? 'blocked at the throw' : c.kind === 'layout' || c.type === 'dive' ? 'diving block' : 'swatted down');
}
function landPull(out) { play.prev.copy(play.pos); play.mode = 'ground'; play.settle = 0; play.wait = .5; play.brick = out; const dirP = dirOf(play.side), ex = out && play.flight.exit; play.lineSpot = ex && Math.abs(ex.x) >= halfW - .5 && ex.z * dirP > -(goalZ - FIELD.brick) + 3 ? ex : null; for (const p of all) p.cut = null; matchUp(); if (play.side === 'home') control(nearest(team, play.pos)); setRole(play.side === 'home' ? 'move' : 'defend'); if (out) call(play.lineSpot ? 'Out of bounds: from the sideline' : 'Out of bounds: brick mark'); else if (play.side === 'away') note('pull', play.flight); }
function setRole(r) { if (role !== r) { role = r; showHints(); } }

/* Switching */
function goWith(f) {                                        // the other team has let it go. Were you on the thrower? Then you become the one guarding whoever it is going to. Otherwise, whoever has the best chance at it
  const near = flatDist(player.pos, f.from) < MARK + 1, marking = near || player.man === f.thrower, c = play.contact, gap = q => flatDist(q.pos, f.spot);
  if (f.t < (marking ? player.act ? .3 : .14 : .22) || f.claims.some(k => k.p === player && k.kind === 'block')) return;      // a moment for a late dive. If you are already in the air, or it is coming into your arms, first see how that ends
  if (!player.act && c && c.dist < 1.6 && c.s > .05) return;      // it is about to pass right by you: that one is yours to go for
  f.helped = true; const up = sideOf(player).filter(q => q === player || !committed(q)), guard = up.find(q => q.man === f.target), close = nearest(up, f.spot), to = guard && (near || gap(guard) < gap(close) + 1.5) ? guard : close;
  if (to === player || (!near && (player.man === f.target || (player.act && !marking) || gap(player) <= gap(to) + (marking ? 0 : 1.5)))) return;
  control(to); play.took = .45; play.aimStick = stickAt(); input.requireRelease('LT'); play.contact = play.tryAt = null; f.passed = null; f.swapped = f.t;
}
function stepHand() {
  const h = play.hand, f = play.flight; if (play.mode === 'flight' && play.side !== seatSide && !f.pull && !f.helped && !solo() && !drill) goWith(f);
  if (!h) return; if (play.mode !== 'flight') { play.hand = null; return; } if (play.flight.t < h.at) return;
  play.hand = null; control(h.to); play.took = .45; play.aimStick = stickAt();
}
const stickAt = () => steer.length() < .25 ? null : closeUp() ? Math.atan2(input.move.x, input.move.y) : Math.atan2(steer.x, steer.z);      // by the stick itself when the camera is turning
function switchPlayer() {
  play.hand = null;
  if (solo()) return;
  if (play.mode === 'held' && play.holder === player || play.mode === 'scored' || play.mode === 'pull') return;
  if (play.mode === 'flight' && play.flight.swapped !== undefined && play.flight.t < play.flight.swapped + .5) return;      // you were just moved to the right player: the same press should not undo it
  const spot = play.mode === 'flight' ? play.flight.spot : play.mode === 'held' ? play.holder.pos : play.pos;
  const free = duo.on && !duo.vs ? team.filter(q => q !== duo.p) : sideOf(player);
  let to = play.mode === 'flight' && play.side === seatSide && play.flight.target ? play.flight.target : nearest(free, spot);
  if (to === player) to = nearest(free.filter(q => q !== player), spot); if (!to) return;          // already on the best player: go to the next one
  if (play.mode === 'flight' && to === play.flight.thrower) return;
  control(to); play.took = .45; play.easy = null; play.contact = null; if (play.flight) play.flight.passed = null; play.tryAt = null;
}

/* Scoring and the reset between points */
function goalScored(p, steal) {
  if (drill) { if (p.side === 'home' && !drill.test) { party(p.pos); sound.cheer(); call('Goal!'); } return; }
  sound.whistle(2); if (p.side === 'home' || duo.vs) { sound.cheer(true); party(p.pos); rumble(.7, .7, 500); } else { sound.groan(); sound.clap(.4); }
  const mine = p.side === 'home', n = play.passes, uni = stakes() === 'universe', broke = !!play.got && play.got !== p.side; score[p.side]++; play.run.push({ s: p.side, n: score[p.side], broke, uni }); weigh(p, ...rateGoal(p, steal), 'goal'); credit(p, 'g'); if (!steal && play.flight.thrower !== p && play.flight.thrower.side === p.side) credit(play.flight.thrower, 'a'); if (mine) burned[play.scheme]++; else burned[play.sets.away] = (burned[play.sets.away] || 0) + 1; showScore(); if (p === player) stats.goals++; else if (mine && play.flight.thrower === player) stats.assists++; play.mode = 'scored'; play.scorer = p; pickParty(); play.replayed = false; play.wait = 3.6; play.spiked = play.dropped = false; setRole('watch');
  const won = score[p.side] >= POINTS_TO_WIN;
  $('call').hidden = true; goalWord(won ? (mine ? you9('You win!', 'wins', 'win') : them('wins', 'win')) : steal ? 'Callahan!' : mine ? you9('Goal!', 'scores', 'score') : them('scores', 'score'), p.side);
  const secs = Math.max(1, Math.round(play.clock)), by = !steal && play.flight.thrower !== p && play.flight.thrower.side === p.side && play.flight.thrower.who; tvCard(p, uni ? 'On universe point' : steal ? 'Callahan: caught in their end zone' : broke ? 'Goal, and it is a break' : 'Goal', `${by ? `From ${by} · ` : ''}${n} ${n === 1 ? 'pass' : 'passes'} in ${secs} ${secs === 1 ? 'second' : 'seconds'}`, 12);
}
const stats = { thrown: 0, caught: 0, blocks: 0, takes: 0, lost: 0, goals: 0, assists: 0, myBlocks: 0, myTakes: 0, myThrown: 0, myDone: 0, myLost: 0 };
function showResult() {
  stopReplay(); $('r-me').innerHTML = ''; const prize = score.home > score.away && prizeOf();
  const win = score.home > score.away, rate = stats.thrown ? Math.round(stats.caught / stats.thrown * 100) : 0; play.mode = 'over';
  $('goal').hidden = true; $('r-title').textContent = win ? you9('You win!', 'wins', 'win') : them('wins', 'win'); $('r-score').textContent = `${score.home} – ${score.away}`;
  $('r-stats').innerHTML = [...(solo() ? [['Your goals', stats.goals], ['Your assists', stats.assists]] : []), ['Passes completed', `${stats.caught} of ${stats.thrown} (${rate}%)`], ['Blocks', stats.blocks], ['Interceptions', stats.takes], ['Turnovers', stats.lost]].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  if (duo.vs && !match) $('r-stats').innerHTML = '';      // these only counted one side
  if (match?.sheet && !serious()) { $('r-me').innerHTML = (solo() ? myCard(inPic(match.us, 0, 'big'), match.squads[0][0].name, didOf(stats.goals, stats.assists, stats.myBlocks + stats.myTakes), markOf(match.sheet.home[0], win)) : '') + tugs(); $('r-stats').innerHTML = ''; }
  if (serious()) careerResult(win, score.home, score.away, stats); else if (match?.club9) clubResult(win, score.home, score.away); else if (byeBye()) cupResult(score.home, score.away); tellBest(); play.fade = 0; if (prize) startLift(prize); else { screen.show('result'); startFinale(); }
}
newGame = () => { blow(); play.run = []; discLock = false; best.keep = best.due = null; if (match) { match.sheet = { home: sheetFor(teamSize), away: sheetFor(teamSize) }; for (const l of Object.values(match.sheet)) for (const q of l) q.p = q.l = 0; rate(); } for (const k in burned) burned[k] = 0; forget(); drill = null; play.half = false; showDrill(); $('r-stats').hidden = false; score.home = score.away = 0; for (const k in stats) stats[k] = 0; attackDir = -1; play.brick = false; play.sets.home = teamSize > 3 ? match && PLAYS[(match.plan || match.us.style)?.off] ? (match.plan || match.us.style).off : 'vertical' : 'free'; $('discoff').textContent = 'Run without disc'; lineUp('home'); };
startLesson = () => { const l = lessonNow(); drill.wait = 0; drill.over = false; attackDir = -1; lineUp(l.side, !l.pull); showDrill(); if (l.gates) { offDisc(); standAt(player, 0, 6, Math.PI); drill.gate = { x: 0, z: -1, a: Math.PI }; drill.then = nextGate(drill.gate, Math.PI); team.slice(1).forEach((p, i) => standAt(p, halfW - 1 - .2 * i, 3 - i * 1.6, -Math.PI / 2)); }
  if (l.near0) { const up = dirOf('home'), by = up * (goalZ - 13) - play.holder.pos.z; for (const p of all) { p.pos.z += by; p.prev.copy(p.pos); p.root.position.copy(p.pos); } cam.focus.copy(player.pos); }
  if (l.near) { const h = play.holder; player.pos.set(h.pos.x, 0, h.pos.z + dirOf('away') * 1.9); player.prev.copy(player.pos); player.yaw = player.prevYaw = Math.atan2(h.pos.x - player.pos.x, h.pos.z - player.pos.z); } };
function note(kind, f, how, p) { if (drill?.test) { noteTest(kind, f, how, p); return; } if (!drill || drill.wait || !lessonNow().hit(kind, f, !!p && p.pos.z * dirOf(p.side) > goalZ)) return; drill.done++; drill.over = drill.done >= lessonNow().need; if (drill.over) { if (drill.tut) call(lessonNow().good || 'Got it!'); else learned(lessonNow()); } sound.cheer(drill.over); showDrill(); }
function standOff(p, dt) {                                  // the tutorial's defender: stands in front of whoever has the disc and lets it go by
  const h = play.mode === 'held' && play.side === 'home' && play.holder; if (h) { const up = dirOf('home'), dx = h.pos.x - p.pos.x, dz = h.pos.z + up * 1.9 - p.pos.z; if (Math.hypot(dx, dz) > 5) { p.pos.set(h.pos.x, 0, h.pos.z + up * 1.9); p.prev.copy(p.pos); } go.set(dx, 0, dz); const d = go.length(); movePlayer(p, go.multiplyScalar(d < .1 ? 0 : Math.min(1, d) / Math.max(d, .01)), false, dt, Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z)); p.stance = true; } else movePlayer(p, go.set(0, 0, 0), false, dt);
}
function stepDrill(dt) {
  if (drill.test) { stepTest(dt); return; }
  const l = lessonNow(); if (drill.device !== input.device) showDrill(); if (l.side === 'home') { play.stall = STALL; shake.used = 0; }
  if (l.alone) foes.forEach((p, i) => { if (l.mark && !i) { standOff(p, dt); return; } p.pos.set(-halfW - 3.4, 0, (i - foes.length / 2) * 1.6); p.prev.copy(p.pos); p.vel.set(0, 0, 0); p.yaw = p.prevYaw = Math.PI / 2; });
  if (l.gates && !drill.wait) { const g = drill.gate; if (Math.hypot(player.pos.x - g.x, player.pos.z - g.z) < 1.3) { sound.tick(); pop(player.pos.clone().setY(1.7), '#ffe03a', .3); drill.gate = drill.then; drill.then = nextGate(drill.gate, drill.gate.a); note('gate'); } }
  const reset = drill.over || play.side !== l.side || play.mode === 'ground' || play.mode === 'loose' || (l.side === 'away' && !l.pull && !l.calls && play.passes > 0) || (l.calls && play.holder && play.holder.pos.z * dirOf('away') > goalZ) || (l.pull && play.mode === 'held') || (l.side === 'home' && play.holder && play.holder.pos.z * dirOf('home') > goalZ);
  if (reset && !drill.wait) drill.wait = drill.over ? l.calls ? 3.2 : 1.7 : 1.3;
  if (!drill.wait || (drill.wait -= dt) > 0) return;
  drill.wait = 0; if (drill.over) { if (drill.n + 1 >= (drill.tut ? TUTOR : LESSONS).length) { if (drill.tut) endTutor(); else endPractice(); return; } drill = { n: drill.n + 1, done: 0, tut: drill.tut }; } startLesson();
}
const PARTY = { spike: [['spike', .85], ['cheer', 9]], flex: [['spike', .85], ['flex', 9]], dance: [['spike', .85], ['dance', 9]], flip: [['toss', .36], ['flip', 1.12], ['flex', 9]], plane: [['toss', .36], ['plane', 2.3], ['cheer', 9]], show: [['show', 9]],
  knees: [['toss', .36], ['knees', 2.5], ['cheer', 9]], robot: [['spike', .85], ['robot', 9]], pop: [['spike', .85], ['pop', 9]], dust: [['spike', .85], ['dust', 9]], sprinkler: [['toss', .36], ['sprinkler', 9]], bow: [['toss', .36], ['bow', 2.4], ['wave', 9]] };
const PARTIES = Object.keys(PARTY), GROUP = ['dance', 'robot', 'pop', 'sprinkler'], POSES = ['cheer', 'flex', 'dance', 'show', 'fist', 'clap', 'robot', 'pop', 'dust', 'sprinkler', 'bow', 'wave'];
function pickParty() {                                      // the one you chose. Everybody else has a favorite too, and does it about half the time
  const p = play.scorer, list = PARTIES.filter(k => k !== play.party), own = p.party ? PARTIES[p.party - 1] : p !== team[0] && Math.random() < .5 ? PARTIES[(p.no * 7 + (p.who || '').length * 5) % PARTIES.length] : ''; play.party = own || list[Math.floor(Math.random() * list.length)]; play.show = [...PARTY[play.party]];
}
function faceCamera(p, dt) { p.yaw += angleTo(p.yaw, cam.yaw + Math.PI) * (1 - Math.exp(-7 * dt)); }
const slot = new THREE.Vector3();
function stepCelebrate(dt) {
  const p = play.scorer, act = p.act && p.act.type; if (!play.spiked) play.since = 0; play.since += dt;
  if (committed(p)) glide(p, dt); else if (p.run) coast(p, dt, p.yaw);
  else if (act === 'plane') {                               // a lap with the arms out
    const z = Math.sign(p.pos.z) * (goalZ + backZ) / 2, way = Math.atan2(-p.pos.x - Math.sign(p.pos.x || 1) * 6, (z - p.pos.z) * 1.5) + .75 * Math.sin(p.act.t * 3.4); movePlayer(p, go.set(Math.sin(way), 0, Math.cos(way)).multiplyScalar(.95), false, dt);
  } else if (act === 'knees') {                             // down on both knees and slide
    const a = p.act, V = THREE.MathUtils; p.prev.copy(p.pos); p.prevYaw = p.yaw; if (a.way === undefined) { a.way = cam.yaw + Math.PI + .55 * (p.pos.x * Math.cos(cam.yaw) > 0 ? 1 : -1); sound.slide(.6, heard(p)); }
    if (a.t < .32) p.vel.lerp(tv2.set(Math.sin(a.way), 0, Math.cos(a.way)).multiplyScalar(6.2), 1 - Math.exp(-11 * dt)); else { p.vel.multiplyScalar(Math.exp(-(1.3 + 2.2 * a.t) * dt)); plough(p, dt); }
    p.yaw += angleTo(p.yaw, a.way) * (1 - Math.exp(-13 * dt)); p.lean *= Math.exp(-9 * dt); p.bank *= Math.exp(-9 * dt); p.pos.addScaledVector(p.vel, dt); p.pos.x = V.clamp(p.pos.x, -limX, limX); p.pos.z = V.clamp(p.pos.z, -limZ, limZ);
    p.puff -= dt; if (a.t > .28 && p.vel.length() > 1.4 && !(p.puff > 0)) { p.puff = .06; kick(p.pos, 3); }
  } else { movePlayer(p, go.set(0, 0, 0), false, dt); if (POSES.includes(act) || act === 'flip') faceCamera(p, dt); }
  if (!p.act && !p.run) { const next = play.show.shift() || ['cheer', 9]; if (!play.spiked) { play.spiked = true; play.wait = score[p.side] >= POINTS_TO_WIN ? 4.6 : ['plane', 'flip', 'knees', 'bow'].includes(play.party) ? 3.9 : GROUP.includes(play.party) ? 3.5 : 3.1; } p.act = { type: next[0], t: 0, dur: next[1] }; }
  if (p.act && !play.dropped && (p.act.type === 'spike' && p.act.t > .42 || p.act.type === 'toss' && p.act.t > .2)) {
    const hard = p.act.type === 'spike', side = hard ? 0 : 1.1; play.dropped = true; if (hard) sound.thud(); p.holding = false; scene.add(disc); disc.scale.setScalar(1); disc.rotation.set(0, 0, 0); play.settle = 0; if (hard) kick(p.pos, 10);
    play.pos.set(p.pos.x + Math.sin(p.yaw + side) * .7, .05, p.pos.z + Math.cos(p.yaw + side) * .7); play.prev.copy(play.pos); play.vel.set(Math.sin(p.yaw + side) * 2.5, 0, Math.cos(p.yaw + side) * 2.5);
  }
  if (act === 'flip' && p.act.t >= .86 && p.act.t < .86 + dt) { kick(p.pos, 13); sound.thud(); }
  if (play.dropped) { play.prev.copy(play.pos); play.settle += dt; play.vel.multiplyScalar(Math.exp(-3 * dt)); play.pos.addScaledVector(play.vel, dt); }
  all.forEach((m, i) => { if (m === p) return;
    if (committed(m)) { glide(m, dt); return; }
    go.set(p.pos.x - m.pos.x, 0, p.pos.z - m.pos.z); const d = go.length(), mine = m.act && m.act.type;
    if (m.side !== p.side) {                                // the other team: hands on heads, then trudge off
      if (!m.act) m.act = i % 2 && !m.sad ? { type: 'ohno', t: -.12 * (i % 4), dur: 1.7 } : { type: 'sulk', t: -.1 * (i % 3), dur: 9 }; m.sad = true;
      movePlayer(m, d < 4.5 ? go.multiplyScalar(-.45 / Math.max(.1, d)) : go.set(0, 0, 0), false, dt); return;
    }
    const k = sideOf(p).filter(q => q !== p).indexOf(m), sideA = cam.yaw + (k % 2 ? 1 : -1) * (1.25 - .45 * Math.floor(k / 2)), far = (act === 'flip' ? 2.6 : 1.5) + .35 * Math.floor(k / 2);      // spread out beside and behind the scorer, so the camera still sees them
    if (act === 'plane') { const row = 1 + Math.floor(k / 2), wing = p.yaw + Math.PI + (k % 2 ? 1 : -1) * .72; slot.set(p.pos.x + Math.sin(wing) * 1.75 * row - m.pos.x, 0, p.pos.z + Math.cos(wing) * 1.75 * row - m.pos.z); }      // a V of planes behind the leader
    else slot.set(p.pos.x + Math.sin(sideA) * far - m.pos.x, 0, p.pos.z + Math.cos(sideA) * far - m.pos.z); const l = slot.length();
    if (act === 'plane') { if (mine !== 'plane' && d < 5) m.act = { type: 'plane', t: p.act.t, dur: p.act.dur }; movePlayer(m, l > .4 ? slot.multiplyScalar(Math.min(1, l) / l) : go.set(0, 0, 0), l > 3, dt); return; }      // everyone joins the lap
    if (POSES.includes(mine) || mine === 'five') { movePlayer(m, go.set(0, 0, 0), false, dt); if (mine !== 'five') faceCamera(m, dt); return; }
    if (l > .5) { movePlayer(m, slot.multiplyScalar(Math.min(1, l) / l), l > 2, dt); return; }
    m.yaw += angleTo(m.yaw, Math.atan2(go.x, go.z)); movePlayer(m, go.set(0, 0, 0), false, dt); if (m.act || act === 'flip') return;
    if (!m.greeted) { m.greeted = true; m.act = { type: 'five', t: 0, dur: .86 }; } else m.act = GROUP.includes(act) ? { type: act, t: p.act.t, dur: 9 } : { type: ['cheer', 'fist', 'clap'][i % 3], t: .2, dur: 9 };      // dancers keep the same beat
  });
  const over = score[p.side] >= POINTS_TO_WIN, due = prefs.replay && !demoing && !play.replayed && reelReady(); play.wait -= dt;
  if (play.spiked && play.since > 1.2 && input.any()) play.wait = Math.min(play.wait, 0);      // in a hurry
  play.fade = due || play.replayed ? 0 : THREE.MathUtils.clamp(1 - play.wait / .3, 0, 1);
  if (play.wait > 0 || !play.spiked || wiping) return;
  if (due) { play.replayed = true; wipe(over && bestReady() ? showBest : () => startReplay()); } else if (!play.replayed) afterGoal();
}
let goHalf = () => false, nextUp = p => p.side === 'home' ? 'away' : 'home';
function afterGoal() {
  const p = play.scorer; if (score[p.side] >= POINTS_TO_WIN) { showResult(); return; }
  if (goHalf()) return;                                     // 69_half.js
  if (!play.half && POINTS_TO_WIN >= 11 && Math.max(score.home, score.away) >= Math.ceil(POINTS_TO_WIN / 2)) { play.half = true; attackDir = 1; lineUp('away'); sound.whistle(3); call(duo.vs ? `Halftime. ${you9('', 'pulls', 'pull')}` : 'Halftime. Your pull'); return; }      // whoever pulled to start the game now receives, going the other way
  attackDir *= -1; lineUp(nextUp(p)); const at = stakes(); if (at === 'universe') return; call(at ? 'Match point: ' + (match ? (at === 'home' ? match.us : match.foe).nick : at === 'home' ? 'Coral' : 'Blue') : play.side === 'home' ? them('is', 'are') + ' pulling' : duo.vs ? you9('', 'is', 'are') + ' pulling' : 'Your pull');
}

/* Goal replays. Every drawn frame of play is remembered for a few seconds: each joint of each player, and the disc.
   After a goal the last pass runs again in slow motion from cameras down on the grass. */
const reel = { shots: [], spare: [], clock: 0, goalAt: null }, slotOf = () => 16 + all[0].bones.length * 4;
let wiping = null;
function wipe(middle) { wiping = { t: 0, middle }; $('wipe').hidden = false; sound.scuff(); }
function drawWipe(dt) { if (!wiping) return; wiping.t += dt / .62; const w = wiping; $('wipe').style.transform = `translateX(${-150 + 255 * Math.min(1, w.t)}vw) skewX(-14deg)`; if (w.t > .5 && w.middle) { const go4 = w.middle; w.middle = null; go4(); } if (w.t >= 1) { wiping = null; $('wipe').hidden = true; } }
function clearReel() { if (best.due) keepBest(); reel.spare.push(...reel.shots); reel.shots.length = 0; reel.goalAt = null; }
const discAt = new THREE.Vector3(), discQ = new THREE.Quaternion(), discS = new THREE.Vector3();
function record(dt) {
  if (play.replay || drill || !prefs.replay || play.mode === 'off' || play.mode === 'over') return;
  if (play.mode === 'pull') { if (reel.shots.length) clearReel(); return; }
  if (reel.goalAt !== null && reel.clock > reel.goalAt + 1.3) return;
  reel.clock += dt; if (play.mode === 'scored' && reel.goalAt === null) reel.goalAt = reel.clock;
  while (reel.shots.length && reel.shots[0].t < reel.clock - 8) reel.spare.push(reel.shots.shift());
  const size = all.length * slotOf() + 8, k = reel.spare.pop(), shot = k && k.d.length === size ? k : { d: new Float32Array(size) }, d = shot.d; shot.t = reel.clock; shot.flight = play.mode === 'flight' ? play.flight : null; let o = 0;
  for (const p of all) { const R = p.root, B = p.body; d[o++] = R.position.x; d[o++] = R.position.y; d[o++] = R.position.z; d[o++] = R.rotation.y; for (const v of [B.position, B.scale]) { d[o++] = v.x; d[o++] = v.y; d[o++] = v.z; } d[o++] = p.bones[0].position.x; d[o++] = p.bones[0].position.z; for (const b of [B, ...p.bones]) { const q = b.quaternion; d[o++] = q.x; d[o++] = q.y; d[o++] = q.z; d[o++] = q.w; } }
  disc.updateWorldMatrix(true, false); disc.matrixWorld.decompose(discAt, discQ, discS); d[o++] = discAt.x; d[o++] = discAt.y; d[o++] = discAt.z; d[o++] = discQ.x; d[o++] = discQ.y; d[o++] = discQ.z; d[o++] = discQ.w; d[o++] = spinner.rotation.y;
  reel.shots.push(shot); if (best.due && reel.clock > best.due.at + 1.25) keepBest();
}
const reelReady = () => reel.goalAt !== null && reel.shots.length > 25 && reel.shots.some(q => q.flight);
const shotAt = t => { const S = reel.shots; let i = S.length - 2; while (i > 0 && S[i].t > t) i--; return [S[i], S[i + 1], THREE.MathUtils.clamp((t - S[i].t) / Math.max(.001, S[i + 1].t - S[i].t), 0, 1)]; };
function discThen(t, out) { const [a, b, u] = shotAt(t), o = all.length * slotOf(); return out.set(a.d[o] + (b.d[o] - a.d[o]) * u, a.d[o + 1] + (b.d[o + 1] - a.d[o + 1]) * u, a.d[o + 2] + (b.d[o + 2] - a.d[o + 2]) * u); }
const slerpB = new THREE.Quaternion();
function pose(t) {                                          // put everyone back exactly where they were
  const [a, b, u] = shotAt(t), A = a.d, B = b.d; let o = 0; const n = () => { const v = A[o] + (B[o] - A[o]) * u; o++; return v; }, turn = () => { let d = B[o] - A[o]; d -= Math.PI * 2 * Math.round(d / Math.PI / 2); return A[o++] + d * u; }, spin3 = b => { b.quaternion.set(A[o], A[o + 1], A[o + 2], A[o + 3]).slerp(slerpB.set(B[o], B[o + 1], B[o + 2], B[o + 3]), u); o += 4; };      // turn: the short way round
  for (const p of all) { p.root.position.set(n(), n(), n()); p.root.rotation.y = turn(); p.body.position.set(n(), n(), n()); p.body.scale.set(n(), n(), n()); p.bones[0].position.x = n(); p.bones[0].position.z = n(); spin3(p.body); for (const q of p.bones) spin3(q); p.ring.visible = false; }
  if (disc.parent !== scene) scene.add(disc); disc.scale.setScalar(1); disc.position.set(n(), n(), n()); disc.quaternion.set(A[o], A[o + 1], A[o + 2], A[o + 3]).slerp(slerpB.set(B[o], B[o + 1], B[o + 2], B[o + 3]), u); o += 4; spinner.rotation.y = n();
}
function startReplay(big = null) {                          // big: the play of the match, seen twice
  const S = reel.shots, last = big ? big.flight : [...S].reverse().find(q => q.flight).flight, out = S.find(q => q.flight === last).t, r = { out, last, goal: reel.goalAt, t: Math.max(S[0].t, out - 1), to: Math.min(S[S.length - 1].t, reel.goalAt + 1.1), age: 0, speed: .9, look: new THREE.Vector3(), cut: 0, turn: 0, base: 0, big, pass: 0, who: big ? big.p : play.scorer };
  play.replay = r; play.stopped = play.asked = 0; $('goal').hidden = $('cue').hidden = $('cmeter').hidden = $('meter').hidden = true; $('reel').hidden = false; document.body.classList.add('replaying');
  const who = r.who; pose(r.goal); r.at = who.root.position.clone(); let best = -99;
  for (let i = 0; i < 16; i++) {                            // for the catch: the side with a clear view, ideally of the face
    const a = i / 16 * Math.PI * 2, x = r.at.x + Math.sin(a) * 4.3, z = r.at.z + Math.cos(a) * 4.3; let v = Math.cos(a - who.root.rotation.y) * .7 - (Math.abs(x) > halfW + 4 || Math.abs(z) > backZ + 8 ? 3 : 0);
    for (const q of all) if (q !== who) { const u = THREE.MathUtils.clamp(((q.root.position.x - x) * (r.at.x - x) + (q.root.position.z - z) * (r.at.z - z)) / 18.5, 0, 1), g = Math.hypot(q.root.position.x - x - (r.at.x - x) * u, q.root.position.z - z - (r.at.z - z) * u); if (g < 1) v -= (1 - g) * (u < .85 ? 3 : .4); }
    if (v > best) { best = v; r.base = a; }
  }
  r.from = discThen(out, new THREE.Vector3()); r.dir = r.at.clone().sub(r.from).setY(0); r.dist = r.dir.length(); r.dir.normalize();
  r.kind = r.dist > 9 ? ['chase', 'side', 'end'][Math.floor(Math.random() * 3)] : 'side'; r.hand = (r.from.x + r.at.x) * r.dir.z > 0 ? -1 : 1;      // film from the side with more pitch behind the camera
  pose(r.t); r.look.copy(disc.position); if (!big) { const f = last, by = f.thrower !== who && f.thrower.side === who.side && f.thrower.who; tvCard(who, 'Goal', by ? `From ${by}` : '', 99); }
}
function stopReplay() { if (!play.replay) return; hideTv(); play.replay = null; $('reel').hidden = true; document.body.classList.remove('replaying'); camera.fov = 42; resize(); hideBest(); clearReel(); }
function endReplay() { if (!wiping) wipe(() => { const big = play.replay?.big; stopReplay(); if (big) showResult(); else afterGoal(); }); }
function drawReplay(dt) {
  const r = play.replay, g = r.t - r.goal, V = THREE.MathUtils, was = r.t; r.age += dt; r.speed += ((r.big ? r.pass ? g < .25 ? .24 : .7 : g < -.3 ? .9 : g < .3 ? .4 : .8 : g < -.45 ? .85 : g < .35 ? .26 : .7) - r.speed) * (1 - Math.exp(-9 * dt)); r.t = Math.min(r.to, r.t + dt * r.speed);
  if (was < r.out && r.t >= r.out) sound.throw(.5); if (was < r.goal && r.t >= r.goal) { if (r.big?.kind === 'swat') { sound.swat(); pop(disc.position, '#ff7a1a', .55); } else { sound.catch(true); pop(disc.position, '#ffe03a'); } if (r.big) sound.ooh?.(.5); }
  pose(r.t); for (const p of all) p.drape(Math.max(0, r.t - was), !r.cut); if (r.t >= (r.big ? Math.min(r.to, r.goal + (r.pass ? .85 : .5)) : r.to)) { if (r.big && !r.pass) { r.pass = 1; r.t = Math.max(reel.shots[0].t, r.goal - .65); r.cut = 0; r.speed = .3; r.turn = -.25; pose(r.t); sound.scuff(); } else endReplay(); }
  const who = r.who.root.position, close = r.big ? !!r.pass : g > -.5, first = !r.cut || r.cut !== (close ? 2 : 1), D = disc.position; r.cut = close ? 2 : 1; tv.copy(D);
  if (close) { r.turn += dt * .3; const a = r.base - .35 + r.turn; camera.position.set(who.x + Math.sin(a) * 4.3, 1.15 + .25 * r.turn, who.z + Math.cos(a) * 4.3); camera.fov = 40; tv.set(who.x, 1.02 * BODY, who.z); tv.lerp(D, .3 * THREE.MathUtils.clamp(1.5 - D.distanceTo(tv) / 3.4, 0, 1)); }      // the player first. The disc only once it is nearly there
  else if (r.kind === 'chase') { camera.position.copy(D).addScaledVector(r.dir, -4.6); camera.position.y = Math.max(1.3, D.y + .75); camera.fov = 50; tv.copy(D).addScaledVector(r.dir, 5).setY(1.2); }
  else if (r.kind === 'end') { camera.position.copy(r.at).addScaledVector(r.dir, 7.5); camera.position.x += r.dir.z * 2.4; camera.position.z -= r.dir.x * 2.4; camera.position.y = 1.5; camera.fov = 36; tv.copy(D).lerp(who, .25); }
  else { const u = THREE.MathUtils.clamp(((D.x - r.from.x) * r.dir.x + (D.z - r.from.z) * r.dir.z) / Math.max(1, r.dist), 0, 1); camera.position.copy(r.from).lerp(r.at, .1 + .8 * u); const off = 6 * r.hand; camera.position.x += r.dir.z * off; camera.position.z -= r.dir.x * off; camera.position.y = 1.5; camera.fov = 42; }
  camera.position.x = V.clamp(camera.position.x, -halfW - 4.2, halfW + 4.2); camera.position.z = V.clamp(camera.position.z, -backZ - 8, backZ + 8);
  r.look.lerp(tv, first ? 1 : 1 - Math.exp(-9 * dt)); camera.lookAt(r.look); camera.updateProjectionMatrix(); sky.position.copy(camera.position); cam.focus.set(r.look.x, 0, r.look.z);
  for (const m of [closing, goal, targetRing, leadMark, aimArrow, ...airMarks]) m.visible = false;
  trailPts.length = 0; for (let i = 0; i < TRAIL; i++) { const t = r.t - i * .02; if (t < r.out || t > r.goal) continue; trailPts.push(discThen(t, new THREE.Vector3())); } paintTrail(r.last);
}
function lineUp(offense = 'home', quick = false) {           // quick: skip the pull and start with the disc in hand
  const dir = dirOf(offense), z = -dir * goalZ, out = dir < 0 ? Math.PI : 0, [o, d] = offense === 'home' ? [team, foes] : [foes, team], n = o.length;
  const put = (p, x, zz, yaw) => { p.pos.set(x, 0, zz); p.prev.copy(p.pos); p.vel.set(0, 0, 0); p.yaw = p.prevYaw = yaw; p.act = p.cut = p.home = null; p.follow = p.lean = p.bank = 0; p.holding = p.charging = p.stance = p.run = false; p.rise = p.twist = p.tw = 0; p.stam = 1; p.tired = false; p.cool = p.fooled = p.bit = 0; p.seen.copy(p.pos); p.root.position.copy(p.pos); };
  stopReplay(); clearReel(); wiping = wiping && !wiping.middle ? wiping : null; if (!wiping) $('wipe').hidden = true; play.replayed = false; for (const p of all) { p.sad = p.greeted = false; p.thru = 0; }
  if (solo()) control(team[0]); play.ask = -9; cam.manual = 0; cam.who = null; play.hand = null;
  stopFinale(); hideTv(); $('goal').hidden = true; trailPts.length = 0; play.side = offense; pickScheme(); if (teamSize > 3) play.sets.away = ['vertical', 'horizontal', 'split', 'hex'].map(k => [k, Math.random() * ((k === 'hex' ? .7 : 1) + (burned[k] || 0)) * (match?.foe.style?.off === k ? 2.6 : 1)]).sort((a, b) => b[1] - a[1])[0][0];      // whatever has been scoring comes up more
  play.passes = play.clock = 0; play.flight = play.contact = null; play.got = quick ? '' : offense; hideStakes(); const last = !quick && stakes() === 'universe';
  if (quick) {
    o.forEach((p, i) => put(p, [0, -7, 7, -11, 11, -3, 4][i], z + dir * [1, 11, 14, 18, 20, 23, 27][i], out)); d.forEach((p, i) => put(p, [1.5, -5.8, 5.8, -9.8, 9.8, -2, 3][i], z + dir * [5, 14, 17, 21, 23, 26, 30][i], out + Math.PI));
    if (offense === 'away') control(team[0]); giveDisc(o[0]);
  } else {
    const spread = i => i ? (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (halfW - 3) / Math.ceil((n - 1) / 2) : 0;
    o.forEach((p, i) => put(p, spread(i), z - dir * (i ? .4 : 4), out)); d.forEach((p, i) => put(p, spread(i), i ? -z + dir * 5.5 : -z + dir * PULL.back, out + Math.PI));
    control(team[0]); const p = d[0]; p.throwType = 'X';
    for (const q of all) q.holding = q === p;
    p.hand.add(disc); disc.scale.setScalar(HELD / BODY); disc.position.copy(REST); disc.rotation.set(0, 0, 0);
    play.mode = 'pull'; play.holder = null; play.charging = false; play.power = play.snap = play.showMeter = 0; play.target = play.tryAt = null;
    play.pull = { p, t: -PULL.ready - (offense === 'home' ? .5 : .3) - (last ? 1.5 : 0), marks: [null, null], hold: false, gone: false, aim: 0 };
    setRole(offense === 'home' ? 'receive' : 'pull'); showScore(); if (last) showStakes(); else sound.whistle();
  }
  const f = offense === 'home' && !(duo.vs && !quick) ? player : d[0]; cam.focus.copy(f.pos); cam.yaw = viewYaw(); cam.turn = 0; cam.zoom = 1;
}
lineUp2 = side => { lineUp(side); };
startIntro = () => { for (const p of all) { picFor(p, 'big'); if (match) inPic(p.side === 'away' ? match.foe : match.us, (p.side === 'away' ? foes : team).indexOf(p)); }                                         // both teams side by side at midfield, in the light, while the camera goes past
  if (drill || prefs.intro === false || match?.side?.kind === 'test') return; intro.t = 0; intro.on = true; intro.cut = -1; intro.long = !!match && (!match.stay || match.stay.big || !match.stay.n); [team, foes].forEach((l, s) => l.forEach((p, i) => { p.pos.set(1.5 + .25 * (i % 2), 0, (s ? 1 : -1) * (1.3 + i * 1.18)); p.prev.copy(p.pos); p.yaw = p.prevYaw = -Math.PI / 2 + (s ? -1 : 1) * .12; p.root.position.copy(p.pos); p.ring.visible = false; })); screen.show('intro');
};
const stepOf9 = u => u.marks[0] === null && u.t < (PULL.step + PULL.plant) / 2 ? 0 : 1;      // which footstep is next
const pullScore = e => e === null ? 0 : e <= PULL.good ? 1 : e <= PULL.ok ? .6 : .15;
function runUp9(u, p, dir, dt) {                             // your steps and the throw
  u.aim += (steer.x * dir * .16 - u.aim) * (1 - Math.exp(-5 * dt));
  if (input.pressed.A) { const i = stepOf9(u); if (u.marks[i] === null && u.t > PULL.step - .45) { const e = Math.abs(u.t - [PULL.step, PULL.plant][i]); u.marks[i] = e; sound.step(e <= PULL.ok); u.word = e <= PULL.good ? 'Perfect!' : e <= PULL.ok ? 'Good!' : 'Off!'; } }
  if (!u.hold && u.t > PULL.plant - .3) for (const b of ['RT', 'LT', 'X', 'B']) if (!u.hold && input.pressed[b]) { u.hold = b; play.charging = p.charging = true; p.throwType = play.type = GRIPS[b]; play.base = null; play.power = 0; }
  if (u.hold) { if (input.held[u.hold] && u.t < PULL.plant + 3) play.power = Math.min(1, play.power + dt / PULL.charge), feel(play.power >= PULL.low && play.power <= PULL.high); else if (u.t > PULL.plant) throwPull(play.power); }
  else if (u.t > PULL.plant + 1.3) throwPull(.42);           // never pressed: a weak one goes anyway
}
function stepPull(dt) {                                     // automatic run-up. You: A on the first step, A on the plant, then hold and release a throw in the green
  const u = play.pull, p = u.p, mine = p.side === 'home' || guest9(), dir = -dirOf(play.side); u.t += dt;
  for (const q of all) if (q !== p) { if (committed(q)) glide(q, dt); else if (q === player && play.side === 'home') movePlayer(q, steer, input.held.RT, dt); else if (play.side === 'away' && guest9() && q === duo.p) asGuest(walk9, q, dt); else if (q.side !== play.side && (mine ? u.hold : u.t > PULL.plant - .42)) {          // the line gets a running start and crosses as the disc goes up
      const line = -dirOf(play.side), room = (goalZ + .3) - Math.abs(q.pos.z); movePlayer(q, go.set(0, 0, line), room < -1, dt); if (q.pos.z * line > -goalZ - .25) { q.pos.z = line * (-goalZ - .25); }
    } else movePlayer(q, go.set(0, 0, 0), false, dt); }
  const back = z => z * dirOf(play.side) > -goalZ; if (play.side === 'home' && back(player.pos.z)) player.pos.z = -dirOf('home') * goalZ; if (play.side === 'away' && guest9() && back(duo.p.pos.z)) duo.p.pos.z = -dirOf('away') * goalZ;      // wait behind your line until it is thrown
  if (u.t > .05) {                                           // one run from first step to release: the pace is set so that the line and the green zone come together, whenever the throw was started
    const left = Math.max(0, Math.abs(p.pos.z) - goalZ - .35), time = !mine ? PULL.plant + .5 - u.t : u.hold ? (.97 - play.power) * PULL.charge : Math.max(0, PULL.plant + .2 - u.t) + .97 * PULL.charge, v = Math.min(tune.sprint * .92, left / Math.max(.05, time) * .74);      // a little under the even pace, so it keeps building
    const fast = v > tune.jog; movePlayer(p, go.set(0, 0, dir * Math.min(1, v / (fast ? Math.max(tune.sprint, tune.jog) : tune.jog))), fast, dt, dir < 0 ? Math.PI : 0); if (Math.abs(p.pos.z) < goalZ + .12) p.pos.z = -dir * (goalZ + .12);
  } else movePlayer(p, go.set(0, 0, 0), false, dt, dir < 0 ? Math.PI : 0);
  if (mine) { if (p.side === 'home') runUp9(u, p, dir, dt); else asGuest(() => runUp9(u, p, dir, dt));
  } else if (u.t > PULL.plant - .15) { p.charging = true; if (u.t > PULL.plant + .4) { u.marks = [0, Math.random() < .4 + .6 * skill() ? 0 : .2]; throwPull(.8 + gauss() * (.15 - .11 * skill())); } }
}
function throwPull(power) {
  const u = play.pull, p = u.p, mine = p.side === 'home' || guest9(), own9 = p.side === 'home' ? team : foes, dir = -dirOf(play.side), miss = power < PULL.low ? PULL.low - power : power > PULL.high ? power - PULL.high : 0;
  const feet = (pullScore(u.marks[0]) + pullScore(u.marks[1])) / 2, q = Math.max(0, feet * (1 - miss * (mine ? 6 : 4))), off = ((1 - feet) * .2 + miss * .7) * (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .5);
  const D = (FIELD.length + 6) * (1 + (power - .8) * 1.15), yaw = (dir < 0 ? Math.PI : 0) + (mine ? u.aim : (Math.random() - .5) * .2) + off;
  play.charging = p.charging = false; const w = trimFor(p.pos, tv2.set(p.pos.x + Math.sin(yaw) * D, 0, p.pos.z + Math.cos(yaw) * D), p.throwType, 0, 0, .88); launch(p, w.yaw, w.D, null, tv2.set(0, 0, 0), 0, { type: p.throwType });
  const f = play.flight; f.pull = true; p.thru = .7; f.time = (2.6 + 2 * Math.min(1, power / .8) * (.55 + .45 * q)) * (.35 + .75 * FIELD.length / 46); f.arc = (4 + 8 * q) * (.6 + .4 * FIELD.length / 46); f.curve *= 1.6; play.showMeter = .8;
  const side = play.side === 'home' ? team : foes, t = nearest(side, f.spot); f.target = t; if (play.side === 'home') asHost(() => { control(t); play.aimStick = null; }); else if (duo.vs) seize9(t); play.aimStick = null; matchUp();
  { const d = own9.filter(q => q !== p && !led9(q)), rush = d.length && nearest(d, f.spot); if (rush && rush.man !== t) { const other = own9.find(q => q.man === t); if (other) other.man = rush.man; rush.man = t; } for (const q of d) q.seen.copy(q === rush ? f.meet : q.man.pos); f.rush = rush; }      // the closest one sprints straight at the catch
  for (const b of ['A', 'B', 'X', 'Y']) input.requireRelease(b);
  if (mine) call(q > .9 && !miss ? 'Perfect pull!' : q > .55 ? 'Good pull' : 'Shaky pull'); asHost(() => setRole(play.side === 'home' ? (t === player ? 'catch' : 'support') : 'move'));
}

/* Catching, intercepting and swatting */
function runTo(p, spot, left, dt, face) {                   // run so as to arrive with the disc
  go.set(spot.x - p.pos.x, 0, spot.z - p.pos.z); const d = go.length(), w = p.past && p.past.f === play.flight ? p.past : null, wait = w && w.run === false, v = p.vel.length(); let need = d / Math.max(.05, left);
  if (wait) need = Math.min(d / Math.max(.05, left - .35 * (1 - THREE.MathUtils.smoothstep(need, 1.5, 3.5))), d * 7);      // with time to spare, get there a little early, stop and wait
  const fast = need > tune.jog, top = fast ? Math.max(tune.sprint, tune.jog) : tune.jog;
  if (w && w.run && d < .4 && v > 1.5) movePlayer(p, go.copy(p.vel).divideScalar(Math.max(v, v > tune.jog ? tune.sprint : tune.jog)), v > tune.jog, dt, face);      // running on to it: no checking of the stride
  else movePlayer(p, go.multiplyScalar(d < .06 ? 0 : Math.min(1, need / top) / d), fast, dt, face);
}
const fp = new THREE.Vector3();
function findContact(p, f, to, left) {                      // when, how close and how high the disc will pass this player. to: where they are running, if known
  const best = { s: 0, dist: Infinity, y: 0 }; left = Math.max(.05, left);
  const dx = to ? to.x - p.pos.x : 0, dz = to ? to.z - p.pos.z : 0, d = Math.hypot(dx, dz), stay = committed(p);
  for (let s = 0; s < 1.6; s += 1 / 60) {
    flightAt(f, f.t + s, fp); if (fp.y < .12) break; if (fp.y > 3.1 + lift(p) || (p.side !== play.side && f.t + s < .35)) continue;   // right at the release, only the stance or a dive can stop it
    const k = to ? Math.min(1, s / left, d ? s * tune.sprint / d : 1) : 0, m = to || stay ? 0 : Math.min(s, .5);
    const gap = Math.hypot(p.pos.x + dx * k + p.vel.x * m - fp.x, p.pos.z + dz * k + p.vel.z * m - fp.z);
    if (gap < best.dist - .001) { best.dist = gap; best.s = s; best.y = fp.y; }
  }
  return best;
}
const bestCatch = c => c.y > CATCHES.A.high ? 'Y' : c.dist > CATCHES.A.reach || c.y < CATCHES.A.low ? 'X' : 'A';
function faceDisc(p, f, s) { flightAt(f, f.t + s, fp); const dir = new THREE.Vector3(fp.x - p.pos.x, 0, fp.z - p.pos.z); if (dir.length() < .3) dir.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); return dir.normalize(); }
function snagAct(p, c, dir) {                               // which one-hander suits this disc
  const lx = dir.x * Math.cos(p.yaw) - dir.z * Math.sin(p.yaw), style = c.y > 1.5 ? 'high' : Math.abs(lx) < .75 && Math.random() < .45 ? 'back' : 'side';
  return { type: 'snag', t: 0, dur: CATCHES.O.time, dir, style, side: Math.sign(lx) || -1 };
}
function tryCatch(b) {                                      // your press. The button is the style; when the disc asks for more than that, you do what it takes
  const f = play.flight, p = player, c = play.contact, stealing = play.side !== seatSide, best = bestCatch(c); if (c.dist > 6) return;
  const up = c.y > CATCHES.Y.low && c.dist <= CATCHES.Y.reach;
  b = b === 'X' && c.dist <= CATCHES.O.reach && c.y >= CATCHES.O.low && c.y <= CATCHES.O.high ? 'O' : (b === 'B' || b === 'Y') && up ? 'Y' : best;
  const k = CATCHES[b], left = f.passed === null ? c.g : f.passed - f.t, err = left - CATCHES[best].soon, win = timing(), late = Math.min(win, CATCHES[best].soon + .07), side = err > 0 ? err / win : -err / late;      // side: 1 at the edge of the green
  if (left > RING_TIME || (side > 1.7 && err > 0 && level() < .9)) return;                                     // much too soon: wait for it, nothing is lost
  play.stopped = .3; play.linger = .2; p.act = reachFor(p, b, c);
  play.why = c.dist > k.reach ? 'out of reach' : c.y > topOf(p, k) ? 'too high' : c.y < k.low ? 'too low' : side > 1 && Math.random() > (side < 1.7 ? aid(.35, .9) : 0) ? (err > 0 ? 'too early' : 'too late') : '';
  if (play.why) { call(play.why[0].toUpperCase() + play.why.slice(1)); if (stealing) play.why = ''; }
  else { const slip = b === 'O' && Math.random() > (perk(p, 'glue') ? .995 : Math.abs(err) < .06 ? k.sure : k.hold * my(p, 'catching', .12));      // a slip on defense still knocks it down
    play.tryAt = { p, kind: slip && stealing ? 'swat' : slip ? 'drop' : 'catch', type: k.type, style: p.act.style, when: f.t + Math.max(0, left), err: Math.abs(err), slack: Math.abs(err) < .08 ? -1 : 1 }; f.claims.push(play.tryAt); }
}
const EASY = { reach: 1.2, low: .35, high: 2.05, drop: .008 };      // caught for you: this close and at this height, with no defender right there. drop: chance it still slips
function judgeCatch(p, f, c, steady) {                      // easy or hard? Once it is hard it stays hard, so the meter never comes and goes
  if (play.easy === false || c.s > RING_TIME || c.dist === Infinity) return;
  let hard = (steady || c.s < .6) && (c.dist > EASY.reach || c.y < EASY.low || c.y > EASY.high);
  if (play.easy && c.s < .6) hard = c.dist > 1.5 || c.y < .22 || c.y > 2.25;      // told easy: only steering away from it changes that
  else if (!hard && c.s < .75) { flightAt(f, f.t + c.s, fp); const s = Math.min(c.s, .6), near = aid(1.35, .8); hard = sideRivals(p).some(q => !(committed(q) && q.act.type === 'dive') && Math.hypot(q.pos.x + q.vel.x * s - fp.x, q.pos.z + q.vel.z * s - fp.z) < near); }
  play.easy = !hard;
}
const sideRivals = p => p.side === 'home' ? foes : team;
function autoCatch(p, f, c) {
  if (input.pressed.LT && c.s < .3) play.early.add('LT');      // already asking for the next throw. RT may just be a sprint, so it only counts once the hands go up
  if (input.pressed.X) play.flair = 'O'; else if ((input.pressed.B || input.pressed.Y) && c.y > CATCHES.Y.low) play.flair = 'Y';      // one hand, or up in the air, just because
  const b = play.flair || 'A', k = CATCHES[b]; if (c.g > k.soon || (p.act && p.act.type !== 'juke') || c.dist > 1.6) return;
  p.act = reachFor(p, b, c);
  play.tryAt = { p, kind: Math.random() < (b === 'O' ? perk(p, 'glue') ? .008 : .06 : b === 'Y' ? .03 : EASY.drop) * my(p, 'catching', -.8) ? 'drop' : 'catch', type: k.type, style: p.act.style, auto: true, when: f.t + c.g, err: .1, slack: -1 }; f.claims.push(play.tryAt);
}
function stepChase(dt) {                                    // you, while the disc is in the air
  const f = play.flight, p = player, stealing = play.side !== seatSide;
  if (p === f.thrower) { play.contact = null; if (committed(p)) glide(p, dt); else movePlayer(p, steer, input.held.RT, dt); return; }      // you may not catch your own throw
  if (solo() && !stealing && f.target !== p) {              // a pass to someone else: keep playing, but you may still catch it
    play.aimStick = null; const c = committed(p) ? null : findContact(p, f, null, f.time - f.t);
    if (!c || c.dist > 2) { play.contact = null; if (committed(p)) glide(p, dt); else movePlayer(p, steer, input.held.RT, dt); return; }
  }
  // The stick you aimed with does not count as steering until you let go or push another way
  if (steer.length() < .25 || (play.aimStick !== null && Math.abs(angleTo(play.aimStick, stickAt())) > .7)) play.aimStick = null;
  const auto = play.aimStick !== null || steer.length() < .25, to = !auto || committed(p) || (solo() && !stealing && f.target !== p) ? null : stealing ? f.meet : standFor(p, f), left = f.time - f.t, was = play.contact, eyes = !stealing && !committed(p) && was ? watchIn(p, f, was) : undefined;
  if (committed(p)) glide(p, dt); else if (stealing && auto && f.t < .3) movePlayer(p, go.copy(p.vel).divideScalar(tune.sprint), true, dt);   // a beat to react; steering yourself is quicker
  else if (auto && to) runTo(p, to, left, dt, eyes); else movePlayer(p, steer, input.held.RT, dt, eyes);
  if (play.tryAt && play.tryAt.p === p && play.tryAt.kind === 'catch') for (const b of ['RT', 'LT']) if (input.pressed[b]) play.early.add(b);      // already asking for the throw
  const c = play.contact = findContact(p, f, to, left); if (c.dist < Infinity) { c.g = Math.max(0, c.s + sweet(p, f, c.s).t); if (!stealing) drawIn(p, f, c, dt, auto ? 3 : aid(1.2, 2.8)); } else c.g = c.s;
  if (c.s <= .04) { if (f.passed === null) f.passed = f.t; } else if (c.s > .3) f.passed = null;
  if (c.s < .14) f.close = true; if ((f.passed !== null && f.t - f.passed >= .1) || (f.close && c.s > .18)) f.gone = true; if (f.gone && c.s > .55 && c.dist < 2.2) { f.gone = f.close = false; f.passed = null; }      // gone by: that chance is over, unless the disc really floats back round
  if (!stealing) judgeCatch(p, f, c, !!to);
  if (!stealing && play.easy !== false) { if (play.easy && !play.tryAt) autoCatch(p, f, c); return; }
  const best = CATCHES[bestCatch(c)], hit = (stealing ? ['A', 'Y'] : ['A', 'X', 'B', 'Y']).find(b => input.pressed[b]);
  if (play.tryAt) { if (hit && play.tryAt.saved) { play.tryAt.kind = 'catch'; play.tryAt.err = Math.min(play.tryAt.err, Math.abs(c.g - best.soon)); play.tryAt.slack = 0; play.tryAt.saved = false; } return; }
  if (p.act || c.dist === Infinity) return;
  if (hit) tryCatch(hit);
  else if (!stealing && f.saved !== p && c.g <= best.soon - .04 && (f.passed === null || f.t - f.passed < .1)) {      // never pressed: good hands save some of them anyway
    f.saved = p; if (c.dist > best.reach || c.y > topOf(p, best) || c.y < best.low) return; const holds = Math.random() < aid(.5, .97) * my(p, 'catching', .3);
    p.act = reachFor(p, bestCatch(c), c); play.stopped = .3; play.tryAt = { p, kind: holds ? 'catch' : 'drop', type: best.type, style: p.act.style, saved: true, when: f.t + c.g, err: .14, slack: 1 }; f.claims.push(play.tryAt);
  }
}
function aiCatch(p, dt) {                                   // a receiver nobody is steering
  const f = play.flight, home = p.side === 'home' || duo.vs, was = p.sees && p.sees.f === f ? p.sees.c : null; const spot = standFor(p, f); runTo(p, spot, f.time - f.t, dt, was && p.tried !== f ? watchIn(p, f, was) : undefined);
  const c = findContact(p, f, spot, f.time - f.t); c.g = c.dist < Infinity ? Math.max(0, c.s + sweet(p, f, c.s).t) : c.s; p.sees = { f, c }; if (p.tried === f) return; if (c.dist < Infinity) drawIn(p, f, c, dt, 2.4);
  const b = bestCatch(c), k = CATCHES[b]; if (c.g > k.soon || c.dist > k.reach || c.y > topOf(p, k) || c.y < k.low) return;
  p.tried = f; const show = home ? .12 : .32, snag = b === 'A' && Math.random() < show; p.act = reachFor(p, snag ? 'O' : b, c);
  if (snag) { f.claims.push({ p, kind: Math.random() < .0144 / show ? 'drop' : 'catch', type: 'snag', style: p.act.style, when: f.t + c.g, err: .1, slack: .06 }); return; }      // blue shows off too
  if (Math.random() < (b === 'A' ? .95 : .65) + (home ? (b === 'A' ? aid(.03, .045) : aid(0, .3)) : -.12 * (1 - skill())) + edge(p, 'catching') * (b === 'A' ? .25 : .8)) f.claims.push({ p, kind: 'catch', type: k.type, when: f.t + c.g, err: .1, slack: .02 + Math.random() * (.15 - .08 * skill()) });
}
function aiContest(p, dt) {                                 // a defender going after a pass
  const f = play.flight; runTo(p, f.spot, (f.time - f.t) * 1.02, dt); if (p.tried === f) return;
  const c = findContact(p, f, f.spot, f.time - f.t), k = CATCHES.B, X = CATCHES.X, home = p.side === 'home' || duo.vs, might = home ? aid(1, 1.5) : aid(.8, .45) + 1.1 * Math.max(0, skill() - .55);      // might: how often a try comes off
  if (c.dist > 1.3 && c.dist < 3.2 && c.y < 1.5 && c.s <= X.soon + .02 && c.s > .06 && p.vel.length() > 4.5 && !lesson()) {      // just out of reach at a run: lay out for it
    p.tried = f; const gets = c.dist < 2.7 && Math.random() < (.1 + .35 * defSkill(p)) * might; if (!gets && Math.random() > (home ? .2 : .7)) return;
    const steal = Math.random() < .2; p.act = reachFor(p, 'X', c); if (!gets) { p.act.at -= .07; p.meets = null; wow(.4, p.side); return; }      // most of these are for show: close, but they do not get there
    f.claims.push({ p, kind: steal ? 'catch' : 'swat', type: 'dive', when: f.t + c.s, err: 0 }); return;
  }
  if (c.dist > 1.3 || c.y > k.high + lift(p) || c.y < k.low || c.s > .13) return; p.tried = f; if (Math.random() > (.04 + .4 * defSkill(p)) * might) return;
  const steal = Math.random() < (home ? .3 : aid(.3, .15)), dir = faceDisc(p, f, c.s);
  if (steal) p.act = reachFor(p, 'A', c); else { p.act = { type: 'swat', t: .13 - c.s, dur: .55, dir }; p.meets = { f, at: f.t + c.s, how: 'slap' }; }
  f.claims.push({ p, kind: steal ? 'catch' : 'swat', type: 'catch', when: f.t + c.s, err: 0 });
}
/* Your defense: X lays out, B steps and slaps, whenever you like. Push the way you want to go; if the disc is about to pass that way, you go for it */
function meetAt(p, way, reach, far, first, last, low, high, cone) {      // the moment this move could best meet the disc. far(s): how far it carries you in s seconds
  const f = play.mode === 'flight' && !play.flight.pull && play.side !== p.side ? play.flight : null; let best = null, least = .6; if (!f) return null;
  for (let s = first; s <= last; s += 1 / 60) {
    if (f.t + s < .04) continue; flightAt(f, f.t + s, fp); if (fp.y > high || fp.y < low) continue; const x = fp.x - p.pos.x, z = fp.z - p.pos.z, d = Math.hypot(x, z); if (d > .6 && (x * way.x + z * way.z) / d < cone) continue;
    const short = Math.max(0, d - reach - far(s)) + .25 * s; if (short < least) { least = short; best = { s, x: x / (d || 1), z: z / (d || 1), d, y: fp.y, at: f.t + s }; }
  }
  return best;
}
function pushing(p, out) {                                   // the way you push. With the stick at rest: at the disc if it is close, or straight ahead
  if (steer.length() > .25) return out.copy(steer).normalize(); const at = play.mode === 'held' && play.holder && play.holder !== p ? play.holder.pos : play.pos, x = at.x - p.pos.x, z = at.z - p.pos.z, d = Math.hypot(x, z);
  return d < 6 && d > .1 ? out.set(x / d, 0, z / d) : out.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
}
const dash = new THREE.Vector3(), LET_GO = 5;                // LET_GO: metres from the thrower where a dive or a lunge goes for the release
function atRelease(p, way) {                                 // close to the thrower: aim at the spot the disc has to pass, not at their body
  const h = play.mode === 'held' && play.side !== p.side ? play.holder : null, T = h && mind9(h); if (!h || flatDist(h.pos, p.pos) > LET_GO) return null;
  const to = T ? h.charging ? T.target ? Math.atan2(T.lead.x - h.pos.x, T.lead.z - h.pos.z) : T.aim : h.yaw : play.ai.to && h.charging ? Math.atan2(play.ai.lead.x - h.pos.x, play.ai.lead.z - h.pos.z) : h.yaw, x = h.pos.x + Math.sin(to) * 1.35 - p.pos.x, z = h.pos.z + Math.cos(to) * 1.35 - p.pos.z, d = Math.hypot(x, z);
  return d > .1 && (x * way.x + z * way.z) / d > .5 ? { x: x / d, z: z / d, d } : d <= .1 ? { x: way.x, z: way.z, d } : null;
}
function layOut(p) {
  const way = pushing(p, dash), far = perk(p, 'layout'), most = DIVE.speed * (far ? 1.12 : 1), m = meetAt(p, way, DIVE.reach + (far ? .3 : 0), s => most * s, .12, .52, .04, 1.75, aid(.55, .2)), r = m ? null : atRelease(p, way), to = m || r || way;
  const a = p.act = { type: 'dive', t: m ? Math.max(0, CATCHES.X.soon - m.s) : 0, dur: DIVE.time * (far ? .82 : 1), dir: new THREE.Vector3(to.x, 0, to.z), live: true, reach: aid(.95, 1.3) + (far ? .3 : 0) }; if (m) { a.at = m.at; p.meets = { f: play.flight, at: m.at, how: 'right' }; } else if (r) a.speed = THREE.MathUtils.clamp((r.d - .7) / .34, 3.6, 8);
}
function lunge(p) {
  const way = pushing(p, dash), hop = LUNGE.speed, m = meetAt(p, way, LUNGE.reach, s => hop * Math.min(s, LUNGE.go + .06), .05, .4, .1, 3.0, aid(.3, -.1)), r = m ? null : atRelease(p, way), to = m || r || way, at = play.mode === 'held' && play.holder ? play.holder.pos : play.pos, near = flatDist(at, p.pos) < 9;
  const yaw = near && flatDist(at, p.pos) > .3 ? Math.atan2(at.x - p.pos.x, at.z - p.pos.z) : Math.atan2(to.x, to.z), sn = Math.sin(yaw), cs = Math.cos(yaw);      // face the disc, step wherever you like
  p.act = { type: 'lunge', t: m ? Math.max(0, .1 - m.s) : 0, dur: LUNGE.time, dir: new THREE.Vector3(to.x, 0, to.z), yaw, lx: to.x * cs - to.z * sn, lz: to.x * sn + to.z * cs, hop: m ? THREE.MathUtils.clamp((m.y - 1.95) / .85, 0, 1) : 0, live: true, reach: aid(.95, 1.25) };
  if (m) p.meets = { f: play.flight, at: m.at, how: 'slap' }; sound.scuff(); kick(p.pos, 5);
}
function batted(p, f) {                                      // is this dive or lunge getting a hand to it, right now?
  const a = p.act, V = THREE.MathUtils, dive = a.type === 'dive'; if (f.t < .02 || a.t < .04 || a.t > (dive ? .64 : .44)) return false;
  const r = dive ? Math.min(DIVE.reach, .4 + 3.6 * a.t) : .62, high = dive ? 2.0 - 1.1 * V.smoothstep(a.t, .1, .4) : 2.4 + .55 * (a.hop || 0), u = V.clamp((play.pos.x - p.pos.x) * a.dir.x + (play.pos.z - p.pos.z) * a.dir.z, 0, r), d = Math.hypot(p.pos.x + a.dir.x * u - play.pos.x, p.pos.z + a.dir.z * u - play.pos.z), was = a.gap ?? 99; a.gap = d;
  if (d > (a.reach || 1) || play.pos.y > high) return false; return d < .28 || d > was;      // at its closest
}

const MARK = 3;                                             // metres: a marker must be this close to count, and nobody else may be
const guards = d => rivals(d).some(q => q !== play.holder && flatDist(q.pos, d.pos) < MARK);
function countMarks(dt) {                                   // 1 to 10, only with a marker there. It starts again if they leave, and waits during a double team
  const h = play.holder; let mark = null, near = MARK, extra = false; for (const d of rivals(h)) { const l = flatDist(d.pos, h.pos); if (l < near) { near = l; mark = d; } }
  if (mark) for (const d of rivals(h)) if (d !== mark && flatDist(d.pos, h.pos) < MARK && !guards(d)) extra = true;
  play.heldFor += dt; play.alone = mark ? 0 : play.alone + dt; if (play.alone > .25) { play.stall = STALL; play.tick = 4; }
  play.crowded = extra ? play.crowded + dt : 0; if (play.crowded > .35 && !play.toldCrowd) { play.toldCrowd = true; call('Double team: count stopped'); }
  play.counting = !!mark && !p2carry(h) && play.crowded < .35;
}
const p2carry = p => p.carry && !play.charging;
const timeLeft = () => Math.min(play.stall, Math.max(3, 14 - play.heldFor));      // nobody counting is no reason to stand there all day
function carryOut(p, dt) {                                  // won in your own end zone: take it out to the goal line, unless a throw comes first
  const to = -dirOf(p.side) * goalZ, gap = to - p.pos.z; if (play.charging || p.charging) { p.carry = false; return false; }
  if (Math.abs(gap) < .12 || Math.sign(gap) !== dirOf(p.side)) { p.carry = false; p.pos.z = Math.abs(gap) < .12 ? to : p.pos.z; p.vel.set(0, 0, 0); return false; }
  movePlayer(p, go.set(0, 0, Math.sign(gap) * Math.min(1, Math.abs(gap) / 1.2 + .15)), false, dt); return true;
}
const early9 = () => { for (const b in GRIPS) if (input.pressed[b]) play.early.add(b); };
function windUp9(dt) {                                       // the disc is in your hand: pick somebody, wind up, let go
  findTarget(play.charging && play.quick ? Math.max(75, tune.cone) : tune.cone);
  if (!play.charging) { for (const b in GRIPS) if (input.pressed[b] || play.early.has(b)) {
    play.charging = true; play.btn = b; play.type = player.throwType = b === 'RT' && play.early.has('LT') ? 'Y' : GRIPS[b]; play.power = play.gripAt = play.wound = 0; play.showMeter = 0; play.let = play.quick = false; play.onRun = play.fresh < QUICK.window; play.early.clear(); play.base = play.type;
    if (player.act && (player.act.type === 'catch' || player.act.type === 'snag')) player.act.dur = Math.min(player.act.dur, player.act.t + .2);      // hands go from the catch into the windup
    break; } }
  if (play.charging) {                                    // a fresh press of the other trigger, straight after the first, makes it a hammer. One still down from sprinting does not count
    const other = { RT: 'LT', LT: 'RT' }[play.btn]; play.gripAt += dt;
    if (other && play.type !== 'Y' && play.gripAt < .3 && input.pressed[other]) play.base = play.type = player.throwType = 'Y';
  }
  const k = 1 - Math.exp(-11 * dt); play.bend += ((play.charging ? onPurpose(input.look.x) : 0) - play.bend) * k; play.loft += ((play.charging ? onPurpose(input.look.y) : 0) - play.loft) * k;
  if (play.charging) {
    play.type = player.throwType = gripFor(player, play.target ? play.leadYaw : play.aim, play.target ? play.leadDist : Math.max(8, powerToDist(play.power)), play.type, play.bend, play.loft);
    const both = play.type === 'Y' && play.btn !== 'Y';
    play.wound += dt;
    if (!play.let && (both ? input.held.RT && input.held.LT : input.held[play.btn])) play.power = Math.min(1, play.power + dt / tune.charge * (perk(player, 'release') ? 1.25 : 1) * (play.target && Math.abs(powerToDist(play.power) - play.leadDist) < greenZone() ? aid(.8, .5) : 1));      // the bar takes its time through the green
    feel(!play.let && play.wound > QUICK.tap && !!play.target && Math.abs(powerToDist(play.power) - play.leadDist) < greenZone());
    if (play.let || (both ? input.held.RT && input.held.LT : input.held[play.btn])) ; else { play.let = true; play.quick = play.wound < QUICK.tap; if (play.quick) findTarget(Math.max(75, tune.cone)); }
    if (play.let && play.wound >= QUICK.wind) { if (both) for (const b of ['RT', 'LT']) if (input.held[b]) input.requireRelease(b); throwDisc(); return; }
  }
  player.charging = play.charging;
}
function stepDisc(dt) {
  play.prev.copy(play.pos);
  if (play.mode === 'held') {
    if (committed(play.holder)) { if (play.holder === player) early9(); else if (guest9() && play.holder === duo.p) asGuest(early9); return; }      // still getting up: remember the button
    play.fresh += dt;
    if (play.stall < play.tick - 1 && play.stall > 0) { play.tick = Math.ceil(play.stall); sound.tick(); if (play.holder === player) rumble([.8, .55, .35][play.tick - 1] || .3, 0, 80); }
    countMarks(dt); if (play.counting && !play.stallPaused && $('panel').hidden && (play.stall -= dt * (play.side === 'home' || duo.vs ? aid(.95, .68) * (perk(play.holder, 'ice') ? .75 : 1) : 1)) <= 0) { play.stall = 0; turnover('stalled out'); return; }      // a slower count for you
    if (play.holder === player) windUp9(dt); else if (guest9() && play.holder === duo.p) asGuest(windUp9, dt);
  } else if (play.mode === 'flight') {
    const f = play.flight; f.t += dt; flightAt(f, f.t, play.pos);
    play.vel.copy(play.pos).sub(play.prev).divideScalar(dt);
    if (f.pull && isOut(play.pos.x, play.pos.z) && !isOut(play.prev.x, play.prev.z)) (f.exit ||= new THREE.Vector3()).copy(play.pos);
    if (!f.pull) for (const p of all) if (p.side !== play.side && p.act && p.act.live && batted(p, f)) {      // laid out, or a hand out: as the disc passes closest
      const dive = p.act.type === 'dive', clean = p.act.gap < .55 && Math.random() < (led9(p) ? aid(.25, .5) : .1);
      if (dive && clean) { p.meets = { f, at: f.t, how: 'right' }; caught({ p, type: 'dive', err: .1 }); } else knockDown({ p, kind: dive ? 'layout' : 'swat' }); return;
    }
    const due = f.claims.filter(c => c.when <= f.t).sort((a, b) => a.when - b.when)[0];
    if (due) {
      // Two hands on it: sloppy timing loses to the receiver, and a swat is more forgiving than an interception
      const o = f.claims.find(c => c.p.side === play.side), d = f.claims.filter(c => c.p.side !== play.side).sort((a, b) => a.when - b.when)[0];
      let win = due;
      if (o && o.kind === 'drop') win = d || o; else if (o && d && d.kind !== 'block') { win = d.when < o.when + .06 && d.err <= o.slack * (d.kind === 'swat' ? 1.5 : 1) ? d : o; if (win === o && d.p === player) call('Beaten to it'); }
      play.why = ''; if (win.kind === 'catch') caught(win); else if (win.kind === 'drop') { play.dropper = win.p; fumble(win.auto && win.type === 'catch'); } else knockDown(win); return;
    }
    if (play.pos.y <= .05) {
      const out = Math.abs(play.pos.x) > halfW || Math.abs(play.pos.z) > backZ, v = play.vel.clone(); play.pos.y = .05;
      if (f.pull) landPull(out); else
      turnover(play.side === 'away' ? (out ? 'out of bounds' : 'incomplete') : play.why || (f.miss > 0 ? 'thrown too long' : f.miss < 0 ? 'thrown too short' : out ? 'out of bounds' : 'no catch'));
      play.vel.copy(v).setY(0).multiplyScalar(.7); kick(play.pos, 5, .6);
    }
  } else if (play.mode === 'ground') {
    if (play.pos.y > .05) { play.vel.y -= 9.8 * dt; play.pos.addScaledVector(play.vel, dt); if (play.pos.y <= .05) { play.pos.y = .05; play.vel.y = 0; } }
    else { play.settle += dt; play.vel.y = 0; play.vel.multiplyScalar(Math.exp(-4 * dt)); play.pos.addScaledVector(play.vel, dt); }
    if ((play.wait -= dt) <= 0) {
      const dir = dirOf(play.side);
      play.pos.set(THREE.MathUtils.clamp(play.pos.x, -halfW + .3, halfW - .3), .05, THREE.MathUtils.clamp(play.pos.z, -backZ + .3, backZ - .3));   // out of bounds: bring it back to the line
      if (play.brick) { play.brick = false; if (play.lineSpot) play.pos.set(Math.sign(play.lineSpot.x) * (halfW - .3), .05, play.lineSpot.z); else play.pos.set(0, .05, -dir * (goalZ - FIELD.brick)); }      // whichever is further up: the brick mark, or where it crossed the sideline
      else if (play.pos.z * dir < -goalZ) play.pos.z = -dir * goalZ;   // won in your own end zone: everyone takes it out to the goal line
      if (play.pos.z * dir > goalZ) play.pos.z = dir * goalZ;                          // and out of the end zone being attacked
      play.prev.copy(play.pos); play.mode = 'loose'; play.looseFor = 0;
      if (play.side === 'home') { control(nearest(team, play.pos)); player.cut = null; if (!solo() || nearest(team, play.pos) === player) call('Pick up the disc'); }
    }
  } else if (play.mode === 'loose') {
    play.looseFor += dt; const p = play.side === 'home' ? (solo() ? nearest(team, play.pos) : player) : guest9() ? duo.p : nearest(foes, play.pos);
    if (!committed(p) && flatDist(p.pos, play.pos) < .72) { p.act = { type: 'pickup', t: 0, dur: .5 }; p.meets = null; giveDisc(p, play.pos); if (p.vel.length() > .5) { p.run = true; p.slow = 0; } }
  }
}

