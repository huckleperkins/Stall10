/* ---------- 3r. The tunnel ----------
   Four times a season or so the photographers wait where you walk in. You pick what to wear, they have a wish, and the picture gets a mark out of ten. c.fits keeps what you wore last and your covers */
const TAGS0 = { loud: ['Loud', 'something loud'], clean: ['Clean', 'something clean and simple'], cozy: ['Cozy', 'something cozy'], sporty: ['Sporty', 'something sporty'], baggy: ['Baggy', 'the baggiest pants you own'] }, COVER0 = 8.8;
const hsl0 = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? ((M === r ? (g - b) / d : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
function colors0(l, team) {                                  // the strong colors in an outfit, near ones counted once
  const dye = i => i ? CLOTHES[i] : team, all = [dye(l.topDye)]; if ([2, 5, 6, 7, 8, 9, 10, 11, 13, 18, 19].includes(l.top)) all.push(l.topDye2 ? CLOTHES[l.topDye2] : team); if ([1, 5, 6].includes(l.bottom)) all.push(dye(l.legDye)); if (l.hat && l.hat !== 6) all.push(dye(l.hatDye)); all.push(dye(l.shoeDye));
  const out = []; for (const h of all) { const [a, s, b] = hsl0(h); if (s < .42 || b < .24 || b > .9) continue; if (!out.some(q => Math.abs((q - a + 540) % 360 - 180) < 34)) out.push(a); } return out;
}
function tags0(l, team) {
  const n = colors0(l, team).length, wild = [4, 9].includes(l.print) && [1, 2, 3, 4, 12].includes(l.top); return Object.keys(TAGS0).filter(k => k === 'loud' ? wild || n > 2 : k === 'clean' ? !wild && n < 2 && ![5, 13].includes(l.top) && l.bottom !== 7 : k === 'cozy' ? [4, 5, 9, 11, 13].includes(l.top) : k === 'sporty' ? (kitTop(l.top) || [6, 7, 8, 18, 19].includes(l.top)) : [2, 3, 4, 6, 7].includes(l.bottom)).slice(0, 3);
}
const fits0 = c => { const F = c.fits && typeof c.fits === 'object' ? c.fits : {}; return c.fits = { last: String(F.last || ''), on: String(F.on || ''), n: +F.n || 0, covers: (Array.isArray(F.covers) ? F.covers : []).filter(q => q && Number.isFinite(q.v)).slice(0, 12) }; };
const walkKey = c => `${c.season}.${c.phase}.${c.week}`, walkDue = c => c.v === 2 && prefs.intro !== false && c.phase !== 'done' && fits0(c).on !== walkKey(c) && (c.phase !== 'season' || c.week === 3 || c.week === 0 && c.season > 1) && !(findRival(c)?.t === foeOf(c) && c.phase === 'season');
function rack0(c) {                                          // what hangs ready today, and what the photographers would like to see
  const T = TEAMS[c.team], r = dice(c.season * 977 + c.week * 131 + c.team * 17 + ['season', 'semi', 'final'].indexOf(c.phase) * 53), F = fits0(c), own = fullLook(c.look), snow = venueOf(c).snow, rest = FITS.filter(f => f.set === 'Streetwear' && f.name !== F.last), list = [{ name: own.top ? 'Your look' : 'Team kit', look: own }];
  while (list.length < 4) { const f = rest.splice(r(rest.length), 1)[0]; list.push({ name: f.name, look: fullLook({ ...own, ...f.look }) }); } for (const o of list) o.tags = tags0(o.look, T.color);
  const can = Object.keys(TAGS0).filter(k => { const n = list.filter(o => o.tags.includes(k)).length; return n && n < 3 && !(k === 'cozy' && !snow && r(3)); }); return { list, wish: snow && can.includes('cozy') ? 'cozy' : oneOf(r, can.length ? can : ['clean']), snow };
}
function markFit(c, o, wish, snow) {                         // [mark, why]
  const T = TEAMS[c.team], l = o.look, n = colors0(l, T.color), F = fits0(c), r = dice(c.season * 31 + c.week * 7 + o.name.length * 101 + c.team), why = [], extra = [l.hat, l.chain, l.shades, l.ear].filter(Boolean).length; let v = 5.1 + r(9) / 10 - .4 + (l.top ? .5 : 0) + (l.bottom ? .3 : 0) + Math.min(3, extra) * .2;
  if (o.tags.includes(wish)) { v += 2; why.push([1, 'Just what they asked for']); } else why.push([0, `They wanted ${TAGS0[wish][1]}`]);
  if (F.last === o.name) { v -= 1.5; why.push([0, 'They took that picture last time']); } if (snow && l.bottom < 3) { v -= .6; why.push([0, 'Bare knees in the snow']); }
  if (n.length > 3) { v -= .6; why.push([0, 'Every color at once']); } else if (n.length > 2) v += .2; else { v += .7; why.push([1, n.length ? 'The colors go together' : 'All in one tone']); }
  const club = hsl0(T.color)[0]; if (n.some(h => Math.abs((h - club + 540) % 360 - 180) < 24)) { v += .4; why.push([1, 'Club colors']); } return [Math.round(clip(v, 3, 9.9) * 10) / 10, why.slice(0, 3)];
}
function wearIt(c, o, wish, snow) {                          // walk in it: fans, and maybe the cover
  const T = TEAMS[c.team], [v, why] = markFit(c, o, wish, snow), F = fits0(c), cover = v >= COVER0, n = v >= COVER0 ? 9 : v >= 7.5 ? 5 : v >= 6 ? 2 : 0, fans = n ? fanDay(c, n) : 0; c.fans += fans; F.last = o.name; F.n++; if (cover) { F.covers.unshift({ v, n: o.name, s: c.season, w: c.phase === 'season' ? `Week ${c.week + 1}` : stage4(c), k: T.color, l: Object.fromEntries(Object.entries(o.look).filter(([q, i]) => i && q !== 'gear')) }); F.covers.length = Math.min(12, F.covers.length); gel(c, 2); tell2(c, `You are on the cover of Stall 10 Magazine. The outfit gets ${v} out of 10.`); }
  return { v, why, cover, fans };
}
const talk0 = (v, name) => v >= COVER0 ? 'Stop. Nobody move. That is the cover.' : v >= 7.5 ? 'Strong. That one goes in the paper.' : v >= 6 ? 'Not bad. Page nine, next to the weather.' : 'One flash. It was an accident.';
const coverWall = c => { const l = fits0(c).covers, d = lookOf(c); return l.length ? `<h2>On the cover</h2><div class="covers5">${l.map(q => { const k = /^#[\da-f]{6}$/i.test(q.k) ? q.k : '#2358d8'; return `<figure>${framed({ jersey: d.jersey, trim: k, sleeve: k, wear: d.wear, number: d.number, look: fullLook({ ...PLAIN, ...q.l }), back: k, shot: 'cover' }, '', k)}<b>STALL 10</b><em>${(+q.v).toFixed(1)}</em><figcaption>${esc(String(q.n || ''))}<small>Season ${+q.s}, ${esc(String(q.w || '').toLowerCase())}</small></figcaption></figure>`; }).join('')}</div>` : ''; };      // for the History page
let playWalk = (c, done) => done();                           // 69_tunnel.js
