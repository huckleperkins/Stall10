/* ---------- 5e. Photo mode ----------
   The match stands still and the camera is yours. The picture is taken from the same frame you see, with the logo in the corner */
const FILMS = [['Natural', 1.0, [1, 1, 1], 0, 1], ['Golden', 1.08, [1.09, 1, .86], .015, 1], ['Cool', .92, [.92, 1, 1.1], .015, 1], ['Vivid', 1.5, [1.02, 1.01, 1.02], 0, 1], ['90s tape', .8, [1.07, .97, 1.04], .06, 14], ['Black and white', 0, [1, 1, 1], .01, 6]];
const BLURS = [['Off', 0], ['Soft', .6], ['Strong', 1.35]], photo = { on: false, yaw: 0, pitch: 0, roll: 0, fov: 42, blur: 1, film: 0, shots: 0, turn: new THREE.Euler(0, 0, 0, 'YXZ') };
function setFilm(i) { photo.film = i; const [, rich, cast, lift, grain] = FILMS[i], u = lens.last.uniforms; u.rich.value = MOOD.rich * rich; u.toned.value.fromArray(cast); u.lift.value = lift; u.grain.value = grain; }
openPhoto = () => {
  const P = photo; P.on = true; P.fov = camera.fov / camera.zoom; P.turn.setFromQuaternion(camera.quaternion, 'YXZ'); P.yaw = P.turn.y; P.pitch = P.turn.x; P.roll = 0; camera.zoom = 1; slowed.k = 0; $('slow').style.opacity = 0; document.body.classList.add('photo'); screen.show('photo'); drawPhotoBar();
};
closePhoto = () => { photo.on = false; setFilm(0); lens.soft = 0; camera.fov = 42; resize(); document.body.classList.remove('photo'); $('snap').hidden = true; screen.show('pause'); };
function drawPhotoBar() {
  const pad = input.device === 'controller', kb = t => `<kbd>${t}</kbd>`; photo.device = input.device;
  $('ph-bar').innerHTML = [`${kb(pad ? 'Left stick' : 'W A S D')} Move`, `${kb(pad ? 'Right stick' : '← → ↑ ↓')} Look`, `${btn0('LT')} ${btn0('RT')} Down, up`, `${btn0('LB')} ${btn0('RB')} Zoom`, `${pad ? kb('D-pad ← →') : kb('2') + ' ' + kb('3')} Tilt`, `${btn0('X')} Colors: <b>${FILMS[photo.film][0]}</b>`, `${btn0('Y')} Blur: <b>${BLURS[photo.blur][0]}</b>`, `${btn0('A')} Take the picture`, `${btn0('B')} Back`].map(t => `<span>${t}</span>`).join('');
}
function flyPhoto(dt) {                                     // every frame while it is open
  const P = photo, M = input.move, L = input.look, V = THREE.MathUtils, slow = P.fov / 42, up = (input.held.RT ? 1 : 0) - (input.held.LT ? 1 : 0), zoom = (input.held.RB ? 1 : 0) - (input.held.LB ? 1 : 0), tilt = (input.held.dRight ? 1 : 0) - (input.held.dLeft ? 1 : 0);
  if (P.device !== input.device) drawPhotoBar();
  P.yaw -= L.x * 1.9 * slow * dt; P.pitch = V.clamp(P.pitch + L.y * 1.5 * slow * dt, -1.35, 1.35); P.roll = V.clamp(P.roll - tilt * .7 * dt, -.8, .8); P.fov = V.clamp(P.fov * Math.exp(-zoom * .9 * dt), 12, 82);
  camera.quaternion.setFromEuler(P.turn.set(P.pitch, P.yaw, P.roll, 'YXZ')); camera.getWorldDirection(tv); tv2.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); const go = camera.position, v = 7 * dt;
  go.addScaledVector(tv, M.y * v).addScaledVector(tv2, -M.x * v); go.y += up * v * .6; go.x = V.clamp(go.x, -halfW - 9, halfW + 9); go.z = V.clamp(go.z, -backZ - 11, backZ + 11); go.y = V.clamp(go.y, .22, 24);
  camera.fov = P.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.copy(go);
  let near = 12, bestAt = .35; for (const p of all) { tv2.copy(p.root.position).setY(1).sub(go); const d = tv2.length(), off = Math.acos(V.clamp(tv2.dot(tv) / Math.max(.01, d), -1, 1)) + d * .004; if (off < bestAt) { bestAt = off; near = d; } } P.near = (P.near || near) + (near - (P.near || near)) * (1 - Math.exp(-7 * dt)); cam.focus.copy(go).addScaledVector(tv, P.near).setY(0);      // sharp on whoever is closest to the middle
}
stepPhoto = () => {
  const p = input.pressed; if (p.X) { setFilm((photo.film + 1) % FILMS.length); sound.move(); drawPhotoBar(); } if (p.Y) { photo.blur = (photo.blur + 1) % BLURS.length; sound.move(); drawPhotoBar(); } if (p.A) snapPhoto(); if (p.B) { sound.move(); closePhoto(); }
};
function hideMarks() { for (const p of all) p.ring.visible = false; for (const m of [closing, goal, targetRing, leadMark, aimArrow, ...airMarks, ...openMarks, dots]) m.visible = false; }
function snapPhoto() {
  lens.draw(); const from = renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = from.width; c.height = from.height; g.drawImage(from, 0, 0);
  const logo = document.querySelector('#menu .logo img'); if (logo?.naturalWidth) { const h = c.height * .13, w = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, c.width - w - c.height * .03, c.height - h - c.height * .03, w, h); }
  sound.scuff(); sound.catch?.(true); $('flash').hidden = false; $('flash').style.animation = 'none'; void $('flash').offsetWidth; $('flash').style.animation = '';
  c.toBlob(b => { if (!b) return; if (photo.url) URL.revokeObjectURL(photo.url); photo.url = URL.createObjectURL(b); photo.shots++; keepPhoto(b, `stall-10-${Date.now().toString(36)}.jpg`); }, 'image/jpeg', .95);
}
/* Saving: inside Claude the page has to ask, and you say yes in a box. Opened as a plain file, the browser just downloads it */
let saver = null; window.claude?.use?.('downloads').then(d => { saver = d; }, () => {});
function tellPhoto(say) { const card = $('snap'), img = document.createElement('img'), line = document.createElement('span'); img.alt = 'Your picture'; img.src = photo.url; line.textContent = say; card.replaceChildren(img, line); card.hidden = false; }
function keepPhoto(data, filename) {
  const shot = photo.shots, by = 'Right-click this picture to save it.';
  if (window.claude?.use) {
    if (!saver) return tellPhoto(by); tellPhoto('Say yes in the box to save it.');
    saver.save({ filename, data }).then(() => 'Saved to your downloads.', e => e?.code === 'declined' ? 'Not saved. ' + by : e?.code === 'rate_limited' ? 'One at a time: answer the last box first. ' + by : by).then(say => { if (shot === photo.shots && photo.on) tellPhoto(say); }); return;
  }
  const a = document.createElement('a'); a.href = photo.url; a.download = filename; try { a.click(); } catch {} tellPhoto('Saved to your downloads. If it is not there, right-click this picture to save it.');
}
