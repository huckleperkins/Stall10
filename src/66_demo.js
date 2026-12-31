/* A real match behind the main menu. The computer plays your side too, and a TV camera follows the disc.
   Nothing it does counts: no sounds, no messages, no scores kept. A new game starts from scratch as soon as you leave the menu. */
const demo = { wait: 1.1, t: 0, kind: 0, side: 1, look: new THREE.Vector3(), at: new THREE.Vector3(), cut: true, was: '', key: 'RT', pick: null, off: 0, scan: 0, react: 0, flight: null, did: false, ex: 0, ez: 0, turn: 0 };
const demoFits = () => DEMO_ON.includes(screen.open) && !coachFits() && !model && !drill && !document.hidden && quality < 2 && !prefs.light && !matchMedia('(prefers-reduced-motion:reduce)').matches && $('panel').hidden;
endDemo = () => { if (!demoing) return; demoing = hush = false; document.body.classList.remove('demo'); tempo = 1; bank = 0; newGame(); };
function autoPilot() {                                      // plays for whoever you would be controlling
  const I = input, P = player, m = play.mode, D = demo, home = play.side === 'home', run3 = (x, z, fast) => { const l = Math.hypot(x, z); if (l < .15) return; const k = 1 / Math.max(1, l), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); I.move = { x: -(x * c - z * s) * k, y: (x * s + z * c) * k }; I.held.RT = !!fast && l > 2.6; }, to = (q, fast) => run3(q.x - P.pos.x, q.z - P.pos.z, fast);
  const was = I.held; I.move = { x: 0, y: 0 }; I.look = { x: 0, y: 0 }; I.held = {}; I.pressed = {}; I.released = {};
  if (m === 'pull') { const u = play.pull; if (u.p !== P) return; if (u.marks[0] === null) { if (u.t > PULL.step - .02) I.pressed.A = true; } else if (u.marks[1] === null) { if (u.t > PULL.plant - .02) I.pressed.A = true; } else { I.held.RT = u.t > PULL.plant + .12 && play.power < (PULL.low + PULL.high) / 2; if (I.held.RT && !was.RT) I.pressed.RT = true; } return; }
  if (m === 'held' && play.holder === P) {
    if (play.charging) { const q = D.pick; if (q) run3(q.pos.x + q.vel.x * .6 - P.pos.x + D.ex, q.pos.z + q.vel.z * .6 - P.pos.z + D.ez); I.held.RT = false; I.held[D.key] = distToPower(play.leadDist) + D.off > play.power; return; }
    if (play.heldFor < .45) return; if (--D.scan > 0) { if (D.pick) to(D.pick.pos); return; } D.scan = 12; const dir = dirOf('home'); let top = -9, best = null;
    for (const q of others()) { const d = flatDist(q.pos, P.pos), gap = Math.min(...foes.map(e => flatDist(e.pos, q.pos))), ux = (q.pos.x - P.pos.x) / (d || 1), uz = (q.pos.z - P.pos.z) / (d || 1); let lane = 9; for (const e of foes) { const rx = e.pos.x - P.pos.x, rz = e.pos.z - P.pos.z, a = rx * ux + rz * uz; if (a > .6 && a < d - 1) lane = Math.min(lane, Math.abs(rx * uz - rz * ux)); } const v = Math.min(3.5, gap) + Math.min(1.2, lane) + (d > 28 ? -2 : d < 4 ? -1 : 0) + dir * (q.pos.z - P.pos.z) * .045 + Math.random() * .6; if (v > top) { top = v; best = q; } }
    if (best && (top > 3.3 || play.stall < 4 || play.heldFor > 5)) { D.pick = best; const d = flatDist(best.pos, P.pos); D.ex = gauss() * d * .03; D.ez = gauss() * d * .03; D.off = gauss() * .03; D.key = Math.random() < .55 ? 'RT' : 'LT'; to(best.pos); I.held.RT = false; I.held[D.key] = I.pressed[D.key] = true; } return;
  }
  if (m === 'flight') {
    const f = play.flight, c = play.contact; if (D.flight !== f) { D.flight = f; D.did = false; D.react = .28 + Math.random() * .16; }
    if (home) { if (c && play.easy === false && !D.did && !$('cue').hidden && c.s < CATCHES[bestCatch(c)].soon + .02) { D.did = true; const b = bestCatch(c); I.pressed[b === 'Y' ? 'B' : b] = true; } return; }
    if (f.t < D.react) return; to(f.spot, true); if (c && !D.did && c.s < .22 && !$('cue').hidden) { D.did = true; I.pressed[c.dist <= 1.9 ? 'B' : 'X'] = true; } return;
  }
  if (m === 'held' && !home) { const h = play.holder, man = P.man || foes[0]; if (man === h) { const u = flatDist(P.pos, h.pos) || 1; if (u > 2.6) to(h.pos, u > 5); else { I.held.LT = true; run3(h.pos.x + (P.pos.x - h.pos.x) / u * 2 - P.pos.x, h.pos.z + (P.pos.z - h.pos.z) / u * 2 - P.pos.z); } } else { const u = flatDist(man.pos, h.pos) || 1, x = man.pos.x + (h.pos.x - man.pos.x) / u * 1.3 - P.pos.x, z = man.pos.z + (h.pos.z - man.pos.z) / u * 1.3 - P.pos.z; if (Math.hypot(x, z) > .5) run3(x, z, true); } return; }
  if (m === 'loose' || m === 'ground') { if (home) to(play.pos, true); else if (P.man) to(P.man.pos, true); }
}
function stepDemo(dt) {                                     // called every frame while a screen is open
  if (!demoFits()) { if (demoing && (coachFits() || !DEMO_ON.includes(screen.open))) endDemo(); return false; }
  if (!demoing) { if ((demo.wait -= dt) > 0) return false; newGame(); demoing = true; demo.cut = true; demo.t = 0; demo.was = ''; tempo = 1; bank = 0; document.body.classList.add('demo'); }
  if (Math.max(score.home, score.away) >= POINTS_TO_WIN - 1) score.home = score.away = 0;      // it never ends
  const mine = { move: input.move, look: input.look, held: input.held, pressed: input.pressed, released: input.released }; hush = true; autoPilot(); bank += dt;
  while (bank >= STEP) { step(STEP); bank -= STEP; } Object.assign(input, mine); hush = false; toasts.line.length = 0; endToast(); return true;
}
const sideOf2v = f => f.thrower.side === 'home' ? (f.pull ? foes : team) : f.pull ? team : foes, demoMid = new THREE.Vector3(), demoAt = new THREE.Vector3(), demoTo = new THREE.Vector3(), DEMO_CUTS = [0, 1, 0, 2];
function demoCamera(dt) {
  const D = demo, V = THREE.MathUtils, scored = play.mode === 'scored', state = scored ? 'goal' : play.mode === 'pull' ? 'pull' : play.side, dir = dirOf(play.side); D.t += dt; cam.yaw = viewYaw();
  if (state !== D.was || (D.t > 11 && play.mode === 'held')) { D.was = state; D.t = 0; D.cut = true; D.side = scored ? 1 : Math.random() < .5 ? -1 : 1; D.kind = scored ? 3 : state === 'pull' ? 1 : DEMO_CUTS[D.next = ((D.next || 0) + 1) % DEMO_CUTS.length]; D.turn = scored ? play.scorer.root.rotation.y - .9 : 0; }
  const f = play.mode === 'flight' && play.flight, catcher = f && (f.target || nearest(sideOf2v(f), f.spot)), u = f ? V.clamp(f.t / f.time, 0, 1) : 0; let who = scored ? play.scorer.root.position : play.mode === 'held' ? play.holder.root.position : disc.getWorldPosition(tv2), k = D.kind; let gap = 0; if (catcher) { const q = catcher.root.position; gap = Math.min(14, Math.hypot(q.x - who.x, q.z - who.z)); who = demoMid.copy(who).lerp(q, f.pull || gap > 8 ? 1 : .5 + .5 * u); who.y = 1; }      // in the air: whoever is about to catch it, with the disc coming in
  demoTo.set(who.x, 1.05, who.z); if (k !== 3 && play.mode === 'held') demoTo.z += dir * (k === 2 ? 0 : 1.8); demoTo.x = V.clamp(demoTo.x, -halfW, halfW); demoTo.z = V.clamp(demoTo.z, -backZ, backZ);
  D.look.lerp(demoTo, D.cut ? 1 : 1 - Math.exp(-(k === 3 ? 6 : f ? 4.6 : 2.8) * dt)); const L = D.look;
  if (k === 3) { D.turn += dt * .32; demoAt.set(L.x + Math.sin(D.turn) * 4.6, 1.35, L.z + Math.cos(D.turn) * 4.6); }
  else if (k === 1) demoAt.set(L.x * .85 + 1.8 * D.side, 2.2, L.z - dir * (6.8 + gap * .2));
  else if (k === 2) demoAt.set(L.x * .7 - 1.8 * D.side, 1.9, L.z + dir * 7.4);
  else demoAt.set(L.x + D.side * (7 + gap * .22), 2.2 + gap * .05, L.z - dir * 2.2);
  demoAt.x = V.clamp(demoAt.x, -halfW - 3.5, halfW + 3.5); demoAt.z = V.clamp(demoAt.z, -backZ - 6, backZ + 6); D.at.lerp(demoAt, D.cut ? 1 : 1 - Math.exp(-(k === 3 ? 6 : f ? 4.2 : 2.4) * dt)); D.cut = false;
  const x = L.x - D.at.x, z = L.z - D.at.z, l = Math.hypot(x, z) || 1, wide = innerWidth >= 1000, free = wide ? innerWidth - Math.min(620, innerWidth) - innerWidth * .05 - 150 : 0, off = wide ? (1 - free / innerWidth) * camera.aspect * Math.tan(V.degToRad(camera.fov / 2)) * l : 0, sx = -z / l * off, sz = x / l * off;      // slide over, so the play is in the open part of the screen
  camera.position.set(D.at.x + sx, D.at.y, D.at.z + sz); camera.lookAt(L.x + sx, L.y + (wide ? .15 : 0), L.z + sz); sky.position.copy(camera.position); cam.focus.set(L.x, 0, L.z);
}
