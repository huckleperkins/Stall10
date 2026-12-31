/* ---------- 9c. Views ----------
   Three ways to see the game: over either shoulder, or further back in the middle of the picture. On top of those, the duel: locking on in a fight
   swings the camera low and to one side so you and your enemy are both in the frame. Moving and aiming go by the line to the enemy, never by where the
   camera happens to stand, so the picture can move about without spoiling the controls. */
const VIEWS = [{ name: 'Over the right shoulder', side: .62, dist: 3.15, up: 0, tip: 0 }, { name: 'Over the left shoulder', side: -.62, dist: 3.15, up: 0, tip: 0 }, { name: 'Classic: further back', side: 0, dist: 5.6, up: .55, tip: .13 }];
const viewNow = () => VIEWS[prefs.view] || VIEWS[0];
function nextView() { prefs.view = ((prefs.view | 0) + 1) % VIEWS.length; savePrefs(); sound.play('click'); toast(viewNow().name); }

const duel = { k: 0, star: null, after: 0, flank: 1, turned: 0, arc: .6, dist: 4, mid: new THREE.Vector3(), t: 0, swipe: 0, rest: 0, eye: new THREE.Vector3(), at: new THREE.Vector3() };
const REACH = 20, bearing = f => Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), rivals = () => alive().filter(f => near(f) < REACH && lineClear(hero.pos, f.pos));
function lockOn(f) { cam.lock = f; duel.star = f; duel.after = 0; duel.rest = .3; duel.swipe = 0; }
function toggleLock() {
  if (cam.lock) { cam.lock = null; duel.after = 0; sound.play('click'); return; } let b = null, s = 1e9;
  for (const f of rivals()) { const q = Math.abs(angDiff(bearing(f), cam.yaw)) * 5 + near(f) + (f.dummy ? 30 : 0); if (q < s) { s = q; b = f; } }   // whoever is most in front of you, but anyone close will do
  if (!b) return toast('No enemy in sight'); lockOn(b); duel.t = 0; if (prefs.cine) { duel.flank = 1; sound.play('duel'); } else sound.play('click');
}
function switchLock(way) {                                     // the next enemy round to the right (1) or left (-1)
  if (duel.rest > 0 || !cam.lock) return; const from = bearing(cam.lock); let b = null, s = 9;
  for (const f of rivals()) { if (f === cam.lock) continue; const q = ((-angDiff(bearing(f), from) * way) % 6.2832 + 6.2832) % 6.2832; if (q < s) { s = q; b = f; } }
  if (b) { lockOn(b); sound.play('click'); }
}
function keepLock(dt) {                                        // runs every frame: flicks, enemies falling, enemies getting away
  duel.rest -= dt; duel.after -= dt; duel.t += dt; const f = cam.lock; if (!f) { input.flick = 0; duel.swipe = 0; return; }
  if (input.flick) { switchLock(input.flick); input.flick = 0; } duel.swipe = duel.swipe * Math.exp(-6 * dt) + input.lookX; input.lookX = input.lookY = 0; if (Math.abs(duel.swipe) > .3) { switchLock(Math.sign(duel.swipe)); duel.swipe = 0; }
  if (f.dead || f.calm) { const next = rivals().filter(q => !q.dummy).sort((a, b) => near(a) - near(b))[0]; if (next) { lockOn(next); return; } cam.lock = null; if (prefs.cine && f.dead && !film) { duel.after = 1.5; if (!f.K.boss) slowmo = Math.max(slowmo, .5); } return; }   // the last blow of a fight plays out slowly
  if (near(f) > 24) cam.lock = null;
}
/* Where the duel camera stands. Gives back how much of the duel view there is room for */
function duelView(dt) {
  const f = duel.star, want = prefs.cine && f && (cam.lock || duel.after > 0) && !cam.talk && !hero.dead ? 1 : 0; let room = 1;
  if (f && (want || duel.k > .01)) {
    const hx = cam.at.x, hy = cam.at.y, hz = cam.at.z, sep = Math.max(1, Math.hypot(f.pos.x - hx, f.pos.z - hz)), line = Math.atan2(f.pos.x - hx, f.pos.z - hz), hit = slowmo > .1, tall = Math.max(f.tall, hero.tall);
    const fov = 44 * (innerWidth < innerHeight ? 1.25 : 1) * Math.PI / 360, wide = Math.min(.95, Math.tan(fov) * innerWidth / innerHeight) * .54, arc = (innerWidth < innerHeight ? .34 : lerpN(.74, .3, clampN((sep - 1.5) / 9, 0, 1))) + Math.sin(duel.t * .35) * .07 + (hit ? .16 : 0);
    duel.arc = easeTo(duel.arc, arc, 3, dt); const half = sep / 2, D = Math.max(half * (Math.cos(duel.arc) + Math.sin(duel.arc) / wide), half + tall * 1.05, 2.9) + .35 - (hit ? .45 : 0); duel.dist = easeTo(duel.dist, D, 4, dt);
    const spot = [hx + (f.pos.x - hx) * .5, lerpN(hy, f.pos.y, .5), hz + (f.pos.z - hz) * .5]; if (duel.k < .02) duel.mid.set(...spot); else { duel.mid.x = easeTo(duel.mid.x, spot[0], 9, dt); duel.mid.y = easeTo(duel.mid.y, spot[1], 7, dt); duel.mid.z = easeTo(duel.mid.z, spot[2], 9, dt); }
    const m = duel.mid, reach = (side, slim) => { const a = line + side * duel.arc * slim, x = Math.sin(a), z = Math.cos(a); for (let q = .4; q <= duel.dist; q += .2) if (blocked(m.x - x * q, m.y + 1.15, m.z - z * q)) return q - .3; return duel.dist; };
    let free = 0, top = -9, side = 1, slim = 1; duel.turned -= dt; for (const w of [1, .72, .5, .34]) for (const s of [duel.flank, -duel.flank]) { if (s !== duel.flank && duel.turned > 0) continue; const r = reach(s, w), q = r / duel.dist - (1 - w) * .45 - (s === duel.flank ? 0 : .15) + (w === duel.slim ? .05 : 0); if (q > top) { top = q; free = r; side = s; slim = w; } }
    if (side !== duel.flank) duel.turned = 1.6; duel.flank = side; duel.slim = slim; duel.thin = easeTo(duel.k < .02 ? slim : duel.thin, slim, 4, dt);   // a wall in the way: film from the other side, or from nearer the line
    duel.swing = easeTo(duel.k < .02 ? duel.flank : duel.swing, duel.flank, 4, dt); duel.free = free < (duel.free ?? free) ? easeTo(duel.free, free, 20, dt) : easeTo(duel.free ?? free, free, 4, dt); if (free < half + 1.5) room = 0;
    if (duel.k < .02) duel.line = line; duel.line += angDiff(line, duel.line) * (1 - Math.exp(-6 * dt)); const a = duel.line + duel.swing * duel.arc * duel.thin, r = Math.min(duel.free, duel.dist), h = Math.max(.75, 1.2 - (tall - 1.8) * .2);
    duel.eye.set(m.x - Math.sin(a) * r, m.y + h, m.z - Math.cos(a) * r); duel.eye.y = Math.max(duel.eye.y, world.H(duel.eye.x, duel.eye.z) + .35); duel.at.set(m.x, m.y + .95 + (tall - 1.8) * .42, m.z);
  }
  duel.k = clampN(duel.k + (want * room ? dt / .55 : -dt / .45), 0, 1); const k = duel.k * duel.k * (3 - 2 * duel.k); document.body.classList.toggle('duel', !!want && prefs.cine); return k;
}
/* Enemies pressed up against the camera would fill the picture, so they step out of it */
function clearFrame() { for (const f of foes) { const close = f !== cam.lock && f !== duel.star && f !== film?.f && !f.dead && Math.hypot(f.pos.x - camera.position.x, f.pos.z - camera.position.z) < f.K.r + 1.1 && camera.position.y < f.pos.y + f.tall + .5; if (close) { f.p.root.visible = false; f.shy = true; } else if (f.shy) { f.p.root.visible = true; f.shy = false; } } }
/* An enemy you cannot see is about to strike: an arrow at that edge of the picture */
function showThreats() {
  const e = $('threats').children; let L = 0, R = 0; if (cam.lock) for (const f of alive()) if (f !== cam.lock && f.state === 'swing' && !f.act?.hit) { const s = onScreen(f.pos.x, f.pos.y + f.tall * .5, f.pos.z); if (!f.shy && s && s[0] > 0 && s[0] < innerWidth) continue; camera.getWorldDirection(aimDir); if (angDiff(Math.atan2(f.pos.x - camera.position.x, f.pos.z - camera.position.z), Math.atan2(aimDir.x, aimDir.z)) > 0) L = 1; else R = 1; }
  e[0].classList.toggle('on', !!L); e[1].classList.toggle('on', !!R);
}
