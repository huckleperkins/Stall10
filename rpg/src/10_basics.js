'use strict';
/* ---------- 1. Small helpers, settings, saved games, controls ---------- */
const $ = id => document.getElementById(id), clampN = (v, a, b) => Math.min(b, Math.max(a, v)), lerpN = (a, b, k) => a + (b - a) * k;
const easeTo = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt)), angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), pickOf = list => list[Math.floor(Math.random() * list.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hollowcrown.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hollowcrown.' + k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem('hollowcrown.' + k); } catch {} } };
const prefs = { hard: 1, sens: 1, invert: false, music: .6, sfx: .8, quality: matchMedia('(pointer: coarse)').matches ? 2 : 0, shake: true, view: 0, dist: 1, cine: true, blood: 1, ...store.get('prefs', {}) }, savePrefs = () => store.set('prefs', prefs);
let quality = prefs.quality;

/* Dice */
const d = n => 1 + Math.floor(Math.random() * n), rollDice = (n, sides, bonus = 0) => { let s = bonus; for (let i = 0; i < n; i++) s += d(sides); return s; }, modOf = score => Math.floor((score - 10) / 2), signed = n => (n < 0 ? '−' : '+') + Math.abs(n);

/* One list of what the player wants to do, whatever they are holding: keyboard and mouse, a controller, or a touch screen */
const input = { device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', mx: 0, my: 0, lookX: 0, lookY: 0, held: new Set(), hit: new Set(), locked: false, tx: 0, ty: 0 };
const KEYMAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'dodge', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyQ: 'skill1', KeyR: 'skill2', KeyE: 'use', KeyF: 'potion', Tab: 'lock', Escape: 'pause', KeyP: 'pause', KeyC: 'sheet', KeyB: 'book', KeyG: 'rest', KeyV: 'heavy', KeyT: 'view', KeyM: 'map', Enter: 'use', Digit1: 'skill3', Digit2: 'skill4', Digit3: 'skill5', Digit4: 'skill6' };
const PADMAP = { 0: 'use', 1: 'dodge', 2: 'skill1', 3: 'skill2', 5: 'guard', 6: 'heavy', 7: 'attack', 8: 'sheet', 9: 'pause', 10: 'sprint', 11: 'lock', 12: 'book', 13: 'potion', 14: 'rest', 15: 'view' }, SHIFT = { 0: 'skill6', 1: 'skill5', 2: 'skill3', 3: 'skill4', 12: 'map' };   // with the left shoulder button held
const LABELS = { keys: { attack: 'Left click', heavy: 'V', guard: 'Right click', dodge: 'Space', sprint: 'Shift', skill1: 'Q', skill2: 'R', skill3: '1', skill4: '2', skill5: '3', skill6: '4', book: 'B', map: 'M', rest: 'G', use: 'E', potion: 'F', lock: 'Tab', view: 'T', sheet: 'C', pause: 'Esc', move: 'WASD', look: 'Mouse' }, pad: { attack: 'RT', heavy: 'LT', guard: 'RB', dodge: 'B', sprint: 'L3', skill1: 'X', skill2: 'Y', skill3: 'LB X', skill4: 'LB Y', skill5: 'LB B', skill6: 'LB A', book: 'D-pad up', map: 'LB D-pad up', rest: 'D-pad left', use: 'A', potion: 'Down', lock: 'R3', view: 'D-pad right', sheet: 'View', pause: 'Menu', move: 'Left stick', look: 'Right stick' }, touch: { attack: 'Attack', heavy: 'Heavy', guard: 'Guard', dodge: 'Roll', sprint: 'Push far', skill1: '1', skill2: '2', skill3: '3', skill4: '4', skill5: '5', skill6: '6', book: 'Book', rest: 'Rest', use: 'Use', potion: 'Potion', lock: 'Lock', sheet: 'Hero', pause: 'Pause', move: 'Left thumb', look: 'Right thumb' } };
/* A PlayStation controller gets its own button names */
const PS = { attack: 'R2', heavy: 'L2', guard: 'R1', skill3: 'L1 □', skill4: 'L1 △', skill5: 'L1 ○', skill6: 'L1 ✕', map: 'L1 D-pad up', dodge: '○', use: '✕', skill1: '□', skill2: '△', sheet: 'Create', pause: 'Options' }, XB = { ...LABELS.pad }; let padId = '';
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
addEventListener('wheel', e => { if (cam.lock && game.mode === 'play') input.flick = Math.sign(e.deltaY || e.deltaX); }, { passive: true });
addEventListener('contextmenu', e => { if (e.target === viewEl) e.preventDefault(); });
const padWas = {};
function pollPad(dt) {
  let pad = null; try { pad = [...navigator.getGamepads()].find(p => p && p.connected); } catch {}
  if (!pad) return; namePad(pad.id || ''); const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  const down = i => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4), shift = down(4) && game.mode === 'play'; if (shift) setDevice('pad'); document.body.classList.toggle('shift', shift);
  const menu = screenOpen() || !$('talk').hidden;
  for (const i in PADMAP) { const on = down(i); if (on && !padWas[i]) { setDevice('pad'); const a = padWas[i] = shift && SHIFT[i] || PADMAP[i]; if (!menu || +i === 8 || +i === 9) press(a); if (menu) padMenu(+i); } if (!on && padWas[i]) { release(padWas[i]); padWas[i] = ''; } }
  const x = dead(pad.axes[0] || 0), y = dead(pad.axes[1] || 0), rx = dead(pad.axes[2] || 0), ry = dead(pad.axes[3] || 0);
  if (x || y || rx || ry) setDevice('pad'); padSteer(menu, dt, down, x, y, ry); if (input.device === 'pad') { input.tx = x; input.ty = -y; if (cam.lock) { if (Math.abs(rx) > .6 && !input.flicked) { input.flick = Math.sign(rx); input.flicked = true; } } else { input.lookX += rx * Math.abs(rx) * 3.4 * dt; input.lookY += ry * Math.abs(ry) * 2.3 * dt; } if (Math.abs(rx) < .3) input.flicked = false; }
}
/* Menus on the controller. The left stick and the d-pad both move the highlight, to whatever is actually up, down, left or right of it on the screen.
   Hold to keep going. Left and right change a slider or a list, cross picks, circle goes back, and the right stick scrolls */
const nav = { dir: '', t: 0, ready: false, box: null, key: '' }, NAVBOX = '.scroll,#c-page,#t-choices', DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const navList = () => [...document.querySelectorAll('.screen:not([hidden]) button:not(:disabled), #talk:not([hidden]) button:not(:disabled), .screen:not([hidden]) .opt :is(input, select)')].filter(b => b.offsetParent);
const navRect = e => { const b = (e.closest('.opt') || e).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }, navKey = e => e.id || Object.entries(e.dataset).map(q => q.join('=')).join();
/* What is highlighted. If the page was just redrawn, the same button again, or failing that the one nearest to where it was */
function navAt(list) {
  let e = document.activeElement; if (list.includes(e)) return e; e = nav.key && list.find(q => navKey(q) === nav.key); if (e || !nav.box) return e || null;
  let best = null, s = 260; for (const q of list) { const b = navRect(q), v = Math.hypot((b.l + b.r - nav.box.l - nav.box.r) / 2, (b.t + b.b - nav.box.t - nav.box.b) / 2); if (v < s) { s = v; best = q; } } return best;
}
function navGo(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); nav.box = navRect(e); nav.key = navKey(e); }
/* The closest thing in a direction. Things straight ahead win over things off to one side */
function navFind(list, e, dir) {
  const [dx, dy] = DIRS[dir], c = navRect(e), home = e.closest(NAVBOX), flat = dx !== 0, way = dx + dy, near9 = [], all = [];
  for (const q of list) { if (q === e) continue; const b = navRect(q), box = q.closest(NAVBOX); if (box && box !== home) { const v = box.getBoundingClientRect(), m = (b.t + b.b) / 2; if (m < v.top || m > v.bottom) continue; }
    const [a0, a1, b0, b1, p0, p1, q0, q1] = flat ? [c.l, c.r, b.l, b.r, c.t, c.b, b.t, b.b] : [c.t, c.b, b.t, b.b, c.l, c.r, b.l, b.r], ahead = way > 0 ? b0 - a1 : a0 - b1, side = Math.max(0, q0 - p1, p0 - q1), off = Math.abs(q0 + q1 - p0 - p1) / 2, level = side === 0 && Math.min(p1, q1) - Math.max(p0, q0) > 2;
    if (!flat) all.push([q, (way > 0 ? b0 : -b1) + (level ? 0 : 40 + .3 * side) + off * .05]); if (ahead < -Math.min(a1 - a0, b1 - b0) * .5 || way * (b0 + b1 - a0 - a1) <= 2) continue; if (flat && !level && side > ahead) continue;
    near9.push([q, Math.max(0, ahead) + (level ? 0 : 40 + (flat ? 3 : .3) * side) + off * .05, box === home]); }
  const pick = l => l.reduce((m, q) => !m || q[1] < m[1] ? q : m, null)?.[0], own = home ? near9.filter(q => q[2]) : []; return pick(own.length ? own : near9) || pick(all);      // off the end of a column, round to the other end
}
function navMove(dir) {
  const list = navList(); if (!list.length) return; const e = navAt(list); if (!e) return navGo(list[0]); if (e !== document.activeElement) navGo(e); const way = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
  if (way && e.closest('.opt') && (e.type === 'range' || e.options)) { navSet(e, way); return; } const to = navFind(list, e, dir); if (!to) return; const box = to.closest(NAVBOX); navGo(to); sound.play('tick'); if (box && list.find(q => q.closest(NAVBOX) === box) === to) box.scrollTop = 0;
}
function navSet(e, way, wrap) { if (e.type === 'range') e.value = +e.value + way * (e.max - e.min) / 10; else { const n = e.options.length, v = e.selectedIndex + way; e.selectedIndex = wrap ? (v + n) % n : clampN(v, 0, n - 1); } e.dispatchEvent(new Event('input', { bubbles: true })); }
function padSteer(menu, dt, down, x, y, ry) {
  if (!menu) { nav.ready = false; nav.dir = ''; nav.box = null; nav.key = ''; return; }
  let dir = down(12) ? 'up' : down(13) ? 'down' : down(14) ? 'left' : down(15) ? 'right' : ''; const on = nav.dir ? .3 : .5; if (!dir && Math.max(Math.abs(x), Math.abs(y)) > on) { const was = nav.dir && DIRS[nav.dir][0] !== 0, flat = Math.abs(x) * (was ? 1.35 : 1) > Math.abs(y) * (nav.dir && !was ? 1.35 : 1); dir = flat ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'; }
  if (!dir) { nav.ready = true; nav.dir = ''; } else if (nav.ready) { if (dir !== nav.dir) { nav.dir = dir; nav.t = .4; navMove(dir); } else if ((nav.t -= dt) <= 0) { nav.t = .12; navMove(dir); } }      // a stick already pushed over when the menu opened has to come back to the middle first
  if (ry) { const box = [...document.querySelectorAll('.screen:not([hidden]), .screen:not([hidden]) :is(.panel,.scroll,#c-page,.sheet), #talk:not([hidden]) #t-choices')].filter(b => b.scrollHeight > b.clientHeight + 4 && getComputedStyle(b).overflowY !== 'visible').at(-1); if (box) box.scrollTop += ry * 900 * dt; }
}
function padMenu(i) {
  if (i === 1) { const b = ['back', 'backmenu', 'resume'].map(k => document.querySelector(`.screen:not([hidden]) [data-do=${k}]`)).find(Boolean) || document.querySelector('#prep:not([hidden]) #pr-go'); if (b) { input.hit.clear(); b.click(); } return; }
  if (i !== 0) return; input.hit.clear(); const list = navList(), e = navAt(list) || list[0]; if (!e) return; navGo(e); if (e.options) return navSet(e, 1, true); if (e.type === 'range') return; e.click();
  setTimeout(() => { if (!screenOpen()) return; const l = navList(); if (!l.includes(document.activeElement)) navGo(navAt(l)); }, 40);
}
function readMove() { const h = input.held, x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), y = (h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0); input.mx = clampN(x + input.tx, -1, 1); input.my = clampN(y + input.ty, -1, 1); const l = Math.hypot(input.mx, input.my); if (l > 1) { input.mx /= l; input.my /= l; } }

/* Touch: left thumb moves, right thumb looks, buttons on the right */
(() => { const base = $('stick'), nub = $('nub'); let moveId = null, lookId = null, ox = 0, oy = 0, lx = 0, ly = 0;
  viewEl.addEventListener('touchstart', e => { setDevice('touch'); sound.wake(); if (game.mode !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth * .42 && moveId === null) { moveId = t.identifier; ox = t.clientX; oy = t.clientY; base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); } else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === moveId) { let x = (t.clientX - ox) / 52, y = (t.clientY - oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.tx = x; input.ty = -y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; if (l > 1.5) input.held.add('sprint'); else release('sprint'); } else if (t.identifier === lookId) { input.lookX += (t.clientX - lx) * .0062; input.lookY += (t.clientY - ly) * .005; lx = t.clientX; ly = t.clientY; } } }, { passive: true });
  const up = e => { for (const t of e.changedTouches) { if (t.identifier === moveId) { moveId = null; input.tx = input.ty = 0; release('sprint'); nub.style.transform = ''; base.classList.remove('on'); } if (t.identifier === lookId) lookId = null; } }; addEventListener('touchend', up); addEventListener('touchcancel', up);
  for (const b of document.querySelectorAll('[data-act]')) { let id = null, x = 0, y = 0; b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); setDevice('touch'); const t = e.changedTouches[0]; id = t.identifier; x = t.clientX; y = t.clientY; b.classList.add('down'); press(b.dataset.act); }, { passive: false }); b.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) { input.lookX += (t.clientX - x) * .0062; input.lookY += (t.clientY - y) * .005; x = t.clientX; y = t.clientY; } }, { passive: true }); const off = () => { b.classList.remove('down'); release(b.dataset.act); }; b.addEventListener('touchend', off); b.addEventListener('touchcancel', off); }
})();
