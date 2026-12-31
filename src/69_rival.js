/* ---------- 11g. Big moments ----------
   Face to face with your rival at midfield before the first pull, and a microphone after the big ones. Both ask you something: three answers, and something happens */
const moment9 = { on: false, kind: '', t: 0, at: -1, pick: '', who: [], g: null, gap: 2.4, next: 0, done: null, left: false };
if (!$('moment')) $('scene').insertAdjacentHTML('afterend', '<section id="moment" class="screen bare" aria-label="A big moment" hidden><i id="m-flash" aria-hidden="true"></i><div id="m-main"></div></section>');
function momentCard({ color, face, small, name, tag = '', line, picks, after }) {
  const el = $('m-main'); el.style.setProperty('--c', color); el.style.setProperty('--co', wordsOn(color)); el.innerHTML = `<div class="says9">${face}<div><small>${small}</small><b>${esc(name)}${tag}</b><p>${line}</p></div></div>${after ? `<div class="after9"><p class="so9">${after}</p><button data-pick data-moment="go" class="big">Continue</button></div>` : `<div class="picks9">${picks.map(([k, n, s]) => `<button data-pick data-moment="${k}"><b>${n}</b><span>${s}</span></button>`).join('')}</div>`}`;
}
const quote9 = s => `“${esc(s)}”`;

/* The rival */
goFace = () => {                                            // called when the intro ends. True: hold the pull, there is something to settle first
  const M = moment9; if (M.on) return true; if (!serious() || match.side || match.faced || match.career.v !== 2 || drill || demoing) return false; const c = match.career, r = findRival(c); match.faced = true; if (!r) return false; const i = foes.findIndex(p => p.who === r.q.n); if (i < 0) return false;
  Object.assign(M, { on: true, kind: 'face', t: 0, at: -1, pick: '', who: [team[0], foes[i]], gap: 2.4, r, i, left: false }); intro.on = false;
  [team, foes].forEach((l, s) => l.filter(p => !M.who.includes(p)).forEach((p, j) => { const z = (s ? 1 : -1) * (1.72 + .62 * j), x = .75 + .5 * (j % 2) + .1 * j; p.pos.set(x, 0, z); p.prev.copy(p.pos); p.yaw = p.prevYaw = Math.atan2(-x, -z * .8); p.vel.set(0, 0, 0); p.act = { type: ['cross', 'ready', 'ready', 'cross', 'ready', 'cross'][(j + s) % 6], t: 1 + j * .4, dur: 99 }; p.ring.visible = false; p.root.position.copy(p.pos); }));
  faceCard(); screen.show('moment'); sound.crowdUp?.(); return true;
};
function faceCard(after = '') {
  const M = moment9, c = match.career, q = match.squads[1][M.i]; momentCard({ color: match.foe.color, face: picFor(M.who[1], 'big'), small: `Your rival. ${duelOf(c)}`, name: M.r.q.n, tag: badge(ovrOf(q)), line: quote9(after ? FACE9[M.pick][2](c) : M.line = rivalLine(c)), picks: Object.entries(FACE9).map(([k, [n, s]]) => [k, n, s]), after });
}
function drawFace(dt) {
  const M = moment9, t = M.t, [you, rv] = M.who, u = M.at < 0 ? -1 : t - M.at, close = M.pick === 'shake' ? .44 : M.pick === 'talk' ? .56 : .6, was = M.gap, want = u >= 0 ? close : .6 + 1.8 * (1 - S3(t / 1.7)); M.gap += (want - M.gap) * (1 - Math.exp(-8 * dt)); const v = dt ? Math.min(2.2, Math.abs(M.gap - was) / dt) : 0, walk = t < 1.8;
  M.who.forEach((p, s) => { const w = s ? 1 : -1; p.pos.set(0, 0, w * M.gap); p.prev.copy(p.pos); p.root.position.copy(p.pos); p.yaw = p.prevYaw = s ? Math.PI : 0; p.vel.set(0, 0, walk ? -w * v : 0); p.ring.visible = false; });
  const set = (p, type, at, dur = 99) => { p.act = type ? { type, t: at, dur } : null; };
  if (u < 0) { set(you, walk ? null : 'ready', t - 1.7); set(rv, walk ? null : t < 4.2 ? 'tell' : 'cross', t - 1.7); }
  else if (M.pick === 'shake') { set(you, 'shake', u - .1, 1.75); set(rv, 'shake', u - .1, 1.75); }
  else if (M.pick === 'talk') { set(you, 'tell', u + .35); set(rv, u < 1.1 ? 'cross' : 'dust', u < 1.1 ? u + 2 : u - 1.1); }
  else { set(you, 'cross', u); set(rv, u < 1.2 ? 'tell' : 'dust', u < 1.2 ? u : u - 1.2); }
  for (const p of all) if (!M.who.includes(p) && p.act) p.act.t += dt;
  const half = camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), R = Math.max(2.95, 1.35 / half) + 1.1 * (1 - S3(t / 2.6)) - (u >= 0 ? .35 * S3(u / 1.2) : 0), a = -.42 + .34 * S3(t / 3.4) + .04 * Math.sin(t * .4), low = half < .55 ? .82 : 1.12; camera.position.set(-Math.cos(a) * R, 1.42, Math.sin(a) * R); camera.lookAt(0, low, 0); sky.position.copy(camera.position); cam.focus.set(0, 1, 0);
  if (u > 2.4) moveOn();
}
function moveOn() { const M = moment9; if (M.left) return; M.left = true; if (M.kind === 'walk') { offWalk(); return; } if (M.kind === 'press') { endMoment(true); return; } endMoment(); intro.on = false; screen.hide(); lineUp2('home'); }

/* The press */
playPress = (c, q, done) => {
  const M = moment9, T = TEAMS[c.team]; if (!T || !ASK9[q.k]) { done(); return; } const g = new THREE.Group(), put = (o, x, z, yaw) => { const p = makePlayer(o); p.side = 'home'; p.ring.visible = false; p.show(1); g.add(p.root); p.root.position.set(x, 0, z); p.pos.copy(p.root.position); p.root.rotation.y = yaw; return p; }, seed = c.season * 131 + c.week * 17 + c.team;
  g.position.set(halfW - 6, .15, goalZ * .52); g.rotation.y = -Math.PI / 2; g.add(...pressWall(T)); if (model) model.root.visible = false;
  const me = put(lookOf(c), -.2, 0, .12), them9 = put({ jersey: '#fbf7e6', trim: '#141a45', sleeve: '#141a45', number: '', fist: true, look: { ...kitLook(seed), top: 8, topDye: 6, topDye2: 1, bottom: 5, legDye: 0, hat: 0, shades: 0, shoe: 3, wrist: 0, tall: 1, build: 1 } }, .62, .2, -1.35);
  const mic = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(.013, .017, .15, 12), mat('#20263f')), ball = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), mat('#4a5068')), cube = new THREE.Mesh(new THREE.BoxGeometry(.06, .045, .06), mat('#ffd21f')); ball.position.y = .1; cube.position.y = .045; mic.add(stick, ball, cube); mic.position.set(.026, -.066, .03); mic.rotation.set(1.7, 0, 0); them9.hands[0].add(mic);
  Object.assign(M, { on: true, kind: 'press', t: 0, at: -1, pick: '', who: [me, them9], g, q, c, done, left: false, next: .2 }); scene.add(g); M.sun = sun.intensity; sun.intensity *= .7; pressCard(); screen.show('moment'); sound.whoosh?.();
};
function pressCard(after = '') {
  const M = moment9, Q = ASK9[M.q.k]; if (after) momentCard({ color: TEAMS[M.c.team].color, face: picOf(M.c, { me: true }, M.c.team, 'big'), small: 'You', name: M.c.name, line: quote9(Q[+M.pick + 1][0]), after });
  else momentCard({ color: '#ffd21f', face: `<i class="mic9">${ico('news')}</i>`, small: 'After the match', name: 'Stall 10 News', line: esc(Q[0](M.q.m)), picks: Q.slice(1).map((A, i) => [String(i), quote9(A[0]), effects9(A)]) });
}
function drawPress(dt) {
  const M = moment9, t = M.t, now = performance.now() / 1000, base = M.g.position, [me, them9] = M.who, u = M.at < 0 ? -1 : t - M.at; M.g.updateMatrixWorld(true); const half = camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), happy = M.q.m.won;
  me.act = u < 0 ? { type: happy ? 'ready' : 'cross', t: t + 1, dur: 99 } : { type: 'speak', t: u, dur: 99 }; me.root.rotation.y += ((u < 0 ? .42 : .16) - me.root.rotation.y) * (1 - Math.exp(-5 * dt)); tv.set(.62, 1.55, .4); tv2.set(.1, 1.5, 2.6); me.animate(0, dt, now, u < 0 ? tv : tv2); them9.act = { type: 'mic', t: t + .3, dur: 99 }; tv.set(-.2, 1.5, 0); them9.animate(0, dt, now + 2, tv);
  if (t > M.next && !matchMedia('(prefers-reduced-motion:reduce)').matches) { M.next = t + .9 + Math.random() * 1.6; const f = $('m-flash'); f.style.setProperty('--x', `${Math.random() < .5 ? 6 + Math.random() * 24 : 70 + Math.random() * 24}%`); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; sound.puff('highpass', 2600, 5200, 1, .08, .002, .035); }
  const R = Math.max(2.5, 1.25 / half) + .7 * (1 - S3(t / 2.4)) - (u >= 0 ? .3 * S3(u / 1.3) : 0), a = -.3 + .32 * S3(t / 3) + .04 * Math.sin(t * .35), w = -Math.PI / 2 + a, low = half < .55 ? .8 : 1.02; camera.position.set(base.x + Math.sin(w) * R, base.y + 1.45, base.z + Math.cos(w) * R); camera.lookAt(base.x, base.y + low, base.z + .16); sky.position.copy(camera.position); cam.focus.set(base.x, 1, base.z);
  if (u > 3.4) moveOn();
}

/* Both */
actions.moment = k => {
  const M = moment9; if (!M.on || M.left || M.t < .5) return; if (M.kind === 'walk') { onWalk(k); return; } if (M.at >= 0) { if (M.t - M.at > .6) moveOn(); return; }                  // answered already: any press goes on
  if (k === 'back') { if (M.kind === 'press') { moveOn(); return; } k = 'stare'; }                                              // Back: say nothing, or walk past the microphone
  if (M.kind === 'face') {
    if (!FACE9[k]) return; const c = match.career, me = match.squads[0][0], rv = match.squads[1][M.i], up = (q, l, n) => { for (const s of l) if (Number.isFinite(q.st?.[s])) q.st[s] = Math.min(TOP, q.st[s] + n); }; M.pick = k; M.at = M.t; const card = () => faceCard(k === 'shake' ? 'Chemistry +3' : k === 'talk' ? 'You both play better today' : 'Catching and field sense +6 today'); card(); FACE9[k][3](c);
    if (k === 'talk') { c.vow = 1; up(me, ['speed', 'throwing', 'defense', 'jumping'], 5); up(rv, ['speed', 'throwing', 'defense', 'jumping'], 4); sound.cheer(true); } else if (k === 'stare') { up(me, ['catching', 'awareness'], 6); sound.groan?.(); } else sound.clap?.(.7); saveCareer(c); rumble(k === 'talk' ? .6 : .25, .3, 240);
  } else { if (!ASK9[M.q.k][+k + 1]) return; M.pick = k; M.at = M.t; const got = answerPress(M.c, M.q, +k); saveCareer(M.c); pressCard(list9(got) || 'Everybody writes it down'); sound.cheer(); }
};
function endMoment(go) {
  const M = moment9; if (!M.on) return; M.on = false; M.kind = ''; $('moment').classList.remove('walk9', 'shot9'); M.undo?.(); M.undo = null; if (M.g) { scene.remove(M.g); if (M.sun) sun.intensity = M.sun; M.sun = 0; M.g.traverse(o => { o.geometry?.dispose(); o.skeleton?.dispose(); for (const m of [o.material].flat()) if (m?.map && m.map !== shadeTex) m.map.dispose(); }); M.g = null; if (model) model.root.visible = true; } M.who = []; const f = M.done; M.done = null; if (go) f?.();
}
const strayMoment = () => { if (moment9.on && screen.open !== 'moment') endMoment(); };
function drawMoment(dt) { const M = moment9; if (!M.on) return; M.t += dt; if (M.kind === 'face') drawFace(dt); else if (M.kind === 'walk') drawWalk(dt); else drawPress(dt); }
