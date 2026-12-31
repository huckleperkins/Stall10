/* ---------- 11f. The goal moment ----------
   A word stamps in across the top and is gone again, a TV strip says who it was, and the camera swings in low to the scorer's face while everybody piles in */
const cheer8 = { on: false, t: 0, w: 0, side: 1, at: new THREE.Vector3(), q: new THREE.Quaternion() };
function goalCam(dt) {                                       // called after the match camera has done its own thing, and takes over from it bit by bit
  const G = cheer8, p = play.scorer; if (play.mode !== 'scored' || !p || play.replayed || drill || demoing || screen.open || finale.on || photo.on) { G.on = false; G.w = 0; return; }
  if (!G.on) { Object.assign(G, { on: true, t: 0, lap: 0, a: undefined, side: p.root.position.x * Math.cos(cam.yaw) - p.root.position.z * Math.sin(cam.yaw) > 0 ? 1 : -1 }); G.at.copy(p.root.position); }
  G.t += dt; G.w = S3((G.t - .12) / 1.15); G.at.lerp(p.root.position, 1 - Math.exp(-7 * dt)); const act = p.act?.type, wide = ['plane', 'knees', 'flip'].includes(act) ? 1 : 0; G.wide = (G.wide || 0) + (wide - (G.wide || 0)) * (1 - Math.exp(-3 * dt));
  const lap = act === 'plane', to9 = lap ? p.yaw + Math.PI + G.side * .42 : cam.yaw + G.side * (.62 - .16 * G.t); if (!G.w || G.a === undefined) G.a = to9; G.a = lap || G.lap > 0 ? G.a + angleTo(G.a, to9) * (1 - Math.exp(-2.1 * dt)) : to9; G.lap = lap ? 1.6 : Math.max(0, (G.lap || 0) - dt);      // on a lap with the arms out the camera runs ahead of them, looking back
  const a = G.a, R = 4.7 + 1.1 * G.wide - .22 * Math.min(4, G.t), V = THREE.MathUtils, x = V.clamp(G.at.x - Math.sin(a) * R, -halfW - 4, halfW + 4), z = V.clamp(G.at.z - Math.cos(a) * R, -backZ - 8, backZ + 8);
  G.q.copy(camera.quaternion); camera.position.lerp(tv.set(x, 1.12 + .3 * G.wide, z), G.w); tv.copy(G.at).setY(1.34); camera.lookAt(tv); tv2.copy(camera.position); const to = camera.quaternion.clone(); camera.quaternion.copy(G.q).slerp(to, G.w); sky.position.copy(camera.position);
}
function goalWord(text, side) {                              // white (or dark) letters on a slanted band in the team's color, one after the other
  const c = match ? (side === 'home' ? match.us : match.foe).color : COLORS[side], two = match && (side === 'home' ? match.us : match.foe).second || '#ffd21f', el = $('goal'); el.style.setProperty('--gc', c); const k = new THREE.Color(c), lum = .2126 * k.r + .7152 * k.g + .0722 * k.b; el.style.setProperty('--go', lum > .38 ? '#141a45' : '#fff');      // white unless the band is really light
   el.style.setProperty('--g2', two);
  el.style.setProperty('--fit', Math.min(1, 12 / text.length));      // long club names get smaller letters
  el.innerHTML = `<i></i><i></i><i></i><b aria-label="${esc(text)}">${[...text].map((k, i) => `<span aria-hidden="true" style="--i:${i}">${k === ' ' ? '&nbsp;' : esc(k)}</span>`).join('')}</b>`; el.hidden = true; void el.offsetWidth; el.hidden = false;
}
