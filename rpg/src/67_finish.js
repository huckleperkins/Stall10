/* ---------- 9f. Finishers ----------
   When a counter is going to kill, it plays out as one short, solid move, under a second long. Your own camera leans in a little and eases back out:
   it never cuts away. The rest of the fight slows but keeps going, and a button pressed near the end is remembered. Each move is a list of beats (when, what). */
let film = null; const lean = { k: 0, way: 1, at: new THREE.Vector3(), eye: new THREE.Vector3() };
const FILM_OTHERS = .35, filmPace = () => film.t >= film.hit && film.t < film.hit + .035 ? .2 : 1;      // a short catch as the blow goes in
const gore = (f, n = 16, v = 3.5) => burst(f.pos.x, f.pos.y + f.tall * .6, f.pos.z, f.K.undead ? '#5dffd0' : '#d9853a', n, v, .07);
function finisher(f, id, list) {
  const F = hero.F, S = sheet(), to = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), R = f.K.r + .95, step = (r, len) => glideTo(f.pos.x - Math.sin(to) * r, f.pos.z - Math.cos(to) * r, len), play = (clip, w, r) => F.play(S.wild ? 1 : clip, w, r);
  const kill = (back = 0, jolt = .25) => { payOut(list); if (!f.dead) hurt(f, f.hp + 1, { type: 'force', quiet: true }); f.push.set(0, 0, 0); hero.sinceHit = 0; gore(f); shake(jolt); if (back) film.shove = back * (f.K.boss || f.K.heavy ? .35 : 1); };
  hero.yaw = to; hero.swing = null; hero.glide = null; F.guarding = F.aiming = false; f.leapV = 0; f.F.leap = 0; daze(f, 3);
  const [len, hit, beats] = {
    run: () => [.9, .18, [[0, () => { play('thrust', .18, .6); step(R - .1, .16); sound.play('swing'); }], [.18, () => { gore(f, 8, 2.5); f.F.flinch = 1; sound.play('crit'); }], [.5, () => { kill(); step(R + .35, .25); }]]],
    chop: () => [.85, .34, [[0, () => { play('chop', .34, .42); step(R, .28); sound.play('heavy'); }], [.34, () => { kill(0, .35); dust(f.pos.x, f.pos.y, f.pos.z, 8, 2); }]]],
    boot: () => [.75, .18, [[0, () => { play('kick', .18, .4); step(R - .1, .15); }], [.18, () => { sound.play('boom'); kill(1.5); }]]],
    behind: () => [.95, .36, [[0, () => { circle(f, f.yaw + Math.PI, R - .1, .24); sound.play('swing'); }], [.18, () => play('thrust', .18, .45)], [.36, () => { sound.play('crit'); kill(); }]]],
    pass: () => [.8, .18, [[0, () => { play('slashA', .18, .45); const a = to + .75; shotV.set(f.pos.x + Math.sin(a) * (R + .1), 0, f.pos.z + Math.cos(a) * (R + .1)); keepIn(shotV, .4); glideTo(shotV.x, shotV.z, .3); sound.play('heavy'); }], [.18, () => kill()]]],
    shot: () => [.85, .36, [[0, () => { step(R + .9, .26); play('draw', .36, .35); sound.play('bow'); }], [.36, () => { sound.play('crit'); kill(.9); }]]],
    spell: () => [.85, .3, [[0, () => { step(R + .5, .22); play('cast', .3, .4); sound.play('zap'); }], [.3, () => { burst(f.pos.x, f.pos.y + f.tall * .6, f.pos.z, SPELLS[S.main]?.color || '#ffd77a', 20, 4, .1, 2); kill(.9); }]]],
    bite: () => [.8, .28, [[0, () => { play(1, .28, .4); step(R - .2, .26); sound.play('growl'); }], [.28, () => { sound.play('crit'); kill(); }]]],
  }[{ riposte: 'run', breaker: 'chop', boot: 'boot', backstab: 'behind', whirl: 'pass', point: 'shot', heart: 'shot', blind: 'shot', blast: 'spell', surge: 'spell', hush: 'spell', throat: 'bite', maul: 'bite' }[id]]();
  film = { f, t: 0, real: 0, len, hit, beats, to, shove: 0 }; slowmo = 0; freeze = 0; hero.busy = 0; hero.counter = null; showCounter(); hero.films = (hero.films || 0) + 1; floatText(hero.pos, hero.tall + .2, MOVES[id].name, 'crit');
  lean.at.set((hero.pos.x + f.pos.x) / 2, 0, (hero.pos.z + f.pos.z) / 2); const open = w => { leanEye(1, w); return !leanBlocked(); }; lean.way = open(1) ? 1 : open(-1) ? -1 : 0;
}
function moveFilm(h, dt) {
  const m = film, f = m.f; m.t += h; m.real += dt; hero.safe = Math.max(hero.safe || 0, .3); for (const a of ['attack', 'heavy', 'dodge']) if (took(a) && m.t > m.len - .4) m.next = a; if (!f.dead) f.F.stun = Math.max(f.F.stun, .2);
  while (m.beats.length && m.t >= m.beats[0][0]) m.beats.shift()[1](); if (m.shove > 0) { const v = m.shove * h * 5; m.shove -= v; if (m.shove < .02) m.shove = 0; f.pos.x += Math.sin(m.to) * v; f.pos.z += Math.cos(m.to) * v; keepIn(f.pos, f.K.r); }
  if (m.t >= m.len || m.real > 2 || hero.dead || game.mode === 'talk') endFilm();
}
function endFilm() { const m = film; if (!m) return; for (const [, go] of m.beats) go(); film = null; hero.glide = null; hero.safe = Math.max(hero.safe, .45); hero.busy = 0; if (m.next === 'dodge') hero.wantDodge = .2; else if (m.next === 'heavy') hero.wantHeavy = .2; else if (m.next) hero.want = .2; }
/* The lean: a quarter closer, a little to one side, turned toward the two of you */
function leanEye(k, way) { const p = lean.at, dx = camV.x - p.x, dz = camV.z - p.z, a = way * .28 * k, r = Math.hypot(dx, dz), q = Math.max(Math.min(r, 2.5), r * (1 - .26 * k)) / (r || 1), c = Math.cos(a), s = Math.sin(a), y = hero.pos.y + 1.15; lean.eye.set(p.x + (dx * c + dz * s) * q, y + (camV.y - y) * (1 - .3 * k), p.z + (dz * c - dx * s) * q); }
function leanBlocked() { const e = lean.eye; if (blocked(e.x, e.y, e.z)) return true; for (const [a, b, q] of world.solid) if (q > .25 && Math.hypot(a - e.x, b - e.z) < q + .35) return true; return false; }
function leanIn(dt) {                                          // called last by the camera, on top of whichever view you use
  lean.k = easeTo(lean.k, film ? 1 : 0, film ? 9 : 6, dt); if (lean.k < .01) { lean.k = 0; return; } if (film) { const g = 1 - Math.exp(-10 * dt); lean.at.x += ((hero.pos.x + film.f.pos.x) / 2 - lean.at.x) * g; lean.at.z += ((hero.pos.z + film.f.pos.z) / 2 - lean.at.z) * g; }
  leanEye(lean.k, lean.way); if (!leanBlocked()) camV.copy(lean.eye); lean.eye.set(lean.at.x, hero.pos.y + 1.05, lean.at.z); camW.lerp(lean.eye, .5 * lean.k);
}
