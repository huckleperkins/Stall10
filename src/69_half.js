/* ---------- 11d. Halftime ----------
   In career matches to five or more, whoever gets to half of it first sends everybody to the locker room. The coach talks, you pick what to work on, and for the rest of the match the whole team is a little better at it.
   It is the room from 69_lockers.js, built somewhere the match cannot be seen */
const half8 = { on: false, t: 0, g: null, who: [], picked: '', at: 0, was: null, hid: [], going: false, left: false }, FIXES = {      // icon, name, what it does, and to which ratings
  throw: ['disc', 'Trust your throws', 'Bigger green zone, and safer passes from your teammates', { throwing: 9, power: 5 }], hands: ['glue', 'Two hands on it', 'Easier catches, and fewer drops', { catching: 9, awareness: 6 }],
  press: ['guard', 'Get tighter', 'Wider blocks, and defenders who stay closer', { defense: 9, jumping: 5 }], legs: ['legs', 'Run them tired', 'Fresh legs right now, and longer sprints', { stamina: 14, speed: 4 }], fire: ['squad', 'Play for each other', 'A little better at everything', Object.fromEntries(KEYS9.map(k => [k, 4]))]
};
const halfDue = () => !play.half && serious() && !match.side && !drill && !demoing && match.career.v === 2 && POINTS_TO_WIN >= 5 && Math.max(score.home, score.away) === Math.ceil(POINTS_TO_WIN / 2);
function readHalf() {                                       // what went wrong, so the coach knows what to say. The first of the three is their pick
  const S = match.sheet, sum = (l, k) => l.reduce((n, q) => n + (q[k] || 0), 0), lost = sum(S.home, 'l'), took = sum(S.home, 'b'), kept = sum(S.away, 'p'), down = score.away - score.home, tired = team.reduce((n, p) => n + p.stam, 0) / team.length;
  const why = [['fire', down >= 2 ? 3 + down : 0, `${down} behind is nothing. Heads up, and play for each other.`], ['throw', lost >= 2 ? lost * 1.1 : 0, `${lost} turnovers is too many. Take the easy pass.`], ['press', score.away * .9 + (took ? 0 : 1.4), took ? `They have scored ${score.away}. Get closer to them.` : 'We have not blocked a single throw. Get closer to them.'], ['legs', tired < .55 ? 3 : 1.2, 'They are slowing down. Keep running and they will break.'], ['hands', lost ? 1.6 : .8, 'Clean catches win this. Look it all the way into your hands.']].sort((a, b) => b[1] - a[1]);
  const good = down <= -2 ? 'We are on top of them. Do not let up.' : down < 0 ? 'Good half. It is not over yet.' : ''; return { list: why.slice(0, 3).map(q => q[0]), say: `${good ? good + ' ' : ''}${why[0][2]}`, kept };
}
function openHalf() {
  const H = half8, c = career, T = TEAMS[c.team], us = match.us, base = new THREE.Vector3(0, 60, 0), g = new THREE.Group(), room = buildDen(c), n = teamSize; clubsOf = 'career';
  Object.assign(H, { on: true, t: 0, picked: '', at: 0, g, base, who: [], read: readHalf(), going: false, left: false }); g.position.copy(base); g.rotation.y = -Math.PI / 2; g.add(room); room.position.set(0, 0, 0);
  const put = (o, x, z, act, look) => { const p = makePlayer(o); p.side = 'home'; p.ring.visible = false; p.show(1); g.add(p.root); p.root.position.set(x, 0, z); p.root.rotation.y = Math.atan2(look[0] - x, look[1] - z); p.act8 = act; H.who.push(p); return p; };
  const seed = c.team * 37 + 11, spot = [.06, -.66], boss = put({ jersey: '#fbf7e6', trim: T.color, sleeve: T.color, number: '', look: { ...kitLook(seed), beard: 2, top: 8, topDye: 0, topDye2: 1, bottom: 5, legDye: 6, hat: 2, hatDye: 6, shades: 0, shoe: 3, chain: 0, wrist: 3, tall: 2, build: 2 } }, spot[0], spot[1], 'tell', [0, 3]);
  const board = new THREE.Group(), add = (w, h, d, m, x, y, z) => { const o = slab3(w, h, d, m, x, y, z); board.add(o); }; add(.21, .29, .014, plain8('#8a5a34'), 0, 0, 0); add(.18, .24, .006, plain8('#fffdf2'), 0, -.012, .01); add(.08, .025, .02, plain8('#a9adb5'), 0, .135, .01); board.position.set(0, -.12, .075); board.rotation.set(-.25, 0, .1); boss.hands[1].add(board);
  const spots = [[-.66, .42, 'ready'], [.84, .42, 'knee'], [1.0, -.5, 'cross'], [-1.0, -.6, 'puff'], [-.42, 1.2, 'knee'], [.42, 1.2, 'knee'], [1.44, -.02, 'ready']];
  match.looks[0].slice(0, Math.min(n, 7)).forEach((f, i) => { const [x, z, act] = spots[i], name = (f.who || match.squads[0][i]?.name || '').trim().split(/\s+/).pop().slice(0, 12); put({ ...kitOf(us, f), name }, x, z, act, spot); });
  H.was = { a: sun.color.clone(), b: sun.intensity, c: hemi.color.clone(), d: hemi.groundColor.clone(), e: hemi.intensity }; H.hid = scene.children.filter(o => o.visible && !o.isLight && o !== sun.target); scene.add(g);
  sun.color.set('#fff0d6'); sun.intensity = 2.7; hemi.color.set('#e9edff'); hemi.groundColor.set(mixHex('#b9a792', T.color, .2)); hemi.intensity = 1.55; play.fade = 0; $('fade').style.opacity = 0; $('call').hidden = $('goal').hidden = true; drawHalfPage(); screen.show('half'); screen.at = 0; screen.mark(); sound.clap?.(.4);
}
function drawHalfPage() {
  const H = half8, side = (T, n) => `<div style="--c:${T.color};--co:${wordsOn(T.color)}">${iconOf(T) || ''}<span>${esc(T.nick)}</span><b>${n}</b></div>`;
  redo('half-main', `<div class="count8">${side(match.us, score.home)}${side(match.foe, score.away)}</div>${tugs()}<p class="say8">${esc(H.read.say)}</p><h2>What do we work on?</h2><div class="fix8">${H.read.list.map((k, i) => { const [icon, name, say] = FIXES[k]; return `<button data-pick data-half="${k}"${H.picked === k ? ' class="on"' : ''}>${ico(icon)}<span><b>${name}</b><small>${say}</small></span>${i ? '' : '<em>Coach’s pick</em>'}</button>`; }).join('')}</div>`);
}
actions.half = k => {
  const H = half8; if (!H.on || H.picked || !FIXES[k] || H.t < .35) return; H.picked = k; H.at = H.t; for (const q of match.squads[0]) for (const [s, n] of Object.entries(FIXES[k][3])) if (Number.isFinite(q.st?.[s])) q.st[s] = Math.min(TOP, q.st[s] + n);
  if (k === 'legs') for (const p of team) { p.stam = 1; p.tired = false; } if (score.home - score.away >= 2) for (const q of match.squads[1]) q.st.defense = Math.min(TOP, q.st.defense + 3);      // they had a talk as well
  drawHalfPage(); sound.pick(); sound.cheer(); sound.clap?.(.7); rumble(.4, .4, 260);
};
function closeHalf(back = true) {
  const H = half8; if (!H.on) return; H.on = false; scene.remove(H.g); H.g.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m?.map && m.map !== shadeTex) m.map.dispose(); }); for (const o of H.hid) o.visible = true; H.hid = []; H.g = null; H.who = []; const w = H.was; sun.color.copy(w.a); sun.intensity = w.b; hemi.color.copy(w.c); hemi.groundColor.copy(w.d); hemi.intensity = w.e;
  if (!back) return; screen.hide(); const p = play.scorer; attackDir *= -1; lineUp(p.side === 'home' ? 'away' : 'home'); call('Second half'); sound.whistle(2);
}
goHalf = () => {                                            // from afterGoal: true if this was half
  if (half8.on || half8.going) return true; if (!halfDue()) return false; play.half = half8.going = true; const go = () => { if (half8.going) openHalf(); }; if (curtain.off || matchMedia('(prefers-reduced-motion:reduce)').matches) go(); else curtain.close([match.us, { color: match.us.color }], go); return true;
};
function drawHalf(dt) {
  const H = half8, t = H.t += dt, now = performance.now() / 1000, [boss, ...crew] = H.who, u = H.picked ? t - H.at : -1; for (const o of H.hid) o.visible = false;
  H.g.updateMatrixWorld(true); tv.copy(boss.root.position); tv.y = 1.55; for (const p of H.who) p.pos.copy(p.root.position); crew.forEach((p, i) => { const type = u > .1 + i * .06 ? 'cheer' : p.act8, d = u > 0 ? u - .1 - i * .06 : t + 1 + i * .37; p.act = { type, t: d, dur: 99 }; p.animate(0, dt, now + i * .4, tv); });
  tv2.set(0, 0, 0); const face8 = crew[Math.floor(t / 2.4) % Math.max(1, crew.length)]; if (face8) { tv2.copy(face8.root.position); tv2.y = 1.4; } boss.calling = u < 0; boss.act = u > .05 ? { type: 'clap', t: u, dur: 99 } : { type: 'tell', t: t + .4, dur: 99 }; boss.animate(0, dt, now, tv2);
  const wide = innerWidth >= 1000, free = wide ? innerWidth - Math.min(620, innerWidth) - innerWidth * .05 - 150 : 0, e = S3(t / 2.6), far8 = 6 - .7 * e, off = wide ? (1 - free / innerWidth) * camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * far8 : 0, a = -.2 + .18 * e + .04 * Math.sin(t * .22), cs = Math.cos(a), sn = Math.sin(a), ax = H.base.x + sn * off, az = H.base.z + cs * off;
  camera.position.set(ax - cs * far8, H.base.y + 1.72 - .1 * e, az + sn * far8); camera.lookAt(ax, H.base.y + 1.02, az); cam.focus.copy(H.base); cam.focus.y += 1;
  if (u > 1.55 && !H.left) { H.left = true; if (curtain.off || matchMedia('(prefers-reduced-motion:reduce)').matches) closeHalf(); else curtain.close([match.us, match.foe], () => closeHalf()); }
}
if (!$('half')) $('scene').insertAdjacentHTML('afterend', '<section id="half" class="screen side" aria-label="Halftime" hidden><h1>Halftime</h1><div class="desk" id="half-main"></div></section>');
