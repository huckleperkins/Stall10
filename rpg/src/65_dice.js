/* ---------- 9b. The attack roll, in plain sight ----------
   Press attack and a d20 starts to tumble at the top of the screen. It lands when the blow does: the roll, what you add to it, the total, and what
   that had to beat. The newest roll is the big one, with the last couple in small beneath it. The roll shown is always the one the fight used. */
const rollBox = $('tohit'), rolled = []; let rollQuiet = 9;
const HEX = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 43.5 13v22L24 46 4.500 35V13Z"/><path d="M24 11 36 32H12ZM24 2v9M43.500 13 36 32M4.500 13 12 32M24 46 12 32M24 46l12-14" fill="none"/></svg>';
function addRoll() {
  const e = document.createElement('div'); e.innerHTML = `<span class="d20">${HEX}<b></b></span><span class="sum"></span><em></em><strong></strong>`; rollBox.prepend(e); const r = { e, t: 0, live: true }; rolled.unshift(r); while (rolled.length > 3) { rolled.pop().e.remove(); } rollQuiet = 0; rollBox.classList.add('on'); return r;
}
function startRoll(wait, atk) { const r = addRoll(); r.wait = wait; r.atk = atk; r.e.className = 'live'; }
/* The oldest die still tumbling takes the result. Extra attacks and swings that catch two enemies get a line each */
function landRoll({ raw, other, bonus, need, word, cls, save }) {
  if (dry) return;   const r = rolled.filter(q => q.live).at(-1) || addRoll(); r.live = false; rollQuiet = 0; const [die, sum, vs, out] = r.e.children; r.e.className = 'down ' + cls; die.lastChild.textContent = raw;
  sum.innerHTML = `<i>${bonus < 0 ? '−' : '+'}</i> ${Math.abs(bonus)} <i>=</i> <u>${raw + bonus}</u>`; vs.innerHTML = (need ? `vs ${save ? "" : "AC "}${need}` : '') + (other ? `<small>${other}</small>` : ''); out.textContent = word;
}
function moveRolls(h, dt) {
  for (const r of rolled) if (r.live) { r.t += h; if ((r.flip = (r.flip || 0) - dt) <= 0) { r.flip = .05; r.e.firstChild.lastChild.textContent = d(20); } if (r.t > r.wait) { const raw = d(20); landRoll({ raw, bonus: r.atk, word: 'Nobody hit', cls: 'air' }); } }
  rollQuiet += dt; if (rollQuiet > 3.2 && rolled.length) { rollBox.classList.remove('on'); if (rollQuiet > 3.6) for (const r of rolled.splice(0)) r.e.remove(); } rollBox.classList.toggle('low', !$('boss').hidden);
}
/* What an enemy does about a blow that does not beat its armour: step aside, or turn it on shield, blade or hide. Small quick ones mostly dodge and armoured ones mostly block, but any of them can do either */
const SLIPPERY = { archer: .75, wolf: .8, spider: .75, wight: .7, goblin: .65, boss_goblin: .4, draugr: .25, captain: .2, king: .2, ogre: .12, mimic: .12 };
function fend(f, { melee, from }) {
  const a = Math.atan2(f.pos.x - (from?.x ?? hero.pos.x), f.pos.z - (from?.z ?? hero.pos.z)), y = f.pos.y + f.tall * .6; f.slip = false;
  if (f.dummy || helpless(f) || f.rise > 0) { sound.play('glance'); burst(f.pos.x, y, f.pos.z, '#d9a860', 5, 2.4, .05); return 'Glances off'; }
  if (Math.random() < (SLIPPERY[f.kind] ?? .5)) { const s = Math.random() < .5 ? 1 : -1, k = f.state === 'swing' ? 3 : 7; f.push.x += Math.cos(a) * k * s - Math.sin(a) * -1.5; f.push.z += -Math.sin(a) * k * s + Math.cos(a) * 1.5; f.F.evade = 1; f.F.side = s; f.slip = true; sound.play('roll'); dust(f.pos.x, f.pos.y, f.pos.z, 7, 1.8); return 'Dodged'; }
  f.ward = .42; if (!f.K.heavy) { f.push.x += Math.sin(a) * 1.6; f.push.z += Math.cos(a) * 1.6; } sound.play('block'); if (melee) { freeze = Math.max(freeze, .05); shake(.14); }
  const x = f.pos.x - Math.sin(a) * (f.K.r + .15), z = f.pos.z - Math.cos(a) * (f.K.r + .15); for (let i = 0; i < 14; i++) { const q = a + Math.PI + (Math.random() - .5) * 2.6, v = 2 + Math.random() * 4; sparks.add(x, y, z, Math.sin(q) * v, (Math.random() - .2) * 4, Math.cos(q) * v, ['#c98a3c', '#c4681f', '#d9a860'][i % 3], .02 + Math.random() * .03, .25 + Math.random() * .3, 12, 2); } return 'Blocked';
}
