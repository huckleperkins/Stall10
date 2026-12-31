/* Two players run into each other: the shoulders take it, each chest is knocked the way it was pushed and swings back. Only for the eye, nobody runs differently for it */
let bumps9 = 0; function bump9(p, nx, nz, hit) {
  if (bumps9 - (p.bumped ?? -99) < 40) return; p.bumped = bumps9; const s = Math.sin(p.face), c = Math.cos(p.face), k = Math.min(4.2, .5 + hit * .75), H = p.heavy; H.fv += (nx * s + nz * c) * k; H.rv -= (nx * c - nz * s) * k * 1.15; H.av += (nx * s + nz * c) * k * .8; p.twS.v += (nx * c - nz * s) * k * 1.4;
}
function keepApart() {                                      // bodies do not overlap
  bumps9++;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01;
    if (d < .62 && (play.mode === 'scored' || !committed(a) && !committed(b))) { const hit = ((a.vel.x - b.vel.x) * dx + (a.vel.z - b.vel.z) * dz) / d; if (hit > 1.3) { bump9(a, -dx / d, -dz / d, hit); bump9(b, dx / d, dz / d, hit); } const k = (.62 - d) / d * .25; a.pos.x -= dx * k; a.pos.z -= dz * k; b.pos.x += dx * k; b.pos.z += dz * k; }
  }
  for (const p of all) {                                    // someone laid out or lunging slides past the others, not through them. Not while their hands are on the way to the disc
    const a = p.act; if (!a || !a.dir || (a.type !== 'dive' && a.type !== 'lunge') || a.t < .05 || (p.meets && play.flight === p.meets.f && play.mode === 'flight' && play.flight.t < p.meets.at)) continue;
    const dx = a.dir.x, dz = a.dir.z, front = a.type === 'dive' ? .95 : .3, room = a.type === 'dive' ? .46 : .52;
    for (const q of all) {
      if (q === p) continue; const rx = q.pos.x - p.pos.x, rz = q.pos.z - p.pos.z, u = THREE.MathUtils.clamp(rx * dx + rz * dz, -.55, front), ox = rx - dx * u, oz = rz - dz * u, d = Math.hypot(ox, oz); if (d >= room || Math.hypot(rx, rz) > 1.6) continue;
      const way = Math.sign(rx * dz - rz * dx) || 1, k = Math.min(.022, (room - d) * .16); p.pos.x -= dz * way * k; p.pos.z += dx * way * k;
    }
  }
}
function step(dt) {
  const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw), { x, y } = input.move;       // stick up = up the screen
  steer.set(sx * y - sz * x, 0, sz * y + sx * x);
  for (const b in PAD_PLAY) if (input.pressed[b]) { if (canGuard()) chooseGuard(PAD_GUARD[b]); else choosePlay(PAD_PLAY[b]); padAge = 0; }
  if (input.pressed.LS && !play.replay) sendDeep();
  if (input.pressed.RS && !duo.vs && play.side === 'away' && !play.replay && play.mode !== 'scored' && play.mode !== 'over') { discLock = !discLock; sound.move(); call(discLock ? 'Locked on the disc' : 'Camera free'); showHints(); }
  if (play.replay) { if (play.replay.age > .4 && input.any()) endReplay(); input.endStep(); return; }
  play.fade = Math.max(0, play.fade - dt / .35);
  for (const p of all) { p.follow = Math.max(0, p.follow - dt / .5); p.stance = false; p.twist = 0; p.cool -= dt; p.fooled -= dt; p.bit -= dt; if (p.act && (p.act.t += dt * (p.act.type === 'dive' && p.act.t > DIVE.air && perk(p, 'layout') ? 1.35 : 1)) >= p.act.dur) p.act = null; }
  { const pick = play.mode === 'loose' ? play.pos : null; for (const p of all) { const down = pick && p.side === play.side && flatDist(p.pos, pick) < .5 + .22 * p.vel.length() && !committed(p) || p.act?.type === 'pickup' && p.act.t < .1; p.stoop = THREE.MathUtils.clamp(p.stoop + (down ? dt / .2 : -dt / .34), 0, 1); } }
  if (drill?.ready > 0) { drill.ready -= dt; if (drill.ready <= 0) { call('Go!'); sound.whistle(); } for (const p of all) movePlayer(p, go.set(0, 0, 0), false, dt); input.endStep(); return; }
  if (drill) stepDrill(dt); stepDare(dt); if (frozen()) return;
  play.flash -= dt; if (play.side === 'home' && play.mode !== 'pull' && play.mode !== 'scored') play.showSet -= dt;
  if (input.pressed.RB && !play.charging && readyFor() && (play.mode !== 'flight' || play.flight.pull)) { openPlays(play.sets.home); return; }
  if (play.mode === 'pull') { stepPull(dt); keepApart(); input.endStep(); return; }
  if (play.mode === 'over') { input.endStep(); return; }
  if (play.mode === 'scored') { stepCelebrate(dt); keepApart(); input.endStep(); return; }
  if (play.mode !== 'off') play.clock += dt;
  if (drill?.test && drill.test !== 'marks') ; else if (play.side === 'home' && play.mode !== 'off') runOffense(dt); else if (play.mode === 'held' || (play.mode === 'flight' && !play.flight.pull) || play.mode === 'loose') { if (play.side === 'away' && brainy('away')) runOffense(dt); else pickCutters(play.side); }
  if (input.pressed.LB) { if (play.mode === 'held' && play.holder === player && play.charging) { cancelCharge(); fake(player, play.aim, true); for (const b of play.type === 'Y' && play.btn !== 'Y' ? ['RT', 'LT'] : [play.btn]) input.requireRelease(b); } else switchPlayer(); }
  stepHand(); stepPlayer(dt);                               // you go first, so the stance counts on the step a throw leaves
  stepScheme(dt); for (const p of all) if (p !== player && !(drill && p.side === 'away' && lessonNow().alone) && !((drill?.test || drill && lessonNow().gates) && testMate(p, dt))) { callForIt(p, dt); stepComputer(p, dt); } player.calling = solo() && play.ask > 0 && play.mode === 'held' && play.side === 'home' && play.holder !== player;
  keepApart();
  stepDisc(dt);
  input.endStep();
}

const closing = decal(new THREE.RingGeometry(.9, 1, 56), '#ffffff', .95), goal = decal(new THREE.RingGeometry(.86, 1.06, 56), '#27d466', .85);
const side = new THREE.Vector3(), tiltQ = new THREE.Quaternion(), screenPt = new THREE.Vector3(), tv = new THREE.Vector3();
let floorY = innerHeight, floorAge = 0, padAt = innerWidth;                     // floorY: top of the controls bar, which meters stay above
const seeFloor = () => { const h = $('hints'), d = $('dpad'); padAt = d.offsetWidth ? d.offsetLeft : innerWidth; floorY = h.offsetHeight && !h.classList.contains('gone') ? h.offsetTop : innerHeight; d.style.bottom = innerWidth <= 620 && floorY < innerHeight ? innerHeight - floorY + 8 + 'px' : ''; };
new ResizeObserver(seeFloor).observe($('hints')); addEventListener('resize', seeFloor); seeFloor();
const overHead = (y, w, up = 0) => { const p = player.root.position; screenPt.set(p.x, y, p.z).project(camera); return `translate(${THREE.MathUtils.clamp((screenPt.x + 1) / 2 * innerWidth, w, innerWidth - w)}px,${Math.max(130, THREE.MathUtils.clamp((1 - screenPt.y) / 2 * innerHeight, 150, floorY - 14) - UI9.up) - up}px)`; };
function clearDisc(dt, on) {                                // the meter over your head moves up out of the way when it would hide the disc
  let to = 0; if (on) { const p = player.root.position; screenPt.set(p.x, 2.2, p.z).project(camera); const x = screenPt.x, y = (1 - screenPt.y) / 2 * innerHeight; screenPt.copy(disc.position).project(camera); const d = (1 - screenPt.y) / 2 * innerHeight; if (Math.abs(screenPt.x - x) / 2 * innerWidth < 150 && d > y - 84 && d < y + 22) to = y - d + 28; }
  UI9.up += (to - UI9.up) * (1 - Math.exp(-13 * dt));
}
const LAST3 = { 7: 'Seven…', 8: 'Eight…', 9: 'Nine!' };
let bugOf = 0, bugAt = 0; new ResizeObserver(() => { const w = $('score').offsetWidth, own = $('score').firstElementChild?.offsetWidth || 0; if (!w) return; if (Math.abs(own - bugOf) > 24) bugAt = 0; bugOf = own; if (w > bugAt) $('stall').style.setProperty('--bug', (bugAt = w) + 'px'); }).observe($('score'));      // the count sits right behind the score. A longer line under it can push it along, but it never jumps back
function paintTrail(f) {
  trail.visible = trailPts.length > 1;
  if (trail.visible) {
    const d = f.dir; if (f.thrower.side !== 'home') trail.material.color.set('#7fe9ff'); else if (trailHue === 'rainbow') trail.material.color.setHSL(performance.now() / 900 % 1, 1, .66); else trail.material.color.set(trailHue);
    for (let i = 0; i < TRAIL; i++) { const p = trailPts[Math.min(i, trailPts.length - 1)], w = .175 * (1 - .5 * i / TRAIL);
      trailPos.set([p.x - d.z * w, p.y, p.z + d.x * w, p.x + d.z * w, p.y, p.z - d.x * w], i * 6); }
    trailGeo.attributes.position.needsUpdate = true;
  }
}
const BRING = .5, TUCK = new THREE.Vector3(-.09, 1.02, .37), UP = new THREE.Vector3(0, 1, 0), flatQ = new THREE.Quaternion(), atHand = new THREE.Vector3();      // BRING: seconds from the catch until the disc is tucked in. TUCK: where that is, from the feet
function bringIn(p, out) { const k = THREE.MathUtils.smoothstep((1 - play.snap) * BRING, .07, .33); out.lerpVectors(play.snapFrom, TUCK, k); out.z += .8 * k * (1 - k) * THREE.MathUtils.clamp(.4 - play.snapFrom.z, 0, .4); return p.root.localToWorld(out); }      // round the body, not through it
/* Hands know where the disc is going to be: they come up as it nears, meet it, and bring it in */
function aimHands(p) {
  if (coach9.on) { hands9(p); return; }
  if (finale.on && finale.line) { slapHand(p); return; }
  const R = p.reach, f = play.mode === 'flight' ? play.flight : null, a = p.act, V = THREE.MathUtils; R.w = 0;
  const go7 = (x, y, z, how, far) => { const dx = x - p.root.position.x, dz = z - p.root.position.z; if (Math.hypot(dx, dz) > far) return; const rl = angleTo(p.root.rotation.y, Math.atan2(dx, dz)), dd = Math.hypot(dx, dz), lz = dd * Math.cos(rl); if (y < 1.6 && lz < .24 && Math.abs(dd * Math.sin(rl)) < .3 && how === 'two') { const push = .24 - lz; x += Math.sin(p.root.rotation.y) * push; z += Math.cos(p.root.rotation.y) * push; }      // never through the ribs
    R.x = x; R.y = y; R.z = z; R.how = how; R.w = 1; const rel = angleTo(p.root.rotation.y, Math.atan2(dx, dz)); if (!p.run && Math.hypot(dx, dz) > .2) p.twist = V.clamp(rel * .55, -.75, .75); };
  if (f && p !== f.thrower && f.t > 0) {
    const m = p.meets, live = a && a.live && a.t > 0 && a.t < .5;
    if (m && m.f === f) { const left = m.at - f.t, how = a && /snag|jump|dive/.test(a.type) ? 'right' : m.how, soon = how === 'two' ? .42 : how === 'slap' ? .18 : .3, k = Math.max(0, left); if (left < soon && left > -.08) { const early = how === 'two' && !(a && /jump|dive/.test(a.type)) ? m.at - .07 : m.at, k2 = Math.max(0, early - f.t); flightAt(f, Math.max(0, early), fp); let hx = fp.x - p.vel.x * k2, hz = fp.z - p.vel.z * k2, hy = fp.y;      /* the hands go out to meet it a moment early, then give with it */
        if (early < m.at) { flightAt(f, Math.max(0, m.at), fp); const cx = fp.x - p.vel.x * k, cz = fp.z - p.vel.z * k, sn = Math.sin(p.root.rotation.y), cs = Math.cos(p.root.rotation.y), front = (hx - cx) * sn + (hz - cz) * cs, u = V.clamp(front / .12, 0, 1) * Math.min(1, .24 / Math.max(.01, Math.hypot(hx - cx, hz - cz, hy - fp.y))) * V.smoothstep(left, -.02, .15); hx = cx + (hx - cx) * u; hz = cz + (hz - cz) * u; hy = fp.y + (hy - fp.y) * u; }      /* only when it comes from the front: over the shoulder it is met where it is caught */
        go7(hx, hy, hz, how, a && a.type === 'dive' ? 3 : 1.7); } }
    else if (live && Math.hypot(play.pos.x - p.pos.x, play.pos.z - p.pos.z) < 1.7) go7(play.pos.x, play.pos.y, play.pos.z, 'slap', 1.7);
  } else if (play.snap > .3 && play.snapHow !== 'hand' && !p.charging && (play.mode === 'held' ? play.holder === p : play.mode === 'scored' && play.scorer === p && !play.dropped)) { bringIn(p, fp); R.x = fp.x; R.y = fp.y; R.z = fp.z; R.how = play.snapHow || 'right'; R.w = 1; }
  else if (play.mode === 'loose' && p.stoop > .25) go7(play.pos.x, .1, play.pos.z, 'right', 1.5);
}
const sayCue = html => { if (UI9.said !== html) UI9.cue.innerHTML = UI9.said = html; };
const twin9 = id => { let t = $(id + 2); if (!t) { t = $(id).cloneNode(true); t.id = id + 2; $(id).after(t); } t.hidden = true; return t; }, UIS9 = [{ cue: $('cue'), cmeter: $('cmeter'), stam: $('stam'), goal, closing, up: 0, said: '' }, { cue: twin9('cue'), cmeter: twin9('cmeter'), stam: twin9('stam'), goal: decal(goal.geometry, '#27d466', .85), closing: decal(closing.geometry, '#ffffff', .95), up: 0, said: '' }]; let UI9 = UIS9[0];      // a set of meters for each of two people
let learnt = 0;
function stepHints(dt) {                                    // the button hints step aside once you know them
  if (duo.vs) { tellBoth9(dt); return; } if (screen.open || play.replay || drill || !prefs.hints) return; const K = prefs.knows ||= {}, was = known(role); K[role] = (K[role] || 0) + dt; hintAge += dt; padAge += dt; if (!$('dpad').hidden) { const k = $('dpad').guard ? 'pad2' : 'pad'; K[k] = (K[k] || 0) + dt; } if ((learnt += dt) > 12) { learnt = 0; savePrefs(); }
  if (!was && known(role)) showHints(); const el = $('hints'), gone = known(role) && hintAge > 5; if (el.classList.contains('gone') !== gone) { el.classList.toggle('gone', gone); seeFloor(); }
}
function drawAiming9(now, dt) {                              // who your throw is going to
  const held = play.mode === 'held' && play.holder === player;
  drawPath(held && play.charging && !duo.vs); aimArrow.visible = held && !play.charging; aimArrow.clock.value = performance.now() / 1000 % 62; aimArrow.position.set(player.root.position.x, .036, player.root.position.z); aimArrow.rotation.y = play.aim + Math.PI;
  const t = held ? play.target : null, flying = play.mode === 'flight';
  targetRing.visible = !!t || play.mode === 'loose'; leadMark.visible = !!t && !duo.vs;
  if (play.mode === 'loose') targetRing.material.color.set('#35e0ff'); else if (t && (t.calling || (play.lookAt -= dt) <= 0 || play.lookOn !== t)) { play.lookAt = .1; play.lookOn = t; const ok = Math.max(catchChance(player, t, play.charging ? play.type : 'X', 0), play.charging ? 0 : catchChance(player, t, 'B', 0)); targetRing.material.color.set(!ok || t.calling || ok > .7 ? '#35e0ff' : ok > .35 ? '#ffd23d' : '#ff4a2e'); }      // blue: open, yellow: risky, red: covered
  if (t && duo.vs) targetRing.material.color.set(SNOW ? '#1b2350' : '#ffffff');      // both of you have a color already
  if (t) { targetRing.position.set(t.root.position.x, .034, t.root.position.z); leadMark.position.set(play.lead.x, .034, play.lead.z); }
  if (play.mode === 'loose') targetRing.position.set(play.pos.x, .034, play.pos.z);
  if (solo() && play.side === 'away' && player.man && (play.mode === 'held' || play.mode === 'flight')) { const g = player.man.root.position; targetRing.visible = true; targetRing.material.color.set('#ff8a1f'); targetRing.position.set(g.x, .034, g.z); play.lookOn = null; }      // the player you are guarding
  targetRing.scale.setScalar(1 + .07 * Math.sin(now / 110));
}
function drawCatch9(now, dt) {                               // your meters: the catch, the run-up, your legs
  const held = play.mode === 'held' && play.holder === player, flying = play.mode === 'flight';
  // Catch timing: press when the white ring meets the green one. Everything starts hidden, so nothing can be left on the screen
  if (!flying) play.asked = play.stopped = 0; UI9.cue.hidden = true; touch9.want = '';
  const c = play.contact, f = play.flight, near = flying && c && (play.side !== seatSide || play.easy === false) && !play.tryAt && !player.act && c.dist < (play.side !== seatSide ? 4.5 : 6) && (play.side === seatSide || play.flight.t > .3) && c.s < RING_TIME && !f.gone && (f.passed === null || f.t - f.passed < tune.window) && (play.asked < 3.2);
  UI9.closing.visible = false; UI9.goal.visible = !!near; play.took = Math.max(0, play.took - dt); player.ring.scale.setScalar(1 + 1.6 * (play.took / .45) ** 2);      // the ring closes in on the player you just took over
  play.asked = near ? play.asked + dt : c && c.s > RING_TIME ? 0 : play.asked; play.stopped = near ? 0 : Math.max(0, play.stopped - dt); UI9.cmeter.hidden = !near && !(play.stopped > 0); UI9.cmeter.style.opacity = near ? 1 : Math.min(1, play.stopped / .2);
  player.ring.visible = !held && !near && play.mode !== 'scored'; UI9.cue.hidden = !near;
  clearDisc(dt, near);
  if (near) {
    const tight = play.side === seatSide && sideRivals(player).some(q => !committed(q) && flatDist(q.pos, player.pos) < 2.2); UI9.goal.material.color.set(tight ? '#ff9a2e' : '#27d466');
    const stealing = play.side !== seatSide, b = stealing ? (c.dist <= 1.9 ? 'B' : 'X') : bestCatch(c), K = CATCHES[b], can = stealing ? (b === 'B' ? c.y <= 3 : c.dist <= 4.2 && c.y <= 1.75) : c.dist <= K.reach && c.y <= topOf(player, K), rp = player.root.position;
    const win = timing(), soon = stealing ? (b === 'B' ? .2 : .3) : K.soon, before = stealing ? .2 : win, after = stealing ? .16 : Math.min(win, soon + .07), err = (f.passed === null ? (stealing ? c.s : c.g) : f.passed - f.t) - soon, ok = can && err <= before && err >= -after;      // the marker is in the middle of the green when your hands should go
    UI9.goal.position.set(rp.x, .04, rp.z);
    const span = RING_TIME + .3, at = v => `${v / span * 100}%`, [zone, best, mark] = UI9.cmeter.children;
    zone.style.left = at(RING_TIME - before); zone.style.width = at(before + after); best.style.left = at(RING_TIME - .06); best.style.width = at(.12); best.hidden = stealing; zone.style.opacity = best.style.opacity = can ? 1 : .35;
    mark.style.left = at(THREE.MathUtils.clamp(RING_TIME - err, 0, span));
    touch9.want = ok ? stealing ? b === 'B' ? 'B' : 'X' : b === 'Y' ? 'B' : b : ''; const does = (key, what) => input.device === 'touch' ? `<span>${what}</span>` : `<span>${btn(key)} ${what}</span>`; sayCue((tight && can ? '<span>Contested!</span>' : '') + (!can ? 'Steer to the target' : stealing ? (b === 'B' ? does('B', 'Swat') + does('A', 'Intercept') : does('X', 'Dive')) : b === 'Y' ? does('B', 'Jump') : b === 'X' ? does('X', 'Dive') : does('A', 'Catch') + does('X', 'One hand')));
    UI9.cue.className = ok ? 'now' : ''; feel(ok);
    UI9.cue.style.transform = overHead(2.2, 130, 26) + ' translate(-50%,-100%)';
  }
  if (!UI9.cmeter.hidden) UI9.cmeter.style.transform = overHead(2.2, 100) + ' translate(-50%,-100%) skewX(-16deg)';
  const tiredBar = player.stam < .985 && !held && play.mode !== 'scored'; UI9.stam.hidden = !tiredBar;
  if (tiredBar) { screenPt.copy(player.root.position).project(camera); UI9.stam.style.transform = `translate(${(screenPt.x + 1) / 2 * innerWidth}px,${Math.min((1 - screenPt.y) / 2 * innerHeight + 20, floorY - 16)}px)`; UI9.stam.firstChild.style.transform = `scaleX(${player.stam})`; UI9.stam.className = player.tired ? 'tired' : ''; }
  if (play.mode === 'pull' && play.pull.p === player) {                     // the two footstep rings of the run-up
    const u = play.pull, i = stepOf9(u), left = [PULL.step, PULL.plant][i] - u.t, show = u.marks[i] === null && left > -PULL.ok && left < 1.1, rp = player.root.position, pad = input.device === 'controller';
    UI9.closing.visible = UI9.goal.visible = show; player.ring.visible = !show; UI9.goal.material.color.set('#27d466'); const say = show || (!u.hold && (u.marks[1] !== null || u.t > PULL.plant)); UI9.cue.hidden = !say;
    if (show) { for (const m of [UI9.closing, UI9.goal]) m.position.set(rp.x, .04, rp.z); UI9.closing.scale.setScalar(1 + 2.4 * Math.max(0, left) / RING_TIME); UI9.closing.material.color.set(Math.abs(left) <= PULL.good ? '#27d466' : SNOW ? '#1b2350' : '#ffffff'); }
    if (say) { const now = show && Math.abs(left) <= PULL.good, text = (u.word ? `<b class="word9">${u.word}</b> ` : '') + (show ? `${input.device === 'touch' ? '' : btn('A')} ${i ? 'Plant' : 'First'} step` : input.device === 'touch' ? 'Hold and release in the green' : `Hold ${btn('RT')} or ${btn('LT')}, release in the green`); sayCue(text); if (now) touch9.want = 'A'; UI9.cue.className = now ? 'now' : ''; screenPt.set(rp.x, 2.5, rp.z).project(camera); UI9.cue.style.transform = `translate(${(screenPt.x + 1) / 2 * innerWidth}px,${(1 - screenPt.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
  }
}
function drawPower9(dt) {
  const flying = play.mode === 'flight';
  const thrower = flying ? play.flight.thrower : player;
  if (!play.charging) play.showMeter = Math.max(0, play.showMeter - dt);
  if ($('meter').hidden) floorAge = 0; $('meter').hidden = !(play.charging || play.showMeter > 0) || (flying && thrower.side !== seatSide);
  if (!$('meter').hidden) {
    $('meter').style.opacity = play.charging ? 1 : THREE.MathUtils.clamp((play.showMeter - .3) / .22, 0, 1);      // shows where you stopped, then gets out of the way
    if (!(floorAge++ % 10)) seeFloor();
    screenPt.copy(thrower.root.position).project(camera);
    const mx = THREE.MathUtils.clamp((screenPt.x + 1) / 2 * innerWidth, 126, Math.min(padAt, innerWidth) - 126), my = Math.min((1 - screenPt.y) / 2 * innerHeight + 34, floorY - 34);
    $('meter').style.transform = `translate(${mx}px,${my}px) skewX(-16deg)`;
    $('fill').style.transform = `scaleX(${play.power})`; $('needle').style.left = play.power * 100 + '%';
    const pullBar = pulling(); $('green').hidden = !play.target && !pullBar; if (pullBar) { $('green').style.left = PULL.low * 100 + '%'; $('green').style.width = (PULL.high - PULL.low) * 100 + '%'; }
    if (play.target && play.charging) { const lo = distToPower(play.leadDist - greenZone()), hi = distToPower(play.leadDist + greenZone()); $('green').style.left = lo * 100 + '%'; $('green').style.width = (hi - lo) * 100 + '%'; const hit = play.power >= lo && play.power <= hi; if ($('meter').hit !== hit) { $('meter').hit = hit; $('meter').classList.toggle('in', hit); } }
  }
}
/* A disc coming down. It tumbles while it falls, lands on its edge, hops, and then rolls round on its rim: the flatter it lies, the faster it rattles, until it is still */
const drop9 = { on: false, y: 0, vy: 0, th: 0, ph: 0, hop: 0, spin: 0 }, dropX = new THREE.Vector3();
function dropDisc(dt) {
  const D = drop9, R = .16; if (!D.on) { const f = play.flight, tip = f && play.mode === 'ground' ? Math.abs(f.curve || 0) * 4 : .2; Object.assign(D, { on: true, y: 0, vy: 0, air: play.pos.y > .06, th: Math.min(.8, .16 + tip + (play.pos.y > .3 ? .15 : 0)), ph: Math.atan2(play.vel.x, play.vel.z) + 1.2, hop: 0, spin: 26, fall: 0 }); }
  if (play.pos.y > .06) { D.fall += 9.8 * dt; D.th = Math.min(1.05, D.th + 1.5 * dt); D.ph += 3 * dt; D.air = true; }
  else {
    if (D.air || !D.hop) { const v = Math.max(D.fall, 1.6 + .16 * Math.min(12, play.vel.length())); D.vy = Math.min(1.55, v * .4); D.y = .001; D.hop = 1; D.air = false; D.th = Math.max(D.th, .3); }
    if (D.y > 0) { D.vy -= 9.8 * dt; D.y += D.vy * dt; D.ph += 5 * dt; if (D.y <= 0) { D.y = 0; if (D.hop < 3 && D.vy < -.9) { D.vy *= -.4; D.y = .001; D.hop++; D.th *= .82; } else D.vy = 0; } }
    else if (D.th > 0) { D.ph += Math.min(44, 8.5 / Math.sqrt(Math.max(.02, D.th))) * dt; D.th = Math.max(0, D.th - (.45 + 1.0 * D.th) * dt * 1.4); }
  }
  D.spin *= Math.exp(-(D.y > 0 || D.air ? .4 : 3.2) * dt); spinner.rotation.y -= D.spin * dt;
  disc.position.y += D.y + R * Math.sin(D.th) - .005; disc.quaternion.setFromAxisAngle(dropX.set(Math.cos(D.ph), 0, -Math.sin(D.ph)), D.th);
}
function drawPlay(a, dt, now) {
  const loose = ['flight', 'ground', 'loose'].includes(play.mode) || (play.mode === 'scored' && play.dropped), held = play.mode === 'held' && play.holder === player;
  if (loose) {
    disc.position.lerpVectors(play.prev, play.pos, a);
    if (play.mode !== 'flight') {                           // skip, wobble and settle
      dropDisc(frozen() ? 0 : dt * tempo);
    } else {
      drop9.on = false; const f = play.flight, u = Math.max(0, f.t / f.time), grip2 = f.t < .12 ? 1 - THREE.MathUtils.smoothstep(f.t, 0, .12) : 0;      // rides the hand until the arm lets go, then eases onto its path
      if (!f.away) { f.thrower.root.updateWorldMatrix(true, true); f.thrower.hand.localToWorld(atHand.copy(REST)); if (f.t < 0) disc.position.copy(atHand); else f.away = atHand.clone().sub(disc.position); }
      if (f.away && f.t < .34) disc.position.addScaledVector(f.away, 1 - THREE.MathUtils.smoothstep(f.t, 0, .34));
      const wob = .16 * Math.exp(-6 * Math.max(0, f.t)) * Math.sin(Math.max(0, f.t) * 46);                    // flutter off the hand, then clean spin
      const tip = THREE.MathUtils.clamp(f.curve * 7, -.9, .9), roll = f.type === 'Y' ? Math.PI - .5 + .35 * u : -(tip * .55 + tip * 1.1 * u * u);   // banked the way it bends; a hammer flies upside down
      side.set(-f.dir.z, 0, f.dir.x); disc.quaternion.setFromAxisAngle(f.dir, roll + wob).multiply(tiltQ.setFromAxisAngle(side, .06 + .13 * u)); if (grip2) disc.quaternion.slerp(f.thrower.hand.getWorldQuaternion(tiltQ), grip2);
      disc.scale.setScalar(Math.min(1, HELD + Math.max(0, f.t) * 1.2)); if (f.t > 0) spinner.rotation.y -= 34 * dt * (f.type === 'B' ? -1 : 1); if (f.t > 0) trailPts.unshift(disc.position.clone()); }
  }
  if (!loose) drop9.on = false; const own = play.mode === 'held' ? play.holder : play.mode === 'scored' && !play.dropped ? play.scorer : null;
  if (own && disc.parent === own.hand) {                    // just caught: it stays between the hands while they fold in, then sits in the throwing hand
    play.snap = Math.max(0, play.snap - dt * tempo / BRING); const k = play.snapHow ? THREE.MathUtils.smoothstep(own.rw, 0, 1) : 0;
    if (k > .001) { own.root.updateWorldMatrix(true, true); if (play.snapHow === 'hand') own.root.localToWorld(tv.copy(play.snapFrom)); else bringIn(own, tv); own.hand.worldToLocal(tv); disc.position.lerpVectors(REST, tv, k); own.hand.getWorldQuaternion(tiltQ).invert().multiply(flatQ.setFromAxisAngle(UP, own.root.rotation.y)); disc.quaternion.identity().slerp(tiltQ, k); }
    else { disc.position.copy(REST); disc.quaternion.identity(); play.snapHow = ''; play.snap = 0; }
  }
  drawAir(now); if (disc.shades !== (play.mode !== 'flight')) { disc.shades = play.mode !== 'flight'; disc.traverse(m => { if (m.shady ??= m.castShadow) m.castShadow = disc.shades; }); }      // in the air its own shadow would only be a second dark spot next to the marker
  if (play.mode !== 'flight') trailPts.length = Math.max(0, trailPts.length - 2); if (trailPts.length > TRAIL) trailPts.length = TRAIL;
  paintTrail(play.flight); { const big = fun('disc'), out = big && disc.parent !== scene ? .235 : 0; spinner.scale.setScalar(big ? 3 : 1.3); spinner.position.z += (out - spinner.position.z) * (1 - Math.exp(-14 * dt)); }
  if (play.mode === 'held' || play.mode === 'scored' || play.mode === 'pull') { if (play.mode === 'scored' && play.scorer.act?.type === 'show') spinner.rotation.y += 14 * dt; else spinner.rotation.y *= .9; }
  const theirs9 = guest9(), turn9 = play.mode === 'pull' ? play.pull.p.side : play.mode === 'flight' && play.flight.pull ? play.flight.thrower.side : play.side; player.ring.visible = !held;      // whose turn it is with the disc
  if (theirs9 && turn9 === 'away') asGuest(drawAiming9, now, dt); else drawAiming9(now, dt);
  UIS9[1].cue.hidden = UIS9[1].cmeter.hidden = UIS9[1].stam.hidden = true; UIS9[1].goal.visible = UIS9[1].closing.visible = false; drawCatch9(now, dt); if (theirs9) { UI9 = UIS9[1]; asGuest(drawCatch9, now, dt); UI9 = UIS9[0]; }
  const ours = readyFor(), list = play.showSet > 0 && ours && play.mode !== 'pull' ? solo() && player !== play.holder ? [...others().filter(m => m !== play.holder), player] : others().filter(m => m !== play.holder) : [];      // after picking a play: where everyone is heading. In one-player mode that includes you
  stepHints(dt); stepStakes(dt); drawRadar(now); drawAims(now, stats, score.home, score.away, play.mode); drawDare(now, play.mode); { const them = canGuard() && !demoing; showPad(!duo.vs && (!drill || calling() || !!lessonNow().plays) && (them ? prefs.hints || play.showGuard > 0 : play.flash > 0 || ours && prefs.hints), them); }
  const plan = canGuard() && !demoing && (called('zone') ? zoneOn() : called('left') || called('right')), posts = plan ? team.filter(p => p === player || play.showGuard > 0).map(p => [p, postOf(p)]).filter(q => q[1]) : [];      // your defense: where you belong in it, and for a moment after the call, everyone
  spotRings.forEach((ring, i) => { const m = plan ? posts[i]?.[0] : list[i], on = !!m && !!(plan || m.home || m.cut); ring.visible = spotArrows[i].visible = on; if (!on) return; const to = plan ? posts[i][1] : m.cut || m.home, a = m.root.position, d = Math.hypot(to.x - a.x, to.z - a.z); ring.position.set(to.x, .037, to.z); ring.scale.setScalar(1 + .1 * Math.sin(now / 120)); spotArrows[i].visible = d > 2; spotArrows[i].position.set(a.x, .036, a.z); spotArrows[i].rotation.y = Math.atan2(to.x - a.x, to.z - a.z) + Math.PI; spotArrows[i].scale.set(1, Math.max(.1, d - .8), 1); });
  $('fade').style.opacity = play.fade;
  const count = play.mode === 'held'; $('stall').hidden = !count || !!drill;
  if (count) { const ring = (Math.max(0, play.stall) / STALL).toFixed(2); if ($('stall').ring !== ring) { $('stall').ring = ring; $('stall').style.setProperty('--k', ring); } const n = play.counting || play.stall < STALL ? String(Math.min(STALL, Math.floor(STALL - play.stall) + 1)) : '–'; if ($('stall').textContent !== n) { $('stall').textContent = n; $('stall').className = play.stall <= 3 ? 'low' : ''; if (LAST3[n] && play.counting) { const h = play.holder, by = nearest(rivals(h), h.pos); if (by) shout(by, LAST3[n], 1, true); } } }
  // Power meter under the thrower. It stays up for a moment after release so you can see where you stopped.
  if (theirs9 && turn9 === 'away') asGuest(drawPower9, dt); else drawPower9(dt);
}
function toggleDisc() {
  if (play.mode === 'off') lineUp('home');
  else { cancelCharge(); disc.removeFromParent(); play.mode = 'off'; play.side = 'home'; play.holder = null; play.showMeter = 0; $('goal').hidden = true; for (const p of all) p.holding = p.charging = false; setRole('move'); }
  $('discoff').textContent = play.mode === 'off' ? 'Play with the disc' : 'Run without disc';
}
$('discoff').onclick = () => { toggleDisc(); $('view').focus(); };

/* ---------- 7. Camera ---------- */
const mid = new THREE.Vector3();
const pulling = () => play.mode === 'pull' || (play.mode === 'flight' && play.flight.pull);
const focusOn = () => pulling() ? (play.side === 'home' && !duo.vs ? player.root.position : play.mode === 'pull' ? play.pull.p.root.position : mid.copy(disc.position).lerp((play.side === 'home' && duo.p || player).root.position, .35)) : play.mode === 'flight' || play.mode === 'ground' ? disc.position : play.mode === 'loose' ? mid.copy(disc.position).lerp(player.root.position, .5) : play.mode === 'scored' ? play.scorer.root.position
  : play.holder && play.holder !== player ? mid.copy(play.holder.root.position).lerp(player.root.position, .35) : player.root.position;
const viewYaw = () => (pulling() && (play.side === 'away' || duo.vs) ? -1 : 1) * dirOf(play.side) < 0 ? Math.PI : 0;   // looks the way the offense is attacking, so you see cutters and throws coming on defense too
const cam = { focus: player.pos.clone(), yaw: attackDir < 0 ? Math.PI : 0, zoom: 1 };
switchEnds = () => { if (play.mode === 'off') return; attackDir *= -1; lineUp('home'); toast(attackDir < 0 ? 'Attacking the coral end zone' : 'Attacking the blue end zone'); };
const lockOn = () => discLock && !duo.vs && play.side === 'away' && !play.replay && !screen.open && (play.mode === 'held' || play.mode === 'loose' || play.mode === 'ground' || (play.mode === 'flight' && !play.flight.pull));
function drawLock() {                                       // a bracket round the disc while the camera is locked on it
  const el = $('lock'); if (!lockOn()) { el.hidden = true; return; } screenPt.copy(disc.getWorldPosition(tv2)).project(camera); el.hidden = screenPt.z > 1 || Math.abs(screenPt.x) > 1.05 || Math.abs(screenPt.y) > 1.05;
  if (!el.hidden) el.style.transform = `translate(${(screenPt.x + 1) / 2 * innerWidth}px,${(1 - screenPt.y) / 2 * innerHeight}px)`;
}
function bestView(keep) {                                       // which way to look after a catch: at the goal, unless the open teammates are somewhere else
  const P = player, home9 = viewYaw(), half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect), mates = others().map(m => ({ x: m.pos.x + m.vel.x * .5, z: m.pos.z + m.vel.z * .5, c: Math.max(catchChance(P, m, 'X', 0), catchChance(P, m, 'B', 0)) })); let top = -9, best = home9;
  for (let k = 0; k < 19; k++) { const off = (k + 1 >> 1) * (k % 2 ? 1 : -1) * .17, y = home9 + off, s = Math.sin(y), c = Math.cos(y), cx = P.pos.x - s * 5.7 - c * .75, cz = P.pos.z - c * 5.7 + s * .75; let sum = 0, one = 0;
    for (const m of mates) { const a = Math.abs(angleTo(y, Math.atan2(m.x - cx, m.z - cz))), v = THREE.MathUtils.clamp((half * .97 - a) / .16, 0, 1); sum += v * (.12 + m.c); one = Math.max(one, v * m.c); }
    const score9 = sum + 1.1 * one - .3 * Math.abs(off) - .22 * off * off + (keep === undefined ? 0 : .8 * Math.max(0, 1 - Math.abs(angleTo(keep, y)) / .5)); if (score9 > top + .02) { top = score9; best = y; } }
  return best;
}
/* Teammates out of sight show up at the edge of the screen, with the same colors as the ring: blue is open, yellow is risky, red is covered */
const tags9 = [];
function sideTags(dt) {
  const on = closeUp() && !screen.open && play.mode === 'held' && play.holder === player && !play.replay && !demoing && !photo.on; if (!on) { if (tags9.on) { tags9.on = false; $('mates').hidden = true; } return; } if (!tags9.on) { tags9.on = true; $('mates').hidden = false; $('mates').style.setProperty('--home', COLORS.home); }
  const L = others(), now = performance.now(), sides = [[], []]; while (tags9.length < L.length) { const el = document.createElement('i'); el.innerHTML = '<b></b>'; $('mates').append(el); tags9.push({ el, k: 0, y: 0, at: 0, c: 1, no: '', tone: '', side: 0, shown: null }); }
  L.forEach((m, i) => { const T = tags9[i]; screenPt.copy(m.root.position).setY(1.1); const depth = tv.copy(screenPt).applyMatrix4(camera.matrixWorldInverse).z; screenPt.project(camera); T.off = depth > -.5 || Math.abs(screenPt.x) > (T.off ? .985 : 1.02); if (!T.off) return;
    if (now > T.at) { T.at = now + 140 + i * 17; const c = Math.max(catchChance(player, m, 'X', 0), catchChance(player, m, 'B', 0)); T.c += (c - T.c) * .6; }
    const a = angleTo(cam.yaw, Math.atan2(m.pos.x - camera.position.x, m.pos.z - camera.position.z)); T.side = a > 0 ? 0 : 1; T.turn = Math.abs(a); T.m = m; sides[T.side].push(T); });
  for (const l of sides) { l.sort((a, b) => a.turn - b.turn); l.forEach((T, i) => { T.y = i < 3 ? i : null; }); }
  tags9.forEach((T, i) => { const show = i < L.length && T.off && T.y !== null; if (T.shown !== show) { T.shown = show; T.el.className = show ? 'on' : ''; if (show) T.spot = null; } if (!show) return;
    const no = String(LOOKS[0][pools[0].indexOf(T.m)]?.number ?? ''), tone = T.m.calling || T.c > .62 ? 'open' : T.c > .33 ? 'risky' : 'shut', cls = `on ${tone}${T.side ? ' right' : ''}`; if (T.no !== no) T.el.firstChild.textContent = T.no = no; if (T.tone !== cls) T.el.className = T.tone = cls; const y = innerHeight * .4 + T.y * 60; T.spot = T.spot === null ? y : T.spot + (y - T.spot) * (1 - Math.exp(-12 * dt)); T.el.style.transform = `translate(${T.side ? innerWidth - 72 : 22}px,${T.spot.toFixed(1)}px)`; });
}
function closeCamera(dt) {                                  // behind your shoulder, turning to keep the disc in view until you look around yourself
  const p = player.root.position, holds = play.mode === 'held' && play.holder === player, scored = play.mode === 'scored', turn = v => Math.sign(v) * v * v, V = THREE.MathUtils;
  const lx = play.charging && holds ? 0 : input.look.x, mx = holds ? input.move.x : 0, by = turn(lx) * 3 + turn(mx) * (play.charging ? 1.1 : 2.1);
  const locked = lockOn(); if (Math.abs(lx) > .15) cam.manual = holds ? 0 : locked ? .3 : 1.6; else cam.manual = Math.max(0, cam.manual - dt); if (Math.abs(by) > .02) { cam.auto = 0; cam.yaw -= by * dt; }
  let to = null, rate = 0;
  const f = play.flight, push = !solo() && play.mode === 'flight' && !f.pull && f.thrower.side === 'home', r = push ? (player === f.thrower ? f.target : player) : player, rp = r.root.position;      // your pass: ride along behind the disc to whoever is catching it
  cam.swap = cam.who && cam.who !== r && !(push && !cam.push) ? 0 : (cam.swap ?? 9) + dt; cam.who = r; cam.push = push;
  if (play.mode === 'pull') { to = viewYaw(); rate = 5; }
  else if (push) { if (!cam.manual && Math.hypot(rp.x - f.from.x, rp.z - f.from.z) > 3) { to = Math.atan2(rp.x - f.from.x, rp.z - f.from.z); rate = 3; } }
  else if (holds) { if (cam.auto) { if (cam.auto === 1) { cam.face = bestView(); cam.went = Math.sign(angleTo(cam.yaw, cam.face)); cam.auto = 2; cam.scan = .4; } else if ((cam.scan -= dt) <= 0) { cam.scan = .4; const y = bestView(cam.face), more = angleTo(cam.yaw, y); if (Math.sign(more) === cam.went || Math.abs(more) > .75) { cam.face = y; cam.went = Math.sign(more); } } to = cam.face; rate = 3.8; if (play.heldFor > 1.3) cam.auto = 0; } }      // after a catch, turn to where your teammates are open, until you steer yourself
  else if (!scored && !cam.manual) {
    const gate = drill?.gate; if (gate) tv.set(gate.x, 0, gate.z); else tv.copy(disc.getWorldPosition(tv2)); const m = !locked && play.side === 'away' && play.mode === 'held' && player.man; if (m && m !== play.holder) tv.lerp(m.root.position, .35); if (locked && play.mode === 'held' && play.holder) tv.lerp(play.holder.root.position, .65);      // the thrower's fakes should not swing the view
    tv.sub(p); const d = Math.hypot(tv.x, tv.z); if (d > .8) { to = Math.atan2(tv.x, tv.z); rate = gate ? 2.7 * Math.min(1, d / 3) : locked ? 7.5 * Math.min(1, (d - .8) / 3) : Math.min(1, (d - 1) / 4) * (steer.length() > .3 ? 2.1 : 3.4); if (rate < 0) to = null; }
  }
  const spin = to === null ? 0 : V.clamp(angleTo(cam.yaw, to) * rate, -7.5, 7.5); cam.turn = (cam.turn || 0) + (spin - (cam.turn || 0)) * (1 - Math.exp(-(to === null ? 22 : 13) * dt)); cam.yaw += cam.turn * dt;      // eases into a turn and out of it
  tv.copy(scored ? play.scorer.root.position : p).setY(0); if (push) { const u = V.clamp(f.t / (f.time * .94), 0, 1); tv.copy(f.from).lerp(rp, u * u * (3 - 2 * u)).setY(0); }
  cam.focus.lerp(tv, 1 - Math.exp(-(scored ? 4 : play.side === 'away' ? 4.5 + 9 * Math.min(1, cam.swap / .45) : 2.6 + 10.4 * Math.min(1, cam.swap / .9)) * dt));      // glides over when you change player, quicker on defense
  const want = scored ? 1.2 : holds ? play.charging ? .92 : 1.02 : locked ? 1.12 + V.clamp((disc.getWorldPosition(tv2).y - 2.2) * .055, 0, .4) : play.mode === 'flight' ? 1.05 + V.clamp((disc.position.y - 2.5) * .06, 0, .4) : player.sprinting ? 1.1 : 1; cam.zoom += (want - cam.zoom) * (1 - Math.exp(-4 * dt));
  const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw), back = 5.6 * cam.zoom, off = scored ? 0 : .75;      // a little to the right, so your own back is not in the way
  camera.position.set(V.clamp(cam.focus.x - sx * back - sz * off, -halfW - 4.4, halfW + 4.4), 2.75 + (cam.zoom - 1) * 1.5, V.clamp(cam.focus.z - sz * back + sx * off, -backZ - 9, backZ + 9)); sky.position.copy(camera.position);
  const high = locked ? V.clamp(Math.atan2(disc.getWorldPosition(tv2).y - camera.position.y, Math.hypot(tv2.x - camera.position.x, tv2.z - camera.position.z)) - .04, 0, .42) : play.mode === 'flight' ? V.clamp((disc.position.y - 2.5) * .02, 0, .08) : 0; cam.look = (cam.look || 0) + (high - (cam.look || 0)) * (1 - Math.exp(-(locked ? 7 : 3) * dt));      // glance up at a high one
  camera.rotation.set(-.19 + cam.look, cam.yaw + Math.PI, 0, 'YXZ');
}
/* The field map: everybody from above, with the way you are looking at the top */
const map = { el: $('radar'), c: $('radar').getContext('2d'), up: 1, w: 0, h: 0 };
function drawRadar(now) {
  const el = map.el, on = prefs.radar !== false && $('panel').hidden && !drill && !screen.open && !intro.on && play.mode !== 'scored' && play.mode !== 'over' && play.mode !== 'off'; if (el.hidden === on) el.hidden = !on; if (!on || !el.clientHeight) return;
  const c = map.c, h = el.clientHeight, W = halfW * 2 + 5, H = backZ * 2 + 5, k = h / H, w = Math.max(84, Math.round(W * k)), r = Math.min(2, devicePixelRatio || 1); if (map.w !== w * r || map.h !== h * r) { map.w = el.width = w * r; map.h = el.height = h * r; el.style.width = w + 'px'; }
  const look = Math.cos(cam.yaw); if (Math.abs(look) > .4) map.up = Math.sign(look); const u = -map.up, X = x => w / 2 + x * k * u, Y = z => h / 2 + z * k * u, dot = (x, z, s, fill, line) => { c.beginPath(); c.arc(X(x), Y(z), s, 0, 6.3); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.6; c.stroke(); } };
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); const end = (z, col) => { c.globalAlpha = .6; c.fillStyle = col; c.fillRect(w / 2 - halfW * k, Math.min(Y(z), Y(z + Math.sign(z) * FIELD.endZone)), halfW * 2 * k, FIELD.endZone * k); c.globalAlpha = 1; }; end(goalZ * attackDir, COLORS.home); end(-goalZ * attackDir, COLORS.away);
  c.strokeStyle = 'rgba(255,253,242,.75)'; c.lineWidth = 1.2; c.strokeRect(w / 2 - halfW * k, h / 2 - backZ * k, halfW * 2 * k, backZ * 2 * k);
  const s = (all.length > 11 ? 4 : 4.8) * h / 260, f = play.mode === 'flight' && play.flight, me = player.pos, held = play.mode === 'held' && play.holder;
  if (f && f.spot) { const p = .5 + .5 * Math.sin(now / 90); c.beginPath(); c.arc(X(f.spot.x), Y(f.spot.z), s + 2 + 2 * p, 0, 6.3); c.strokeStyle = '#fffdf2'; c.lineWidth = 1.5; c.stroke(); }
  for (const p of foes) dot(p.pos.x, p.pos.z, s - .5, COLORS.away, 'rgba(255,253,242,.6)'); for (const p of team) if (p !== player) dot(p.pos.x, p.pos.z, s, COLORS.home, held === player && p.hail > .5 ? '#35e0ff' : '#fffdf2');
  const a = Math.atan2(Math.cos(player.yaw) * u, Math.sin(player.yaw) * u); c.save(); c.translate(X(me.x), Y(me.z)); c.rotate(a); c.beginPath(); c.moveTo(s + 4.5, 0); c.lineTo(-s - .5, s + 1.4); c.lineTo(-s * .4, 0); c.lineTo(-s - .5, -s - 1.4); c.closePath(); c.fillStyle = '#ffe03a'; c.fill(); c.strokeStyle = '#0d1436'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke(); c.restore();
  const d = disc.getWorldPosition(tv); dot(d.x, d.z, 3, '#ffffff', '#0d1436');
}
function pointToDisc() {                                    // Player mode: an arrow at the edge of the screen when the disc is out of sight
  const el = $('where'); if (!closeUp() || screen.open || play.mode === 'scored' || play.mode === 'over' || (play.mode === 'held' && play.holder === player)) { el.hidden = true; return; }
  if (drill?.gate) tv2.set(drill.gate.x, .8, drill.gate.z); else disc.getWorldPosition(tv2); screenPt.copy(tv2).project(camera); const behind = tv.copy(tv2).applyMatrix4(camera.matrixWorldInverse).z > 0; let x = screenPt.x, y = screenPt.y; if (behind) { x = -x; y = -y; }
  el.hidden = !behind && Math.abs(x) < .97 && Math.abs(y) < .97; if (el.hidden) return;
  const k = 1 / Math.max(Math.abs(x), Math.abs(y), .01), w = innerWidth / 2, h = innerHeight / 2, px = THREE.MathUtils.clamp(w + x * k * w, 34, innerWidth - 34), py = THREE.MathUtils.clamp(h - y * k * h, 120, floorY - 34); el.style.transform = `translate(${px}px,${py}px) rotate(${Math.atan2(py - h, px - w)}rad)`;
}
const inWay = (q, w, wide) => {                              // does this player stand on the line from the camera to w?
  const c = camera.position, x = w.x - c.x, z = w.z - c.z, l2 = x * x + z * z || 1, u = ((q.x - c.x) * x + (q.z - c.z) * z) / l2;
  return u > 0 && u < 1 - .35 / Math.sqrt(l2) && Math.hypot(c.x + x * u - q.x, c.z + z * u - q.z) < wide && c.y + (w.y - c.y) * u < 2.1; };
const eyeOn = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function clearView(dt) {                                    // close camera and replays: whoever blocks the view fades out
  const again = !!play.replay, on = again || ((closeUp() || cheer8.on) && !screen.open), me = again ? play.replay.who : play.mode === 'scored' ? play.scorer : cam.who || player, mine = play.mode === 'held' && play.holder === player, f = play.mode === 'flight' && play.flight;
  const mate = again || !on ? null : mine ? play.target : f && !f.pull && f.thrower.side === 'home' ? f.target : null, flying = again || (f && !f.pull) || lockOn(), [a, b, c] = eyeOn;
  if (bench.list.length) for (const p of bench.list) { if (!p.root.visible) continue; const q = p.root.position, near = on && (Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < 2.6 || me && inWay(q, a.copy(me.root.position).setY(1.1), .7)), to = near ? .2 : 1; if (p.seen01 !== to) { const v = p.seen01 + (to - p.seen01) * (1 - Math.exp(-9 * dt)); p.show(Math.abs(v - to) < .01 ? to : v); } }
  if (on && me) { a.copy(me.root.position).setY(1.1); if (mate) b.copy(mate.root.position).setY(1.2); if (flying) disc.getWorldPosition(c); }
  for (const p of all) {
    let to = 1; const q = p.root.position;
    if (on && me && p !== me && p !== mate && (p !== player || again || play.mode === 'scored' || Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < 1.5) && !(p === play.holder && !again)) {
      const wide = p.seen01 < .9 ? .75 : .55;               // a little sticky, so nobody flickers
      if (inWay(q, a, wide) || Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < (cheer8.on ? 1.7 : 1.5)) to = .25;
      else if ((mate && mate !== me && flatDist(q, b) > 1 && inWay(q, b, wide)) || (flying && flatDist(q, c) > 1 && inWay(q, c, wide))) to = .42;
    }
    if ((again || cheer8.w > .3) && p !== me) { const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); if (d < 1.25) { to = .03; if (p.seen01 > to) p.show(to); } }      // standing in the lens: gone at once
    if (p.seen01 !== to) { const v = p.seen01 + (to - p.seen01) * (1 - Math.exp(-(to < p.seen01 ? 11 : 6) * dt)); p.show(Math.abs(v - to) < .01 ? to : v); }
  }
}
let model = null;
stage = (look, pose = '') => { stage.on = !!look;                                           // someone to look at while you choose
  if (model) { scene.remove(model.root); model.root.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m?.map && m.map !== shadeTex) m.map.dispose(); }); model = null; } if (!look) return;
  model = makePlayer(look); model.pose = pose === 'party' ? (look.look?.party ? PARTY[PARTIES[look.look.party - 1]] : 'cheer') : pose; model.born = performance.now() / 1000; model.side = 'home'; model.pos.set(halfW - 6, 0, goalZ * .52); model.root.position.copy(model.pos);
};
posing = pose => { if (model) { model.pose = pose; model.once = null; model.born = performance.now() / 1000 - .2; } }; react = (type, d = 1.5) => { if (model) model.once = { type, at: performance.now() / 1000, d }; };
function poseNow(m, t) {                                      // one pose held, or a whole celebration over and over
  if (m.once) { const u = t - m.once.at; if (u < m.once.d) return { type: m.once.type, t: u, dur: m.once.d }; m.once = null; m.born = t; } if (!m.pose) return null;
  if (typeof m.pose === 'string') return { type: m.pose, t: 1 + t % 60, dur: 99 }; const long = d => Math.min(d, 3.6); let u = (t - m.born) % m.pose.reduce((a, [, d]) => a + long(d), screen.open && PAGE_POSE[screen.open] ? 3.4 : .7);
  for (const [type, d] of m.pose) { if (u < long(d)) return { type, t: u, dur: d }; u -= long(d); } return null;
}
const STAGED = ['careers', 'clubs', 'fnew', 'taught', 'stay', 'create', 'hub', 'result', 'teams', 'cup', 'club', ...Object.keys(PAGES)];
let late8 = false;
function moveCamera(dt) {
  if (late8 && screen.open !== 'cup') { late8 = false; stepCup3(); }
  if (half8.on) { if (screen.open === 'half') { drawHalf(dt); return; } half8.going = false; closeHalf(false); }
  if (pals9.who.length || screen.open === 'stay' || screen.open === 'teams' || screen.open === 'cup') stepPals(dt); if (cup3.g || screen.open === 'cup') late8 = true;
  strayScene(); strayMoment(); if (den.on && !denFor()) closeDen();
  if (showDisc.visible && screen.open !== 'create' && !coach9.on) showDisc.visible = false;
  if (try9.id || screen.open === 'shop') stepTry(dt);
  if (model && STAGED.includes(screen.open) && !(finale.on && screen.open === 'result')) {
    const t = performance.now() / 1000, q = model.pos, wide = innerWidth >= 1000, making2 = screen.open === 'create', close = making2 && ['face', 'hair', 'hats'].includes(tabAt), feet = making2 && tabAt === 'extras', e = 1 - Math.exp(-6 * dt), tall = 1.6 * model.root.children[0].scale.x;      // the camera comes in close for faces and hair
    const part9 = !making2 && try9.part; shot.near += ((part9 ? part9.near : close ? 1 : making2 ? { fit: .36, legs: .52 }[tabAt] || 0 : 0) - shot.near) * e; shot.turn += ((part9 ? part9.turn : making2 ? tabAt === 'hair' ? 1.25 : tabAt === 'hats' ? 1 : close ? .75 : tabAt === 'legs' ? 1.1 : tabAt === 'fit' ? 1.5 : .6 : screen.open === 'club' ? 1.7 : screen.open === 'teams' || screen.open === 'cup' && cup3.kit ? .1 : .45) - shot.turn) * e; shot.y += ((part9 ? part9.y * tall / 1.6 : close ? tall : making2 && tabAt === 'fit' ? tall * .74 : making2 && tabAt === 'legs' ? .52 : feet ? .8 : .95) - shot.y) * e;
    model.root.rotation.y = -Math.PI / 2 + shot.turn * Math.sin(t * (making2 ? .55 : .7)) + shot.spin + shot.swing + (screen.open !== 'stay' && pals9.apart); model.root.position.z = q.z - (screen.open !== 'stay' && pals9.apart); model.act = poseNow(model, t); model.animate(0, dt, t, null); holdPhone(); stepCup3();
    showDisc.visible = feet; if (feet) { const l = draft?.look?.disc || 0; if (showDisc.kind !== l) { showDisc.kind = l; dressDisc(l, showDisc.children[0]); } showDisc.position.set(q.x - .5, 1.62 + .05 * Math.sin(t * 1.7), q.z - .82); showDisc.rotation.set(1.02, -Math.PI / 2 + .3, 0); showDisc.children[0].rotation.y = t * .9; }
    const n = shot.near, far3 = (making2 ? 4.35 : 5.4) - (making2 ? 2.75 : 3.55) * n, side = wide ? (making2 ? 1.06 : 1.3) - (making2 ? .68 : .86) * n : 0; const free = wide ? innerWidth - Math.min(620, innerWidth) - innerWidth * .05 - 150 : 0, off = wide ? (1 - free / innerWidth) * camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * far3 : 0; stepDen(off, far3, dt); shot.swing += ((den.on && PAN8[screen.open] || 0) - shot.swing) * (1 - Math.exp(-3.2 * dt)); const cs = Math.cos(shot.swing), sn = Math.sin(shot.swing), ax = q.x + sn * off, az = q.z + cs * off; camera.position.set(ax - cs * far3, (1.35 + (tall + .04 - 1.35) * n) * (1 - try9.w) + try9.h * tall / 1.6 * try9.w, az + sn * far3); camera.lookAt(ax, shot.y - .02 * n, az); sky.position.copy(camera.position); cam.focus.copy(q); return;
  }
  if (coach9.on) { drawCoach(dt); return; }
  if (demoing) { demoCamera(dt); return; }
  if (screen.open === 'photo') { flyPhoto(dt); return; }
  if (screen.open === 'scene') { drawScene(dt); return; }
  if (screen.open === 'moment') { drawMoment(dt); return; }
  if (screen.open === 'lift') { drawLift(dt); return; }
  if (screen.open === 'result' && ceremony.on && !finale.on) startFinale();
  if (screen.open === 'result' && finale.on) { drawFinale(dt); return; }
  if (screen.open === 'intro') {                              // the opening shots
    intro.t += dt; const ends = intro.long ? INTRO : INTRO.slice(0, 1); let k = 0, t = intro.t; while (k < ends.length && t >= ends[k]) t -= ends[k++]; if (k >= ends.length) { actions.kick(); return; }
    if (intro.cut !== k) { intro.cut = k; drawIntro(k); if (k) sound.scuff(); else sound.cheer(); [team, foes].forEach((l, s) => l.forEach((p, i) => { p.act = { type: p.holding ? 'show' : ['cross', 'wave', 'ready', 'flex', 'cross', 'fist', 'ready'][(i + s * 2) % 7], t: .4 + i * .23, dur: 99 }; })); } for (const p of all) if (p.act) p.act.t += dt;
    const u = t / ends[k], e = u * u * (3 - 2 * u), n = teamSize; if (!k) { const long9 = 1.3 + n * 1.18, a = -2.35 + (.72 + .1 * u) * e, R = (halfW + 3) * (1 - e) + (3.9 + long9 * .98) * e; camera.position.set(1.5 + Math.sin(a) * R, 6.5 - 4.7 * e, Math.cos(a) * R * 1.2); camera.lookAt(1.5, 1.6 - 1.45 * e, 0); cam.focus.set(1.5, 0, 0); }
    else { const s = k > 1 ? 1 : -1, z = s * (1.3 + (n - 1) * 1.18 * (s < 0 ? 1 - u : u) * 1) - s * .1; camera.position.set(-1.75, 1.5, z - .75); camera.lookAt(1.6, 1.32, z + .15 + (s < 0 ? -.55 : .55)); cam.focus.set(1.5, 0, z); } sky.position.copy(camera.position); return; }
  const f = 1 - Math.exp(-tune.camFollow * dt);
  if (closeUp() && !screen.open) { closeCamera(dt); return; }
  const locked = lockOn(); tv.copy(locked ? disc.getWorldPosition(tv2) : focusOn()).setY(0); if (duo.on && duo.p && !frozen() && play.mode !== 'scored' && !(duo.vs && pulling())) tv.lerp(tv2.copy(duo.p.root.position).setY(0), .4); tv.x = THREE.MathUtils.clamp(tv.x, -halfW - 2, halfW + 2); tv.z = THREE.MathUtils.clamp(tv.z, -backZ - 1, backZ + 1);   // stay with the pitch when the disc sails out
  cam.focus.lerp(tv, locked ? 1 - Math.exp(-2 * tune.camFollow * dt) : f); let room = 1; if (locked) { screenPt.copy(player.root.position).setY(1).project(camera); room = THREE.MathUtils.clamp(cam.zoom * Math.max(Math.abs(screenPt.x) / .84, screenPt.y / .86, -screenPt.y / .7), 1, 1.7); }
  if (duo.on) room = Math.max(room, roomForTwo());
  cam.yaw += angleTo(cam.yaw, viewYaw()) * (1 - Math.exp(-4 * dt));
  const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw), hang = play.mode === 'flight' && play.flight.pull && play.side === 'away'; cam.lift = (cam.lift || 0) + ((hang ? 1 : 0) - (cam.lift || 0)) * (1 - Math.exp(-2.5 * dt)); cam.up = (cam.up || 0) + ((play.mode === 'scored' ? 1 : 0) - (cam.up || 0)) * (1 - Math.exp(-3 * dt)); const tilt = THREE.MathUtils.degToRad(tune.camTilt - 9 * cam.lift - 5 * cam.up);
  cam.zoom += ((play.mode === 'scored' ? .55 : hang ? 1.25 : room) - cam.zoom) * (1 - Math.exp(-3 * dt));      // push in on the celebration
  const zoom = cam.zoom * FIELD.view, back = tune.camDistance * zoom;
  if (screen.open === 'menu' || screen.open === 'careers' || screen.open === 'clubs' || screen.open === 'fnew' || screen.open === 'setup' || screen.open === 'cup' || screen.open === 'lessons' || screen.open === 'dares' || screen.open === 'cards9' || (screen.open === 'controls' && screen.from === 'menu')) {      // slow lap of the pitch behind the menu
    const a = performance.now() / 14000; camera.position.set(Math.sin(a) * (halfW + 6), 5.5, Math.cos(a) * (halfW + 6) + player.pos.z * .6); camera.lookAt(0, 1.5, player.pos.z * .8); sky.position.copy(camera.position); cam.focus.set(0, 0, player.pos.z * .8); return; }
  camera.position.set(cam.focus.x - sx * back, tune.camHeight * zoom, cam.focus.z - sz * back);
  sky.position.copy(camera.position);
  camera.rotation.set(-tilt, cam.yaw + Math.PI, 0, 'YXZ');
}
touch9.acts = () => {                                       // which buttons a thumb gets: where on the pad (0 is the big one), the button it stands for, and its name
  if (play.replay || demoing || play.mode === 'scored' || play.mode === 'over') return []; const swap = solo() || drill && lessonNow().alone ? [] : [[3, 'LB', 'Switch']], u = play.pull;
  if (role === 'pull' && u) return u.marks[1] === null && u.t < PULL.plant + PULL.ok ? [[0, 'A', 'Step']] : [[0, 'RT', 'Throw']];
  return { aim: [[0, 'RT', 'Throw'], [1, 'Y', 'Hammer'], [2, 'LB', 'Fake'], [3, 'LS', 'Deep']], catch: [[0, 'A', 'Catch'], [1, 'X', 'Dive'], [2, 'B', 'Jump'], [3, 'RT', 'Quick pass']], steal: [[0, 'B', 'Swat'], [1, 'X', 'Dive'], [2, 'A', 'Steal'], ...swap],
    defend: [[0, 'B', 'Swat'], [1, 'X', 'Dive'], [2, 'LT', 'Guard'], ...swap], support: [[0, 'A', 'Call'], [1, 'B', 'Juke']], move: [[0, 'B', 'Juke'], ...swap] }[role] || [];
};
const SHARP = [1, .82, .66, .5], MAX_PIXELS = 4.2e6;      // draw at most about 4 million pixels: still crisp on a Retina screen, and a fanless laptop stays cool
let quality = prefs.light ? 2 : 0; gfx = () => { prefs.light = !prefs.light; savePrefs(); tries = prefs.light ? 9 : 0; setQuality(prefs.light ? 2 : 0); };
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt((input.device === 'touch' ? 1.7e6 : MAX_PIXELS) / (w * h))) * SHARP[quality]);
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const minWide = THREE.MathUtils.degToRad(38);             // narrow windows still see enough width
  camera.fov = Math.max(42, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(minWide / 2) / camera.aspect)));
  camera.updateProjectionMatrix();
}
onresize = resize; resize();

/* ---------- 8. Main loop ---------- */
let last = performance.now(), bank = 0, fps = 60, statAt = 0, slow = 0, smooth = 0, trial60 = null, holdOff = 0, tries = 0, skipDraw = false;
function setQuality(q) { quality = q; slow = smooth = 0; resize(); }
function checkSpeed(dt) {                                   // slow for 3 seconds: draw fewer pixels. If that does not help, the limit is elsewhere (Low Power Mode caps at 30), so go back to sharp
  if ((holdOff -= dt) > 0) return;
  if (trial60) { if ((trial60.t += dt) < 2.5) return; const helped = fps > trial60.fps * 1.12; if (!helped) { setQuality(trial60.from); holdOff = 600; } trial60 = null; return; }
  slow = fps < 50 ? slow + dt : 0; smooth = fps > 57 ? smooth + dt : 0;
  if (slow > 3 && quality < SHARP.length - 1) { trial60 = { fps, from: quality, t: 0 }; setQuality(quality + 1); }
  else if (smooth > 45 && quality && tries < 2 && !prefs.light) { tries++; setQuality(quality - 1); }      // cooled down again: try the sharper picture
}
function showStats(now) {
  for (const b in PAD_BUTTON) $('c-' + b).classList.toggle('on', !!input.held[b]);
  for (const [id, v] of [['ls', input.move], ['rs', input.look]]) $(id).style.transform = `translate(${v.x * 26}px,${-v.y * 26}px)`;
  if (now - statAt < 120) return; statAt = now;
  const { x, z } = player.pos, az = Math.abs(z);
  $('s-speed').textContent = Math.hypot(player.vel.x, player.vel.z).toFixed(1) + ' m/s';
  $('s-zone').textContent = Math.abs(x) > halfW || az > backZ ? 'Out of bounds' : az > goalZ ? (z < 0 ? 'Coral end zone' : 'Blue end zone') : 'In play';
  $('s-pad').textContent = input.padBlocked ? 'Blocked by this page' : input.padId !== null ? 'Connected' : 'Press any button on it';
  $('s-fps').textContent = Math.round(fps) + ' fps, ' + (renderer.domElement.width * renderer.domElement.height / 1e6).toFixed(1) + ' MP';
}
let tempo = 1;
const hardCatch = () => {                                    // time eases down as a hard catch comes in, holds through the press, then eases back up
  const c = play.contact, f = play.flight, sense = my(player, 'awareness', .3), low = 1 - Math.min(85, tune.slowmo * sense + (perk(player, 'slow') ? 16 : 0)) / 100, long9 = perk(player, 'slow') ? 1.5 : 1; if (play.linger > 0) return low;
  if (play.mode !== 'flight' || f.pull || (play.side === seatSide ? play.easy !== false : !perk(player, 'hawk') || c && (c.s < .02 || c.dist > 1.9)) || !c || f.gone || play.tryAt || player.act || c.dist > 3.6 || play.asked > 2.8) return 1;
  return 1 + (low - 1) * (1 - THREE.MathUtils.smoothstep((c.g ?? c.s) - CATCHES[bestCatch(c)].soon, .2, .9 * sense * long9));
};
const slowBy9 = () => guest9() ? Math.min(hardCatch(), asGuest(hardCatch)) : hardCatch(), slowed = { k: 0 };
function frame(now) {
  if (me !== run) return; requestAnimationFrame(frame);
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
  if (dt) { fps += (1 / dt - fps) * .05; checkSpeed(dt); }
  input.poll();
  if (screen.open) { screen.step(now); input.endStep(); if (me !== run) return; stepDemo(dt); stepCoach(dt); } else { play.linger -= dt; const to = slowBy9(); bank += dt * (tempo += (to - tempo) * (1 - Math.exp(-(to < tempo ? 8 : 4.6) * dt))); }
  while (bank >= STEP && !screen.open) { step(STEP); bank -= STEP; }
  const a = bank / STEP;
  if (play.holder) play.holder.tight = rivals(play.holder).some(q => flatDist(q.pos, play.holder.pos) < 3.4);
  const showing = play.replay, live2 = frozen() ? 0 : dt;
  if (!showing) for (const p of all) {
    p.root.position.lerpVectors(p.prev, p.pos, a);
    p.root.rotation.y = p.prevYaw + (p.yaw - p.prevYaw) * a;
    aimHands(p); p.animate(Math.hypot(p.vel.x, p.vel.z), frozen() ? (onShow() ? dt : 0) : dt * tempo, now / 1000, coach9.on ? eyeOf9(p) : moment9.kind === 'face' ? (p === moment9.who[0] ? moment9.who[1] : moment9.who[0]).pos : onShow() || cheer8.w > .5 && p === play.scorer ? camera.position : play.mode === 'pull' ? (p === play.pull.p ? null : play.pull.p.pos) : play.mode === 'flight' || play.mode === 'ground' || play.mode === 'loose' ? play.pos : play.holder && p !== play.holder ? play.holder.pos : null);
  }
  drawBench(dt, now); drawPark(now / 1000); stirFans(dt); drawFans(now / 1000, dt); drawCrowd(now / 1000); drawPlaces(now / 1000); drawBits(frozen() ? 0 : dt); drawPuffs(frozen() ? 0 : dt); drawTreads(frozen() ? 0 : dt); drawDrill(now); rain(now / 1000); breathe(dt); drawParty(dt, now / 1000); drawOpen(now / 1000); drawWind();
  for (const c of clouds) { c.position.x += dt * 1.1; if (c.position.x > 95) c.position.x = -95; }
  if (showing && !photo.on) drawReplay(live2); else { moveCamera(dt); goalCam(frozen() ? 0 : dt); } if (!frozen()) { stepTv(live2); if (play.mode === 'pull') toWatch(); }
  const near2 = showing || screen.open || demoing ? 0 : 1 - tempo; if (Math.abs(near2 - slowed.k) > .002 || camera.zoom !== 1 + .13 * slowed.k) { slowed.k = near2; camera.zoom = 1 + .13 * near2; camera.updateProjectionMatrix(); $('slow').style.opacity = near2 * 1.5; }      // lean in a little with the slow motion
  camera.updateMatrixWorld(); if (half8.on) aimSun(half8.base, 7); else if (model && screen.open) aimSun(model.pos, 11); else if (finale.on || onShow()) aimSun(player.pos, 14); else aimSun(cam.focus); drawTurf();
  if (!showing) { drawPlay(a, dt, now); if (onShow()) player.ring.visible = false; if (photo.on || demoing || coach9.on) hideMarks(); if (coach9.on) for (const p of coach9.cast) p.ring.visible = !!p.ring9; if (live2) record(live2 * tempo); } drawDuo();
  clearView(dt); pointToDisc(); drawLock(); sideTags(dt);
  drawWipe(live2);
  if (!$('panel').hidden) showStats(now);
  const posed = takePictures(); drawTalk(live2); skipDraw = frozen() && !onShow() && !photo.on && !skipDraw && !posed; if (!skipDraw) { const near = photo.on ? BLURS[photo.blur][1] : screen.open === 'create' ? .35 + .65 * shot.near : screen.open && STAGED.includes(screen.open) ? .4 : coach9.on ? .3 : onShow() ? (screen.open !== 'intro' || intro.cut > 0 ? .8 : 0) : showing ? .55 : demoing ? .4 : cheer8.on ? .5 * cheer8.w : 0; lens.soft += (near - lens.soft) * (1 - Math.exp(-5 * dt)); if (near) lens.focus = photo.on ? photo.near : showing ? Math.max(3, camera.position.distanceTo(cam.focus)) : cheer8.on ? camera.position.distanceTo(cheer8.at) : camera.position.distanceTo(model && !onShow() ? model.pos : cam.focus); lens.draw(); }      // menus draw every other frame
}
lineUp('home'); if (run === 1 && !kept) { screen.show('menu'); const d = window.claude?.hot?.data?.draft; if (d) { actions.cnew(); Object.assign(draft, d); drawCreate(); } }
window.game = { duo, vs: { mind: () => G9, on: guest9, step: asGuest }, stay: { get: stay9, fresh: newStay, deal: deal9, take: takeCard, boosts: BOOSTS, end: endStay, save: saveStay }, texts: { all: TEXTS0, send: text0, reply: reply0, page },  curtain, crew: crew8, den, stage: (l, p) => stage(l, p), ROOMY, chooseGuard, postOf, zoneOn, studio, kitOf, faceOf, best, bench, arena, hype, gale, trimFor, flightShape, flightAt, senseOf, goal: goalScored, line: () => goalZ, TESTS, trainNight, endTest, music, TUNES, makeBand, playStep, finish: showResult, lens, light: { sun, hemi, steps, toneOf }, THREE, talk, habit, scene, CHOICES, PLAIN, anyLook, kitLook, OUTFITS, get FIELD() { return FIELD; }, get drill() { return drill; }, LESSONS, actions, newGame, stats, sound, prefs, choosePlay, screen, foes, setTeams, all, switchPlayer, score, lineUp: (side, pull) => lineUp(side, !pull), play, reel, team, step, get match() { return match; }, get career() { return career; }, careers, vault, league: { venueOf, newCareer, newSeason, nextSeason, logMatch, simMine, ranked, foeOf, yours, moveOn, costOf, STATS, TEAMS, DIVISIONS, KINDS, squad, modern, RACES, ovr, myOvr, teamOvr, doWeek, perksDue, capOf, sane, legacy, cast, matchSkill, newWorld, PERKS, GEAR, setGoals, saveCareer, drawHub, page}, switchEnds, get player() { return player; }, get mate() { return others()[0]; }, cam, camera, input, tune, renderer, stageTest: (look, pose) => stage(look, pose), get model() { return model; } };          // handy in the browser console
ready = true; showFocus(); requestAnimationFrame(frame);
input.findPad(); if (input.padBlocked) toast('Controllers are blocked on this page. Open the saved game file instead.');
}

let switchEnds = () => {}, cancelCharge = () => {};
if (!window.THREE) $('focus').textContent = 'Three.js did not load. Check your connection and refresh.';
else try { start(); } catch (err) { console.error(err); $('focus').hidden = false; $('focus').textContent = 'The 3D view could not start. Turn on hardware acceleration in your browser and refresh.'; }
}
</script>
</body>
</html>
