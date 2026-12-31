/* ---------- 9e. Their roll, your parry, your answer ----------
   Every enemy carries a list of d20 rolls made when it appears, and takes the next one each time it attacks. The roll is made as the swing begins, so
   you can see what is coming. Raising your blade as the blow comes in is a plain block, which is forgiving. Raising it in the last instant is a parry, and how
   the roll stands against your armour class sets how small that instant is. A parry stops time and opens the enemy
   to a counter, and which counter depends on how you parried, which button you answer with and what you are holding. */
const nextRoll = f => { if (!f.list?.length) f.list = Array.from({ length: 20 }, () => d(20)); return f.list.pop(); };
const theirBox = $('theirs'), theirs = [], omens = $('omens');
/* How far their total is over your armour class. A 20 cannot be stopped, a 1 cannot land */
const gapOf = r => r.raw === 20 ? 99 : r.raw === 1 ? -9 : r.raw + r.bonus - sheet().ac;
const PARRY = [.36, .21, .155, .115, .08], BLOCKS = [.7, .6, .55, .5, .46, .42], step9 = gap => gap < 0 ? 0 : gap + 1, ease9 = () => [1.3, 1, .8][prefs.hard];
const windowOf = gap => (PARRY[step9(gap)] || 0) * ease9(), blockOf = gap => gap === 99 ? 0 : (BLOCKS[step9(gap)] || .36) * ease9();
const gradeOf = gap => gap === 99 ? ['Cannot be stopped', 'doom'] : gap > 3 ? ['Block only', 'dire'] : gap < 0 ? ['Easy parry', 'easy'] : !gap ? ['Even parry', 'even'] : gap === 3 ? ['Desperate parry', 'hard'] : [`Hard parry, ${gap} over`, 'hard'];
function foeRoll(f, sent) {
  const S = sheet(), K = f.K || f, good = on('reckless'), bad = unseen() || on('blur') || on('patient') || f.on?.hexed > 0 || f.on?.root > 0 || f.kind === 'wolf' && S.has('druidic'), edge = (good ? 1 : 0) - (bad ? 1 : 0), cut = f.on?.cut > 0 ? d(H0.level > 4 ? 8 : 6) : 0; if (f.on) f.on.hexed = 0;
  const raw = d20(edge, () => nextRoll(f)), r = { f, raw, edge, other: d20.other, bonus: (K.atk || 5) - cut, live: true, sent, t: 0, flip: 0, name: K.name || 'Trap' };
  r.e = document.createElement('div'); r.e.className = 'live'; r.e.innerHTML = `<span class="d20">${HEX}<b></b></span><span class="sum"></span><em></em><strong></strong>`; theirBox.prepend(r.e); theirs.unshift(r); while (theirs.length > 4) dropTheir(theirs.at(-1)); return r;
}
function dropTheir(r) { r.e.remove(); r.tag?.remove(); const i = theirs.indexOf(r); if (i >= 0) theirs.splice(i, 1); r.live = false; }
function drawTheir(r, word, cls) {
  const [die, sum, vs, out] = r.e.children, b = r.bonus; r.e.className = 'down ' + cls + (r.raw === 20 ? ' twenty' : r.raw === 1 ? ' one' : ''); die.lastChild.textContent = r.raw; sum.innerHTML = `<i>${b < 0 ? '−' : '+'}</i> ${Math.abs(b)} <i>=</i> <u>${r.raw + b}</u>`; vs.innerHTML = `vs AC ${sheet().ac}<small>${esc(r.name)}${r.edge ? `, ${r.edge > 0 ? 'advantage' : 'disadvantage'} ${r.other}` : ''}</small>`; out.textContent = word;
}
function endRoll(r, word, cls) { if (!r?.live) return; r.live = false; r.t = 0; r.tag?.remove(); r.tag = null; drawTheir(r, word, cls); }
function moveTheirs(h, dt) {
  for (const r of [...theirs]) { r.t += dt; const f = r.f; if (r.live) {
      if (!r.shown) { if ((r.flip -= dt) <= 0) { r.flip = .045; r.e.firstChild.lastChild.textContent = d(20); } if (r.t > .16) { r.shown = true; drawTheir(r, ...gradeOf(gapOf(r))); r.tag = document.createElement('b'); r.tag.className = gradeOf(gapOf(r))[1]; r.tag.textContent = r.raw + r.bonus; omens.append(r.tag); } }
      if (!r.sent && (f.dead || f.state !== 'swing') || !r.sent && f.act?.hit || r.t > 8) endRoll(r, f.dead || f.state !== 'swing' ? 'Stopped' : 'Out of reach', 'air');
      else if (r.tag) { const q = f.pos && onScreen(f.pos.x, f.pos.y + f.tall + .5, f.pos.z); r.tag.style.opacity = q ? 1 : 0; if (q) r.tag.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; }
    } else if (r.t > 2.6) dropTheir(r); }
  theirBox.classList.toggle('on', theirs.length > 0); theirBox.classList.toggle('low', !$('boss').hidden);
}

/* ---- The parry ---- */
const SLOW = .42, bladeA = new THREE.Vector3(), bladeB = new THREE.Vector3(), PT = [.2, .06]; let slowmo = 0, slipping = false;
const slowed = () => slowmo <= 0 ? 1 : slowmo > .14 ? slipping ? .09 : .045 : lerpN(1, .045, slowmo / .14), heroPace = () => slowmo > 0 && slipping ? .62 : slowed();
function askParry(g, dt, S) {                                  // one try per press. A second press too soon does nothing, so hammering the button never works
  const F = hero.F; if (g && !hero.wasG) { const fresh = (hero.sinceG ?? 9) >= .5; if (fresh) hero.guardT = 0; hero.sinceG = 0; if (fresh && hero.swing?.feint) { hero.swing = null; F.clip = null; hero.busy = 0; for (const r of rolled.filter(q => q.live)) { r.e.remove(); rolled.splice(rolled.indexOf(r), 1); } } }
  F.aiming = !S.melee && !S.wild && (sighted(S) ? input.held.has('heavy') : g); F.guarding = !S.wild && !hero.swing && hero.guardT < .55; hero.guardT = (hero.guardT ?? 9) + dt; hero.wasG = g; hero.sinceG = (hero.sinceG ?? 9) + dt;
}
/* A plain block: the blow stops on your blade and that is all. No slow motion, no opening */
const blockedIt = gap => hero.guardT <= blockOf(gap) && hero.F.stun <= 0;
function plainBlock() { hero.guardT = 9; hero.safe = Math.max(hero.safe || 0, .2); floatText(hero.pos, hero.tall + .1, 'Blocked', 'miss'); sound.play('block'); logRoll('<b>Blocked</b>', 'miss'); }
/* Their roll was too low and you did nothing: it skids off your armour, or it goes past you */
function shrugOff(S) { const plate = S.coatKind > 1 || S.shield, off = !S.wild && Math.random() < (plate ? .7 : S.coatKind ? .3 : 0); hero.safe = .2; if (off) { sound.play('glance'); hero.F.flinch = Math.max(hero.F.flinch || 0, .35); } else { hero.F.evade = Math.max(hero.F.evade || 0, .7); hero.F.side = Math.random() < .5 ? 1 : -1; } floatText(hero.pos, hero.tall + .1, off ? 'Glances off' : 'Miss', 'miss'); return off ? 'Glances off' : 'Missed'; }
const parried = gap => hero.guardT <= windowOf(gap) && hero.F.stun <= 0;
function parry(f, shot, big) {
  const F = hero.F, S = sheet(), foe = f.F && !f.dead, away = f.pos ? Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) : hero.yaw, slip = S.wild || Math.random() < (big || f.K?.heavy ? .55 : ['rogue', 'monk'].includes(H0.cls) ? .55 : .35);
  F.guarding = F.aiming = false; F.clip = null; hero.swing = null; hero.busy = .05; hero.safe = Math.max(hero.safe || 0, .5); hero.combo = 0; hero.stam = Math.min(1, hero.stam + .2); hero.guardT = 9; hero.sinceG = 9; hero.want = hero.wantHeavy = 0; hero.yaw = away; hero.parries = (hero.parries || 0) + 1; slipping = slip; slowmo = slip ? .62 : SLOW;
  logRoll(`<b>${slip ? 'Slipped' : 'Parried'}</b>`, 'crit'); floatText(hero.pos, hero.tall + .25, slip ? 'Slipped!' : 'Parry!', 'crit'); shake(slip ? .12 : .35);
  if (slip) { const s = Math.random() < .5 ? 1 : -1; F.evade = 1; F.side = s; F.leap = 0; sound.play('duel'); sound.play('roll'); dust(hero.pos.x, hero.pos.y, hero.pos.z, 9, 2.2); if (foe && !shot) circle(f, away + Math.PI + s * 1.15, f.K.r + 1.05, .34); else { const x = Math.cos(away) * 1.2 * s, z = -Math.sin(away) * 1.2 * s; glideTo(hero.pos.x + x, hero.pos.z + z, .32); } }
  else { F.play('slashA', .22, .28); F.t = PT[0]; if (!shot && f.F?.clip) f.F.t = Math.min(f.F.t, f.F.wind - PT[1]); sound.play('parry');
    later(.001, () => { const w = hero.p.weapon, o = f.p?.weapon; w.getWorldPosition(bladeA); w.tip.getWorldPosition(bladeB); bladeA.lerp(bladeB, .7); if (!shot && o?.tip) { o.tip.getWorldPosition(bladeB); if (bladeB.distanceTo(bladeA) < 1.6) bladeA.lerp(bladeB, .4); } const { x, y, z } = bladeA, out = hero.yaw;
      flashLight(x, y, z, '#ff9a4a'); glare.intensity = .15; sparks.add(x, y, z, 0, 0, 0, '#d98a3a', .2, .02, 0);
      for (let i = 0; i < 44; i++) { const a = out + (Math.random() - .5) * 4.4, v = 4 + Math.random() * 12; sparks.add(x, y, z, Math.sin(a) * v, (Math.random() - .25) * 8, Math.cos(a) * v, ['#c98a3c', '#c4681f', '#a8481a', '#d9a860'][i % 4], .018 + Math.random() * .03, .35 + Math.random() * .5, 13, 2.2); } }); }
  if (!foe) return; if (!shot) { f.on.open = 2.8; later(.024, () => { if (!f.dead) daze(f, 2.3); }); } hero.counter = { f, slip, shot, t: 1.35, full: 1.35, ask: '' }; hero.counter.end = lastWord(hero.counter); showCounter();
}
/* Set paths for the hero: a straight step, or round an enemy */
function glideTo(x, z, len) { hero.glide = { x0: hero.pos.x, z0: hero.pos.z, x1: x, z1: z, t: 0, len }; }
function circle(f, a1, r1, len) { const dx = hero.pos.x - f.pos.x, dz = hero.pos.z - f.pos.z; hero.glide = { f, a0: Math.atan2(dx, dz), da: angDiff(a1, Math.atan2(dx, dz)), r0: Math.hypot(dx, dz), r1, t: 0, len }; }
function glideHero(dt) {
  const g = hero.glide; g.t += dt; const u = Math.min(1, g.t / g.len), k = u * u * (3 - 2 * u); if (g.f) { const a = g.a0 + g.da * k, r = lerpN(g.r0, g.r1, k); hero.pos.x = g.f.pos.x + Math.sin(a) * r; hero.pos.z = g.f.pos.z + Math.cos(a) * r; hero.yaw = a + Math.PI; } else { hero.pos.x = lerpN(g.x0, g.x1, k); hero.pos.z = lerpN(g.z0, g.z1, k); } hero.vel.set(0, 0, 0); if (u >= 1) hero.glide = null;
}

/* ---- The counter. Each: its name, the clip, how long before it lands, how hard it hits, and what else it does ---- */
const MOVES = {
  riposte: { name: 'Riposte', clip: 'thrust', wind: .16, times: 1.25, push: 2 }, breaker: { name: 'Guard breaker', clip: 'chop', wind: .3, heavy: 1, times: 1.5, push: 5, stun: 2.6 }, boot: { name: 'Boot', clip: 'kick', wind: .18, push: 17, stun: 2.4, kick: 1 },
  backstab: { name: 'Backstab', clip: 'thrust', wind: .26, times: 1.6, push: 1, behind: 1 }, whirl: { name: 'Whirlwind', clip: 'spin', wind: .24, times: 1.5, push: 7, round: 1 },
  point: { name: 'Point blank', clip: 'draw', wind: .16, times: 1.4, push: 6, bow: 1 }, heart: { name: 'Heart shot', clip: 'draw', wind: .42, heavy: 1, times: 1.5, push: 9, stun: 2, bow: 1, back: 1 }, blind: { name: 'Blindside', clip: 'draw', wind: .28, times: 1.7, push: 4, bow: 1, behind: 1 },
  blast: { name: 'Point blank', clip: 'cast', wind: .16, times: 1.4, push: 6, magic: 1 }, surge: { name: 'Shockwave', clip: 'raise', wind: .34, heavy: 1, times: 1.5, push: 13, stun: 2, magic: 1, round: 1 }, hush: { name: 'Blindside', clip: 'cast', wind: .28, times: 1.7, push: 4, magic: 1, behind: 1 },
  send: { name: 'Return to sender', clip: 'slashA', wind: .14, times: 1.5, push: 6, sent: 1 }, sendhard: { name: 'Return it harder', clip: 'chop', wind: .3, heavy: 1, times: 1.5, push: 10, stun: 2, sent: 1 }, throat: { name: 'Go for the throat', clip: 1, wind: .18, times: 1.6, push: 2, bite: 1 }, maul: { name: 'Maul', clip: 1, wind: .3, heavy: 1, times: 1.5, push: 8, stun: 2, bite: 1 },
};
function movesFor(c) { const S = sheet(); if (c.shot) return { quick: 'send', heavy: 'sendhard' }; if (S.wild) return { quick: 'throat', heavy: 'maul' }; const own = S.melee ? c.slip ? ['backstab', 'whirl'] : ['riposte', 'breaker'] : S.focus ? [c.slip ? 'hush' : 'blast', 'surge'] : [c.slip ? 'blind' : 'point', 'heart']; return { quick: own[0], heavy: own[1], back: 'boot' }; }
function showCounter() { const c = hero.counter, e = $('counter'); if (!c || c.end) { e.classList.remove('on'); return; } const m = movesFor(c); e.innerHTML = `<div>${kbd('attack')}<span>${MOVES[m.quick].name}</span></div><div>${kbd('heavy')}<span>${MOVES[m.heavy].name}</span></div>${m.back ? `<div><kbd>Pull back</kbd>${kbd('attack')}<span>${MOVES[m.back].name}</span></div>` : ''}<i></i>`; e.classList.add('on'); }
function moveCounter(dt) {                                     // buttons pressed while time is slow wait for it to let go
  const c = hero.counter; if (!c) return; if (c.f.dead || c.f.calm || hero.dead) { hero.counter = null; showCounter(); return; }
  if (took('heavy')) c.ask = 'heavy'; if (took('attack')) { const m = Math.hypot(input.mx, input.my), to = Math.atan2(c.f.pos.x - hero.pos.x, c.f.pos.z - hero.pos.z); c.ask = m > .4 && Math.abs(angDiff(cam.yaw + Math.atan2(-input.mx, input.my), to)) > 2 ? 'back' : 'quick'; }
  if (slowmo > .05 || hero.F.stun > 0) return; if (c.end) { hero.counter = null; counter(c.f, ...c.end); return; } if (c.ask) { const m = movesFor(c); hero.counter = null; showCounter(); counter(c.f, m[c.ask] || m.quick); return; }
  c.t -= dt; $('counter').lastChild.style.transform = `scaleX(${Math.max(0, c.t / c.full)})`; if (c.t <= 0) { hero.counter = null; showCounter(); }
}
/* The dice are thrown first and the blows kept back, so the game knows before you move whether this one is the end of them */
let ledger = null; const worth = (f, list) => list.filter(q => q[0] === f).reduce((n, [, v, o]) => n + soften(f, v, o.type || 'slashing')[0], 0);
function rollCounter(f, M, S) {
  const o = { land: true, keen: true, heavy: !!M.heavy, times: M.times, push: M.push, stun: M.stun || 0, melee: true }; ledger = [];
  if (M.kick) strike(f, { ...o, dice: [1, 6], plus: Math.max(S.m('STR'), S.m('DEX')) + 2, type: 'bludgeoning', atk: S.atk ?? S.spell, times: 1 }); else if (M.sent) strike(f, { ...o, dice: [f.K.dmg[0], f.K.dmg[1]], plus: f.K.dmg[2], type: f.K.ranged === 'arrow' ? 'piercing' : 'force', atk: S.atk ?? S.spell });
  else if (M.bite) strike(f, { ...o, dice: [2, H0.level > 7 ? 6 : 4], plus: 3, type: 'piercing', atk: 5 }); else if (M.magic) { const q = SPELLS[S.main], D = q.d || [1, 8]; strike(f, { ...o, dice: [D[0] * (H0.level > 4 ? 2 : 1), D[1]], plus: S.mg || 0, type: q.ty, atk: S.spell, spell: q }); } else weaponHit(f, S, o);
  const list = ledger; ledger = null; return list;
}
const payOut = list => { for (const [f, n, o] of list) if (!f.dead) hurt(f, n, o); };
/* Would any of your answers kill? The dice are thrown on the quiet for each, in no fixed order, and the first that would is played out by itself. Nothing is spent on the ones that would not */
function lastWord(c) {
  const f = c.f, S = sheet(); if (f.dummy) return null; const ids = Object.values(movesFor(c)).sort(() => Math.random() - .5);
  for (const id of ids) { const was = [{ ...hero.once }, { ...hero.fx }, { ...f.on }]; dry = true; const list = rollCounter(f, MOVES[id], S); dry = false; if (worth(f, list) >= f.hp) return [id, list]; [hero.once, hero.fx, f.on] = was; } return null;
}
function counter(f, id, done) {
  const M = MOVES[id], S = sheet(), F = hero.F, list = done || rollCounter(f, M, S), to = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), D = Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z); f.on.open = 0; hero.want = hero.wantHeavy = 0; hero.wantSkill = null;
  if (!f.dummy && !M.sent && worth(f, list) >= f.hp) return finisher(f, id, list);
  hero.yaw = to; F.guarding = false; F.play(M.clip, M.wind, .34); hero.busy = M.wind + .26; hero.safe = M.wind + .35; sound.play(M.bow ? 'bow' : M.magic ? 'zap' : M.bite ? 'growl' : M.wind > .25 ? 'heavy' : 'swing'); if (!M.sent) f.F.stun = Math.max(f.F.stun, M.wind + .2);
  if (M.behind) circle(f, f.yaw + Math.PI, f.K.r + .95, M.wind * .8); else if (M.back) glideTo(hero.pos.x - Math.sin(to) * 1.6, hero.pos.z - Math.cos(to) * 1.6, M.wind * .6); else if (!M.sent && D > f.K.r + 1.05) glideTo(f.pos.x - Math.sin(to) * (f.K.r + 1), f.pos.z - Math.cos(to) * (f.K.r + 1), M.wind * .8);
  hero.swing = { t: M.wind, hit() {
    hero.sinceHit = 0; const y = f.pos.y + f.tall * .55; floatText(hero.pos, hero.tall + .2, M.name, 'crit');
    if (M.sent) { const from = S.wild ? new THREE.Vector3(hero.pos.x + Math.sin(to) * .7, hero.pos.y + 1, hero.pos.z + Math.cos(to) * .7) : fromHand().clone(), dir = f.pos.clone().sub(from); dir.y += f.tall * .6; sound.play('parry'); const s = shoot({ from, dir, speed: 30, by: hero, home: f, kind: f.K.ranged === 'arrow' ? 'arrow' : 'bolt', color: '#ffd28a', r: .15, hit: q => { if (q !== f) return hurt(q, 8, { push: 3 }); if (worth(f, list) >= f.hp) { slipping = false; slowmo = SLOW; } payOut(list); } }); s.turn = 14; return; }
    if (M.round) { warn(hero.pos.x, hero.pos.z, 3.4, .45, { wave: true, color: M.magic ? SPELLS[S.main].color : '#ffe0b0' }); for (const q of alive()) if (q !== f && near(q) < 3.2) hurt(q, Math.max(4, worth(f, list) * .5), { type: list[0]?.[2].type, push: M.push, stun: q.K.boss ? 0 : .8 }); }
    if (M.clip === 'chop') { shake(.55); sound.play('boom'); dust(f.pos.x, f.pos.y, f.pos.z, 18, 4); } if (M.kick) { sound.play('boom'); f.boot = .45; } if (M.magic) burst(f.pos.x, y, f.pos.z, SPELLS[S.main].color, 34, 5, .12, 3); if (M.bow) sound.play('bow'); payOut(list); freeze = Math.max(freeze, .1);
  } };
}
/* Kicked into their friends: whoever they hit goes down too */
function bowled(f, dt) { if (!(f.boot > 0)) return; f.boot -= dt; for (const o of alive()) if (o !== f && !o.dummy && Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < f.K.r + o.K.r + .5 && !(o.boot > 0) && o.F.stun <= 0) { hurt(o, 6, { type: 'bludgeoning', from: f.pos, push: 6, stun: 1.2 }); floatText(o.pos, o.tall, 'Bowled over', 'crit'); } }
