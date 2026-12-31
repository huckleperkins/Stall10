'use strict';
/* ---------- 1. Small helpers, settings, saved games, controls ---------- */
const $ = id => document.getElementById(id), clampN = (v, a, b) => Math.min(b, Math.max(a, v)), lerpN = (a, b, k) => a + (b - a) * k;
const easeTo = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt)), angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), pickOf = list => list[Math.floor(Math.random() * list.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hollowcrown.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hollowcrown.' + k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem('hollowcrown.' + k); } catch {} } };
const prefs = { hard: 1, sens: 1, invert: false, music: .6, sfx: .8, quality: matchMedia('(pointer: coarse)').matches ? 2 : 0, shake: true, ...store.get('prefs', {}) }, savePrefs = () => store.set('prefs', prefs);
let quality = prefs.quality;

/* Dice */
const d = n => 1 + Math.floor(Math.random() * n), rollDice = (n, sides, bonus = 0) => { let s = bonus; for (let i = 0; i < n; i++) s += d(sides); return s; }, modOf = score => Math.floor((score - 10) / 2), signed = n => (n < 0 ? '−' : '+') + Math.abs(n);

/* One list of what the player wants to do, whatever they are holding: keyboard and mouse, a controller, or a touch screen */
const input = { device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', mx: 0, my: 0, lookX: 0, lookY: 0, held: new Set(), hit: new Set(), locked: false, tx: 0, ty: 0 };
const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'dodge', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyQ: 'skill1', KeyR: 'skill2', KeyE: 'use', KeyF: 'potion', Tab: 'lock', Escape: 'pause', KeyP: 'pause', KeyC: 'sheet', KeyB: 'book', KeyG: 'rest', KeyV: 'heavy', Enter: 'use', Digit1: 'skill3', Digit2: 'skill4', Digit3: 'skill5', Digit4: 'skill6' };
const PADMAP = { 0: 'use', 1: 'dodge', 2: 'skill1', 3: 'skill2', 5: 'heavy', 6: 'guard', 7: 'attack', 8: 'sheet', 9: 'pause', 10: 'sprint', 11: 'lock', 12: 'book', 13: 'potion', 14: 'rest' }, SHIFT = { 0: 'skill6', 1: 'skill5', 2: 'skill3', 3: 'skill4' };   // with the left shoulder button held
const LABELS = { keys: { attack: 'Left click', heavy: 'V', guard: 'Right click', dodge: 'Space', sprint: 'Shift', skill1: 'Q', skill2: 'R', skill3: '1', skill4: '2', skill5: '3', skill6: '4', book: 'B', rest: 'G', use: 'E', potion: 'F', lock: 'Tab', sheet: 'C', pause: 'Esc', move: 'WASD', look: 'Mouse' }, pad: { attack: 'RT', heavy: 'RB', guard: 'LT', dodge: 'B', sprint: 'L3', skill1: 'X', skill2: 'Y', skill3: 'LB X', skill4: 'LB Y', skill5: 'LB B', skill6: 'LB A', book: 'D-pad up', rest: 'D-pad left', use: 'A', potion: 'Down', lock: 'R3', sheet: 'View', pause: 'Menu', move: 'Left stick', look: 'Right stick' }, touch: { attack: 'Attack', heavy: 'Heavy', guard: 'Guard', dodge: 'Roll', sprint: 'Push far', skill1: '1', skill2: '2', skill3: '3', skill4: '4', skill5: '5', skill6: '6', book: 'Book', rest: 'Rest', use: 'Use', potion: 'Potion', lock: 'Lock', sheet: 'Hero', pause: 'Pause', move: 'Left thumb', look: 'Right thumb' } };
/* A PlayStation controller gets its own button names */
const PS = { attack: 'R2', heavy: 'R1', guard: 'L2', skill3: 'L1 □', skill4: 'L1 △', skill5: 'L1 ○', skill6: 'L1 ✕', dodge: '○', use: '✕', skill1: '□', skill2: '△', sheet: 'Create', pause: 'Options' }, XB = { ...LABELS.pad }; let padId = '';
function namePad(id) { if (id === padId) return; padId = id; Object.assign(LABELS.pad, XB, /054c|sony|playstation|dualsense|dualshock/i.test(id) ? PS : {}); if (input.device === 'pad') ui?.relabel?.(); }
const keyName = a => LABELS[input.device][a] || a, kbd = a => `<kbd>${keyName(a)}</kbd>`;
const press = a => { if (!input.held.has(a)) input.hit.add(a); input.held.add(a); }, release = a => input.held.delete(a), took = a => input.hit.delete(a);
function setDevice(k) { if (input.device === k) return; input.device = k; document.body.dataset.device = k; ui?.relabel?.(); }
addEventListener('keydown', e => { if (e.target.matches?.('input:not([type=range]),textarea')) return; const a = KEYMAP[e.code]; if (!a) return; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) { if (!screenOpen()) e.preventDefault(); } if (e.repeat) return; setDevice('keys'); sound.wake(); if (screenOpen() && ['Enter', 'Space'].includes(e.code) && e.target.closest?.('button')) return; press(a); });
addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) release(a); });
addEventListener('blur', () => input.held.clear());
const viewEl = $('view');
const grabMouse = () => { if (input.device !== 'keys' || document.pointerLockElement === viewEl) return; try { viewEl.requestPointerLock()?.catch?.(() => {}); } catch {} };
document.addEventListener('pointerlockchange', () => { const was = input.locked; input.locked = document.pointerLockElement === viewEl; if (was && !input.locked) { input.held.clear(); if (game.mode === 'play') openPause(); } });
let dragging = false;
viewEl.addEventListener('mousedown', e => { if (game.mode !== 'play') return; setDevice('keys'); sound.wake(); dragging = true; if (!input.locked) { grabMouse(); if (e.button === 0 && !input.tried) { input.tried = true; return; } } press(e.button === 2 ? 'guard' : e.button === 1 ? 'lock' : 'attack'); e.preventDefault(); });
addEventListener('mouseup', e => { dragging = false; release(e.button === 2 ? 'guard' : e.button === 1 ? 'lock' : 'attack'); });
addEventListener('mousemove', e => { if (input.locked || dragging && game.mode === 'play') { input.lookX += e.movementX * .0023; input.lookY += e.movementY * .0023; } });
addEventListener('contextmenu', e => { if (e.target === viewEl) e.preventDefault(); });
const padWas = {};
function pollPad(dt) {
  let pad = null; try { pad = [...navigator.getGamepads()].find(p => p && p.connected); } catch {}
  if (!pad) return; namePad(pad.id || ''); const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  const down = i => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4), shift = down(4) && game.mode === 'play'; if (shift) setDevice('pad'); document.body.classList.toggle('shift', shift);
  for (const i in PADMAP) { const on = down(i); if (on && !padWas[i]) { setDevice('pad'); const a = padWas[i] = shift && SHIFT[i] || PADMAP[i]; const menu = screenOpen() || !$('talk').hidden; if (!menu || +i === 8 || +i === 9) press(a); if (menu) padMenu(+i); } if (!on && padWas[i]) { release(padWas[i]); padWas[i] = ''; } }
  const x = dead(pad.axes[0] || 0), y = dead(pad.axes[1] || 0), rx = dead(pad.axes[2] || 0), ry = dead(pad.axes[3] || 0);
  if (x || y || rx || ry) setDevice('pad'); if (input.device === 'pad') { input.tx = x; input.ty = -y; input.lookX += rx * Math.abs(rx) * 3.4 * dt; input.lookY += ry * Math.abs(ry) * 2.3 * dt; }
}
function padMenu(i) { const list = [...document.querySelectorAll('.screen:not([hidden]) button:not(:disabled), #talk:not([hidden]) button')].filter(b => b.offsetParent), at = list.indexOf(document.activeElement); if (i === 12) list[(at - 1 + list.length) % list.length]?.focus(); else if (i === 13) list[(at + 1) % list.length]?.focus(); else if (i === 0) { input.hit.clear(); (list[at] || list[0])?.click(); } }
function readMove() { const h = input.held, x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), y = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0); input.mx = clampN(x + input.tx, -1, 1); input.my = clampN(y + input.ty, -1, 1); const l = Math.hypot(input.mx, input.my); if (l > 1) { input.mx /= l; input.my /= l; } }

/* Touch: left thumb moves, right thumb looks, buttons on the right */
(() => { const base = $('stick'), nub = $('nub'); let moveId = null, lookId = null, ox = 0, oy = 0, lx = 0, ly = 0;
  viewEl.addEventListener('touchstart', e => { setDevice('touch'); sound.wake(); if (game.mode !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth * .42 && moveId === null) { moveId = t.identifier; ox = t.clientX; oy = t.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); } else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === moveId) { let x = (t.clientX - ox) / 52, y = (t.clientY - oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.tx = x; input.ty = -y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; if (l > 1.5) input.held.add('sprint'); else release('sprint'); } else if (t.identifier === lookId) { input.lookX += (t.clientX - lx) * .0062; input.lookY += (t.clientY - ly) * .005; lx = t.clientX; ly = t.clientY; } } }, { passive: true });
  const up = e => { for (const t of e.changedTouches) { if (t.identifier === moveId) { moveId = null; input.tx = input.ty = 0; release('sprint'); nub.style.transform = ''; base.classList.remove('on'); } if (t.identifier === lookId) lookId = null; } }; addEventListener('touchend', up); addEventListener('touchcancel', up);
  for (const b of document.querySelectorAll('[data-act]')) { let id = null, x = 0, y = 0; b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); setDevice('touch'); const t = e.changedTouches[0]; id = t.identifier; x = t.clientX; y = t.clientY; b.classList.add('down'); press(b.dataset.act); }, { passive: false }); b.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) { input.lookX += (t.clientX - x) * .0062; input.lookY += (t.clientY - y) * .005; x = t.clientX; y = t.clientY; } }, { passive: true }); const off = () => { b.classList.remove('down'); release(b.dataset.act); }; b.addEventListener('touchend', off); b.addEventListener('touchcancel', off); }
})();
