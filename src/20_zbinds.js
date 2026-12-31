/* ---------- 3t. Change the buttons ----------
   KEYS and PAD_ALL (10_basics.js) say which key or button does each job while you play. Menus always listen to the normal ones (KEYS0, PAD0), so nobody can lock themselves out.
   A key or button that already had a job trades places with the new one, so every job always has exactly one */
const JOBS0 = [
  ['RT', 'Backhand', 'Sprint without the disc'], ['LT', 'Forehand', 'Defensive stance'], ['Y', 'Hammer', 'Jumping catch'], ['LB', 'Pump fake', 'Switch player'],
  ['A', 'Catch', 'Intercept on defense'], ['B', 'Jump, swat or juke', 'Forehand with the disc'], ['X', 'Dive', 'Backhand with the disc'], ['LS', 'Send a runner deep', 'With the disc'], ['RS', 'Lock on the disc', 'On defense'], ['RB', 'See all the plays', 'Dive on defense'] ];
const KEY_JOBS = [['up', 'Up', 'Move and aim'], ['left', 'Left', 'Move and aim'], ['down', 'Down', 'Move and aim'], ['right', 'Right', 'Move and aim'], ['rUp', 'Float', 'Curve and look'], ['rLeft', 'Curve left', 'Curve and look'], ['rDown', 'Drive', 'Curve and look'], ['rRight', 'Curve right', 'Curve and look'],
  ['dDown', 'Vertical', 'Man to man on defense'], ['dLeft', 'Split', 'Force left on defense'], ['dRight', 'Horizontal', 'Force right on defense'], ['dUp', 'Hex', 'Zone on defense'] ];
const keyWord = (code, key = '') => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Backspace: '⌫', Tab: 'Tab', CapsLock: 'Caps' })[code] || (/^Key[A-Z]$/.test(code) ? /^[a-z]$/i.test(key) ? key.toUpperCase() : code.slice(3) : /^Digit\d$/.test(code) ? code.slice(5) : /^Numpad\d$/.test(code) ? 'Num ' + code.slice(6) : key.length === 1 ? key.toUpperCase() : code.replace(/(Left|Right)$/, ' $1').slice(0, 9));
const canKey = code => /^[A-Z][A-Za-z0-9]{1,18}$/.test(code) && !/^(Escape|F\d+|Meta|Control|Alt|OS|Tab|CapsLock|ContextMenu|PrintScreen|Unidentified)/.test(code);
const pairOf = code => code === 'ShiftLeft' || code === 'ShiftRight' ? ['ShiftLeft', 'ShiftRight'] : [code], ownKeys = () => Object.keys(KEYS).some(n => KEYS[n][0] !== KEYS0[n][0]);
function applyBinds() {                                      // from what is saved to what the game listens to, and to what every hint says
  const K = prefs.keys && typeof prefs.keys === 'object' ? prefs.keys : {}, P = prefs.buttons && typeof prefs.buttons === 'object' ? prefs.buttons : {}, names = JOBS0.map(j => j[0]);
  for (const n in KEYS0) { const q = K[n]; KEYS[n] = Array.isArray(q) && canKey(String(q[0])) ? pairOf(String(q[0])) : [...KEYS0[n]]; KEY_LABEL[n] = keyWord(KEYS[n][0], Array.isArray(q) ? String(q[1] || '').slice(0, 1) : ''); }
  if (new Set(Object.values(KEYS).map(k => k[0])).size < Object.keys(KEYS).length) for (const n in KEYS0) { KEYS[n] = [...KEYS0[n]]; KEY_LABEL[n] = keyWord(KEYS[n][0]); }      // two jobs on one key: that save is broken
  const good = names.every(n => P[n] === undefined || names.includes(P[n])) && new Set(names.map(n => P[n] || n)).size === names.length; for (const n of names) { PAD_ALL[n] = PAD0[good && P[n] || n]; ON_PAD[n] = good && P[n] || n; }
  GAME_KEYS.clear(); for (const k of [...Object.values(KEYS).flat(), ...Object.values(KEYS0).flat()]) GAME_KEYS.add(k);
  const l = (...q) => q.map(n => KEY_LABEL[n]); Object.assign(KEYSOF, { LS: l('up', 'left', 'down', 'right'), RS: l('rLeft', 'rUp', 'rDown', 'rRight'), D: l('dDown', 'dLeft', 'dRight', 'dUp'), L3: l('LS'), R3: l('RS') }); for (const n of ['LT', 'RT', 'LB', 'RB', 'A', 'B', 'X', 'Y']) KEYSOF[n] = l(n);
}
const binds = { tab: 'pad', slot: '', until: 0, armed: false };
$('controls').querySelector('.acts').insertAdjacentHTML('beforeend', '<button data-pick data-do="binds">Change buttons</button>');
$('controls').insertAdjacentHTML('afterend', `<section id="binds" class="screen side" aria-label="Change buttons" hidden><h1>Change buttons</h1><div class="desk binds0"></div><div class="acts"><button data-pick data-do="unbinds" class="big">Done</button><button data-pick data-do="rebind" id="b-reset">Back to normal</button></div></section>`);
function drawBinds() {
  const pad = binds.tab === 'pad', row = ([n, a, b]) => { const on = binds.slot === n, own = pad ? ON_PAD[n] !== n : KEYS[n][0] !== KEYS0[n][0]; return `<button data-pick data-bind="${n}" class="bind0${on ? ' wait' : ''}${own ? ' own' : ''}"><span><b>${a}</b><small>${b}</small></span>${on ? `<em>${pad ? 'Press a button' : 'Press a key'}</em>` : pad ? padName(ON_PAD[n]) : `<kbd>${esc(KEY_LABEL[n])}</kbd>`}</button>`; };
  const at = screen.at, top = $('binds').querySelector('.desk')?.scrollTop || 0; $('binds').querySelector('.desk').innerHTML = `<div class="tabs"><button data-pick data-bindtab="pad"${pad ? ' class="on"' : ''}>Controller</button><button data-pick data-bindtab="keys"${pad ? '' : ' class="on"'}>Keyboard</button></div><p class="fine">${pad ? 'Pick a job, then press the button you want for it. If that button is taken, the two trade places. Menus and the D-pad stay as they are.' : 'Pick a job, then press the key you want for it. If that key is taken, the two trade places. Esc always pauses.'}</p>`
    + (pad ? `<div class="grid0">${JOBS0.map(row).join('')}</div>` : `<h2>Actions</h2><div class="grid0">${JOBS0.map(row).join('')}</div><h2>Move, curve and call plays</h2><div class="grid0">${KEY_JOBS.map(row).join('')}</div>`);
  $('b-reset').hidden = pad ? !JOBS0.some(j => ON_PAD[j[0]] !== j[0]) : !ownKeys(); $('binds').querySelector('.desk').scrollTop = top; screen.at = at; screen.mark();
}
function endCatch() { binds.slot = ''; catch9 = null; input.keys.clear(); input.tapped.clear(); for (const b in PAD_ALL) input.requireRelease(b); drawBinds(); }
function setBind(kind, code, key) {                          // kind: pad or keys. The one that had it gets what this one had
  const n = binds.slot; if (!n) return;
  if (kind === 'pad') { const P = { ...ON_PAD }, other = Object.keys(P).find(q => P[q] === code); if (other) P[other] = P[n]; P[n] = code; prefs.buttons = Object.fromEntries(Object.entries(P).filter(([a, b]) => a !== b)); }
  else { const K = {}; for (const q in KEYS) K[q] = [KEYS[q][0], KEY_LABEL[q]]; const c = pairOf(code)[0], other = Object.keys(K).find(q => K[q][0] === c); if (other) K[other] = K[n]; K[n] = [c, key.length === 1 ? key : '']; prefs.keys = Object.fromEntries(Object.entries(K).filter(([q, v]) => v[0] !== KEYS0[q][0])); }
  savePrefs(); applyBinds(); showHints(); sound.move(); endCatch();
}
function startCatch(n) {
  binds.slot = n; binds.until = performance.now() + 7000; binds.armed = false; drawBinds();
  catch9 = {
    key(e) { e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') { endCatch(); return; } if (binds.tab === 'keys' && canKey(e.code)) setBind('keys', e.code, e.key || ''); },
    poll(pad) {                                              // the button that picked the job has to come up first
      if (performance.now() > binds.until || screen.open !== 'binds') { endCatch(); return; } if (!pad) return; const down = i => { const q = pad.buttons[i]; return !!q && (q.pressed || q.value > .5); }, hit = JOBS0.map(j => j[0]).find(q => down(PAD0[q]));
      if (!binds.armed) { binds.armed = !hit; return; } if (down(9)) { endCatch(); return; } if (hit && binds.tab === 'pad') setBind('pad', hit); }
  };
}
$('binds').addEventListener('click', e => { const t = e.target.closest('[data-bindtab]'), r = e.target.closest('[data-bind]'); if (t) { if (catch9) endCatch(); binds.tab = t.dataset.bindtab; $('binds').querySelector('.desk').scrollTop = 0; screen.at = binds.tab === 'pad' ? 0 : 1; drawBinds(); } else if (r) { if (binds.slot === r.dataset.bind) return; const i = screen.items().indexOf(r); if (i >= 0) screen.at = i; startCatch(r.dataset.bind); } });
Object.assign(actions, {
  binds() { binds.tab = input.device === 'controller' ? 'pad' : 'keys'; binds.slot = ''; screen.show('binds'); drawBinds(); screen.at = 2; screen.mark(); },
  unbinds() { if (catch9) endCatch(); screen.show('controls'); fillSheet(); screen.at = 0; screen.mark(); },
  rebind() { if (catch9) endCatch(); if (binds.tab === 'pad') delete prefs.buttons; else delete prefs.keys; savePrefs(); applyBinds(); showHints(); screen.at = 0; drawBinds(); }
});
applyBinds();
