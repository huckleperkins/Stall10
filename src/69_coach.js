/* ---------- 11h. The coach ----------
   On the practice page your own player acts out whichever lesson you are looking at, with teammates, defenders and a real disc, over and over.
   It borrows the players of the match (nothing is being played while this page is open) and hands them back when you leave. */
const calmly9 = matchMedia('(prefers-reduced-motion:reduce)'), coachFits = () => (screen.open === 'lessons' || screen.open === 'controls' && how.live) && innerWidth >= 1000 && !drill && !calmly9.matches && $('panel').hidden;
const TURN9 = -Math.PI / 2, BACK9 = Math.PI, base9 = { x: 0, z: -5 };                       // everyone's spots are measured from here. The throw goes along +z, and the camera stands on the -x side
if (!$('l-tip')) $('l-list').insertAdjacentHTML('afterend', '<aside id="l-tip" aria-live="polite" hidden></aside>');
for (const [id, page8] of [['l-dip', 'lessons'], ['w-dip', 'controls']]) if (!$(id)) $(page8).insertAdjacentHTML('afterbegin', `<i id="${id}" class="dip9" aria-hidden="true"></i>`);
function put9(p, x, z, yaw = 0, act = null) {
  p.pos.set(base9.x + x, 0, base9.z + z); p.prev.copy(p.pos); p.root.position.copy(p.pos); p.vel.set(0, 0, 0); p.yaw = p.prevYaw = p.root.rotation.y = yaw; p.cut = p.home = p.meets = null; p.act = act ? { type: act, t: .6, dur: 99 } : null;
  p.follow = p.lean = p.bank = p.rise = p.twist = p.tw = p.stoop = 0; p.holding = p.charging = p.stance = p.run = p.calling = p.fancy = p.tired = p.sprinting = false; p.throwType = 'X'; p.stam = 1; p.arms = 0; p.reach.w = 0; p.show(1); p.root.visible = true; p.go9 = p.slide9 = p.eye9 = null; p.ring9 = false; p.face9 = yaw; coach9.cast.push(p); return p;
}
const go9 = (p, x, z, v = 4, face = null) => { p.go9 = { x: base9.x + x, z: base9.z + z, v }; if (face !== null) p.face9 = face; p.turn9 = face === null; }, act9 = (p, type, dur, more) => { p.act = { type, t: 0, dur, ...more }; };
const give9 = p => { const C = coach9; C.hold = p; C.f = null; showDisc.visible = true; C.snap = 0; p.holding = true; }, wind9 = (p, type = 'X') => { p.throwType = type; p.charging = true; };
const toss9 = (p, o) => { p.charging = false; p.follow = 1; p.big = THREE.MathUtils.clamp((o.T || 1) - .6, .1, 1); coach9.swing = { p, o, t: WHIP }; };      // the arm swings first, then the disc goes
function fly9b(from, o) {                                    // in the air. o: who it is for and how they meet it, or a spot on the grass; T seconds, h metres of arc, bend metres to the side
  showDisc.visible = true;
  const C = coach9; if (showDisc.parent !== scene) { scene.add(showDisc); showDisc.scale.setScalar(1); } C.hold = null; C.f = { h: .5, bend: 0, how: 'two', T: 1, kind: 'X', ...o, A: from.clone(), B: new THREE.Vector3(), t: 0 };
}
const leaves9 = p => { p.root.updateWorldMatrix(true, true); return showDisc.getWorldPosition(new THREE.Vector3()); }, at9 = (x, y, z) => new THREE.Vector3(base9.x + x, y, base9.z + z);
function meet9(f) {                                         // where the disc and whoever it is for come together
  const p = f.to; if (!p) { f.B.copy(f.end); return; } const left = Math.max(0, f.T - f.t), s = Math.sin(p.yaw), c = Math.cos(p.yaw), [ahead, high] = { two: [.4, 1.22], jump: [.12, 2.52], dive: [1.72, .38], slap: [.62, 1.5] }[f.how];
  f.B.set(p.pos.x + p.vel.x * left * (f.how === 'dive' ? 0 : 1) + s * ahead, high, p.pos.z + p.vel.z * left * (f.how === 'dive' ? 0 : 1) + c * ahead); if (f.spot) f.B.copy(f.spot);
}
function stepFly(dt) {
  const C = coach9, f = C.f; if (!f) return; f.t += dt; meet9(f); const u = Math.min(1, f.t / f.T), e = u * (1.12 - .12 * u), k = 4 * u * (1 - u), dx = f.B.x - f.A.x, dz = f.B.z - f.A.z, l = Math.hypot(dx, dz) || 1, side9 = f.bend * Math.sin(Math.PI * u ** 1.15), upside = f.kind === 'Y' ? Math.PI * (.62 + .34 * Math.min(1, u * 1.6)) : 0;
  const was9 = tv.copy(showDisc.position); showDisc.position.set(f.A.x + dx * e + dz / l * side9, f.A.y + (f.B.y - f.A.y) * u + f.h * k, f.A.z + dz * e - dx / l * side9); if (dt && f.t > dt * 1.5) C.vel.copy(showDisc.position).sub(was9).divideScalar(dt); showDisc.rotation.set(f.flat ? 0 : -.06, Math.atan2(dx, dz), upside || (f.bend ? -f.bend * .2 * (1 - u * 1.6) : -.26 * Math.sign(dz || 1)) + (f.roll || 0) * u); showDisc.children[0].rotation.y += dt * (f.flat ? 9 : 17) * (f.kind === 'B' ? -1 : 1);
  if (u < 1) return; const p = f.to; C.f = null;
  if (!p) return; if (f.knock) { fly9b(f.B, { end: at9(...f.knock), T: .62, h: .35, flat: true, roll: 2.6 }); return; }
  p.root.updateWorldMatrix(true, true); C.from.copy(p.root.worldToLocal(f.B.clone())); C.hold = p; C.snap = 1; C.how = f.how === 'two' ? 'two' : 'hand'; p.rw = Math.max(p.rw, .6); p.holding = true;
}
/* Hands: up as it comes, on it when it arrives, then round to the hip. The same way as in a match */
const bring9 = (p, out) => { const C = coach9, k = THREE.MathUtils.smoothstep((1 - C.snap) * BRING, .07, .33); out.lerpVectors(C.from, TUCK, k); out.z += .8 * k * (1 - k) * THREE.MathUtils.clamp(.4 - C.from.z, 0, .4); return p.root.localToWorld(out); };
function hands9(p) {
  const C = coach9, R = p.reach, f = C.f; R.w = 0; if (f && f.to === p && f.T - f.t < (f.how === 'two' ? .42 : f.how === 'slap' ? .18 : .3)) { R.x = f.B.x; R.y = f.B.y; R.z = f.B.z; R.how = f.how === 'two' ? 'two' : f.how === 'slap' ? 'slap' : 'right'; R.w = 1; }
  else if (C.hold === p && C.snap > .3 && C.how !== 'hand' && !p.charging) { bring9(p, fp); R.x = fp.x; R.y = fp.y; R.z = fp.z; R.how = 'two'; R.w = 1; }
}
function holdDisc(dt) {                                     // after the bodies have moved: the disc goes where the hand is
  const C = coach9, p = C.hold; if (!p) return; if (showDisc.parent !== p.hand) { p.hand.add(showDisc); showDisc.scale.setScalar(HELD / BODY); }
  C.snap = Math.max(0, C.snap - dt / BRING); const k = C.how && C.snap > 0 ? THREE.MathUtils.smoothstep(p.rw, 0, 1) : 0; if (k > .001) { p.root.updateWorldMatrix(true, true); if (C.how === 'hand') p.root.localToWorld(tv.copy(C.from)); else bring9(p, tv); p.hand.worldToLocal(tv); showDisc.position.lerpVectors(REST, tv, k); p.hand.getWorldQuaternion(tiltQ).invert().multiply(flatQ.setFromAxisAngle(UP, p.root.rotation.y)); showDisc.quaternion.identity().slerp(tiltQ, k); } else { showDisc.position.copy(REST); showDisc.quaternion.identity(); }
}

/* The lessons. Each has a length in seconds, a camera [turn, distance, height], and a list of moments: at this time, do this. Y is you, M and N are teammates, D, E and F are defenders */
const look9 = (a, R, h = 1.5, up = 1.05) => { Object.assign(coach9.to, { a, R, h, up }); }, on9 = q => { coach9.eye = q; };
const PLAYS9 = {
  'Backhand': () => ({ len: 4.4, cam: [TURN9 + .5, 4.9], do: [
    [0, ({ Y, M }) => { put9(Y, 0, 0, .1); put9(M, 1.6, 9.8, BACK9); give9(Y); Y.eye9 = M; M.eye9 = Y; on9(Y); go9(M, .1, 8.4, 2.6, BACK9); }], [.55, ({ Y }) => wind9(Y)], [1.2, ({ Y, M }) => { toss9(Y, { to: M, T: .95, h: .5 }); look9(TURN9 - .15, 5.6); on9(null); }], [2.75, ({ M }) => act9(M, 'fist', 1.3)]] }),
  'Forehand and hammer': n => n % 2 ? { len: 5, cam: [TURN9 + .45, 5.4], do: [
    [0, ({ Y, M, D }) => { put9(Y, 0, 0, 0); put9(M, 0, 10.6, BACK9); put9(D, 0, 5.4, BACK9, 'ready'); give9(Y); Y.eye9 = M; M.eye9 = Y; D.eye9 = Y; on9(Y); }], [.5, ({ Y }) => wind9(Y, 'Y')], [1.2, ({ Y, M, D }) => { toss9(Y, { to: M, T: 1.45, h: 2.7, kind: 'Y' }); look9(TURN9 - .1, 8, 1.7, 1.7); on9(null); act9(D, 'jump', JUMP.time, { t: -.45 }); }], [2.4, () => look9(TURN9 - .3, 5.6)], [3.3, ({ M }) => act9(M, 'fist', 1.3)]] }
    : { len: 4.4, cam: [TURN9 + .5, 4.9], do: [
    [0, ({ Y, M }) => { put9(Y, 0, 0, -.1); put9(M, 1.4, 9.8, BACK9); give9(Y); Y.eye9 = M; M.eye9 = Y; on9(Y); go9(M, 0, 8.6, 2.6, BACK9); }], [.5, ({ Y }) => wind9(Y, 'B')], [1.15, ({ Y, M }) => { toss9(Y, { to: M, T: .95, h: .45, kind: 'B' }); look9(TURN9 - .15, 5.6); on9(null); }], [2.7, ({ M }) => act9(M, 'fist', 1.3)]] },
  'Bend it': () => ({ len: 5, cam: [TURN9 - .35, 6.8, 2.2], do: [
    [0, ({ Y, M, D }) => { put9(Y, 0, 0, -.25); put9(M, .2, 9.6, BACK9); put9(D, .1, 2.7, BACK9).stance = true; D.arms = .3; give9(Y); Y.eye9 = D; M.eye9 = D.eye9 = Y; on9([Y, D]); }], [.55, ({ Y }) => wind9(Y)], [1.35, ({ Y, M, D }) => { toss9(Y, { to: M, T: 1.35, h: .7, bend: -2.5 }); look9(TURN9 - .1, 7.4, 2.7); on9(null); D.eye9 = null; }], [1.6, ({ D }) => go9(D, -.8, 3, 2, BACK9 + .7)], [2.6, () => look9(TURN9 - .3, 5.6)], [3.3, ({ M }) => act9(M, 'fist', 1.4)]] }),
  'Catch and go': () => ({ len: 5.2, cam: [TURN9 + .35, 5.8], do: [
    [0, ({ Y, M, N }) => { put9(M, 1.5, -9, 0); put9(Y, 0, -3, 0); put9(N, 1.8, 9.4, BACK9); give9(M); wind9(M); go9(Y, .1, 2.4, 4.4); Y.eye9 = M; M.eye9 = Y; N.eye9 = Y; on9(Y); }], [.3, ({ Y, M }) => toss9(M, { to: Y, T: .95, h: .6 })], [1.55, ({ Y, N }) => { Y.eye9 = N; go9(N, .3, 10.4, 3, BACK9); }], [1.72, ({ Y }) => wind9(Y)], [2.1, ({ Y, N }) => { toss9(Y, { to: N, T: .95, h: .5 }); look9(TURN9 - .15, 5.8); on9(null); }], [3.6, ({ N }) => act9(N, 'fist', 1.3)]] }),
  'Catch in traffic': n => n % 2 ? { len: 4.2, cam: [TURN9 + .55, 5.4, 1.2, .85], do: [
    [0, ({ Y, D }) => { put9(Y, 0, -4.4, 0); put9(D, .9, -4.9, 0); go9(Y, 0, 8, 6.4); go9(D, .9, 6, 5.7); on9(Y); }], [.15, ({ Y }) => fly9b(at9(2.2, 1.6, -13), { to: Y, how: 'dive', T: 1.15, h: .9 })], [.9, ({ Y }) => dive9(Y, 5.2)], [2.6, ({ Y }) => act9(Y, 'fist', 1.4)], [1.6, ({ D }) => go9(D, .95, 2.4, 3)]] }
    : { len: 4, cam: [TURN9 + .5, 5.4, 1.4, 1.35], do: [
    [0, ({ Y, D }) => { put9(Y, 0, 0, 0); put9(D, .72, -.12, -.1); on9(Y); Y.eye9 = D.eye9 = 'disc'; fly9b(at9(.4, 1.5, 13), { to: Y, how: 'jump', T: 1.35, h: 1.5 }); }], [.93, ({ Y }) => act9(Y, 'jump', JUMP.time)], [1.02, ({ D }) => act9(D, 'jump', JUMP.time, { high: .34 })], [2.15, ({ Y, D }) => { Y.eye9 = null; D.eye9 = Y; }], [2.3, ({ Y }) => act9(Y, 'fist', 1.5)]] },
  'Fakes': () => ({ len: 5, cam: [TURN9 - .1, 5.9, 1.7], do: [
    [0, ({ Y, M, D }) => { put9(Y, 0, 0, 0); put9(D, 0, 1.55, BACK9).stance = true; put9(M, -1.2, 9.4, BACK9); give9(Y); Y.eye9 = D; D.eye9 = Y; M.eye9 = Y; on9([Y, D]); }], [.6, ({ Y }) => act9(Y, 'fake', .42, { side: 1 })], [.8, ({ D }) => { D.arms = .5; go9(D, 1.25, 1.35, 4.2, BACK9 + .5); }], [1.25, ({ Y, M }) => { Y.eye9 = M; wind9(Y, 'B'); Y.lunge9 = 1; go9(Y, -.42, .1, 2, 0); }], [1.85, ({ Y, M }) => { toss9(Y, { to: M, T: .95, h: .45, kind: 'B' }); look9(TURN9 - .15, 5.8); on9(null); }], [1.95, ({ D }) => go9(D, .5, 1.4, 3, BACK9)], [3.4, ({ M }) => act9(M, 'fist', 1.4)]] }),
  'Block the throw': () => ({ len: 4.4, cam: [TURN9 - .35, 4.7, 1.5], do: [
    [0, ({ Y, D, E }) => { put9(D, 0, 0, 0); put9(Y, .1, 1.5, BACK9).stance = true; put9(E, 1, 9, BACK9); give9(D); D.eye9 = E; Y.eye9 = D; E.eye9 = D; on9([Y, D]); }], [.35, ({ Y }) => go9(Y, -.35, 1.45, 2.4, BACK9)], [.6, ({ D }) => wind9(D)], [.85, ({ Y }) => go9(Y, .32, 1.4, 2.8, BACK9)], [1.25, ({ Y, D }) => { Y.stance = false; act9(Y, 'swat', .55, { t: 0 }); toss9(D, { to: Y, how: 'slap', T: .13, h: 0, knock: [-1.5, .05, 1.6] }); }], [2, ({ Y, D }) => { D.eye9 = null; act9(D, 'ohno', 2); Y.eye9 = null; act9(Y, 'fist', 1.7); go9(Y, .1, 1.7, 1, -2.2); }]] }),
  'Break up a pass': () => ({ len: 4.6, cam: [TURN9 - .4, 6.4, 1.4, .95], do: [
    [0, ({ Y, D }) => { put9(D, .35, 5.2, BACK9); put9(Y, -.75, 6.6, BACK9); go9(D, .35, -3, 3.4); go9(Y, -.5, -6, 5.6); D.eye9 = 'disc'; on9([Y, D]); fly9b(at9(.4, 1.3, -12), { to: Y, how: 'dive', T: 1.3, h: .8, knock: [-1.9, .05, .4] }); }], [.87, ({ Y }) => dive9(Y, 5.4)], [1.35, ({ D }) => { D.go9 = null; }], [1.75, ({ D }) => { D.eye9 = null; act9(D, 'ohno', 2.4); }], [2.6, ({ Y }) => { Y.face9 = BACK9 + 1.1; act9(Y, 'fist', 1.8); }]] }),
  'Call your defense': n => { const k = n % 3, me = [[0, 5.2], [-.75, 5.4], [0, 5.3]][k], a = [[-2.3, 2.3], [-3.0, 1.6], [-2.5, 1.7]][k], b = [[2.3, 2.3], [1.7, .9], [2.6, .4]][k]; return { len: 3.6, say: ['A zone: guard a piece of the field each', 'Force: give them only one side', 'Man to man: everyone takes one player'][k], cam: [Math.PI - .35, 11.4, 5, .5], do: [
    [0, ({ Y, M, N, D, E, F }) => { put9(Y, .4, 3.6, 0).ring9 = true; put9(M, -1.2, .6, 0).ring9 = true; put9(N, 1.4, .4, 0).ring9 = true; put9(D, 0, 6.9, BACK9); give9(D); put9(E, -2.9, 2.7, 0); put9(F, 3, 1.5, 0); for (const p of [Y, M, N]) p.eye9 = D; D.eye9 = Y; E.eye9 = F.eye9 = D; on9({ x: .1, z: 3 }); Y.calling = true; go9(E, -2.4, 3.6, 1.4, 0); go9(F, 2.7, .4, 1.4, 0); }],
    [.55, ({ M, N }) => { go9(M, ...a, 3.4, 0); go9(N, ...b, 3.4, 0); }], [.95, ({ Y }) => { Y.calling = false; go9(Y, ...me, 3.6, k === 1 ? .35 : 0); }], [1.5, ({ Y, M, N }) => { Y.stance = M.stance = N.stance = true; }], [1.9, ({ E, F }) => { go9(E, -3, 2.4, 1.6, 0); go9(F, 3.1, 1.4, 1.6, 0); }]] }; },
  'The pull': () => ({ len: 5.6, cam: [-Math.PI + .3, 5.6, 1.6, 1.15], do: [
    [0, ({ Y, M, N }) => { put9(Y, 0, -4.2, 0); put9(M, -2.4, -1, 0, 'ready'); put9(N, -4.8, -1, 0, 'ready'); give9(Y); M.eye9 = N.eye9 = Y; on9(Y); }], [.5, ({ Y }) => go9(Y, 0, -.4, 3.6)], [1.35, ({ Y }) => wind9(Y)], [1.95, ({ Y }) => { toss9(Y, { end: at9(1, .05, 42), T: 3.4, h: 6 }); }], [2.05, ({ Y, M, N }) => { look9(-Math.PI - .34, 6.8, 1.5, 1.6); on9('far'); Y.eye9 = M.eye9 = N.eye9 = 'disc'; }], [2.7, ({ Y, M, N }) => { go9(M, -1.6, 14, 5.5); go9(N, -4, 14, 5.5); go9(Y, .2, 6, 4.4); }]] }),
  'Call for it': () => ({ len: 5.4, cam: [TURN9 + .4, 5.6], do: [
    [0, ({ Y, M }) => { put9(Y, 0, -1.5, 0); put9(M, 1.6, 5, BACK9); give9(Y); Y.eye9 = M; M.eye9 = Y; on9(Y); }], [.3, ({ Y }) => wind9(Y)], [.75, ({ Y, M }) => { toss9(Y, { to: M, T: .75, h: .35 }); look9(TURN9 + .1, 6.4); }], [1, ({ Y }) => go9(Y, -.7, 10, 6)], [1.6, ({ Y }) => { Y.calling = true; Y.hailArm = 1; }], [1.95, ({ M }) => { go9(M, 1.6, 5, 1, -.25); wind9(M); }], [2.35, ({ Y, M }) => { Y.calling = false; toss9(M, { to: Y, T: .85, h: .8 }); }], [3.9, ({ Y }) => { Y.eye9 = null; Y.face9 = -1.9; Y.turn9 = false; act9(Y, 'fist', 1.4); }]] }),
  'Free throwing': n => { const type = ['X', 'Y', 'B', 'fancy'][n % 4], T = type === 'Y' ? 1.35 : .95; return { len: 3.8, cam: [TURN9 + .45, 5.2], do: [
    [0, ({ Y, M }) => { put9(Y, 0, 0, 0); put9(M, .2, 9, BACK9); give9(Y); Y.eye9 = M; M.eye9 = Y; on9(Y); }], [.45, ({ Y }) => { if (type !== 'fancy') wind9(Y, type); }], [1.05, ({ Y, M }) => { toss9(Y, { to: M, T, h: type === 'Y' ? 2.4 : .5, kind: type === 'fancy' ? 'X' : type }); Y.fancy = type === 'fancy'; look9(TURN9 - .15, type === 'Y' ? 7.4 : 5.8); on9(null); }]] }; } };
function dive9(p, v) { p.go9 = null; act9(p, 'dive', DIVE.time, { dir: new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)) }); p.slide9 = v; }

function startCoach() { newGame(); const C = coach9; Object.assign(C, { on: true, name: '', n: 0, t: 0, i: 0, f: null, hold: null, swing: null, cut: true, cast: [] }); disc.visible = false; showDisc.visible = true; dressDisc(myDisc(), showDisc.children[0]); }
endCoach = () => {
  const C = coach9; if (!C.on) return; C.on = false; C.f = C.hold = C.swing = null; C.name = ''; scene.add(showDisc); showDisc.visible = false; showDisc.scale.setScalar(1.9); disc.visible = true; $('l-tip').hidden = true; $('l-dip').style.opacity = $('w-dip').style.opacity = 0;
  for (const p of all) { p.root.visible = true; p.go9 = p.slide9 = p.eye9 = p.act = null; p.ring9 = p.calling = p.stance = p.holding = p.charging = p.fancy = false; p.follow = p.reach.w = p.arms = 0; p.vel.set(0, 0, 0); }
};
{ const fresh9 = newGame; newGame = (...a) => { endCoach(); return fresh9(...a); }; }                                   // whoever starts a game gets the players back first
function tipFor(l, say) { const el = $('l-tip'); el.innerHTML = `<b>${l.name}</b><p>${say || l.say(keysNow())}</p>`; el.hidden = false; }
function stepCoach(dt) {                                    // before the bodies move
  const C = coach9; if (!coachFits()) { if (C.on) { endCoach(); if (screen.open && !drill) newGame(); } return; } if (!C.on) startCoach();
  if (screen.open === 'controls') { stepTry8(dt); return; }
  const el = screen.items()[screen.at], pickN = el && 'learn' in el.dataset ? +el.dataset.learn : -1, l = pickN < 0 ? null : LESSONS[pickN] || FREE9; let again = false;
  if (l && l.name !== C.name || !PLAYS9[C.name]) C.name = ''; if (l && l.name !== C.name) { C.name = l.name; C.n = 0; again = true; } if (!C.name) { C.name = LESSONS[0].name; again = true; } C.t += dt; if (!again && C.play && C.t >= C.play.len) { C.n++; again = true; }
  if (again) { open9(PLAYS9[C.name](C.n)); const L9 = LESSONS.find(q => q.name === C.name) || FREE9, id = C.name + input.device + (C.play.say || ''); if (C.tip !== id || $('l-tip').hidden) { C.tip = id; tipFor(L9, C.play.say); } }
  run9(dt);
}
function open9(play) { const C = coach9; for (const p of all) p.root.visible = false; showDisc.visible = false; C.play = play; Object.assign(C, { t: 0, i: 0, f: null, hold: null, swing: null, snap: 0, cut: true, cast: [] }); look9(...play.cam); play.do.sort((a, b) => a[0] - b[0]); }
function run9(dt) {
  const C = coach9; const who = { Y: team[0], M: team[1], N: team[2], D: foes[0], E: foes[1], F: foes[2] }; while (C.i < C.play.do.length && C.t >= C.play.do[C.i][0]) C.play.do[C.i++][1](who);
  if (C.swing && (C.swing.t -= dt) <= 0) { const { p, o } = C.swing; C.swing = null; p.holding = false; fly9b(leaves9(p), o); }
  for (const p of C.cast) {
    p.follow = Math.max(0, p.follow - dt / .5); if (p.act && (p.act.t += dt) >= p.act.dur) p.act = null; let wx = 0, wz = 0, k = 8; const g = p.go9;
    if (p.slide9) { const s = p.act?.type === 'dive' ? p.act.t : 9; k = s < DIVE.air ? 20 : 7; if (s < DIVE.air) { wx = Math.sin(p.yaw) * p.slide9; wz = Math.cos(p.yaw) * p.slide9; } else if (s >= DIVE.time) p.slide9 = null; }
    else if (g) { const dx = g.x - p.pos.x, dz = g.z - p.pos.z, d = Math.hypot(dx, dz), v = d < .05 ? 0 : Math.min(g.v, d * 3.4); wx = d ? dx / d * v : 0; wz = d ? dz / d * v : 0; if (p.turn9 && d > .5) p.face9 = Math.atan2(dx, dz); }
    const e = 1 - Math.exp(-k * dt); p.vel.x += (wx - p.vel.x) * e; p.vel.z += (wz - p.vel.z) * e; p.pos.addScaledVector(p.vel, dt); p.prev.copy(p.pos); if (!p.slide9) p.yaw += angleTo(p.yaw, p.face9) * (1 - Math.exp(-9 * dt)); p.prevYaw = p.yaw;
  }
  stepFly(dt);
}
const eyeOf9 = p => { const e = p.eye9; return e === 'disc' ? coach9.f ? showDisc.position : null : e ? e.pos : null; };
function drawCoach(dt) {                                    // after the bodies have moved: the disc in the hand, and the camera, which slides along with the throw
  const C = coach9; holdDisc(dt);
  if (C.play) $(screen.open === 'controls' ? 'w-dip' : 'l-dip').style.opacity = Math.max(0, 1 - C.t / .3, 1 - (C.play.len - C.t) / .22).toFixed(2);      // blink to blue between two goes
  const V = THREE.MathUtils, e = C.eye, f = C.f, L = C.look, q = demoTo; if (e === 'far') q.set(team[0].pos.x, 0, team[0].pos.z + 1.5); else if (Array.isArray(e)) { q.set(0, 0, 0); for (const p of e) q.addScaledVector(p.pos, 1 / e.length).addScaledVector(p.vel, .24 / e.length); } else if (e && e.pos) q.copy(e.pos).addScaledVector(e.vel, .24); else if (e) q.set(base9.x + e.x, 0, base9.z + e.z); else if (f) q.copy(showDisc.position).addScaledVector(C.vel, .2 + .02 / Math.max(.1, f.T)); else if (C.hold) q.copy(C.hold.pos); q.y = C.to.up + (f && e !== 'far' && !e ? .28 * Math.max(0, showDisc.position.y - 1.8) : 0);
  const K = C.now, s = C.cut ? 1 : 1 - Math.exp(-3.1 * dt); L.lerp(q, C.cut ? 1 : 1 - Math.exp(-(f && !e ? 5.2 : 4.2) * dt)); for (const k of ['a', 'R', 'h', 'up']) K[k] += (C.to[k] - K[k]) * s; C.cut = false;
  const a = K.a + .035 * Math.sin(C.t * .9), R = K.R * Math.max(1, 1.5 / camera.aspect), free = innerWidth - Math.min(620, innerWidth) - innerWidth * .05 - 150, off = (1 - free / innerWidth) * camera.aspect * Math.tan(V.degToRad(camera.fov / 2)) * R, x = Math.sin(a), z = Math.cos(a), sx = z * off, sz = -x * off;      // to the side, so the play is in the open part of the screen
  camera.position.set(L.x + x * R + sx, K.h, L.z + z * R + sz); camera.lookAt(L.x + sx, L.y, L.z + sz); sky.position.copy(camera.position); cam.focus.set(L.x, 1, L.z);
}
