
/* The trophy: win a final and your team lifts it before the numbers come up */
const ceremony = { t: 0, on: false, cup: null, up: false, next: 0 };
function prizeOf() {                                        // what is at stake in this match, if anything: name, color, kind
  if (!match) return null; const S = match.side, c = match.career; if (match.club9 && c.phase !== 'final') return null; if (S?.cup === true) return S.r === 2 ? S.prize : null; if (S) return S.kind === 'cup' && S.r === 2 ? [CUPS[S.cup].name, '#f7b51e', S.cup] : S.kind === 'world' && S.r === 2 ? ['World Cup', '#f7b51e', 'world'] : null;
  return c.phase === 'final' ? [DIVISIONS[myDiv(c)].name, ['#d98548', '#cdd8e8', '#f7b51e'][myDiv(c)], 'league'] : null;
}
function makeCup(color, kind) {
  const g = new THREE.Group(), metal = new THREE.MeshPhongMaterial({ color, specular: '#fff3c4', shininess: 70, emissive: new THREE.Color(color).multiplyScalar(.28) }), dark = mat('#2a2140'), lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(.1, .115, .1, 24), dark, 0, .05); add(new THREE.CylinderGeometry(.106, .106, .035, 24), metal, 0, .05);
  if (kind === 'world') { add(lathe([[.075, .1], [.05, .13], [.034, .2], [.04, .3], [.075, .37], [.085, .4]]), metal); add(new THREE.SphereGeometry(.125, 24, 16), metal, 0, .5); for (const [r, s] of [[0, 1], [1.05, 1], [-1.05, 1]]) { const h = add(new THREE.TorusGeometry(.128, .011, 8, 32), mat('#1c74ff'), 0, .5); h.rotation.set(Math.PI / 2, r, 0); } add(new THREE.CylinderGeometry(.17, .185, .028, 28), mat('#fffdf2'), 0, .655); }
  else { add(lathe([[.07, .1], [.045, .13], [.03, .17], [.03, .21], [.055, .235], [.11, .29], [.148, .37], [.16, .46], [.166, .5], [.152, .5], [.14, .4], [.09, .3], [0, .27]]), metal).material.side = THREE.DoubleSide; for (const s of [-1, 1]) { const h = add(new THREE.TorusGeometry(.075, .014, 8, 22, Math.PI * 1.25), metal, s * .155, .39); h.rotation.z = s > 0 ? -Math.PI * .62 : Math.PI * .38; } }
  return g;
}
function startLift([name, color, kind]) {
  Object.assign(ceremony, { t: 0, on: true, up: false, next: 0 }); disc.visible = false; $('goal').hidden = $('call').hidden = true; for (const p of foes) p.root.visible = false; ceremony.cup = makeCup(color, kind); scene.add(ceremony.cup); const me = team[0];
  team.forEach((p, i) => { const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1; p.holding = p.charging = false; p.run = false; p.lean = p.bank = p.twist = 0; p.ring.visible = false; p.vel.set(0, 0, 0); p.pos.set(i ? .25 + .3 * k : -.3, 0, i ? s * (.95 * k - .05) : 0); p.prev.copy(p.pos); p.yaw = p.prevYaw = -Math.PI / 2 - (i ? s * .16 * k : 0); p.root.position.copy(p.pos); p.act = { type: i ? ['clap', 'fist', 'cheer', 'clap', 'dance', 'cheer'][(i - 1) % 6] : 'lift', t: i ? -.3 : 0, dur: 99 }; p.show(1); });
  $('l-card').innerHTML = `<div class="vs"><div style="--c:${match.us.color}">${iconOf(match.us, 'big')}<b>${kind === 'world' && !match.friendly ? 'World champions' : 'Champions'}</b></div></div><p>${esc(match.us.nick)}, ${esc(name)}</p>`; screen.show('lift');
}
function drawLift(dt) {
  const L = ceremony, t = L.t += dt, me = team[0]; for (const p of team) if (p.act) p.act.t += dt; const [a, b] = me.hands; a.getWorldPosition(tv); b.getWorldPosition(tv2); L.cup.position.copy(tv).add(tv2).multiplyScalar(.5); L.cup.position.y -= .1; L.cup.rotation.y = -Math.PI / 2 + .12 * Math.sin(t * 2);
  if (!L.up && t > 1.25) { L.up = true; sound.cheer(true); sound.whistle(1); rumble(.8, .8, 600); team.forEach((p, i) => { if (i) p.act = { type: ['cheer', 'fist', 'cheer', 'dance', 'cheer', 'clap'][(i - 1) % 6], t: .1 * i, dur: 99 }; }); }
  if (L.up && t > L.next) { L.next = t + 2.7; party(tv.set(0, 0, 0)); sound.clap?.(.5); }
  const e = Math.min(1, t / 9), s = e * e * (3 - 2 * e), ang = -Math.PI / 2 - .5 + .85 * s, R = 3.3 + 1.7 * Math.min(1, t / 3.2) + .08 * teamSize; camera.position.set(Math.sin(ang) * R, .85 + .5 * s, Math.cos(ang) * R); camera.lookAt(0, .92 + .16 * Math.min(1, t / 2), 0); cam.focus.set(0, 1, 0); sky.position.copy(camera.position); if (t > 11) actions.lifted();
}
const coach9 = { on: false, name: '', n: 0, t: 0, i: 0, play: null, f: null, hold: null, swing: null, snap: 0, how: '', from: new THREE.Vector3(), cast: [], eye: null, to: { a: 0, R: 5, h: 1.5, up: 1 }, now: { a: 0, R: 5, h: 1.5, up: 1 }, look: new THREE.Vector3(), cut: true, vel: new THREE.Vector3(), tip: '' }; let endCoach = () => {};      // 69_coach.js
const onShow = () => coach9.on && (screen.open === 'lessons' || screen.open === 'controls') || screen.open === 'intro' || screen.open === 'lift' || screen.open === 'scene' || screen.open === 'moment' || finale.on && screen.open === 'result';
