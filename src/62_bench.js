/* ---------- 6e. The sidelines: substitutes who live the game, a coach each, and their gear ---------- */
const bench = { list: [], ready: false, was: 'off', owner: 'home', gear: null }, SAYS = { attack: ['Space!', 'Swing it!', 'Patience!', 'Keep moving!', 'Look deep!'], defend: ['Hands up!', 'Stay tight!', 'No deep!', 'Force it!', 'Pressure!'] };
function fillBench() {                                      // made when a match starts, not while you are in the menu. In a career they are the players you left out
  bench.ready = true; const subs = teamSize > 5 ? 2 : 3, gear = bench.gear = new THREE.Group(); scene.add(gear);
  for (const s of [0, 1]) {
    const side = s ? 'away' : 'home', sx = s ? 1 : -1, kit = s ? { jersey: COLORS.away, trim: STREET || BEACH ? COLORS.away : '#fbf7e6', shorts: '#f3efe0' } : { jersey: '#fbf7e6', trim: COLORS.home, sleeve: COLORS.home }, seed = (match ? 300 + 41 * (match.foe?.nick?.length || 0) * s : 77) + s * 13;
    for (let i = 0; i <= subs; i++) {
      const spare = pools[s].slice(teamSize)[i - 1]; let p;
      if (!i) p = makePlayer({ ...kit, trim: s ? COLORS.away : COLORS.home, number: '', look: { ...kitLook(seed + 5), beard: s ? 5 : 2, ...(BEACH ? { top: 10, topDye: 0, topDye2: 1, bottom: 1, legDye: 2, hat: 5, hatDye: 1, shades: 4, shoe: 3 } : { top: STREET ? 4 : 8, topDye: 0, topDye2: 1, bottom: 5, legDye: 6, hat: 2, hatDye: 6, shades: 0, shoe: 3 }), chain: 0, wrist: 3, tall: 2, build: 2 } });
      else if (typeof spare === 'function') p = spare(); else p = makePlayer({ ...kit, wear: match && !STREET && !BEACH ? wearOf(s ? match.foe : match.us, !!s) : null, number: String(33 + i * 8 + s * 3), look: { ...kitLook(seed + i * 101), ...(STREET || BEACH ? ownClothes(seed, i + s * 5) : {}) } });
      p.side = side; p.coach = !i; p.sub = i; p.spot = { x: sx * (halfW + (i ? 3.4 + .3 * (i % 2) : 2.75)), z: -sx * 1.2 + (i - subs / 2) * 1.45, lag: 4.6 + i * .16 }; p.rest = 1 + i * 1.7; p.at = 0; p.st = null; p.ring.visible = false; p.who = '';
      if (!i) { const b = new THREE.Group(); b.add(mesh(new THREE.BoxGeometry(.21, .29, .014), mat('#8a5a34')), mesh(new THREE.BoxGeometry(.18, .24, .006), mat('#fffdf2'), 0, -.012, .01), mesh(new THREE.BoxGeometry(.08, .025, .02), mat('#a9adb5'), 0, .135, .01)); b.position.set(0, -.12, .075); b.rotation.set(-.25, 0, .1); p.hands[1].add(b); }
      bench.list.push(p); p.pos.set(p.spot.x, 0, p.spot.z); p.prev.copy(p.pos); p.yaw = p.prevYaw = -sx * Math.PI / 2; p.root.position.copy(p.pos); p.root.rotation.y = p.yaw;
    }
    /* A bench seat, bags, a drinks cooler, and a stack of spare discs */
    const add = (geo, color, x, y, z, ry = 0) => { const m = mesh(geo, mat(color), sx * (halfW + x), y, z); m.rotation.y = ry; gear.add(m); return m; }, tone = s ? COLORS.away : COLORS.home, z0 = -sx * 1.2;
    add(new THREE.BoxGeometry(.34, .07, 3.4), '#d9a566', 4.38, .44, z0); for (const d of [-1.45, 0, 1.45]) add(new THREE.BoxGeometry(.28, .42, .08), '#4a4d57', 4.38, .21, z0 + d);
    add(new THREE.CylinderGeometry(.2, .18, .5, 20), '#f5821f', 4.36, .73, z0 + 1.35); add(new THREE.CylinderGeometry(.21, .21, .07, 20), '#fffdf2', 4.36, 1.0, z0 + 1.35); add(new THREE.BoxGeometry(.05, .05, .08), '#fffdf2', 4.13, .56, z0 + 1.35);
    [[0, 2.3, tone], [.14, 2.85, '#1d2a57'], [-.05, -2.3, '#ffd23a'], [.1, -2.8, tone]].forEach(([dx, dz, c], i) => { const bag = add(new THREE.CapsuleGeometry(.17, .3, 4, 12), c, 4.2 + dx, .17, z0 + dz, .4 + i); bag.rotation.set(Math.PI / 2, 0, .5 + i * .8); });
    for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(.19, .2, .028, 24), ['#fffdf2', tone, '#fffdf2', '#ffd23a', '#fffdf2'][i], 4.36, .492 + i * .03, z0 - .7);
    for (const d of [-.1, .2, .42]) { add(new THREE.CylinderGeometry(.035, .035, .2, 10), '#7fc4f0', 4.33 + d * .1, .58, z0 + .5 + d); add(new THREE.CylinderGeometry(.02, .025, .05, 10), tone, 4.33 + d * .1, .705, z0 + .5 + d); }
  }
}
const homeSpot = p => THREE.MathUtils.clamp((play.holder && play.mode === 'held' ? play.holder.pos : play.pos).z * .85 + dirOf(play.side) * 8.5, -goalZ * .85, goalZ * .85) + p.spot.z;      // a little ahead of the play, where the camera looks
const pickAct = (p, list, dur, t = -Math.random() * .35) => { p.act = { type: list[Math.floor(Math.random() * list.length)], t, dur }; };
function sendBack(p) { p.at = homeSpot(p); p.pos.set(p.spot.x, 0, p.at); p.prev.copy(p.pos); p.vel.set(0, 0, 0); p.act = null; p.rest = Math.random() * 5; }
function drawBench(dt, now) {
  const on = !drill && quality < 3 && (!frozen() || ['pause', 'intro', 'photo', 'plays', 'moment'].includes(screen.open)); if (on && !bench.ready) fillBench(); if (!bench.ready) return;
  bench.gear.visible = on; const goalNow = play.mode === 'scored' && !play.replay && !play.replayed, scorer = goalNow && play.scorer, last = scorer && score[scorer.side] >= POINTS_TO_WIN, live = frozen() && screen.open !== 'intro' ? 0 : dt, D = play.holder && play.mode === 'held' ? play.holder.pos : play.pos;
  const news = goalNow && bench.was !== 'goal' ? 'goal' : !goalNow && bench.was === 'goal' ? 'back' : on && play.mode === 'held' && bench.owner !== play.side ? 'turn' : ''; bench.was = goalNow ? 'goal' : 'on'; if (play.mode === 'held') bench.owner = play.side;
  bench.beat = (bench.beat || 0) + 1;
  for (const p of bench.list) {
    if (!on) { p.root.visible = false; continue; }
    const glad = scorer && scorer.side === p.side, sx = Math.sign(p.spot.x);
    if (news === 'back') sendBack(p); else if (news === 'goal') { if (glad) pickAct(p, p.coach ? ['fist', 'clap'] : ['cheer', 'cheer', 'fist', 'clap'], 9); else pickAct(p, ['ohno', 'cross', 'ready'], 2.2); }
    else if (news === 'turn' && p.side === play.side && Math.random() < .8) { pickAct(p, ['clap', 'fist', 'clap'], 1.3 + Math.random()); if (p.sub === 1) shout(p, 'Let’s go!', 20); }
    if (live) {
      /* Where to stand: along with the play, a little ahead of it. When your side wins the match, on the field with everyone */
      const wantZ = homeSpot(p); if (Math.abs(wantZ - p.at) > p.spot.lag) p.at = wantZ; let x = p.spot.x, z = p.at, top = 4.4;
      if (glad) { top = 6.4; if (last) { const a = p.sub * 1.5 + (sx > 0 ? .4 : 0) + 2.4 * sx; x = scorer.pos.x + Math.sin(a) * 2.5; z = scorer.pos.z + Math.cos(a) * 2.5; } else { x -= sx * (1.5 + .5 * (p.sub % 2)); } }
      for (const q of bench.list) if (q !== p && q.side === p.side) { const dx = p.pos.x - q.pos.x, dz = p.pos.z - q.pos.z, l = Math.hypot(dx, dz); if (l < .85) { z += (dz < 0 || !dz && p.sub < q.sub ? -1 : 1) * (.85 - l) * 1.6; if (last && glad) x += (dx < 0 ? -1 : 1) * (.85 - l); } }
      for (const q of all) { const dx = p.pos.x - q.pos.x, dz = p.pos.z - q.pos.z, l = Math.hypot(dx, dz); if (l < 1.3 && !last) z += (dz < 0 ? -1 : 1) * (1.3 - l) * 1.4; }
      const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), v = d < .12 ? 0 : Math.min(top, d * 2.4), e = 1 - Math.exp(-5.5 * live); p.vel.x += ((d ? dx / d * v : 0) - p.vel.x) * e; p.vel.z += ((d ? dz / d * v : 0) - p.vel.z) * e; p.pos.addScaledVector(p.vel, live); p.prev.copy(p.pos);
      const s = Math.hypot(p.vel.x, p.vel.z), face = s > .9 ? Math.atan2(p.vel.x, p.vel.z) : glad && last ? Math.atan2(scorer.pos.x - p.pos.x, scorer.pos.z - p.pos.z) : Math.atan2(D.x - p.pos.x, D.z - p.pos.z); p.yaw += angleTo(p.yaw, face) * (1 - Math.exp(-7 * live)); p.prevYaw = p.yaw;
      if (p.act && ((p.act.t += live) >= p.act.dur || s > 1.4 && !glad)) p.act = null;
      if (!goalNow && !p.act && s < .5 && (p.rest -= live) < 0) { p.rest = 3 + Math.random() * 7; pickAct(p, p.coach ? ['cross', 'ready', 'clap'] : ['clap', 'cross', 'ready', 'clap'], 2 + Math.random() * 3.5);
        if (play.mode === 'held' && Math.random() < .5) { const w = SAYS[play.side === p.side ? 'attack' : 'defend']; shout(p, w[Math.floor(Math.random() * w.length)], 14); } }
    }
    p.root.position.copy(p.pos); p.root.rotation.y = p.yaw; screenPt.copy(p.pos).setY(1).applyMatrix4(camera.matrixWorldInverse); const ahead = -screenPt.z, seen = ahead > -2 && Math.abs(screenPt.x) < 5 + ahead * 1.15 * Math.max(1, camera.aspect) * Math.tan(camera.fov / 360 * Math.PI) / camera.zoom;
    p.root.visible = seen; p.owed = (p.owed || 0) + live; if (seen && (ahead < 15 || (bench.beat + p.sub) % 2)) { p.animate(Math.hypot(p.vel.x, p.vel.z), Math.min(.1, p.owed), now / 1000, onShow() ? null : D); p.owed = 0; }      // far away, every other frame will do
  }
}
