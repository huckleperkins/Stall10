/* ---------- 3b. Career: make a player, join a club, play seasons, climb three leagues ----------
   Everything here is plain data, so it saves as is. A match reads it through `match`.
   Everybody has nine ratings out of 100 and one overall rating, weighted by the job they do. */
const STATS = [['speed', 'Speed', 'Run faster', 'Spd'], ['agility', 'Agility', 'Sharper turns, quicker jukes', 'Agi'], ['jumping', 'Jumping', 'Reach higher discs', 'Jmp'], ['stamina', 'Stamina', 'Sprint for longer', 'Sta'],
  ['throwing', 'Throwing', 'Bigger green zone', 'Thr'], ['power', 'Deep throws', 'Throw farther', 'Pow'], ['catching', 'Catching', 'Easier timing, fewer drops', 'Cat'], ['defense', 'Defense', 'Wider blocks, easier steals', 'Def'], ['awareness', 'Field sense', 'More time to react', 'Sen']];
const KEYS9 = STATS.map(s => s[0]), statAt = Object.fromEntries(KEYS9.map((k, i) => [k, i]));
/* Roles. lean: how a typical one differs from their own overall, in STATS order. count: how much each rating matters to it */
const KINDS = {
  handler: ['Handler', 'Runs the offense. Throwing and field sense matter most.', [-2, 1, -6, 2, 10, 7, 2, -4, 6], [.06, .10, .02, .08, .28, .14, .10, .06, .16]],
  cutter: ['Cutter', 'Gets open and scores. Catching, speed and agility matter most.', [7, 7, 0, 3, -5, -8, 7, -4, 0], [.20, .18, .08, .10, .06, .02, .22, .04, .10]],
  deep: ['Deep threat', 'Runs past everyone and wins the high ones. Speed, catching and jumping matter most.', [9, -2, 8, 0, -7, -4, 7, -4, -2], [.24, .06, .20, .06, .04, .04, .24, .04, .08]],
  stopper: ['Defender', 'Shuts people down. Defense, speed and agility matter most.', [4, 4, 2, 2, -7, -8, -3, 11, 3], [.16, .16, .10, .08, .04, .02, .06, .28, .10]],
  allround: ['All-rounder', 'A bit of everything. Every rating counts about the same.', [0, 0, 0, 0, 0, 0, 0, 0, 0], [.12, .12, .08, .10, .13, .07, .14, .13, .11]] };
const ROLES = Object.keys(KINDS), TOP = 99, LENGTHS = [3, 5, 7];
const DIVISIONS = [{ name: 'Park League', lo: 51, hi: 61, pay: 60, fans: 6 }, { name: 'City League', lo: 63, hi: 73, pay: 160, fans: 45 }, { name: 'Pro League', lo: 75, hi: 87, pay: 400, fans: 300 }];
/* Clubs. The last bit is how they play: their favourite shape, their defense, how much they love the long throw (0 to 1), and what a scout would tell you */
const TEAMS = [['Ember', 'Foxes', '#ff4a2e', 'vertical', 'man', .5, 'Hard cuts from a stack, tight one-on-one defense'], ['Bay', 'Breakers', '#1c74ff', 'horizontal', 'mix', .6, 'Spread wide and run into space'], ['Lakeside', 'Owls', '#0b9a8d', 'hex', 'zone', .2, 'Patient, and in no hurry at all'], ['Sunset', 'Comets', '#f58a07', 'horizontal', 'man', .9, 'Love the long bomb'], ['Summit', 'Storm', '#8b4dff', 'vertical', 'mix', .45, 'Physical and quick to dive'], ['Rose City', 'Rockets', '#f0468f', 'split', 'man', .8, 'Clear the middle and go deep'], ['Midnight', 'Herons', '#2f3f8f', 'hex', 'zone', .3, 'Swing it side to side until you tire'], ['Golden', 'Hornets', '#d9a300', 'horizontal', 'mix', .5, 'Fast hands, fast feet'],
  ['Harbor', 'Kings', '#14749c', 'vertical', 'man', .55, 'Strong marks, strong throwers'], ['Riverside', 'Royals', '#7a1fa2', 'split', 'mix', .4, 'Clever cuts through the middle'], ['Canyon', 'Coyotes', '#c1440e', 'horizontal', 'man', .85, 'Run all day and throw it long'], ['Northside', 'Wolves', '#4a5a70', 'vertical', 'zone', .35, 'Hunt in a pack and close you down'], ['Palm Bay', 'Pelicans', '#00a0a8', 'hex', 'mix', .3, 'Quick give and go'], ['Iron City', 'Forge', '#b3261e', 'vertical', 'man', .5, 'Never let you breathe'], ['Cedar Falls', 'Bears', '#6f4a2a', 'split', 'zone', .6, 'Tall, and they win the high ones'], ['Neon Valley', 'Vipers', '#3a9e2a', 'horizontal', 'mix', .7, 'Strike the moment you turn it over'],
  ['Capital', 'Eagles', '#0d47a1', 'horizontal', 'mix', .6, 'No weak spots anywhere'], ['Skyline', 'Kites', '#0aa2e8', 'split', 'man', .95, 'The biggest throwers in the world'], ['Thunder Bay', 'Titans', '#4b3b8f', 'vertical', 'man', .5, 'Power, pace and pressure'], ['Crescent City', 'Crowns', '#b07d06', 'hex', 'mix', .25, 'You will chase the disc all day'], ['Redwood', 'Giants', '#8b1e1e', 'vertical', 'zone', .65, 'A wall at the back'], ['Aurora', 'Lights', '#12946e', 'hex', 'zone', .4, 'They see passes nobody else sees'], ['Metro', 'Phantoms', '#33333d', 'horizontal', 'man', .7, 'Steals out of nowhere'], ['Emerald Coast', 'Sharks', '#0f766e', 'split', 'mix', .75, 'One mistake and it is a goal']
].map(([place, nick, color, off, def, deep, say]) => ({ place, nick, color, name: `${place} ${nick}`, style: { off, def, deep, say } })); TEAMS.forEach((T, i) => Object.assign(T, { second: KITBAG[i][0], kit: KITBAG[i][1], logo: i, edge: 'defense speed awareness power agility speed stamina catching throwing awareness stamina defense catching defense jumping speed awareness power speed throwing jumping awareness defense catching'.split(' ')[i] }));      // edge: what the club is known for. All its players are 5 better at it in a match
/* Your own club. In a career it takes over the place of a club there, name, colors, badge and all; in quick matches it is one more club to pick. `clubsOf` says whose world the names are read from */
let clubsOf = null; const BASE24 = [...TEAMS], SHAPES4 = { vertical: ['Vertical', 'Cuts from a stack'], horizontal: ['Horizontal', 'Spread wide'], split: ['Split', 'Clear the middle'], hex: ['Hex', 'Short, quick passes'] }, GUARDS = { man: ['One on one', 'tight one-on-one defense'], mix: ['Mix', 'a defense that keeps changing'], zone: ['Zone', 'a patient zone'] }, DEEPS = [['Short', .2], ['Mixed', .5], ['Long', .85]];
const hexed = (c, d) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d, plainText = (s, d, n) => (typeof s === 'string' ? s.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, n) : '') || d, pick0 = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
function clubOf(o) { const place = plainText(o.place, 'Home Town', 14), nick = plainText(o.nick, 'Legends', 11), off = SHAPES4[o.off] ? o.off : 'vertical', def = GUARDS[o.def] ? o.def : 'mix'; return { place, nick, name: `${place} ${nick}`, color: hexed(o.color, '#1c74ff'), second: hexed(o.second, '#ffe03a'), kit: pick0(o.kit, KITS.length), logo: pick0(o.logo, MARKS24.length), own: true, style: { off, def, deep: DEEPS[pick0(o.deep, 3)][1], say: `${SHAPES4[off][1]}, ${['short passes', 'a bit of everything', 'long throws'][pick0(o.deep, 3)]}` }, edge: { man: 'defense', mix: 'stamina', zone: 'awareness' }[def] }; }
const clubAt = i => i === 24 && prefs.club ? clubOf(prefs.club) : BASE24[i];      // quick matches: the 24 everybody knows, and yours
for (let i = 0; i < 24; i++) Object.defineProperty(TEAMS, i, { get() { const c = clubsOf === 'career' ? career : clubsOf; return c?.own && c.own.t === i ? clubOf(c.own) : BASE24[i]; } });
const FIRST = 'Maya Leo Ruby Omar Ines Kai Nora Theo Zuri Finn Priya Mateo Hana Jonah Sofia Eli Amara Luca Wren Dev Freya Milo Aisha Noah Juno Remy Tessa Andre Dante Ivy Malik Rosa Kenji Lena Tariq Bea Cole Yuki Darius Alma Ravi Quinn Jaya Marcus Elsa Tomas Skye Isaac Naomi Hugo Farah Jules Imani Pablo Greta Zane Talia Bruno Esme Kofi Mila Reza Cora Diego Anika Felix Nia Silas'.split(' ');
const LAST = 'Rivers Okafor Lindqvist Marsh Delgado Hart Nakamura Bright Castillo Fields Moreau Singh Archer Vale Brooks Tanaka Mensah Costa Novak Reyes Hale Osei Petrov Lang Ferreira Bishop Khan Sato Wilder Adeyemi Cruz Holm Banks Ito Romero Stone Haddad Frost Vega Lowe Park Santos Webb Diallo Ortiz Kane Aoki Blake Farouk Winter Grant Nolan'.split(' ');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), any = list => list[Math.floor(Math.random() * list.length)], clip = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), between = (a, b) => a + Math.random() * (b - a), whole = (a, b) => Math.floor(between(a, b + 1));
const chip = t => crest(TEAMS[t].color, TEAMS[t].logo);
const rating = v => Math.max(-1.5, Math.min(1, (v - 70) / 30));      // 70 plays like Player mode does. Below is worse, 99 is a star

/* Ratings. A person is { id, n: name, no: number, k: role, a: age, s: what they look like, p: how good they could get, st: nine ratings, z: goals, assists, blocks and matches this season } */
const ovr = (st, k) => Math.round(KINDS[k][3].reduce((n, w, i) => n + w * st[i], 0)), named = st => Object.fromEntries(KEYS9.map((k, i) => [k, st[i]]));
function shiftTo(st, k, goal) { for (let go = 0; go < 6; go++) { const d = goal - KINDS[k][3].reduce((n, w, i) => n + w * st[i], 0); if (Math.abs(d) < .3) break; for (let i = 0; i < 9; i++) st[i] = clip(st[i] + d, 22, TOP); } for (let i = 0; i < 9; i++) st[i] = Math.round(clip(st[i], 22, TOP)); return st; }
const makeStats = (k, goal, wild = 5) => shiftTo(KINDS[k][2].map(d => goal + d * 1.15 + between(-wild, wild)), k, goal);
const tier = v => v >= 90 ? 'o5' : v >= 80 ? 'o4' : v >= 70 ? 'o3' : v >= 60 ? 'o2' : 'o1', badge = (v, cls = '') => `<em class="ovr ${tier(v)} ${cls}">${v}</em>`;
let lastId = 0;
function newPerson(k, goal, age = whole(19, 30)) { return { id: ++lastId + Math.floor(Math.random() * 1e6) * 1000, n: `${any(FIRST)} ${any(LAST)}`, no: 0, k, a: age, s: Math.floor(Math.random() * 1e9), p: Math.min(TOP - 1, goal + (age < 21 ? whole(6, 20) : age < 25 ? whole(3, 12) : whole(0, 4))), st: makeStats(k, clip(goal, 38, 98)), z: [0, 0, 0, 0] }; }
const PLACES = [7, 4, 2, 0, -1, -3, -4, -6], JOBS = ['handler', 'cutter', 'stopper', 'deep', 'allround', 'handler', 'cutter', 'stopper'];      // from the star of the club to the last one on the bench
function numberUp(list, taken = []) { const used = new Set(taken); for (const q of list) { while (!q.no || used.has(q.no)) q.no = whole(1, 98); used.add(q.no); } }
const byOvr = (a, b) => ovr(b.st, b.k) - ovr(a.st, a.k);
const ownName = (q, list) => { const end = n => n.split(' ').pop(), all = new Set(list.filter(p => p !== q).map(p => end(p.n))); for (let i = 0; i < 20 && all.has(end(q.n)); i++) q.n = `${q.n.split(' ')[0]} ${any(LAST)}`; return q; };      // nobody shares a surname within a club: that is what it says on their backs
function newClub(level) { const from = whole(0, 3), list = PLACES.map((d, i) => newPerson(JOBS[(i + from) % 8], Math.min(96, level + d + whole(-1, 1)))).sort(byOvr); for (const q of list) ownName(q, list); numberUp(list); return { d: 0, w: 0, l: 0, df: 0, list }; }
function newWorld() {                                       // three leagues of eight clubs. Which clubs are strong is different every time
  const clubs = []; for (let d = 0; d < 3; d++) { const D = DIVISIONS[d], order = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5); order.forEach((o, i) => { clubs[d * 8 + i] = { ...newClub(Math.round(D.lo + (D.hi - D.lo) * o / 7 - 2)), d }; }); }
  const pros = clubs.filter(q => q.d === 2).map(q => q.list[0]).sort(byOvr); shiftTo(pros[0].st, pros[0].k, 98); pros[0].p = 98; pros[0].a = 27; shiftTo(pros[1].st, pros[1].k, 96); return clubs;      // one player in the whole world is a 98
}

/* Who plays. You always start; the rest is whoever is best at the club */
const meOf = c => c.fr ? lineF(c)[0] : ({ me: true, n: c.name, no: c.number, k: c.kind, a: c.age, st: c.st, z: [c.tally.goals, c.tally.assists, c.tally.blocks, c.tally.played] });
const withRival = (c, l) => { const s = l.slice(0, c.size), i = l.findIndex(q => q.id === c.rival); if (i >= c.size) s[s.length - 1] = l[i]; return s; };      // your rival always starts
const squad = (c, t) => t === c.team ? [meOf(c), ...mates(c)] : withRival(c, c.clubs[t].list);
const mean = list => list.reduce((n, q) => n + ovr(q.st, q.k), 0) / list.length, teamOvr = (c, t) => Math.round(mean(squad(c, t)));
const myOvr = c => ovr(c.st, c.kind), capOf = c => Math.min(TOP, myOvr(c) + 18);
const costOf = v => v >= TOP ? Infinity : v < 60 ? 1 : v < 70 ? 2 : v < 78 ? 3 : v < 85 ? 5 : v < 90 ? 7 : v < 95 ? 11 : 18;
const GROUPS = [['Attack', ['throwing', 'power', 'catching', 'awareness']], ['Defense', ['defense', 'jumping', 'awareness']], ['Legs', ['speed', 'agility', 'stamina']]], groupOf = (list, keys) => Math.round(list.reduce((n, q) => n + keys.reduce((m, k) => m + q.st[statAt[k]], 0) / keys.length, 0) / list.length);

/* Things you own. Gear adds to your ratings, perks change the rules a little, helpers last a season */
const GEAR = {
  cleats: ['Cleats', [['Park studs', 150, { agility: 2, speed: 1 }], ['Turf runners', 900, { speed: 3, agility: 3 }], ['Skyline pros', 3600, { speed: 5, agility: 5 }]]],
  gloves: ['Gloves', [['Grip gloves', 150, { catching: 2 }], ['Tacky palms', 800, { catching: 4 }], ['Second skin', 3200, { catching: 7 }]]],
  sleeve: ['Arm sleeve', [['Warm sleeve', 150, { throwing: 2 }], ['Snap sleeve', 900, { throwing: 3, power: 3 }], ['Whip sleeve', 3600, { throwing: 5, power: 5 }]]],
  band: ['Headband', [['Sweatband', 120, { stamina: 2 }], ['Focus band', 700, { stamina: 3, awareness: 3 }], ['Zen band', 2800, { stamina: 5, awareness: 6 }]]] };
const HELPERS = { coach: ['Personal trainer', 700, 'Training works more often, all season'], physio: ['Physio', 500, 'You recover 12 more energy every week, all season'], agent: ['Agent', 900, 'Better pay and more club offers, all season'] };
const PERKS = { release: ['Quick release', 'Your throws charge 20% faster'], cannon: ['Cannon arm', 'Throw up to 7 metres farther'], glue: ['Glue hands', 'One-handed catches hardly ever slip'], sky: ['Sky high', 'Jump 35 cm higher'], lock: ['Lockdown', 'Bigger blocks and wider steal timing'], ankles: ['Ankle breaker', 'Jukes and fakes fool defenders more often'], lungs: ['Iron lungs', 'Sprint for a third longer'], layout: ['Layout machine', 'Dive farther and get up sooner'], clutch: ['Clutch', 'A bigger green zone when anyone is one goal from winning'], ice: ['Ice in the veins', 'Defenders count more slowly when you have the disc'], general: ['Field general', 'Your teammates play a few points better'], hawk: ['Disc hawk', 'Time slows down when you go for a steal too'] };
const perksDue = c => Math.max(0, Math.floor((myOvr(c) - 50) / 5)) - c.perks.length;      // one at 55, 60, 65 and so on
function gearBoost(c) { const out = {}; for (const g in GEAR) { const own = c.gear[g] || 0; if (own) for (const [k, v] of Object.entries(GEAR[g][1][own - 1][2])) out[k] = (out[k] || 0) + v; } return out; }
const LEGS = ['speed', 'agility', 'stamina', 'jumping'], weary = c => Math.round(Math.max(0, 60 - c.energy) / 6);
function matchStats(c) {                                    // what you really bring to this match: gear, tired legs, a knock, and homework on the other team
  const st = named(c.st), g = gearBoost(c), low = weary(c); for (const k in st) st[k] = clip(st[k] + (g[k] || 0) - (LEGS.includes(k) ? low + (c.hurt ? 5 : 0) : 0) + (c.film && (k === 'defense' || k === 'awareness') ? 4 : 0), 15, TOP); return st;
}

/* The league */
const inDiv = (c, d) => c.clubs.map((q, t) => t).filter(t => c.clubs[t].d === d), myDiv = c => c.clubs[c.team].d;
const ranked = (c, d = myDiv(c)) => inDiv(c, d).sort((a, b) => c.clubs[b].w - c.clubs[a].w || c.clubs[b].df - c.clubs[a].df || teamOvr(c, b) - teamOvr(c, a));
function pairings(teams, first) {                           // everyone meets everyone once: seven weeks of four matches
  const ring = [first, ...teams].filter((t, i, a) => a.indexOf(t) === i), weeks = [];
  for (let w = 0; w < 7; w++) { weeks.push([0, 1, 2, 3].map(i => ({ a: ring[i], b: ring[7 - i] }))); ring.splice(1, 0, ring.pop()); } return weeks;
}
const winner = g => g.sa > g.sb ? g.a : g.b, loser = g => g.sa > g.sb ? g.b : g.a, yoursIn = (c, list) => list.find(g => g.a === c.team || g.b === c.team);
const games = c => c.phase === 'season' ? c.weeks[c.week] : c.phase === 'semi' ? c.cup.semis : c.phase === 'final' ? [c.cup.final] : [], yours = c => yoursIn(c, games(c)), foeOf = c => { const g = yours(c); return g ? (g.a === c.team ? g.b : g.a) : -1; };
// Where and when this match is played. Pro League clubs and every final get the stadium; night games pull the biggest crowds
const venueOf = c => { const cup = c.phase === 'semi' || c.phase === 'final', n = cup ? 0 : ((c.season - 1) * 3 + c.week) % 7, sky = c.phase === 'final' ? 'night' : cup ? 'sunset' : ['day', 'sunset', 'day', 'night', 'day', 'sunset', 'night'][n], d = myDiv(c), big = c.phase === 'final' || d === 2 || cup && d === 1, host = c.week % 2 && !cup ? foeOf(c) : c.team, wet = cup ? c.phase === 'final' && c.season % 4 === 3 : (c.season * 5 + c.week * 3 + c.team) % 6 === 0, snow = !wet && (cup ? c.phase === 'final' && c.season % 4 === 1 : c.week >= 4 && (c.season * 3 + c.week * 2 + c.team) % 5 === 0);      // the season ends in winter
  const blowy = cup ? 0 : (c.season * 7 + c.week * 5 + c.team * 3) % 9, gust = blowy === 0 ? 2 : blowy < 3 ? 1 : 0;
  return { sky, wet, snow, wind: gust, host: cup ? -1 : host === c.team ? 0 : 1, place: big ? 'stadium' : 'park', fill: Math.min(.95, .5 + .1 * d + (cup ? .3 : 0) + Math.min(.15, (c.fans || 0) / 40000) + (sky === 'night' ? .08 : 0) + (host === c.team ? .1 * hl(c, 'stands') : 0)), name: `${snow ? { day: 'Snowy afternoon', sunset: 'Snowy evening', night: 'Snowy night' }[sky] : gust > 1 && !wet ? { day: 'Windy afternoon', sunset: 'Windy evening', night: 'Windy night' }[sky] : wet ? { day: 'Rainy afternoon', sunset: 'Rainy evening', night: 'Rainy night' }[sky] : { day: 'Afternoon', sunset: 'Sunset', night: 'Night' }[sky]} game, ${c.phase === 'final' ? 'Championship Stadium' : `${host >= 0 ? TEAMS[host].place || TEAMS[host].name : ''} ${big ? 'Stadium' : 'Park'}`}` }; };
const stage4 = c => c.phase === 'semi' ? 'Semifinal' : c.phase === 'final' ? 'Final' : `Week ${c.week + 1} of 7`, nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const chance = (A, B) => 1 / (1 + 10 ** ((B - A) / 11));
function simulate(c, a, b) { const p = chance(teamOvr(c, a), teamOvr(c, b)), aWins = Math.random() < p, close = 1 - Math.abs(p - .5) * 1.1, lose = Math.min(c.points - 1, Math.floor(Math.random() * c.points * close + .5)); return aWins ? [c.points, lose] : [lose, c.points]; }
const line3 = () => ({ g: 0, a: 0, b: 0 }), sheetFor = n => Array.from({ length: n }, line3), worth = q => q.g + q.a + q.b * 1.2;
function pickBy(list, stat, not) { const w = list.map((q, i) => i === not ? 0 : Math.exp((stat(q.st) - 60) / 9)); let x = Math.random() * w.reduce((a, b) => a + b, 0); return Math.max(0, w.findIndex(v => (x -= v) < 0)); }
function share(c, t, goals) {                               // who did what for a club in a match nobody watched
  const list = squad(c, t), out = sheetFor(list.length), S = statAt;
  for (let i = 0; i < goals; i++) { const g = pickBy(list, q => (q[S.catching] + q[S.speed] + q[S.jumping] * .5) / 2.5); out[g].g++; out[pickBy(list, q => (q[S.throwing] * 2 + q[S.awareness]) / 3, g)].a++; }
  for (let i = Math.round(c.points * (.3 + .6 * Math.random())); i > 0; i--) out[pickBy(list, q => q[S.defense])].b++; return out;
}
function enter(c, g, sa, sb, lines, live = true) {          // write a result down
  g.sa = sa; g.sb = sb; const L = [lines?.[g.a] || share(c, g.a, sa), lines?.[g.b] || share(c, g.b, sb)], regular = c.phase === 'season' || !live;
  if (live && c.phase === 'final') { const t = winner(g), l = t === g.a ? L[0] : L[1], i = l.reduce((m, q, k) => worth(q) > worth(l[m]) ? k : m, 0); c.finalLine = { t, i, name: squad(c, t)[i].n, me: t === c.team && !i, v: worth(l[i]), ...l[i] }; }
  [g.a, g.b].forEach((t, s) => { squad(c, t).forEach((q, i) => { const l = L[s][i]; if (!l) return; if (live) c.nights.push({ t, i, n: q.n, me: !!q.me, v: worth(l) + (winner(g) === t ? 1 : 0), ...l }); if (!regular || q.me) return; q.z[0] += l.g; q.z[1] += l.a; q.z[2] += l.b; q.z[3]++; }); });
  if (!regular) return; const A = c.clubs[g.a], B = c.clubs[g.b]; A.df += sa - sb; B.df += sb - sa; if (sa > sb) { A.w++; B.l++; } else { B.w++; A.l++; }
}
function tell2(c, text) { c.feed.unshift({ s: c.season, w: c.phase === 'season' ? `Week ${c.week + 1}` : c.phase === 'semi' ? 'Semifinals' : c.phase === 'final' ? 'Final' : 'Off-season', t: text }); if (c.feed.length > 30) c.feed.length = 30; }
const others24 = (c, w) => { for (let d = 0; d < 3; d++) if (d !== myDiv(c)) for (const g of pairings(inDiv(c, d), inDiv(c, d)[0])[w]) enter(c, { ...g }, ...simulate(c, g.a, g.b), null, false); };      // the other two leagues play on as well
function moveOn(c) {                                        // your match is in: play the others, then the next week, the playoffs or the end
  for (const g of games(c)) if (g.sa === undefined) enter(c, g, ...simulate(c, g.a, g.b));
  weekNews(c); c.nights = [];
  if (c.phase === 'season') {
    others24(c, c.week); newWeek(c); if (++c.week < 7) return; const r = ranked(c), place = r.indexOf(c.team) + 1; c.week = 6; c.place = place; c.cup = { semis: [{ a: r[0], b: r[3] }, { a: r[1], b: r[2] }], final: null }; c.phase = 'semi';
    if (place > 4) { c.finish = `${nth(place)} place`; finishWithout(c); }
  } else if (c.phase === 'semi') { newWeek(c); c.cup.final = { a: winner(c.cup.semis[0]), b: winner(c.cup.semis[1]) }; c.phase = 'final'; if (!yours(c)) { c.finish = 'Out in the semifinals'; finishWithout(c); } }
  else if (c.phase === 'final') { newWeek(c); c.champion = winner(c.cup.final); const won = c.champion === c.team; c.finish = won ? 'Champions!' : 'Runners-up'; if (won) { c.trophies++; c.cups[myDiv(c)]++; } endSeason(c); }
}
function finishWithout(c) { while (c.phase !== 'final' || c.cup.final.sa === undefined) { for (const g of games(c)) if (g.sa === undefined) enter(c, g, ...simulate(c, g.a, g.b)); if (c.phase === 'semi') { c.cup.final = { a: winner(c.cup.semis[0]), b: winner(c.cup.semis[1]) }; c.phase = 'final'; } } c.nights = []; c.champion = winner(c.cup.final); endSeason(c); }

/* Between matches */
const ACTIVITIES = {
  legs: ['Sprint work', 'Speed, agility, jumping or stamina', -14, ['speed', 'agility', 'jumping', 'stamina']], arm: ['Throwing drills', 'Throwing or deep throws', -10, ['throwing', 'power']], hands: ['Catching drills', 'Catching or field sense', -10, ['catching', 'awareness']], marks: ['Defense drills', 'Defense or agility', -14, ['defense', 'agility']],
  rest: ['Rest', 'Get 32 energy back', 32], team: ['Team practice', 'Everyone understands each other better', -8], film: ['Watch film', 'Defense and field sense +4 in your next match', 0], street: ['Street game', 'Play it: 3v3 in the cage for cash, fans and skill points', -18] };
function doWeek(c, k, grade) {                                     // one thing before each match. Says how it went
  const [name, , cost, keys] = ACTIVITIES[k]; if (c.did || c.phase === 'done' || !ACTIVITIES[k]) return; c.did = k; c.energy = clip(c.energy + cost, 0, 100); let say = '';
  if (keys) { const room = keys.filter(q => c.st[statAt[q]] < capOf(c)), q = any(room.length ? room : keys), i = statAt[q], v = c.st[i], odds = (v < 65 ? 1 : v < 75 ? .85 : v < 85 ? .65 : v < 92 ? .4 : .2) * (c.energy < 25 ? .5 : 1) * (grade === undefined ? 1 : [.3, .8, 1.15, 1.7][grade]) + (c.helpers.coach ? .25 : 0) + .08 * hl(c, 'ground'), n = !room.length ? 0 : Math.random() < odds ? (Math.random() < (v < 65 ? .45 + (c.helpers.coach ? .3 : 0) : 0) + (grade === 3 ? .35 : 0) ? 2 : 1) : 0;
    c.st[i] = Math.min(TOP, v + n); say = n ? `${name}: ${STATS[i][1]} +${n}, now ${c.st[i]}.` : `${name}: hard work, but no gain this time.`; }
  else if (k === 'rest') say = 'You slept, stretched and feel fresh.'; else if (k === 'team') { const n = whole(6, 11); c.chem = clip(c.chem + n, 0, 100); say = `Team practice: chemistry +${n}, now ${c.chem}.`; } else if (k === 'film') { c.film = true; say = `You know what the ${TEAMS[foeOf(c)].nick} are going to do.`; }
  else { const D = DIVISIONS[myDiv(c)], cash = Math.round(D.pay * between(.5, 1.3) / 5) * 5, f = Math.round(D.fans * between(2, 6)); c.cash += cash; c.fans += f; say = `Street game: $${cash} and ${short(f)} new fans.`; }
  c.didSay = say; return say;
}
function newWeek(c) { if (c.fr) { weekF(c); return; } c.did = c.didSay = ''; c.film = false; c.energy = clip(c.energy + 18 + (c.helpers.physio ? 12 : 0) + 4 * hl(c, 'gym'), 0, 100); c.chem = clip(c.chem + (hl(c, 'lounge') || -1), 20, 100); if (c.hurt && --c.hurt.w <= 0) { c.hurt = null; tell2(c, 'You are fully fit again.'); } if (c.loan && --c.loan.w <= 0) { const ok = Math.random() < .7, n = Math.round(c.loan.n * 1.8 / 10) * 10; if (ok) c.cash += n; tell2(c, ok ? `Your friend's record store is a hit. You get ${money(n)} back.` : 'The record store closed. That loan is not coming back.'); c.loan = null; } setGoals(c); rollChoice(c); }
const short = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n)), money = n => '$' + Math.round(n).toLocaleString('en-US');

/* What the coach wants from you in the next match */
const TARGETS = {
  goals: [n => `Score ${n} ${n > 1 ? 'goals' : 'goal'}`, (s, n) => s.goals >= n], assists: [n => `Throw ${n} ${n > 1 ? 'assists' : 'assist'}`, (s, n) => s.assists >= n], blocks: [n => `Make ${n} ${n > 1 ? 'blocks or steals' : 'block or steal'}`, (s, n) => s.myBlocks + s.myTakes >= n],
  safe: [n => `Lose the disc ${n === 1 ? 'only once' : `${n} times`} at most`, (s, n) => s.myLost <= n && s.myThrown >= 4], limit: [n => `Keep them to ${n} ${n === 1 ? 'goal' : 'goals'}`, (s, n, us, foe) => foe <= n], gap: [n => `Win by ${n} or more`, (s, n, us, foe) => us - foe >= n], passes: [n => `Complete ${n} passes yourself`, (s, n) => s.myDone >= n] };
function setGoals(c) {
  const P = c.points, big = P > 3 ? 1 : 0, first = { handler: ['assists', 1 + big, 'passes', 5 + 3 * big], cutter: ['goals', 1 + big, 'assists', 1], deep: ['goals', 1 + big, 'gap', 2], stopper: ['blocks', 1 + big, 'limit', P - 2], allround: [any(['goals', 'assists', 'blocks']), 1 + (big && P > 5 ? 1 : 0), 'passes', 4 + 2 * big] }[c.kind];
  const extra = [['safe', 1 + big], ['limit', P - 2], ['gap', 2], ['blocks', 1], ['goals', 1], ['assists', 1], ['passes', 6]].filter(q => q[0] !== first[0] && q[0] !== first[2]);
  c.goals = [{ k: first[0], n: first[1], sp: 2 }, Math.random() < .6 ? { k: first[2], n: first[3], sp: 2 } : null, null].map(q => { if (q) return q; const [k, n] = extra.splice(Math.floor(Math.random() * extra.length), 1)[0]; return { k, n, sp: k === 'gap' || k === 'limit' ? 2 : 1 }; });
}
const goalText = q => TARGETS[q.k][0](q.n);

/* News */
const BEAT = [(a, b, s) => `The ${a} beat the ${b} ${s}.`, (a, b, s) => `${s}: the ${a} were too good for the ${b}.`, (a, b, s) => `The ${a} got past the ${b}, ${s}.`], SHOCK = [(a, b, s) => `Upset of the week: the ${a} beat the ${b} ${s}.`, (a, b, s) => `Nobody saw it coming. The ${a} took down the ${b}, ${s}.`];
function weekNews(c) {
  const list = games(c).filter(g => g.sa !== undefined), mineG = yoursIn(c, list), shock = list.filter(g => g !== mineG).find(g => teamOvr(c, loser(g)) - teamOvr(c, winner(g)) >= 4), g = shock || any(list.filter(q => q !== mineG)); if (g) tell2(c, any(shock ? SHOCK : BEAT)(TEAMS[winner(g)].nick, TEAMS[loser(g)].nick, `${Math.max(g.sa, g.sb)}–${Math.min(g.sa, g.sb)}`));
  const best = c.nights.reduce((a, q) => !a || q.v > a.v ? q : a, null); if (best && best.v > 1 && c.phase === 'season') { if (best.me) { c.stars++; c.sp += 2; c.fans += Math.round(DIVISIONS[myDiv(c)].fans * 5); } tell2(c, `Player of the week: ${best.me ? 'you' : `${best.n} of the ${TEAMS[best.t].nick}`}, with ${tell(best)}.${best.me ? ' That is worth 2 skill points.' : ''}`); }
  const r = findRival(c); if (r) { const q = c.nights.find(x => x.t === r.t && x.n === r.q.n); if (q && q.v >= 2.5) tell2(c, `Your rival ${r.q.n} had ${tell(q)} for the ${TEAMS[r.t].nick}.`); }
}
const findPerson = (c, id) => { for (const t of c.clubs.keys()) { const i = c.clubs[t].list.findIndex(q => q.id === id); if (i >= 0) return { t, i, q: c.clubs[t].list[i] }; } return null; }, findRival = c => findPerson(c, c.rival);
const count = (n, one) => `${+n} ${one}${+n === 1 ? '' : 's'}`, tell = q => { const l = [[q.g, 'goal'], [q.a, 'assist'], [q.b, 'block']].filter(k => k[0]).map(k => count(k[0], k[1])); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || 'a quiet game'; };

/* Awards, from the regular season in your league. Finals MVP comes from the final */
const AWARDS = { mvp: ['League MVP', '', 6], goals: ['Top scorer', 'goals', 3], assists: ['Most assists', 'assists', 3], blocks: ['Best defender', 'blocks and steals', 3], rookie: ['Rookie of the year', '', 3], finals: ['Finals MVP', '', 4], star: ['All-star team', '', 2] };
function race(c, by, wins, only = () => true) { const all = []; for (const t of inDiv(c, myDiv(c))) squad(c, t).forEach((q, i) => { if (only(q)) all.push({ t, i, me: !!q.me, name: q.n, o: ovr(q.st, q.k), g: q.z[0], a: q.z[1], b: q.z[2], v: 0 }); }); for (const q of all) q.v = by(q) + (wins ? c.clubs[q.t].w * .8 * c.points / 5 : 0); return all.sort((x, y) => y.v - x.v || worth(y) - worth(x) || (y.me ? 1 : 0) - (x.me ? 1 : 0)); }
const RACES = { mvp: c => race(c, worth, true), goals: c => race(c, q => q.g), assists: c => race(c, q => q.a), blocks: c => race(c, q => q.b), rookie: c => race(c, worth, true, q => q.me ? c.season === 1 : q.a <= 19) };
function giveAwards(c) {
  const give = (k, q) => ({ k, t: q.t, me: !!q.me, name: q.name, n: Math.round(q.v * 10) / 10, line: tell(q) }); c.awards = [];
  for (const k in RACES) { const q = RACES[k](c)[0]; if (q && q.v > 0) c.awards.push(give(k, q)); } if (c.finalLine) c.awards.push(give('finals', c.finalLine)); for (const q of RACES.mvp(c).slice(0, c.size)) c.awards.push(give('star', q));
  c.prize = mine(c).reduce((n, a) => n + AWARDS[a.k][2], 0); c.sp += c.prize; c.seen = false;
}
const mine = c => c.awards.filter(a => a.me), myAwards = c => mine(c).map(a => a.k);

/* The end of a season: prizes, who goes up and down, and which clubs want you */
const movers = c => { const d = myDiv(c); c.up = []; c.down = []; for (let e = 0; e < 3; e++) { const r = ranked(c, e), top = e === d ? [c.cup.final.a, c.cup.final.b] : r.slice(0, 4).sort((a, b) => teamOvr(c, b) + between(-6, 6) - teamOvr(c, a)).slice(0, 2); if (e < 2) c.up.push(...top); if (e > 0) c.down.push(...r.slice(6).filter(t => !top.includes(t))); } };
function endSeason(c) {
  if (c.fr) { endF(c); return; }
  const d = myDiv(c); c.phase = 'done'; c.place = ranked(c).indexOf(c.team) + 1; c.bonus = c.finish === 'Champions!' ? 10 : c.finish === 'Runners-up' ? 7 : c.finish.startsWith('Out') ? 5 : 3; c.sp += c.bonus; const cash = DIVISIONS[d].pay * c.bonus; c.cash += cash; c.bonusCash = cash; giveAwards(c);
  movers(c);
  c.offers = []; const o = myOvr(c), form = c.marks.length ? c.marks.reduce((a, b) => a + b, 0) / c.marks.length : 6, want = o + (form - 6.5) * 2 + (c.helpers.agent ? 2 : 0);
  const pool = c.clubs.map((q, t) => ({ t, d: divAfter(c, t), l: mean(q.list.slice(0, c.size)) })).filter(q => q.t !== c.team && q.d <= divAfter(c, c.team) + 1 && q.d >= divAfter(c, c.team) - 1 && want >= q.l - 5).sort((x, y) => y.d - x.d || y.l - x.l);
  for (const q of pool.slice(0, 8).sort(() => Math.random() - .5).slice(0, c.helpers.agent ? 4 : 3)) c.offers.push({ t: q.t, pay: payFor(c, q.d, o), sign: Math.round(DIVISIONS[q.d].pay * between(1, 4) / 10) * 10 });
  { const t = c.promise; delete c.promise; if (Number.isInteger(t) && TEAMS[t] && t !== c.team) { const e = divAfter(c, t); c.offers = [{ t, pay: Math.round(payFor(c, e, o) * 1.4 / 5) * 5, sign: Math.round(DIVISIONS[e].pay * 5 / 10) * 10 }, ...c.offers.filter(q => q.t !== t)]; } }      // they shook on it
  c.log.push({ season: c.season, team: c.team, d, finish: c.finish, o, ...c.tally, awards: myAwards(c) }); if (c.log.length > 40) c.log.shift(); tell2(c, c.champion === c.team ? `Champions! The ${TEAMS[c.team].nick} win the ${DIVISIONS[d].name}.` : `The ${TEAMS[c.champion].nick} win the ${DIVISIONS[d].name}.`);
}
const divAfter = (c, t) => clip(c.clubs[t].d + (c.up.includes(t) ? 1 : 0) - (c.down.includes(t) ? 1 : 0), 0, 2), payFor = (c, d, o) => Math.round(DIVISIONS[d].pay * (1 + (o - 50) / 60) * (c.helpers.agent ? 1.2 : 1) / 5) * 5;
function age(c, q) {                                        // a year older: the young get better, the old slow down
  q.a++; const o = ovr(q.st, q.k), to = clip(o + (q.a < 22 ? whole(1, 5) : q.a < 26 ? whole(0, 3) : q.a < 30 ? whole(-1, 1) : q.a < 33 ? whole(-3, 0) : whole(-5, -1)), 40, Math.max(o, q.p)); if (to !== o) shiftTo(q.st.map((v, i) => v + between(-1.5, 1.5) - (q.a > 30 && i < 4 ? 1 : 0)), q.k, to).forEach((v, i) => { q.st[i] = v; });
}
function offSeason(c) {                                     // everything that happens while nobody is watching
  for (const [t, q] of c.clubs.entries()) q.d2 = divAfter(c, t); const mineWas = myDiv(c), news = [];
  for (const [t, q] of c.clubs.entries()) { q.d = q.d2; delete q.d2; }
  if (c.team !== undefined && myDiv(c) > mineWas) news.push(`You are in the ${DIVISIONS[myDiv(c)].name} now. Everyone is better here.`); else if (myDiv(c) < mineWas) news.push(`Down to the ${DIVISIONS[myDiv(c)].name}. Time to win it back.`);
  const top = c.clubs.flatMap(q => q.list).sort(byOvr)[0];
  for (const [t, q] of c.clubs.entries()) { const D = DIVISIONS[q.d];
    for (const [i, p] of q.list.entries()) { age(c, p); if ((p.a >= 35 || (p.a >= 32 && Math.random() < .25)) && p.id !== c.rival) { if (p === top || (t === c.team && i < c.size - 1)) news.push(`${p.n} of the ${TEAMS[t].nick} has retired at ${p.a}.`); const young = whole(18, 21), level = Math.round(clip(mean(q.list) + whole(-7, 1), 45, 90)); q.list[i] = newPerson(p.k, level, young); ownName(q.list[i], q.list); q.list[i].p = Math.round(clip(level + whole(8, 24), 60, 98)); } }
    q.list.sort(byOvr); let l = mean(q.list.slice(0, c.size)); const low = D.lo + 1, high = D.hi + 3;      // a club that is too weak for its league goes shopping, one that is too strong loses a star
    for (let i = q.list.length - 1; l < low && i >= 0 && i > q.list.length - 5; i--) { if (q.list[i].id === c.rival) continue; const p = newPerson(q.list[i].k, Math.round(clip(low + whole(0, 6), 45, 95)), whole(21, 29)); ownName(p, q.list); if (t === c.team) news.push(`The ${TEAMS[t].nick} have signed ${p.n}, rated ${ovr(p.st, p.k)}.`); q.list[i] = p; q.list.sort(byOvr); l = mean(q.list.slice(0, c.size)); }
    if (l > high && q.list[0].id !== c.rival && t !== c.team) shiftTo(q.list[0].st, q.list[0].k, Math.round(l - 3)); for (const p of q.list) p.z = [0, 0, 0, 0]; q.list.sort(byOvr); numberUp(q.list, t === c.team ? [c.number] : []); q.w = q.l = q.df = 0; }
  for (let i = 0; i < 4; i++) { const a = whole(0, 23), b = whole(0, 23), x = c.clubs[a], y = c.clubs[b]; if (a === b || a === c.team || b === c.team || Math.abs(x.d - y.d) > 1) continue; const j = whole(0, 3), k = whole(0, 3), p = x.list[j], r = y.list[k]; if (p.id === c.rival || r.id === c.rival || Math.abs(ovr(p.st, p.k) - ovr(r.st, r.k)) > 7) continue; x.list[j] = r; y.list[k] = p; p.no = r.no = 0; numberUp(x.list); numberUp(y.list); x.list.sort(byOvr); y.list.sort(byOvr); news.push(`Trade: ${p.n} joins the ${TEAMS[b].nick}, ${r.n} goes to the ${TEAMS[a].nick}.`); }
  const r = findRival(c); if (r) {                          // your rival keeps up with you, and follows you from league to league
    const goal = clip(Math.max(ovr(r.q.st, r.q.k), myOvr(c) + whole(-1, 3) + Math.ceil(Math.max(0, heatOf(c)) / 2)), 45, 97); r.q.p = 98; r.q.a = Math.min(r.q.a, 30); shiftTo(r.q.st, r.q.k, goal); if (c.clubs[r.t].d !== myDiv(c) || r.t === c.team) { const to = any(inDiv(c, myDiv(c)).filter(t => t !== c.team)), L = c.clubs[to].list, old = L[L.length - 1]; L[L.length - 1] = r.q; c.clubs[r.t].list[r.i] = old; r.q.no = old.no = 0; numberUp(L); numberUp(c.clubs[r.t].list, r.t === c.team ? [c.number] : []); L.sort(byOvr); c.clubs[r.t].list.sort(byOvr); news.push(`Your rival ${r.q.n} has joined the ${TEAMS[to].nick}.`); } else c.clubs[r.t].list.sort(byOvr); }
  return news;
}
function newSeason(c) {
  c.weeks = pairings(inDiv(c, myDiv(c)), c.team); const hard = t => teamOvr(c, t) + between(-3, 3); { const order = c.weeks.slice().sort((x, y) => hard(yoursIn(c, x).a === c.team ? yoursIn(c, x).b : yoursIn(c, x).a) - hard(yoursIn(c, y).a === c.team ? yoursIn(c, y).b : yoursIn(c, y).a)); c.weeks = order; }      // roughly easier clubs first
  c.week = 0; c.phase = 'season'; c.cup = null; c.finish = ''; c.awards = null; c.finalLine = null; c.tally = { played: 0, won: 0, goals: 0, assists: 0, blocks: 0 }; c.marks = []; c.up = []; c.down = []; c.offers = []; c.helpers = {}; c.nights = []; c.did = c.didSay = ''; c.event = null; c.film = false; c.energy = 100; c.hurt = null; c.stars = c.stars || 0; c.pay = Math.max(c.pay && c.payIn === c.team ? c.pay : 0, payFor(c, myDiv(c), myOvr(c))); c.payIn = c.team; setGoals(c);
}
function nextSeason(c, offer) {                             // stay, or take an offer
  const o = offer === undefined ? null : c.offers[offer], from = c.team; const news = []; if (o) { c.cash += o.sign; const was = c.clubs[from], go = c.clubs[o.t]; c.team = o.t; c.picks = null; c.pay = o.pay; c.payIn = o.t; if (go.list.some(q => q.no === c.number)) go.list.find(q => q.no === c.number).no = 0; c.chem = 35; news.push(`You have signed for the ${TEAMS[o.t].name}: ${money(o.pay)} a match and ${money(o.sign)} up front.`); was.list.sort(byOvr); }
  news.push(...offSeason(c)); { const say = graduate(c); if (say) news.unshift(say); } c.season++; c.age++; { const say = older(c); if (say) news.unshift(say); } newSeason(c); if (o) c.pay = o.pay; if (CHOICES2.join.when(c)) rollChoice(c); for (const t of news.slice(0, 9).reverse()) tell2(c, t);
}
function newCareer(d) {
  const c = { v: 2, id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name: d.name.trim().slice(0, 18) || 'Rookie', number: d.number, look: fullLook(d.look), kind: d.kind, team: d.team, size: d.size, points: d.points, st: makeStats(d.kind, 50, 0), age: 18, sp: 5, season: 1, trophies: 0, cups: [0, 0, 0], log: [], last: '', best: null, clubs: d.clubs || newWorld(), feed: [], perks: [], gear: {}, helpers: {}, cash: 100, fans: 12, chem: 40, energy: 100, stars: 0, tally: { played: 0, won: 0, goals: 0, assists: 0, blocks: 0 } };
  if (d.own) c.own = { ...d.own }; const own = c.clubs[c.team].list; for (const q of own) if (q.no === c.number) q.no = 0; numberUp(own, [c.number]); chooseRival(c); newSeason(c); const r = findRival(c); tell2(c, `${r.q.n} of the ${TEAMS[r.t].nick} says you will not last a season. You have a rival.`); tell2(c, `Welcome to the ${TEAMS[c.team].name}. The two teams in the final move up a league.`); return c;
}
function chooseRival(c) { const t = any(inDiv(c, myDiv(c)).filter(t => t !== c.team)), L = c.clubs[t].list, q = L[2]; q.a = clip(c.age + 1, 18, 26); q.p = 98; shiftTo(q.st, q.k, clip(myOvr(c) + 4, 45, 97)); c.rival = q.id; L.sort(byOvr); }
function modern(c) {                                        // a career from before there were three leagues: same player, same skills, a fresh season in the new Park League
  if (c.v === 2) return false; const old = c.stats, g = k => clip(Math.round(old[k]), 25, TOP), log = Array.isArray(c.log) ? c.log.map(l => ({ d: 0, team: c.team, ...l })) : []; c.kind = KINDS[c.kind] ? c.kind : 'cutter';
  c.st = [g('speed'), g('agility'), Math.round((g('speed') + g('agility')) / 2) - 2, g('stamina'), g('throwing'), g('throwing') - 3, g('catching'), g('defense'), Math.round((g('catching') + g('defense')) / 2) - 2].map(v => clip(v, 25, TOP)); c.look = { skin: c.skin, hair: c.hair, cut: c.cut };
  Object.assign(c, { v: 2, age: 17 + (c.season || 1), cups: [c.trophies || 0, 0, 0], log, clubs: newWorld(), feed: [], perks: [], gear: {}, helpers: {}, cash: 150, fans: 40, chem: 45, energy: 100, stars: 0, tally: { played: 0, won: 0, goals: 0, assists: 0, blocks: 0 } }); if (c.phase === 'done') c.season++;
  for (const k of ['stats', 'mates', 'people', 'power', 'table', 'skin', 'hair', 'cut', 'news']) delete c[k]; const own = c.clubs[c.team].list; for (const q of own) if (q.no === c.number) q.no = 0; numberUp(own, [c.number]); chooseRival(c); newSeason(c); tell2(c, 'New season, new league: three divisions, 24 clubs, and everyone has an overall rating.'); return true;
}

/* The final whistle of your match */
function markFor(s, won, us, foe, points) { const v = 5.6 + (s.goals * 1.05 + s.assists * 1.05 + (s.myBlocks + s.myTakes) * 1.1) * 5 / (points + 1) * .75 - s.myLost * .35 + (won ? .7 : -.4) + clip(us - foe, -4, 4) * .08; return Math.round(clip(v, 2, 10) * 10) / 10; }
function rewards(c, won, s, us, foe, sim) {                 // skill points for a match, and what they were for
  const own = s.myBlocks + s.myTakes, cup = c.phase !== 'season', cap = v => Math.min(3, v), hit = c.goals.filter(q => TARGETS[q.k][1](s, q.n, us, foe));
  const list = [['Played the match', 1], won && [cup ? 'Won in the playoffs' : 'Won', cup ? 4 : 2], s.goals && [count(s.goals, 'goal'), cap(s.goals)], s.assists && [count(s.assists, 'assist'), cap(s.assists)], own && [own === 1 ? '1 block or steal' : `${own} blocks and steals`, cap(own)], ...hit.map(q => [`Coach: ${goalText(q).toLowerCase()}`, q.sp])].filter(Boolean);
  const total = list.reduce((n, r) => n + r[1], 0), k = (sim ? .5 : 1) * CAREER_LEVELS[careerLevel()][2]; return { list, hit, total: Math.max(1, Math.round(total * k)), k };
}
function grow(c, lines) {                                   // teammates get better by playing, most of all at what they just did well
  const news = [], on = mates(c); for (let i = 1; i < lines.length; i++) { const q = lines[i], m = on[i - 1]; if (!m || ovr(m.st, m.k) >= m.p || Math.random() > Math.min(.8, .2 + .13 * (q.g + q.a + q.b))) continue;
    const k = q.b > q.g && q.b > q.a ? any(['defense', 'agility']) : q.a > q.g ? any(['throwing', 'awareness']) : q.g ? any(['catching', 'speed', 'jumping']) : any(KEYS9), j = statAt[k]; if (m.st[j] >= 97) continue; m.st[j]++; news.push([m.n, STATS[j][1], m.st[j]]); } return news;
}
function logMatch(c, us, foe, s, sheet, sim) {
  s = { myLost: 0, myThrown: 0, myDone: 0, ...s }; const g = yours(c), isA = g.a === c.team, t = foeOf(c), won = us > foe, D = DIVISIONS[myDiv(c)], r = rewards(c, won, s, us, foe, sim), mark = markFor(s, won, us, foe, c.points), own = s.myBlocks + s.myTakes; c.sp += r.total;
  const cash = Math.round((c.pay + (s.goals + s.assists + own) * D.pay * .12 + (won ? D.pay * .4 : 0)) * (sim ? .7 : 1) / 5) * 5 + shopPay(c, D), fans = Math.max(0, Math.round((mark - 5) * D.fans * (1 + .15 * hl(c, 'stands')) * (won ? 1.6 : 1) * (.6 + c.fans / (c.fans + 4000)))), was = c.fans; c.cash += cash; c.fans += fans;
  c.tally.played++; if (won) c.tally.won++; c.tally.goals += s.goals; c.tally.assists += s.assists; c.tally.blocks += own; c.marks.push(mark); c.last = `${won ? 'Beat' : 'Lost to'} the ${TEAMS[t].nick} ${us}–${foe}`;
  const paid = sponsorPay(c), lines = sheet ? { [c.team]: sheet.home, [t]: sheet.away } : { [c.team]: share(c, c.team, us) }; if (!sheet) Object.assign(lines[c.team][0], { g: s.goals, a: s.assists, b: own });
  const night = { g: s.goals, a: s.assists, b: own }; if (worth(night) > 0 && (!c.best || worth(night) > worth(c.best))) c.best = { ...night, foe: t, season: c.season, us, them: foe };
  const met = findRival(c), rivalry = met && met.t === t; if (rivalry) { c.duel = c.duel || [0, 0]; c.duel[won ? 0 : 1]++; c.duelLast = won ? 1 : -1; if (won) c.sp += 2; if (c.vow) { if (won) { const n = fanDay(c, 9); c.fans += n; tell2(c, `You told ${met.q.n} what would happen, and then it did. +${short(n)} fans.`); } else { gel(c, -4); tell2(c, `You talked before the match and lost it. ${met.q.n} found that very funny.`); } } } c.vow = 0; c.run = won ? Math.max(1, (+c.run || 0) + 1) : Math.min(-1, (+c.run || 0) - 1);
  asked9 = sheet && !sim ? questionFor(c, { won, us, foe, t, mark, g: s.goals, a: s.assists, b: own, rival: rivalry ? met.q.n : '', phase: c.phase }) : null;
  const cost = Math.round(34 - c.st[statAt.stamina] * .14); c.energy = clip(c.energy - cost, 0, 100); let hurt = ''; if (!c.hurt && c.energy < 30 && Math.random() < (32 - c.energy) / 90) { c.hurt = { w: whole(2, 3), n: any(['a tight hamstring', 'a sore ankle', 'a bruised hip']) }; hurt = `You picked up ${c.hurt.n}`; }
  settleBet(c, won);
  c.chem = clip(c.chem + (won ? 2 : 0) + (s.assists ? 1 : 0), 0, 100);
  for (const [n, cash2, who] of [[500, 250, 'a local bike shop'], [5000, 1200, 'a sports drink'], [50000, 5000, 'a shoe brand'], [500000, 20000, 'a movie studio']]) if (was < n && c.fans >= n) { c.cash += cash2; tell2(c, `${short(n)} fans! ${who[0].toUpperCase() + who.slice(1)} pays you ${money(cash2)} to be the face of their ads.`); }
  tell2(c, `${won ? 'You beat' : 'You lost to'} the ${TEAMS[t].nick} ${us}–${foe}. Your match rating: ${mark.toFixed(1)}.${rivalry ? won ? ` One up on ${met.q.n}.` : ` ${met.q.n} will not let you forget it.` : ''}${sheet && Math.min(us, foe) === c.points - 1 ? won ? ' Won on universe point.' : ' Lost on universe point.' : ''}`); if (sheet && won && foe === c.points - 1) { c.extra = c.extra || {}; c.extra.uni = (+c.extra.uni || 0) + 1; } if (hurt) tell2(c, hurt + '. Rest if you can.');
  enter(c, g, ...(isA ? [us, foe] : [foe, us]), lines); const news = grow(c, lines[c.team]); moveOn(c); return { ...r, paid, mark, cash, fans, news, hurt, rivalry: rivalry && won ? met.q.n : '' };
}
function simMine(c) {                                       // skip a match: the ratings decide, and you earn less
  const [a, b] = simulate(c, c.team, foeOf(c)), l = share(c, c.team, a)[0], s = { goals: l.g, assists: l.a, myBlocks: l.b, myTakes: 0, myLost: whole(0, 3), myThrown: 9, myDone: whole(4, 9) }; return { us: a, foe: b, s, r: logMatch(c, a, b, s, null, true) };
}
const CAREER_LEVELS = [['Rookie', .36, .8], ['Pro', .84, 1], ['All-Star', 1.02, 1.25], ['Legend', 1.18, 1.5]], careerLevel = () => CAREER_LEVELS[prefs.career] ? prefs.career : 1;      // how well the other clubs play, and what beating them is worth
const matchSkill = c => clip(CAREER_LEVELS[careerLevel()][1] + [-.08, 0, .12][myDiv(c)] + clip(teamOvr(c, foeOf(c)) - teamOvr(c, c.team), -14, 16) * .014, .06, 1.24) * 100;

