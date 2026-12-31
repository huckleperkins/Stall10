const cross = (on, key, map = PAD_PLAY) => { const arm = (b, d, x, y) => `<path d="${d}" fill="${map[b] === on ? '#ffd21f' : '#fff'}"/>${key ? `<text x="${x}" y="${y}">${KEY_LABEL[b]}</text>` : ''}`;      // a little d-pad with one arm lit. key: with the number keys on it
  return `<svg class="cross" viewBox="0 0 60 60" aria-hidden="true">${arm('dUp', 'M21 4h18v18l-9 8-9-8z', 30, 18)}${arm('dDown', 'M21 56h18V38l-9-8-9 8z', 30, 52)}${arm('dLeft', 'M4 21v18h18l8-9-8-9z', 13, 35)}${arm('dRight', 'M56 21v18H38l-8-9 8-9z', 47, 35)}</svg>`; };
let padFor = '';
function showPad(on, guard) {                               // the d-pad card: what each way calls, and which one you are in. guard: the calls for defense
  if ($('dpad').hidden && on) padAge = 0; $('dpad').hidden = !on; document.body.classList.toggle('dpadon', !!on); if (!on) return; const now = guard ? currentGuard() : currentPlay(), kb = input.device !== 'controller', id = now + kb + !!guard; $('dpad').classList.toggle('small', padAge > 3.5 && known(guard ? 'pad2' : 'pad')); if (id === padFor) return; padFor = id; padAge = 0;
  const map = guard ? PAD_GUARD : PAD_PLAY, n = (b, at) => `<span class="${at}${map[b] === now ? ' on' : ''}">${guard ? GUARDS4[map[b]].short : { hex: 'Hex', split: 'Split', horizontal: 'Horizontal', vertical: 'Vertical' }[map[b]]}</span>`;
  $('dpad').innerHTML = n('dUp', 'u') + n('dLeft', 'l') + cross(now, kb, map) + n('dRight', 'r') + n('dDown', 'd'); $('dpad').guard = !!guard;
}
let currentGuard = () => 'man';
let currentPlay = () => 'free';
function openPlays(current) {
  $('cards').innerHTML = Object.entries(PLAYS).map(([k, p]) => `<button data-pick data-play="${k}"${k === current ? ' class="on"' : ''}>${playDiagram(k)}<b>${p.name}</b><span>${p.say}</span></button>`).join('');
  for (const el of $('cards').children) el.onclick = () => { screen.hide(); choosePlay(el.dataset.play); };
  $('playhelp').innerHTML = input.device === 'controller' ? `<kbd>Left stick</kbd> Choose ${btn0('A')} Run it ${btn0('B')} Back. The D-pad calls them any time, without stopping the game` : '<kbd>←</kbd> <kbd>→</kbd> Choose <kbd>Space</kbd> Run it <kbd>L</kbd> Back. The number keys call them any time, without stopping the game';
  screen.show('plays', Object.keys(PLAYS).indexOf(current));
}

