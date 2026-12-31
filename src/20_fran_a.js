/* ---------- 3t. Franchise: you are the club. The engine ----------
   A franchise is a save next to the careers (`fr: 1`), with the same three leagues, tables, playoffs and awards. The difference: there is no "you" on the field.
   Everybody at the club has a contract (w: wage a week, y: years left), energy (e), maybe a knock (h) and maybe an outfit of their own (lk).
   The year: 7 weeks and the playoffs, then contracts, the draft and free agents, and on to the next season. c.step says how far the summer is */
const SIZE12 = 12, MIN8 = 8, FULL10 = 10, CAPS = [250, 540, 1400], ROUND3 = ['1st round', '2nd round', '3rd round'], LAST_WEEK = 5;      // LAST_WEEK: trades close after it
const HOUSEF = {
  ground: ['Training ground', 1.2, ['Practice works a bit more often', 'Practice works more often', 'Practice works a lot more often']], gym: ['Gym', 1, ['Everybody gets 3 more energy back a week', '6 more energy back a week', '9 more energy back a week']],
  lounge: ['Players’ lounge', .8, ['Chemistry grows 1 a week', 'Chemistry grows 2 a week', 'Chemistry grows 3 a week']], stands: ['Stands', 1.4, ['15% more ticket money, a small lift at home', '30% more ticket money, a lift at home', '45% more ticket money, a big lift at home']],
  store: ['Fan shop', .9, ['Pays you after every match', 'Pays twice as much', 'Pays three times as much']], youth: ['Scouting office', 1.3, ['1 more scouting trip a week', '2 more scouting trips a week', '3 more scouting trips a week']] };
const houseOf = c => c.fr ? HOUSEF : HOUSE, sumBy = (l, f) => l.reduce((n, q) => n + f(q), 0), crewF = (c, t = c.team) => c.clubs[t].list, oF = q => ovr(q.st, q.k);
const wageOf = o => Math.max(8, Math.round(12 * 1.075 ** (o - 50))), payroll = (c, t = c.team) => sumBy(crewF(c, t), q => +q.w || 0), capAt = c => CAPS[c.phase === 'done' ? divAfter(c, c.team) : myDiv(c)], roomF = c => capAt(c) - payroll(c);
const pact = (q, y = whole(1, 3), k = 1) => { q.w = Math.max(8, Math.round(wageOf(oF(q)) * k)); q.y = y; q.e = 100; q.h = null; return q; };
const lineF = c => {                                         // who starts: your picks first, then the best of the rest. Nobody plays hurt while there is somebody else. The captain stands in front
  const L = crewF(c), own = (Array.isArray(c.picks) ? c.picks : []).map(id => L.find(q => q.id === id)).filter(q => q && !q.h), rest = L.filter(q => !own.includes(q)).sort((a, b) => !!a.h - !!b.h || oF(b) - oF(a)), on = [...own, ...rest].slice(0, c.size), i = on.findIndex(q => q.id === c.capt); if (i > 0) on.unshift(...on.splice(i, 1)); return on;
};
const benchF = c => { const on = lineF(c); return crewF(c).filter(q => !on.includes(q)).sort(byOvr); };
function face1(c) { const q = lineF(c)[0]; if (q) Object.assign(c, { name: q.n, number: q.no, look: faceOf(q).look, kind: q.k, age: q.a, st: [...q.st] }); }      // the captain is who the rest of the game thinks "you" are: the one in the locker room, on the save card
const findF = (c, id) => { for (const l of [...c.clubs.map(q => q.list), c.pool, c.class || []]) { const q = l.find(p => String(p.id) === String(id)); if (q) return q; } return null; };
const levelOf = (c, d) => Math.round(mean(inDiv(c, d).flatMap(t => crewF(c, t).slice(0, 5))));      // how good a starter in this league is
function saneF(c) { const nums = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite), man = p => typeof p?.n === 'string' && KINDS[p.k] && Number.isFinite(p.a) && nums(p.st, 9) && nums(p.z, 4); return Number.isInteger(c.team) && c.team >= 0 && c.team < 24 && !!FORMATS[c.size] && LENGTHS.includes(c.points) && ['season', 'semi', 'final', 'done'].includes(c.phase) && Array.isArray(c.weeks) && c.weeks.length === 7 && Number.isFinite(c.cash) && Array.isArray(c.feed) && Array.isArray(c.log) && Array.isArray(c.pool) && c.pool.every(man) && (c.class === null || Array.isArray(c.class) && c.class.every(man)) && Array.isArray(c.pk) && Array.isArray(c.clubs) && c.clubs.length === 24 && c.clubs.every(q => Number.isInteger(q?.d) && q.d >= 0 && q.d < 3 && Array.isArray(q.list) && q.list.length >= 3 && q.list.length < 25 && q.list.every(man)); }

/* A new franchise */
function worldF() { const clubs = newWorld(); for (const q of clubs) { const l = Math.round(mean(q.list)); for (const d of [-6, -8]) q.list.push(ownName(newPerson(any(JOBS), clip(l + d, 38, 90)), q.list)); numberUp(q.list); for (const p of q.list) pact(p); q.list.sort(byOvr); } return clubs; }
function newFranchise(d) {
  const c = { v: 2, fr: 1, id: 'cf' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), team: d.team, size: d.size, points: d.points, clubs: d.clubs, season: 1, trophies: 0, cups: [0, 0, 0], log: [], feed: [], perks: [], gear: {}, helpers: {}, goals: null, sp: 0, stars: 0, fans: 0, cash: 0, chem: 55, picks: null, capt: 0, pool: [], class: null, pk: [], books: {}, tally: null, marks: [] };
  if (d.own) c.own = { ...d.own }; const D = DIVISIONS[myDiv(c)]; c.cash = D.pay * 10; c.fans = D.fans * 25; c.capt = crewF(c)[0].id; seasonF(c); face1(c); tell2(c, `You run the ${TEAMS[c.team].name} now: the squad, the money and every match.`); return c;
}
/* Everything that starts over each season: the calendar, the draft class and the picks, free agents */
function seasonF(c) {
  const d = myDiv(c), L = levelOf(c, d), hard = w => { const g = yoursIn(c, w); return teamOvr(c, g.a === c.team ? g.b : g.a) + between(-3, 3); }; c.weeks = pairings(inDiv(c, d), c.team).map(w => [hard(w), w]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  Object.assign(c, { week: 0, phase: 'season', step: 0, cup: null, finish: '', awards: null, finalLine: null, tally: { played: 0, won: 0, goals: 0, assists: 0, blocks: 0 }, up: [], down: [], nights: [], did: '', didSay: '', film: false, eyes: 3 + hl(c, 'youth'), room: null, offer: null, marks: [] });
  c.class = Array.from({ length: 28 }, (_, i) => { const k = 1 - i / 27, o = Math.round(clip(L - 3 - 10 * (1 - k) + between(-3, 3), 38, 90)), q = newPerson(any(ROLES), o, whole(18, 21)); q.p = Math.round(clip(o + 7 + 13 * k * k + between(-4, 5), o + 2, 98)); q.f = 0; q.j = [between(-1, 1), between(-1, 1)]; return q; }).sort(() => Math.random() - .5);
  c.pk = inDiv(c, d).flatMap(t => [0, 1, 2].map(r => ({ r, o: t, t }))); stockF(c, 9, L);
}
function stockF(c, n, L) { const have = new Set(c.pool.map(q => q.n)); while (c.pool.length < n) { const q = newPerson(any(ROLES), Math.round(clip(L + between(-12, 1), 40, 92)), whole(21, 32)); if (have.has(q.n)) continue; have.add(q.n); c.pool.push(pact(q, 0)); } c.pool.sort(byOvr); }

/* A week. One practice for everybody, then the match */
const PRACTICE = {
  legs: ['Sprint work', 'Speed, agility, jumping and stamina', -9, ['speed', 'agility', 'jumping', 'stamina']], arm: ['Throwing drills', 'Throwing, deep throws and field sense', -6, ['throwing', 'power', 'awareness']], hands: ['Catching drills', 'Catching and field sense', -6, ['catching', 'awareness']], marks: ['Defense drills', 'Defense and agility', -9, ['defense', 'agility']],
  rest: ['Day off', 'Everybody gets 20 energy back', 20], team: ['Team practice', 'Chemistry goes up. A close team plays better', -4], film: ['Watch film', 'Defense and field sense +4 in the next match', 0], camp: ['Kids only', 'Everybody under 24 gets a real chance to improve', -8, KEYS9] };
const keenOf = q => q.a < 21 ? 1.7 : q.a < 24 ? 1.3 : q.a < 27 ? .8 : q.a < 30 ? .4 : .15;      // the young learn fast
function practiceF(c, k) {
  const P = PRACTICE[k]; if (!P || c.did || c.phase === 'done') return; const [name, , cost, keys] = P, up = []; c.did = k;
  for (const q of crewF(c)) { if (k === 'camp' && q.a >= 24) { q.e = clip(q.e + 8, 0, 100); continue; } q.e = clip(q.e + cost, 0, 100); if (!keys || q.h) continue; const gap = q.p - oF(q), odds = (k === 'camp' ? .42 : .24) * keenOf(q) * (gap > 0 ? 1 : .12) * (1 + .3 * hl(c, 'ground')) * (q.e < 35 ? .5 : 1); if (Math.random() < odds) { const i = statAt[any(keys)]; if (q.st[i] < 97) { q.st[i]++; up.push([q.id, i, q.st[i]]); } } }
  if (k === 'team') { const n = whole(4, 7); c.chem = clip(c.chem + n, 0, 100); c.didSay = `Team practice: chemistry +${n}, now ${Math.round(c.chem)}.`; } else if (k === 'film') { c.film = true; c.didSay = `You know what the ${TEAMS[foeOf(c)].nick} are going to do.`; } else if (k === 'rest') c.didSay = 'A day off. The whole team looks fresh.'; else c.didSay = up.length ? `${name}: ${count(up.length, 'player')} got better.` : `${name}: hard work, but nobody got better this time.`;
  c.didUp = up; crewF(c).sort(byOvr); return up;
}
function weekF(c) {                                          // called by newWeek, once your match and everybody else's are in
  c.did = c.didSay = ''; c.didUp = null; c.film = false; c.chem = clip(c.chem + (hl(c, 'lounge') || -1), 20, 100); c.eyes = Math.min(12, (c.eyes || 0) + 2 + hl(c, 'youth')); const back = 20 + 3 * hl(c, 'gym');
  for (const q of crewF(c)) { q.e = clip(q.e + back, 0, 100); if (q.h && --q.h.w <= 0) { q.h = null; tell2(c, `${q.n} is fit again.`); } }
  if (c.phase === 'season') { if (Math.random() < .16) swapAI(c); c.offer = null; if (c.week + 1 < LAST_WEEK && Math.random() < .5) c.offer = askF(c); }
}

/* The match */
const wearyF = q => Math.round(Math.max(0, 65 - q.e) / 6), incomeF = (c, won) => { const D = DIVISIONS[myDiv(c)], cup = c.phase !== 'season', home = cup || atHome(c); return { tickets: Math.round(D.pay * (cup ? 4 : home ? 3.4 : 1.6) * (1 + .15 * hl(c, 'stands')) * (.85 + .3 * Math.min(1, c.fans / (D.fans * 80))) / 5) * 5, sponsor: Math.round(D.pay * .9 / 5) * 5, shop: Math.round(Math.min(shopPay(c, D), D.pay * .5 * hl(c, 'store')) / 5) * 5, win: won ? Math.round(D.pay * .6 / 5) * 5 : 0, wages: -payroll(c) }; };
function playF(c) {
  const foe = foeOf(c), O = foeKit(c, foe); BEACHWEAR = false; screen.hide();
  dress({ friendly: true, club9: true, career: c, size: c.size, points: c.points, plan: playPlan(c), venue: venueOf(c), skill: matchSkill(c), foe: O, us: TEAMS[c.team], sheet: null, squads: [cast(c, c.team), cast(c, foe)], looks: [lineF(c).map(faceOf), squad(c, foe).map(faceOf)] });
}
function simF(c) { const t = foeOf(c), lift = q => q + (c.chem - 50) * .06 + (c.film ? 1 : 0) - mean9(lineF(c), wearyF) * .4, p = chance(lift(teamOvr(c, c.team)), teamOvr(c, t)), win = Math.random() < p, lose = Math.min(c.points - 1, Math.floor(Math.random() * c.points * (1 - Math.abs(p - .5) * 1.1) + .5)); return win ? [c.points, lose] : [lose, c.points]; }
const mean9 = (l, f) => l.length ? sumBy(l, f) / l.length : 0;
function logF(c, us, foe, sheet) {                           // the final whistle: money, tired legs, knocks, who got better, and on to the next week
  const g = yours(c), isA = g.a === c.team, t = foeOf(c), won = us > foe, D = DIVISIONS[myDiv(c)], on = lineF(c), lines = { [c.team]: sheet ? sheet.home : share(c, c.team, us) }, cash = incomeF(c, won), sum = sumBy(Object.values(cash), q => q); if (sheet) lines[t] = sheet.away;
  c.cash += sum; const was = c.fans; c.fans = Math.max(0, Math.round(c.fans + D.fans * (won ? 6 : -1.5) * (1 + .15 * hl(c, 'stands')))); c.tally.played++; if (won) c.tally.won++; c.chem = clip(c.chem + (won ? 3 : -1), 0, 100); c.last = `${won ? 'Beat' : 'Lost to'} the ${TEAMS[t].nick} ${us}–${foe}`;
  const up = [], hurt = []; let best = 0; lines[c.team].forEach((l, i) => { if (worth(l) > worth(lines[c.team][best])) best = i; });
  on.forEach((q, i) => { const l = lines[c.team][i] || line3(); q.e = clip(q.e - Math.round(34 - q.st[statAt.stamina] * .13), 0, 100); c.tally.goals += l.g; c.tally.assists += l.a; c.tally.blocks += l.b;
    if (oF(q) < q.p && Math.random() < (.1 + .09 * worth(l)) * Math.min(1.2, keenOf(q))) { const k = l.b > l.g && l.b > l.a ? any(['defense', 'agility']) : l.a > l.g ? any(['throwing', 'awareness']) : l.g ? any(['catching', 'speed', 'jumping']) : any(KEYS9), j = statAt[k]; if (q.st[j] < 97) { q.st[j]++; up.push([q.id, j, q.st[j]]); } }
    if (!q.h && Math.random() < .018 + Math.max(0, 45 - q.e) / 260) { q.h = { w: whole(2, 4), n: any(['a tight hamstring', 'a sore ankle', 'a bruised hip', 'a jammed finger']) }; hurt.push(q.id); tell2(c, `${q.n} has ${q.h.n} and misses ${q.h.w > 2 ? 'a few matches' : 'the next match'}.`); } });
  const star = on[best], did = lines[c.team][best]; tell2(c, `${won ? 'You beat' : 'You lost to'} the ${TEAMS[t].nick} ${us}–${foe}. ${worth(did) ? `${star.n} had ${tell(did)}.` : ''}`);
  enter(c, g, ...(isA ? [us, foe] : [foe, us]), lines); moveOn(c); if (c.phase !== 'done') crewF(c).sort(byOvr); return { cash, sum, fans: c.fans - was, up, hurt, star: star.id, did };
}

/* The end of a season, and the summer after it */
function endF(c) {
  const d = myDiv(c), D = DIVISIONS[d]; c.phase = 'done'; c.step = 1; c.offer = null; c.place = ranked(c).indexOf(c.team) + 1; c.bonusCash = D.pay * (c.finish === 'Champions!' ? 14 : c.finish === 'Runners-up' ? 9 : c.finish.startsWith('Out') ? 6 : 3); c.cash += c.bonusCash; giveAwards(c); movers(c);
  for (const q of crewF(c)) { const b = c.books[q.id] || (c.books[q.id] = { n: q.n, g: 0, a: 0, b: 0, m: 0 }); b.g += q.z[0]; b.a += q.z[1]; b.b += q.z[2]; b.m += q.z[3]; } { const keep = Object.entries(c.books).sort((a, b) => b[1].m - a[1].m); if (keep.length > 60) c.books = Object.fromEntries(keep.slice(0, 60)); }
  const top = [...crewF(c)].sort((a, b) => b.z[0] + b.z[1] + b.z[2] * 1.2 - a.z[0] - a.z[1] - a.z[2] * 1.2)[0]; c.log.push({ season: c.season, team: c.team, d, finish: c.finish, o: teamOvr(c, c.team), ...c.tally, best: top.n, line: tell({ g: top.z[0], a: top.z[1], b: top.z[2] }), awards: [] }); if (c.log.length > 40) c.log.shift(); tell2(c, c.champion === c.team ? `Champions! The ${TEAMS[c.team].nick} win the ${D.name}.` : `The ${TEAMS[c.champion].nick} win the ${D.name}.`);
  c.left9 = Object.fromEntries((c.awards || []).map(a => [a.name, crewF(c, a.t).find(q => q.n === a.name)]).filter(q => q[1]).map(([n, q]) => [n, { s: q.s, no: q.no }]));      // the faces of the winners, for when somebody stops or leaves
  for (const [t, club] of c.clubs.entries()) {               // a year off every contract. The oldest stop, and some leave for free
    const L = club.list, bye = q => q.a >= 36 || q.a >= 33 && Math.random() < .3; for (const q of [...L]) { q.y = Math.max(0, (+q.y || 0) - 1); if (L.length > 6 && bye(q)) { L.splice(L.indexOf(q), 1); if (t === c.team) tell2(c, `${q.n} retires at ${q.a}. The whole club says thank you.`); continue; } if (t !== c.team && !q.y) { if (Math.random() < .8 || L.length <= MIN8) pact(q); else { L.splice(L.indexOf(q), 1); q.h = null; c.pool.push(q); } } } }
  for (const q of crewF(c)) q.h = null; c.pool = c.pool.sort(byOvr).filter((q, i) => i < 22); numberUp(crewF(c));
}
const expiring = c => crewF(c).filter(q => c.phase === 'done' ? !q.y : q.y <= 1);
const askOf = (q, y) => Math.max(8, Math.round(wageOf(oF(q) + Math.max(0, q.p - oF(q)) * .22) * [1, 1.08, 1, q.a < 25 ? 1.06 : .95][y]));      // what they want a week for so many years. The young want more to be tied down, the old will take less
function keepF(c, q, y) { const w = askOf(q, y), more = w - (+q.w || 0); if (more > 0 && w > 14 && payroll(c) + more > capAt(c)) return false; q.w = w; q.y = c.phase === 'done' ? y : y + 1; tell2(c, `${q.n} signs for ${count(y, 'more year')}.`); return true; }
const feeOf = (q, y) => Math.round(askOf(q, y) * (2 + y) / 5) * 5;      // money up front for a free agent, on top of the wages
function hireF(c, q, y) { const w = askOf(q, y), fee = feeOf(q, y); if (crewF(c).length >= SIZE12 || w > 14 && w > roomF(c) || w > 14 && fee > c.cash) return false; if (w > 14) c.cash -= fee; c.pool.splice(c.pool.indexOf(q), 1); q.w = w; q.y = y; q.e = 100; q.no = 0; crewF(c).push(q); numberUp(crewF(c).filter(p => p !== q).concat(q)); crewF(c).sort(byOvr); c.chem = clip(c.chem - 2, 0, 100); tell2(c, `${q.n} joins the ${TEAMS[c.team].nick}: ${KINDS[q.k][0].toLowerCase()}, rated ${oF(q)}.`); return true; }
const buyOut = (c, q) => c.phase === 'done' && !q.y ? 0 : Math.round(q.w * 2 * Math.max(1, q.y) / 5) * 5;
function cutF(c, q) { const L = crewF(c), n = buyOut(c, q); if (L.length <= Math.max(c.size + 1, 5) || n > c.cash && n) return false; c.cash -= n; L.splice(L.indexOf(q), 1); q.h = null; delete q.lk; c.pool.push(q); if (c.capt === q.id) c.capt = 0; tell2(c, `The club lets ${q.n} go.`); return true; }

/* The draft: three rounds, the worst club of the season first. Picks can be traded, so whose turn it is and whose pick it was are two things */
function openRoom(c) {
  for (const q of crewF(c).filter(q => !q.y)) { const L = crewF(c); L.splice(L.indexOf(q), 1); q.h = null; delete q.lk; c.pool.push(q); if (c.capt === q.id) c.capt = 0; tell2(c, `${q.n} leaves: the contract ran out.`); }
  const r = ranked(c).reverse().filter(t => t !== c.cup.final.a && t !== c.cup.final.b), last = c.champion, line = [...r, c.cup.final.a === last ? c.cup.final.b : c.cup.final.a, last]; c.step = 2; c.room = { at: 0, order: [0, 1, 2].flatMap(k => line.map(t => ({ r: k, o: t }))), done: [] };
}
const pickOf = (c, k) => c.pk.find(p => p.r === k.r && p.o === k.o), onClock = c => { const k = c.room?.order[c.room.at]; return k ? pickOf(c, k)?.t ?? k.o : -1; };
function takeF(c, q) {                                       // the club on the clock takes this one
  const k = c.room.order[c.room.at], t = onClock(c), L = crewF(c, t); c.class.splice(c.class.indexOf(q), 1); const { f, j, ...man } = q; man.no = 0; pact(man, 3, .8); L.push(ownName(man, L)); numberUp(L.filter(p => p !== man).concat(man)); L.sort(byOvr); c.room.done.push({ n: man.n, id: man.id, k: man.k, o: oF(man), p: man.p, t, r: k.r }); c.room.at++; if (t === c.team) tell2(c, `Draft, ${ROUND3[k.r].toLowerCase()}: you take ${man.n}, a ${KINDS[man.k][0].toLowerCase()} of ${man.a}.`);
  if (c.room.at >= c.room.order.length) { c.step = 3; for (const p of c.class.sort(byOvr).slice(0, 6)) { delete p.f; delete p.j; c.pool.push(pact(p, 0)); } c.class = null; stockF(c, 16, levelOf(c, clip(divAfter(c, c.team), 0, 2))); for (const [i, club] of c.clubs.entries()) if (i !== c.team) while (club.list.length > SIZE12) club.list.pop(); } return man;
}
function autoPick(c) { const t = onClock(c), L = crewF(c, t), best = c.class.map(q => [oF(q) * .35 + q.p * .65 + between(-3, 3) + (L.filter(p => p.k === q.k).length < 2 ? 2 : 0), q]).sort((a, b) => b[0] - a[0])[0][1]; return takeF(c, best); }
const toYours = c => { while (c.step === 2 && onClock(c) !== c.team) autoPick(c); };
const guessF = q => { const f = q.f ?? 2, o = oF(q), w = [7, 3, 0][f], v = [9, 4, 0][f], m = Math.round(o + (q.j?.[0] || 0) * w * .6), n = Math.round(Math.max(o, q.p) + (q.j?.[1] || 0) * v * .6); return { f, o: [clip(m - w, 30, 97), clip(m + w, 32, 98)], p: [clip(n - v, 40, 98), clip(n + v, 44, 99)] }; };      // what you know about somebody in the draft: a guess, a better guess, or the truth
const tripPay = c => Math.round(DIVISIONS[myDiv(c)].pay * .6 / 10) * 10;      // one more scouting trip, for money
function scoutF(c, q) { if (!c.eyes || q.f >= 2) return false; c.eyes--; q.f++; return true; }

/* What a player or a pick is worth to another club. Twice the value is about seven points of rating */
const worthF = (c, q) => { const o = oF(q), e = o + Math.max(0, q.p - o) * clip((29 - q.a) / 10, 0, 1) * .62 - Math.max(0, q.a - 28) * 1.3, m = wageOf(o); return 10 * 1.105 ** (e - 60) * (1 + clip((m - q.w) / m, -.4, .4) * Math.min(3, q.y || 0) * .1) * (q.h ? .85 : 1); };
const pickWorth = (c, k) => { const L = levelOf(c, inDiv(c, myDiv(c)).includes(k.o) ? myDiv(c) : c.clubs[k.o].d), at = ranked(c, c.clubs[k.o].d).indexOf(k.o); return 10 * 1.105 ** (L + [3, -3, -7][k.r] + (at - 3.5) * .5 - 60); };
const lacks = (c, t) => { const L = crewF(c, t).slice(0, 7), n = k => L.filter(q => q.k === k).length; return ['handler', 'cutter', 'stopper', 'deep'].sort((a, b) => n(a) - n(b))[0]; };
const thing = (c, a) => { if (typeof a !== 'string') return null; if (a[0] === 'p') { const q = c.clubs.flatMap(k => k.list).find(p => 'p' + p.id === a); return q ? { q } : null; } const [r, o] = a.slice(1).split('.').map(Number), k = c.pk.find(p => p.r === r && p.o === o); return k ? { k } : null; };
const sumWorth = (c, l, t, step) => l.map(a => thing(c, a)).filter(Boolean).map(x => x.q ? worthF(c, x.q) * (t !== undefined && x.q.k === lacks(c, t) ? 1.12 : 1) : pickWorth(c, x.k)).sort((a, b) => b - a).reduce((n, v, i) => n + v * step ** i, 0);
const tradeOpen = c => c.phase === 'season' && c.week < LAST_WEEK || c.phase === 'done';
function judge(c, t, give, get) {                            // what the other club thinks. mood: 1 is fair
  const wages = l => sumBy(l.map(a => thing(c, a)).filter(x => x?.q), x => x.q.w), men = l => l.filter(a => a[0] === 'p').length, out = wages(give), back = wages(get), mineN = crewF(c).length - men(give) + men(get), theirN = crewF(c, t).length + men(give) - men(get);
  const mood = get.length ? sumWorth(c, give, t, .74) / (sumWorth(c, get, undefined, .95) * 1.06) : give.length ? 9 : 0, full = mineN > (c.phase === 'done' ? 15 : SIZE12) ? `You would have ${mineN} players. ${SIZE12} is the most.` : mineN < Math.max(c.size + 1, 5) ? 'You would not have enough players left.' : theirN > 15 || theirN < 7 ? 'That does not fit in their squad.' : back > out && payroll(c) - out + back > capAt(c) ? `Your wages would go ${money(payroll(c) - out + back - capAt(c))} over the limit.` : '';
  return { mood, full, ok: !full && give.length > 0 && get.length > 0 && mood >= 1 };
}
function dealF(c, t, give, get) {                            // hands shaken
  const move = (a, to) => { const x = thing(c, a); if (x.k) { x.k.t = to; return; } const from = c.clubs.find(k => k.list.includes(x.q)); from.list.splice(from.list.indexOf(x.q), 1); x.q.no = 0; if (to !== c.team) delete x.q.lk; else { x.q.e = 100; } c.clubs[to].list.push(x.q); }, names = l => { const n = l.map(a => { const x = thing(c, a); return x.q ? x.q.n : nameK(c, x.k); }); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; }, text = `Trade: ${names(get)} from the ${TEAMS[t].nick} for ${names(give)}.`;
  for (const a of give) move(a, t); for (const a of get) move(a, c.team); for (const k of [c.team, t]) { const L = crewF(c, k), old = L.filter(q => q.no); numberUp([...old, ...L.filter(q => !q.no)]); L.sort(byOvr); } if (!crewF(c).some(q => q.id === c.capt)) c.capt = crewF(c)[0].id; c.chem = clip(c.chem - 3 * get.filter(a => a[0] === 'p').length, 0, 100); if (c.offer) c.offer = null; tell2(c, text); return text;
}
const nameK = (c, k) => `${ROUND3[k.r]} pick${k.o !== c.team ? ` (${TEAMS[k.o].nick})` : ''}`, bagOf = (c, t) => [...crewF(c, t).filter(q => c.phase !== 'done' || q.y).map(q => 'p' + q.id), ...(c.phase === 'done' && c.step > 1 ? [] : c.pk.filter(k => k.t === t).map(k => `k${k.r}.${k.o}`))];
function evenUp(c, t, give, get) {                           // "what would you want for it?": the smallest thing, or two things, of yours that would do it
  const mine2 = bagOf(c, c.team).filter(a => !give.includes(a)), ok = l => judge(c, t, [...give, ...l], get).ok, cost = l => sumBy(l, a => { const x = thing(c, a); return x.q ? worthF(c, x.q) : pickWorth(c, x.k); }); let best = null; const tryIt = l => { if (ok(l) && (!best || cost(l) < cost(best))) best = l; };
  for (const a of mine2) tryIt([a]); if (!best) for (let i = 0; i < mine2.length; i++) for (let j = i + 1; j < mine2.length; j++) tryIt([mine2[i], mine2[j]]); return best;
}
function askF(c) {                                           // another club calls with an offer of its own
  for (let go = 0; go < 14; go++) { const t = any(inDiv(c, myDiv(c)).filter(k => k !== c.team)), want = any(crewF(c).slice(0, 8).filter(q => q.id !== c.capt)); if (!want) return null; const v = worthF(c, want), theirs = bagOf(c, t).filter(a => a[0] !== 'p' || thing(c, a).q !== crewF(c, t)[0]), pool = []; for (const a of theirs) { pool.push([a]); for (const b of theirs) if (a < b && (a[0] === 'k' || b[0] === 'k')) pool.push([a, b]); }
    const fair = pool.filter(l => { const k = sumWorth(c, l, undefined, 1) / v; return k > .84 && k < 1.12 && !judge(c, t, ['p' + want.id], l).full; }); if (fair.length) return { t, give: ['p' + want.id], get: any(fair) }; } return null;
}
const offerF = c => { const o = c.offer; return o && tradeOpen(c) && [...o.give, ...o.get].every(a => thing(c, a)) && crewF(c).some(q => 'p' + q.id === o.give[0]) ? o : null; };
function swapAI(c) { const l = inDiv(c, myDiv(c)).filter(t => t !== c.team), a = any(l), b = any(l), i = whole(1, 5), p = crewF(c, a)[i]; if (a === b) return; const r = crewF(c, b).slice(1, 8).find(q => Math.abs(oF(q) - oF(p)) < 3 && q.k !== p.k); if (!r) return; const A = crewF(c, a), B = crewF(c, b); A[A.indexOf(p)] = r; B[B.indexOf(r)] = p; p.no = r.no = 0; numberUp(A); numberUp(B); A.sort(byOvr); B.sort(byOvr); tell2(c, `Trade: ${p.n} joins the ${TEAMS[b].nick}, ${r.n} goes to the ${TEAMS[a].nick}.`); }

/* The first day of a new season: up or down a league, everybody a year older, the other clubs fill up */
const readyF = c => { const n = crewF(c).length; return n < MIN8 ? `You need at least ${MIN8} players. You have ${n}.` : n > SIZE12 ? `${SIZE12} players at most. Let ${count(n - SIZE12, 'player')} go first.` : ''; };
function nextF(c) {
  const was = myDiv(c); for (const [t, q] of c.clubs.entries()) q.d2 = divAfter(c, t); for (const q of c.clubs) { q.d = q.d2; delete q.d2; } const d = myDiv(c); c.season++; const camp = [];
  for (const [t, club] of c.clubs.entries()) { const D = DIVISIONS[club.d], L = club.list;
    for (const q of L) { const o = oF(q); age(c, q); if (t === c.team && oF(q) !== o) camp.push([q.id, o, oF(q)]); q.e = 100; q.h = null; q.z = [0, 0, 0, 0]; }
    if (t !== c.team) { while (L.length < FULL10) L.push(ownName(pact(newPerson(any(ROLES), Math.round(clip(mean(L) + whole(-6, 2), 42, 92)), whole(19, 28))), L)); L.sort(byOvr); while (L.length > SIZE12) L.pop(); let l = mean(L.slice(0, 7)); for (let i = L.length - 1; l < D.lo && i > L.length - 6; i--) { const q = pact(newPerson(L[i].k, Math.round(clip(D.lo + whole(0, 6), 45, 95)), whole(21, 29))); L[i] = ownName(q, L); l = mean([...L].sort(byOvr).slice(0, 7)); } if (l > D.hi + 4) for (const q of L.slice(0, 3)) { shiftTo(q.st, q.k, Math.round(oF(q) - (l - D.hi - 2))); } }
    for (const q of L) if (!q.y) q.y = 1; L.sort(byOvr); numberUp(L); club.w = club.l = club.df = 0; }
  for (const q of c.pool) { age(c, q); q.z = [0, 0, 0, 0]; } c.pool = c.pool.filter(q => q.a < 35).sort(byOvr).slice(0, 7); c.chem = clip(Math.round(c.chem * .6 + 22), 20, 100); if (!crewF(c).some(q => q.id === c.capt)) c.capt = crewF(c)[0].id;
  seasonF(c); c.camp = camp.sort((a, b) => b[2] - b[1] - a[2] + a[1]); if (d !== was) tell2(c, d > was ? `You are in the ${DIVISIONS[d].name} now. Everyone is better here, and there is more to spend.` : `Down to the ${DIVISIONS[d].name}. Time to win it back.`); tell2(c, `Season ${c.season} begins. Wage limit: ${money(capAt(c))} a week.`);
}
/* Clothes that go from one player to the whole team. Faces, hair and builds stay their own */
const DRESS14 = ['top', 'topDye', 'topDye2', 'print', 'bottom', 'legDye', 'jean', 'shoe', 'shoeDye', 'sock', 'chain', 'wrist', 'hat', 'hatDye', 'shades'], dressF = (q, look) => { const l = faceOf(q).look; for (const k of DRESS14) l[k] = look[k]; q.lk = l; dressF.n++; }; dressF.n = 0;
