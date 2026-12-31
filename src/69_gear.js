/* ---------- 16. The gear shop ----------
   Whatever you point at, your player tries on. The camera goes to the feet, the hands, the arm or the head, and a card shows what it does to your ratings */
const TRY9 = {                                               // how close, where to look, how high the camera stands, how far your player turns, and what they do
  cleats: { near: .97, y: .36, h: .86, turn: .95, pose: 'ready' }, gloves: { near: .93, y: 1.3, h: 1.42, turn: .5, pose: 'cross' },
  sleeve: { near: .8, y: 1.34, h: 1.45, turn: .5, pose: 'flex' }, band: { near: .97, y: 1.56, h: 1.6, turn: .8, pose: 'cross' } };
const try9 = { id: '', want: '', wait: 0, hold: 0, part: null, w: 0, y: 1, h: 1.35, near: 0, turn: .45 }, COVERED9 = [3, 4, 5, 6, 8, 9, 11, 13];      // tops with sleeves down to the wrist
if (!$('g-try')) $('shop').insertAdjacentHTML('beforeend', '<aside id="g-try" aria-live="polite" hidden></aside>');
const tryLook = (c, k, n) => { const o = lookOf({ ...c, noGear: false, gear: { ...c.gear, [k]: n } }); if (k === 'band' && ![0, 1, 9].includes(o.look.hat)) o.look.hat = 0; if (k === 'sleeve' && COVERED9.includes(o.look.top)) o.look.top = 0; return o; };
function tryCard(c, k) {
  const el = $('g-try'); if (!k) { el.hidden = true; return; } const [slot, list] = GEAR[k], own = c.gear[k] || 0, it = list[Math.min(2, own)], g = gearBoost(c), was = list[own - 1]?.[2] || {}, hid = k === 'band' && ![0, 1, 9].includes(c.look.hat) ? 'It goes under your hat, so nobody sees it in matches.' : k === 'sleeve' && COVERED9.includes(c.look.top) ? 'It goes under your long sleeves in matches.' : '';
  el.innerHTML = `<small>${slot}, ${own > 2 ? 'the best there is' : `level ${own + 1} of 3`}</small><b>${it[0]}</b>${Object.entries(it[2]).map(([s, v]) => { const i = KEYS9.indexOf(s), now = clip(c.st[i] + (g[s] || 0), 15, TOP), then = own > 2 ? now : clip(now - (was[s] || 0) + v, 15, TOP); return `<div><span>${STATS[i][1]}</span><i><u style="width:${now}%"></u><s style="left:${now}%;width:${then - now}%"></s></i><em>${then > now ? `${now} <q>${then}</q>` : now}</em></div>`; }).join('')}${hid ? `<p>${hid}</p>` : ''}`; el.hidden = false;
}
gotGear = () => { try9.hold = 2.3; try9.id = '-'; try9.part = null; };
function stepTry(dt) {
  const T = try9, c = career, on = screen.open === 'shop' && !!c && innerWidth >= 1000;
  if (!on) { if (T.id) { T.id = T.want = ''; T.part = null; T.hold = 0; $('g-try').hidden = true; if (c && PAGES[screen.open]) { stage(lookOf(c)); posing(PAGE_POSE[screen.open] || ''); } } }
  else if ((T.hold -= dt) <= 0) {
    const k = $('shop').querySelector('.at')?.dataset.gear || '', n = k && Math.min(3, (c.gear[k] || 0) + 1), id = k ? k + n : 'none'; if (id !== T.want) { T.want = id; T.wait = .13; }      // no new body while you are still moving through the list
    if ((T.wait -= dt) <= 0 && id !== T.id) { const first = !T.id; T.id = id; T.part = TRY9[k] || null; if (k || !first) { const spin = model.root.rotation.y; stage(k ? tryLook(c, k, n) : lookOf(c)); model.root.rotation.y = spin; posing(T.part?.pose || PAGE_POSE.shop); } tryCard(c, k); if (T.part) Object.assign(T, { y: T.part.y, h: T.part.h }); }
  }
  T.w += ((T.part ? 1 : 0) - T.w) * (1 - Math.exp(-5 * dt));
}
