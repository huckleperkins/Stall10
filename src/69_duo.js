/* ---------- Two people, one team ----------
   The main player is the one everything else in this game calls `player`: the thrower, whoever a pass is going to, whoever is on the disc. Their friend is duo.p and runs, sprints, jukes,
   calls for the disc, dives and swats. As soon as the disc is on its way to duo.p the two trade places, controllers and all */
duo.on = false; duo.p = null;
const steer9 = new THREE.Vector3(), way9 = new THREE.Vector3(), SEAT9 = SNOW ? ['#ff8a00', '#1c74ff'] : ['#fff07a', '#5fe6ff'], PLAIN9 = SNOW ? '#ff9a1a' : '#fff7a8', flick9 = { ready: true };
const steerBy = (m, out) => { const sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw); return out.set(sx * m.y - sz * m.x, 0, sz * m.y + sx * m.x); }, friend = () => duo.on && duo.p && (duo.vs ? foes : team).includes(duo.p) ? duo.p : null;
function paintDuo() { if (duo.vs) { for (const q of all) { const on = q === player || q === duo.p; if (q.side === 'away' || q === player) q.ring.visible = on; for (const m of q.ring.children) m.material.color.set(on ? SEAT9[q === duo.p ? 1 : 0] : PLAIN9); } return; } for (const q of team) { const seat = q === player ? duo.main : 1 - duo.main; if (q === duo.p) q.ring.visible = true; for (const m of q.ring.children) m.material.color.set(duo.on && (q === player || q === duo.p) ? SEAT9[seat] : PLAIN9); } }
function pickFriend(spot) { if (duo.vs) { seize9(play.holder?.side === 'away' ? play.holder : nearest(foes, spot || play.pos)); return; } const l = team.filter(q => q !== player && q !== duo.p); if (l.length) duo.p = nearest(l, spot || player.pos); if (duo.p) duo.p.cut = null; paintDuo(); }
openDuo = kind => { G9.guard = 'man'; G9.lean = 0; G9.set = ''; document.body.classList.toggle('two9', kind === 'versus'); const on = !!kind; for (const q of foes) q.ring.visible = false; duo.on = on; duo.kind = kind; duo.vs = kind === 'versus'; duo.main = 0; duo.p = null; if (on) { pickFriend(); sitDown(); } else { input.locked = new Set(); for (const q of team) q.ring.visible = q === player; paintDuo(); for (const t of seatTags) t.hidden = true; } showHints(); };
{ const was = control; control = p => {
    const swap = duo.on && p === duo.p && p !== player, old = player; was(p); if (!duo.on) return; if (duo.vs) { paintDuo(); return; }
    if (swap) { duo.p = old; duo.main = 1 - duo.main; sitDown(); steerBy(input.move, steer); input.setDevice(duo.seats[duo.main].dev); } else if (!friend() || duo.p === player) pickFriend(); paintDuo(); }; }
{ const was = newGame; newGame = (...a) => { duo.main = 0; was(...a); if (duo.on) { duo.main = 0; if (!friend() || duo.p === player) pickFriend(); sitDown(); paintDuo(); told9 = false; } }; }
let told9 = false;
function stepGuest(p, dt) {                                  // the friend, for one step
  const S = duo.other, defending = play.side === 'away' && play.mode !== 'off', kept = steer9.copy(steer); steerBy(S.move, steer); p.cut = null; p.home = null; p.calling = p.calling || S.held.A && !defending && play.mode === 'held';
  if (S.pressed.LB && !committed(p)) { pickFriend(play.mode === 'flight' ? play.flight.spot : play.pos); sound.move(); steer.copy(kept); return; }
  if (S.pressed.A && !defending && play.mode === 'held') { p.hailArm = 1; shout(p, 'Here!', .8, true); }
  if (defending && (!p.act || p.act.type === 'lunge' && p.act.t > .34 || p.act.type === 'swat')) { if (S.pressed.X || S.pressed.RB) layOut(p); else if (S.pressed.B) lunge(p); }
  else if (!defending) {
    const m = Math.hypot(S.look.x, S.look.y); let go9 = false; if (m < .35) flick9.ready = true; else if (m > .7 && flick9.ready) { flick9.ready = false; steerBy(S.look, way9).normalize(); go9 = true; }
    if (!go9 && S.pressed.B) { if (steer.length() > .25) way9.copy(steer).normalize(); else way9.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); go9 = true; }
    if (go9) { p.spin = true; juke(p, way9); } p.spin = false;
  }
  if (committed(p)) glide(p, dt);
  else if (defending && S.held.LT && !p.act && !(play.mode === 'flight' && play.flight.t > .3)) { const at = play.holder ? play.holder.pos : play.pos; p.stance = true; p.arms += (THREE.MathUtils.clamp(S.look.y || 0, -1, 1) - p.arms) * (1 - Math.exp(-9 * dt)); movePlayer(p, way9.copy(steer).multiplyScalar(.72), false, dt, Math.atan2(at.x - p.pos.x, at.z - p.pos.z)); }
  else movePlayer(p, steer, !!S.held.RT, dt);
  steer.copy(kept);
}
{ const was = stepComputer; stepComputer = (p, dt) => { if (duo.on && !duo.vs && p === duo.p && duo.other?.here && play.mode !== 'off') stepGuest(p, dt); else was(p, dt); }; }
/* Both of you stay in the picture */
function roomForTwo() {
  const g = friend(); if (!g || frozen() || play.mode === 'scored' || duo.vs && pulling()) return 1; let most = 0;
  for (const p of [player, g]) { screenPt.copy(p.root.position).setY(1).project(camera); if (screenPt.z < 1) most = Math.max(most, Math.abs(screenPt.x) / .84, screenPt.y / .78, -screenPt.y / .54); } return THREE.MathUtils.clamp(cam.zoom * most, 1, 1.9);
}
var seatTags = [0, 1].map(i => { let t = $('seat' + i); if (!t) { t = document.createElement('div'); t.id = 'seat' + i; t.className = 'seat9'; t.textContent = `P${i + 1}`; $('tv').before(t); } t.hidden = true; t.style.setProperty('--c', SEAT9[i]); return t; });
function drawDuo() {                                         // P1 and P2 over their heads
  const g = friend(), show = !!g && !frozen() && !play.replay && !photo.on && play.mode !== 'scored' && play.mode !== 'over' && play.mode !== 'off'; if (show && !told9 && play.mode !== 'pull') { told9 = true; if (!duo.seats[1].here) toast('Connect a controller to play with a friend'); }
  seatTags.forEach((t, i) => { const p = i === duo.main ? player : g, on = show && duo.seats[i].here && !(p === player && !$('cue').hidden) && !talk.list.some(o => o.p === p); t.hidden = !on; if (!on) return; screenPt.copy(p.root.position).setY(2.25 * BODY).project(camera); t.style.transform = `translate(${THREE.MathUtils.clamp((screenPt.x + 1) / 2 * innerWidth, 24, innerWidth - 24).toFixed(1)}px,${THREE.MathUtils.clamp((1 - (screenPt.z > 1 ? -9 : screenPt.y)) / 2 * innerHeight, 40, floorY - 10).toFixed(1)}px)`; });
  if (duo.vs) { if (g && (!show || !guest9())) g.ring.visible = false; return; } if (g && show) g.ring.visible = true; if (g && !show && frozen()) g.ring.visible = false;
}
