/* ---------- Two people, one on each team ----------
   Seat 1 plays for the home side, exactly as always. Seat 2 plays for the other one with the very same code: for a moment each step the game changes places (asGuest), so that `player`, `steer`,
   `input` and the personal part of `play` are the second person's, and `seatSide` says 'away'. Afterwards everything is put back. mind9(p) finds what the person steering p is up to, from either side */
const OWN9 = ['charging', 'power', 'aim', 'target', 'lead', 'leadDist', 'leadYaw', 'showMeter', 'contact', 'easy', 'flair', 'took', 'stopped', 'asked', 'linger', 'wound', 'let', 'quick', 'onRun', 'btn', 'gripAt', 'tryAt', 'why', 'type', 'bend', 'loft', 'early', 'hand', 'ask', 'aimStick', 'lookAt', 'lookOn'];
const LOOK9 = { passed: null, close: false, gone: false, saved: undefined, swapped: undefined, helped: undefined }, kept9 = new THREE.Vector3(), later9 = [];
const guest9 = () => duo.vs && !!duo.p && foes.includes(duo.p) && duo.seats[1].here && !hush9(); const hush9 = () => demoing || !!drill;
function calm9(o) { Object.assign(o, { charging: false, power: 0, target: null, contact: null, easy: null, flair: false, tryAt: null, showMeter: 0, let: false, quick: false, type: 'X', bend: 0, loft: 0 }); o.early?.clear(); }
Object.assign(G9, { aim: 0, lead: new THREE.Vector3(), leadDist: 0, leadYaw: 0, took: 0, stopped: 0, asked: 0, linger: 0, wound: 0, onRun: false, btn: '', gripAt: 0, why: '', early: new Set(), hand: null, ask: -9, aimStick: null, lookAt: 0, lookOn: null, shake: { yaw: 0, at: -9, clock: 0, used: 0 }, flick: true, f: null, fl: { ...LOOK9 }, guard: 'man', set: '' }); calm9(G9);
function asGuest(fn, a, b) {
  if (seatSide === 'away') return fn(a, b);
  const S = duo.seats[1], dev = input.device, sh = H9.shake ||= {};
  for (const k of OWN9) { H9[k] = play[k]; play[k] = G9[k]; } H9.player = player; player = duo.p; Object.assign(sh, shake); Object.assign(shake, G9.shake); H9.flick = flickReady; flickReady = G9.flick; kept9.copy(steer); steerBy(S.move, steer);
  const f = play.flight; if (f) { if (G9.f !== f) { G9.f = f; Object.assign(G9.fl, LOOK9); } const mine = H9.fl ||= {}; for (const k in LOOK9) { mine[k] = f[k]; f[k] = G9.fl[k]; } }      // what has gone past whom is different for each of you
  duo.main = 1; sitDown(); input.device = S.dev; seatSide = 'away';
  try { return fn(a, b); } finally {
    seatSide = 'home'; duo.p = player; player = H9.player; for (const k of OWN9) { G9[k] = play[k]; play[k] = H9[k]; } Object.assign(G9.shake, shake); Object.assign(shake, sh); G9.flick = flickReady; flickReady = H9.flick; steer.copy(kept9);
    if (f) for (const k in LOOK9) { G9.fl[k] = f[k]; f[k] = H9.fl[k]; }
    duo.main = 0; sitDown(); input.device = dev; while (later9.length) later9.shift()();
  }
}
const asHost = fn => { if (seatSide === 'home') fn(); else later9.push(fn); }, walk9 = (q, dt) => movePlayer(q, steer, input.held.RT, dt);
function seize9(p) {                                         // the second person takes over this player
  if (!p) return; if (duo.p && duo.p !== p) duo.p.cut = null; if (duo.p !== p) G9.took = .45; duo.p = p; p.cut = p.home = null; paintDuo();
}
{ const was = control; control = p => { if (seatSide === 'home') { was(p); return; } if (player !== p) player.cut = null; player = duo.p = p; p.cut = p.home = null; paintDuo(); }; }
{ const was = setRole; setRole = r => { if (seatSide === 'home') was(r); }; }
{ const was = cancelCharge; cancelCharge = () => { was(); if (duo.vs && seatSide === 'home') { G9.charging = G9.let = false; G9.power = 0; if (duo.p) duo.p.charging = false; } }; }
{ const was = launch; launch = (p, ...a) => { was(p, ...a); if (!duo.vs) return; calm9(seatSide === 'home' ? G9 : H9); if (p.side === 'away') asHost(() => setRole('steal')); }; }
{ const was = giveDisc; giveDisc = (p, from) => {
    const early = duo.vs && p === duo.p ? [...G9.early] : []; was(p, from); if (!duo.vs) return; calm9(G9); G9.shake.used = 0; if (p.side !== 'away') { if (G9.lean && !zoneOn()) play.force = G9.lean; return; }
    seize9(p); G9.aim = p.yaw; for (const b of early) G9.early.add(b); if (guest9()) asGuest(() => { for (const b of ['A', 'B', 'X', 'Y']) if (!play.early.has(b)) input.requireRelease(b); }); }; }
{ const was = turnover; turnover = why => { was(why); if (duo.vs) { calm9(G9); seize9(nearest(foes, play.pos)); } }; }
{ const was = landPull; landPull = out => { was(out); if (duo.vs && play.side === 'away') seize9(nearest(foes, play.pos)); }; }
{ const was = lineUp; lineUp = (...a) => { was(...a); if (!duo.vs) return; calm9(G9); seize9(play.holder && play.holder.side === 'away' ? play.holder : foes[0]); if (G9.set) play.sets.away = G9.set; }; }
{ const was = pickScheme; pickScheme = () => { was(); if (guest9()) { play.scheme = G9.guard === 'zone' ? 'zone' : 'man'; } }; }
{ const was = stepComputer; stepComputer = (p, dt) => { if (p === duo.p && play.mode !== 'off' && guest9()) { p.cut = p.home = null; asGuest(stepPlayer, dt); } else was(p, dt); }; }
{ const was = stepHand; stepHand = () => { was(); if (seatSide === 'home' && guest9()) { if (play.mode === 'loose' && play.side === 'away' && play.looseFor === 0) seize9(nearest(foes, play.pos)); asGuest(buttons9); asGuest(was); } }; }
function buttons9() {                                        // the buttons that are read before anybody moves: switch or pump fake, and calls on the D-pad
  if (input.pressed.LB) { if (play.mode === 'held' && play.holder === player && play.charging) { const both = play.type === 'Y' && play.btn !== 'Y'; play.let = play.charging = player.charging = false; play.power = 0; fake(player, play.aim, true); for (const b of both ? ['RT', 'LT'] : [play.btn]) input.requireRelease(b); } else switchPlayer(); }
  if (input.pressed.LS) sendDeep();
  for (const b in PAD_PLAY) if (input.pressed[b]) {
    const who = nick9('away'); sound.move(); if (play.side === 'home') { const k = PAD_GUARD[b], look = Math.sign(Math.cos(cam.yaw)) || 1; G9.guard = k; G9.lean = k === 'left' ? look * dirOf('home') : k === 'right' ? -look * dirOf('home') : 0; call(`${who}: ${GUARDS4[k].name}`); play.scheme = k === 'zone' ? 'zone' : 'man'; for (const p of foes) p.job = null; play.jobAt = null; if (play.holder && G9.lean) play.force = G9.lean; }
    else { const k = PAD_PLAY[b], keep = play.mode === 'flight' ? play.flight.target : play.charging ? play.target : null; G9.set = play.sets.away = k; for (const m of foes) if (m !== play.holder && m !== keep) m.home = m.cut = null; play.hot = play.hot.filter(m => m === keep); if (play.mode !== 'pull') { off.key = null; off.setUp = 1.7; } call(`${who}: ${PLAYS[k].name}`); }
  }
}
/* Button hints for both: the first person's on the left, the second person's on the right */
const HINT9 = [$('hints'), $('hints2') || (() => { const t = document.createElement('div'); t.id = 'hints2'; t.hidden = true; $('hints').after(t); return t; })()]; let told8 = '';
const job9 = side => { const m = play.mode, on = play.side === side, pull = m === 'flight' && play.flight.pull; return m === 'pull' ? on ? 'receive' : 'pull' : m === 'held' ? on ? 'aim' : 'defend' : m === 'flight' ? on ? 'catch' : pull ? 'move' : 'steal' : m === 'loose' || m === 'ground' ? on ? 'move' : 'defend' : 'watch'; };
puller9 = () => duo.vs && play.pull?.p.side === 'home' ? you9('', 'is', 'are') : '';
hints9 = () => {
  HINT9[1].hidden = true; document.body.classList.toggle('two9', duo.vs && !drill && !demoing); if (!duo.vs || drill || demoing) return false; hintAge = 0; const dev = input.device;
  HINT9.forEach((el, i) => { const j = job9(i ? 'away' : 'home'), S = duo.seats[i], pad = S.dev === 'controller', calls = `${pad ? '<kbd>D-pad</kbd>' : keysFor('dDown', 'dLeft', 'dRight', 'dUp')} ${j === 'defend' ? 'Defense' : 'Plays'}`; input.device = S.dev;
    el.innerHTML = S.here ? `<b style="--c:${SEAT9[i]}">P${i + 1}</b>` + (hintsFor(j, true) || '') + (j === 'aim' || j === 'defend' ? `<span>${calls}</span>` : '') : `<b style="--c:${SEAT9[i]}">P${i + 1}</b><span>Connect a controller to play</span>`; el.classList.remove('gone'); el.hidden = j === 'watch' || !prefs.hints; });
  input.device = dev; return true;
};
function tellBoth9(dt) {                                     // they come back when your job changes, and step aside once you have seen them for a while
  if (!duo.vs || screen.open || play.replay) return; const now = `${job9('home')} ${job9('away')} ${duo.seats.map(S => S.here + S.dev)}`; if (now !== told8) { told8 = now; showHints(); } const K = prefs.knows ||= {}; K.vs = (K.vs || 0) + dt; hintAge += dt; const gone = K.vs > 90 && hintAge > 5; for (const el of HINT9) el.classList.toggle('gone', gone);
}
