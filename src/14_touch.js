/* ---------- 2b. Touch: a phone or tablet ----------
   Left half: a stick that appears under your thumb; push it past its rim to sprint. Right half: a few buttons named after what they do right now (70_draw.js says which),
   and dragging anywhere else on that side looks around. Holding a throw charges it, and sliding that thumb curves it */
const touch9 = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, down: new Map(), taps: new Set(), sprint: false, want: '', acts: () => [], key: '', turned: -9, el: null, live: false, asked: false,
  on() { return input.device === 'touch'; },
  held(b) { if (screen.open) return false; if (this.taps.has(b)) return true; for (const f of this.down.values()) if (f.b === b) return true; return b === 'RT' && this.sprint; },
  drop() { this.down.clear(); this.taps.clear(); this.sprint = false; this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; if (this.el) { this.stick.classList.remove('on'); this.el.querySelectorAll('.held').forEach(e => e.classList.remove('held')); } },
  sync() {                                                  // once a frame: the right buttons for this moment
    const show = this.on() && !screen.open && !demoing && !curtain.on; if (show !== this.live) { this.live = show; this.el.hidden = !show; if (!show) this.drop(); else this.big(); } if (!show) return;
    if (innerHeight > innerWidth * 1.05) { pauseKey(); return; }
    const A = this.acts(), key = A.map(a => a.join()).join('|'); if (key !== this.key) { const was = this.key; this.key = key; if (/^0,A,Catch/.test(was)) this.turned = performance.now(); this.slots.forEach((el, i) => { const a = A.find(q => q[0] === i); el.hidden = !a; if (a) { el.dataset.b = a[1]; el.textContent = a[2]; } }); }
    this.slots.forEach(el => el.classList.toggle('now', !el.hidden && el.dataset.b === this.want));
  },
  big() {                                                   // the whole screen, sideways, where the browser allows it
    if (this.asked || document.fullscreenElement || !navigator.userActivation?.isActive || !document.documentElement.requestFullscreen) return; this.asked = true;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => window.screen.orientation?.lock?.('landscape')).catch(() => {});
  }
};
{ const el = touch9.el = document.createElement('div'); el.id = 'touch9'; el.hidden = true; el.innerHTML = '<div class="stick9"><i></i></div>' + [0, 1, 2, 3].map(i => `<button class="act9 a${i}" tabindex="-1" hidden></button>`).join('') + '<button class="pause9" tabindex="-1" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button>';
  const turn = document.createElement('div'); turn.id = 'turn9'; turn.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="21" y="8" width="22" height="40" rx="4"/><path d="M12 40a22 22 0 0 0 20 16M27 51l6 5-6 5"/></svg><b>Turn your phone sideways</b>';
  document.body.append(el, turn); const stick = touch9.stick = el.querySelector('.stick9'), knob = stick.firstChild, pad9 = touch9.pad = el; touch9.slots = [...el.querySelectorAll('.act9')];
  const R = 52, far = (f, e) => { let x = e.clientX - f.x, y = e.clientY - f.y; const m = Math.hypot(x, y); return [x, y, m]; };
  const press = e => {
    if (e.pointerType === 'mouse' && !touch9.on()) return; e.preventDefault(); const slot = e.target.closest('.act9'), f = { x: e.clientX, y: e.clientY }; try { pad9.setPointerCapture(e.pointerId); } catch {}
    if (e.target.closest('.pause9')) { pauseKey(); return; }
    if (slot) { if (slot.dataset.b === 'RT' && performance.now() - touch9.turned < 220) return;      // still tapping for the catch: do not throw it away
      f.b = slot.dataset.b; f.el = slot; f.bend = 'RTY'.includes(f.b) && slot.textContent !== 'Quick pass'; slot.classList.add('held'); touch9.taps.add(f.b);
    } else if (!touch9.key) { touch9.taps.add('A'); f.stick = e.clientX < innerWidth * .48; }                                                       // nothing to press just now: a tap moves things along
    else if (e.clientX < innerWidth * .48) f.stick = true; else f.look = true;
    if (f.stick) { for (const o of touch9.down.values()) if (o.stick) f.stick = false; if (f.stick) { stick.classList.add('on'); stick.style.left = f.x + 'px'; stick.style.top = f.y + 'px'; knob.style.transform = ''; } }
    touch9.down.set(e.pointerId, f);
  };
  const drag = e => {
    const f = touch9.down.get(e.pointerId); if (!f) return; const [x, y, m] = far(f, e), k = m > R ? R / m : 1;
    if (f.stick) { if (m > R * 1.9) { f.x = e.clientX - x / m * R * 1.9; f.y = e.clientY - y / m * R * 1.9; stick.style.left = f.x + 'px'; stick.style.top = f.y + 'px'; }      // the stick follows a thumb that wanders off
      const live = m > 7 ? 1 : 0; touch9.move = { x: x * k / R * live, y: -y * k / R * live }; touch9.sprint = m > R * (touch9.sprint ? 1.15 : 1.4); stick.classList.toggle('run', touch9.sprint); knob.style.transform = `translate(${x * k}px,${y * k}px)`; }
    else if (f.look || f.bend) { const r = f.look ? 60 : 46, q = Math.max(1, m / r), dead = m < (f.look ? 4 : 14) ? 0 : 1; touch9.look = { x: x / r / q * dead, y: -y / r / q * dead }; if (f.look && m > r) { f.x = e.clientX - x / m * r; f.y = e.clientY - y / m * r; } }
  };
  const lift = e => { const f = touch9.down.get(e.pointerId); if (!f) return; touch9.down.delete(e.pointerId); if (f.el) f.el.classList.remove('held'); if (f.stick) { touch9.move = { x: 0, y: 0 }; touch9.sprint = false; stick.classList.remove('on', 'run'); } if (f.look || f.bend) touch9.look = { x: 0, y: 0 }; };
  el.addEventListener('pointerdown', press); el.addEventListener('pointermove', drag); el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') input.setDevice('touch'); }, true); addEventListener('pointerup', () => sound.wake(), true);      // iPhones start sound when a finger lifts
  document.addEventListener('gesturestart', e => e.preventDefault());                              // no pinching the page
  $('dpad').addEventListener('click', e => { if (!touch9.on()) return; const s = e.target.closest('span'), d = $('dpad'); if (d.classList.contains('open9') && s) { touch9.taps.add({ u: 'dUp', l: 'dLeft', r: 'dRight', d: 'dDown' }[s.classList[0]]); d.classList.remove('open9'); } else d.classList.toggle('open9'); });
  const mark = input.setDevice; input.setDevice = function (d) { const was = this.device; mark.call(this, d); document.body.classList.toggle('touching', d === 'touch'); if (was !== d && (d === 'touch' || was === 'touch')) { touch9.key = '-'; padFor = ''; showDrill(); dispatchEvent(new Event('resize')); } };
}
/* What the lessons say when there are no keys to name */
const SAY9 = {
  Run: 'Run through the gates. Drag your left thumb to move, and push it further out to sprint.', Pass: 'You cannot run with the disc, so pass it. Point at a teammate with your left thumb and tap <kbd>Throw</kbd>.',
  'Throw it hard': 'Hold <kbd>Throw</kbd> and a meter fills up. Let go in the green for a perfect throw.', 'Around a defender': 'Somebody is in your way. Throw past them on both sides, and you step out to reach. Slide your thumb while you hold <kbd>Throw</kbd> to curve it.',
  'Tough catches': 'Throw to somebody with a defender close by. Easy discs you catch by yourself. When a meter shows, tap <kbd>Catch</kbd>, <kbd>Jump</kbd> or <kbd>Dive</kbd> in the green.', 'Fake them out': 'Your defender moves with you. Tap <kbd>Fake</kbd> so they jump the wrong way.',
  'Call a play': 'Tap the plays box at the top, then pick a play, and your team lines up for it. You can do this at any time.', 'Send it deep': 'Tap <kbd>Deep</kbd> to send a teammate long, and again to send another. Then hold <kbd>Throw</kbd> and hit one of them on the run.',
  'Stop the throw': 'Now they have it. Stay in front of the thrower. As they let go, push toward the disc and tap <kbd>Swat</kbd> or <kbd>Dive</kbd>.', 'Stop the pass': 'Run with your player. When the disc comes past, tap <kbd>Swat</kbd>, <kbd>Dive</kbd> or <kbd>Steal</kbd>. <kbd>Switch</kbd> gives you another player.',
  Backhand: 'Aim at a teammate with your left thumb. Tap <kbd>Throw</kbd> for a quick pass, or hold it and let go in the green. A blue ring means open, yellow is risky, red is covered.', 'Forehand and hammer': 'Hold <kbd>Hammer</kbd> for a high throw over everybody, and let go in the green. Throws to the right of a defender are forehands by themselves.',
  'Bend it': 'Hold <kbd>Throw</kbd> and slide that thumb to one side to curve it.', 'Catch and go': 'Throw a pass. As soon as it is caught, aim and tap <kbd>Throw</kbd>, while you are still slowing down.', 'Catch in traffic': 'Defender close, or a hard disc? A meter shows. In the green, tap <kbd>Catch</kbd>, <kbd>Jump</kbd> or <kbd>Dive</kbd>.',
  Fakes: 'Get your defender to bite: tap <kbd>Fake</kbd>, also while you are charging a throw.', 'Block the throw': 'Stay in front of the thrower. As they let go, push toward the disc and tap <kbd>Swat</kbd> or <kbd>Dive</kbd>. Or hold <kbd>Guard</kbd> to stand with your arms out.', 'Break up a pass': 'Run with your player. When the disc comes past, tap <kbd>Swat</kbd>, <kbd>Dive</kbd> or <kbd>Steal</kbd>.',
  'Call your defense': 'Tap the box at the top, then pick a zone, a side to force their throws to, or man to man.', 'The pull': 'Tap <kbd>Step</kbd> on each step, then hold <kbd>Throw</kbd> and let go in the green. Keep it in bounds.', 'Call for it': 'You stay number 7 here. Pass to a teammate, run into space and tap <kbd>Call</kbd> to get it back.',
  'Gate run': 'Run through the lit gate, then the next one. Push your thumb further out to sprint, but save some breath for the end.', 'Quick fire': 'A new disc every time. Farther is worth more, and the player in the gold ring counts double.', 'Run it down': 'Ten discs, each one farther away. 1 point for a catch, 2 for a <kbd>Dive</kbd> or a <kbd>Jump</kbd>.', Shutdown: 'Six possessions. 3 points if you block or steal it, 1 if they lose it any other way.'
};
const HOW9 = [['With the disc', [['Left thumb', 'Aim'], ['Throw', 'Tap for a quick pass, hold for power and let go in the green. Slide your thumb to curve it'], ['Hammer', 'A high throw over everybody'], ['Fake', 'Makes your defender bite'], ['Deep', 'Sends a teammate long. Tap again to send another']]],
  ['Without it', [['Left thumb', 'Run. Push further out to sprint'], ['Call', 'Ask for the disc'], ['Juke', 'Shake your defender. Twice to spin'], ['Catch', 'Only when a meter shows. Easy ones are automatic'], ['Dive, Jump', 'For discs that are hard to reach'], ['Right thumb', 'Drag to look around']]],
  ['Defense', [['Swat', 'Knock the disc down, or lunge at it'], ['Dive', 'Lay out for it'], ['Steal', 'Catch their pass yourself'], ['Guard', 'Hold to stand with your arms out'], ['Switch', 'Take over another player']]]];
try { if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches && !padsIn().length) { input.device = 'touch'; document.body.classList.add('touching'); } } catch {}
