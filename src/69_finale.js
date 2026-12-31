/* ---------- 11. Full time ----------
   Behind the result: both teams walk past each other and slap hands, as at the end of every real game. Then your team gathers, celebrating or taking it in, with the other side at the back */
const finale = { on: false, t: 0, next: 0, win: false, lift: false, line: false }, HANDS = { x: 1.5, gap: 1.02, pace: 1.02, half: .3 };      // half: how far each line walks from the middle, so right hands meet
function startFinale() {
  const win = score.home > score.away; Object.assign(finale, { on: true, t: 0, next: win ? .5 : 1e9, win, lift: ceremony.on }); $('goal').hidden = $('call').hidden = true;
  if (!ceremony.on) {
    const stand = (p, x, z, yaw, type, t) => { p.holding = p.charging = p.stance = p.run = false; p.lean = p.bank = p.twist = p.rise = p.tw = 0; p.vel.set(0, 0, 0); p.pos.set(x, 0, z); p.prev.copy(p.pos); p.yaw = p.prevYaw = yaw; p.root.position.copy(p.pos); p.act = { type, t, dur: 1e9 }; p.show(1); p.spot = { x, z, yaw, type, at: 0 }; };
    const own = p => p.party ? PARTY[PARTIES[p.party - 1]].at(-1)[0] : null, happy = ['cheer', 'fist', 'dance', 'clap', 'cheer', 'flex', 'clap'], low = ['sulk', 'cross', 'sulk', 'ready', 'sulk', 'cross', 'ready'];
    disc.visible = false; team.forEach((p, i) => { const back2 = i > 2, k = back2 ? (i - 3) % 2 ? 1 : -1 : i === 1 ? -1 : 1, w = back2 ? i > 4 ? 1.5 : .5 : 1; stand(p, back2 ? 1.05 : i ? .28 : -.32, i ? k * w : 0, -Math.PI / 2 - (i ? k * .14 * w : 0), win ? i ? own(p) || happy[i % 7] : own(p) || 'cheer' : low[i % 7], -.13 * i); });
    foes.forEach((p, i) => { const k = i % 2 ? 1 : -1; stand(p, (win ? 6.5 : 5) + (i * 7 % 3) * .9, (Math.ceil(i / 2) * k * 1.25 - (win ? 1.6 : .8)), win ? Math.PI / 2 + .5 * k : -Math.PI / 2 + .35 * k, win ? ['sulk', 'ready', 'cross'][i % 3] : happy[(i + 1) % 7], -.2 * i); });
  }
  finale.line = false; if (!ceremony.on) { finale.line = true; for (const [l, d] of [[team, -1], [foes, 1]]) l.forEach((p, i) => { p.pos.set(HANDS.x + d * HANDS.half, 0, -d * (.75 + i * HANDS.gap)); p.prev.copy(p.pos); p.root.position.copy(p.pos); p.yaw = p.prevYaw = p.root.rotation.y = d > 0 ? 0 : Math.PI; p.act = null; p.dir5 = d; p.beat5 = 0; p.reach.on = false; }); finale.next = 1e9; }
  if (match?.sheet) { const list = [...team, ...foes], mark = p => markOf(match.sheet[p.side][p.slotNo], p.side === 'home' === win), top = list.reduce((a, b) => mark(b) > mark(a) ? b : a); tvCard(top, 'Player of the match', '', 1); $('tv').classList.add('end'); $('tv').style.bottom = '22px'; tv1.left = 1e9; }
}
function stopFinale() {                                     // back to a normal pitch
  if (!finale.on) return; finale.on = finale.line = false; disc.visible = true; for (const p of all) { p.root.visible = true; p.act = p.spot = null; p.vel.set(0, 0, 0); } if (ceremony.cup) { scene.remove(ceremony.cup); ceremony.cup = null; } ceremony.on = false;
}
/* The line: walk past everybody, then over to your own spot */
const slapNext = p => { let best = null, bz = 9; for (const q of p.side === 'home' ? foes : team) { const d = (q.pos.z - p.pos.z) * p.dir5; if (d > -.16 && d < bz) { bz = d; best = q; } } return bz < 1.5 ? [best, bz] : null; };
function slapHand(p) {
  const R = p.reach, n = p.spot && !p.spot.at ? slapNext(p) : null; if (!n) { R.w = 0; return; }
  const [q, d] = n, up = Math.min(1, Math.max(0, (1.25 - d) / .5)), meet = Math.min(1, Math.max(0, (.62 - d) / .3)); R.w = up; R.how = 'right'; R.x = HANDS.x + p.dir5 * HANDS.half * (.55 - .5 * meet); R.y = 1.04 + .1 * (1 - meet); R.z = p.pos.z + p.dir5 * Math.max(.2, d / 2 + .06);
  if (d < .34 && p.beat5 !== q) { p.beat5 = q; if (p.dir5 > 0 && finale.t < 9) sound.handslap(); }
}
function walkLine(dt) {
  let left = 0; const F = finale; for (const p of [...team, ...foes]) { const s = p.spot; if (!s || s.at === 2) continue; left++; p.prev.copy(p.pos); p.prevYaw = p.yaw;
    if (!s.at) { p.vel.set(0, 0, p.dir5 * HANDS.pace); const last = (p.side === 'home' ? foes : team).at(-1); if ((last.pos.z - p.pos.z) * p.dir5 < -.55 || last.spot.at) s.at = 1; }
    else { const dx = s.x - p.pos.x, dz = s.z - p.pos.z, d = Math.hypot(dx, dz), v = Math.min(1.9, .35 + d * 2.2); if (d < .06) { s.at = 2; p.vel.set(0, 0, 0); p.act = { type: s.type, t: 0, dur: 1e9 }; if (p === team[0] && F.win) F.next = F.t + .3; } else { tv.set(dx / d * v, 0, dz / d * v); p.vel.lerp(tv, 1 - Math.exp(-5 * dt)); } }
    p.pos.addScaledVector(p.vel, dt); const way = s.at === 2 || (s.at && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) < .5) ? s.yaw : Math.atan2(p.vel.x, p.vel.z); p.yaw += angleTo(p.yaw, way) * (1 - Math.exp(-7 * dt)); p.prev.copy(p.pos); p.prevYaw = p.yaw; }
  for (const p of all) if (p.spot?.at === 2) p.yaw = p.prevYaw = p.yaw + angleTo(p.yaw, p.spot.yaw) * (1 - Math.exp(-7 * dt));
  if (!left && all.every(p => !p.spot || Math.abs(angleTo(p.yaw, p.spot.yaw)) < .02)) F.line = false;
}
function drawFinale(dt) {
  const F = finale, t = F.t += dt; for (const p of all) if (p.act) p.act.t += dt; hideMarks(); if (F.line) walkLine(dt); F.near = (F.near ?? 0) + ((F.line && team[0].spot?.at !== 2 ? 1 : 0) - (F.near ?? 0)) * (1 - Math.exp(-1.3 * dt)); if (t <= dt) F.near = F.line ? 1 : 0;
  if (F.lift) { const [a, b] = team[0].hands; a.getWorldPosition(tv); b.getWorldPosition(tv2); ceremony.cup.position.copy(tv).add(tv2).multiplyScalar(.5); ceremony.cup.position.y -= .1; }
  if (F.win && t > F.next) { F.next = t + 5; party(tv.set(.4, 0, 0)); }
  const wide = innerWidth >= 1000, free = wide ? (innerWidth - Math.min(620, innerWidth) - innerWidth * .05 - 150) / innerWidth : 1, half = camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), need = (teamSize > 5 ? 4.3 : teamSize > 3 ? 3.5 : 3) * (1 - .2 * F.near);
  const R = lim(need / (2 * half * free), 4.6, 9.5) * (1 + .22 * Math.exp(-1.1 * t)), a = -Math.PI / 2 + .3 * Math.sin(t * .17) - 1.12 * F.near, mx = .3 + (HANDS.x - .3) * F.near, dx = Math.sin(a), dz = Math.cos(a), off = (1 - free) * half * R;
  camera.position.set(mx + dx * R + dz * off, 1.35 + .3 * F.near, dz * R - dx * off); camera.lookAt(mx + dz * off, 1.02, -dx * off); sky.position.copy(camera.position); cam.focus.set(.3, 1, 0);
}
/* Paused: how the match is going for you */
drawPause = () => {
  const el = $('p-now'), q = match?.squads?.[0]?.[0]; if (drill || !match?.sheet || !(serious() || match.friendly)) { el.innerHTML = ''; return; }
  const own = stats.myBlocks + stats.myTakes, list = serious() && !match.side ? match.career.goals : [];
  el.innerHTML = serious() || solo() ? `<div class="mine3">${inPic(match.us, 0, 'big')}<div><small>${score.home} – ${score.away}, first to ${POINTS_TO_WIN}</small><b>${esc(q.name)}</b><span>${didOf(stats.goals, stats.assists, own) || 'Nothing on the sheet yet'}</span></div></div>${list.length ? `<ul class="goals"><li>Coach wants</li>${list.map(g => { const f = SOFAR[g.k], ok = TARGETS[g.k][1](stats, g.n, score.home, score.away); return `<li${ok && f ? ' class="ok"' : ''}>${goalText(g)}${f && g.n > 1 ? `<i>${Math.min(g.n, f(stats))}/${g.n}</i>` : ''}</li>`; }).join('')}</ul>` : ''}` : tugs();
};
