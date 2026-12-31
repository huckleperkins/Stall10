/* ---------- 3h. The long view: the World Cup, your legacy, the Hall of Fame and retirement ---------- */
/* Every second summer the best play for their country. Name, shirt, second shirt, colors for the small badge */
const NATIONS = [['USA', '#2747c7', '#d8262e'], ['Canada', '#e02b33', '#7d1a20'], ['Japan', '#d93a63', '#2747c7'], ['Britain', '#1f3f8f', '#d8262e'],
  ['Australia', '#d99a00', '#0b7a3e'], ['Colombia', '#e0ab00', '#1f4fbf'], ['Germany', '#3a3f4a', '#d8262e'], ['France', '#2f6fe0', '#d8262e'],
  ['Italy', '#1d9a55', '#2f6fe0'], ['Philippines', '#1c7fd6', '#d8262e'], ['Kenya', '#a8232b', '#0b7a3e'], ['Mexico', '#0f8a4a', '#a8232b'],
  ['Brazil', '#e8b800', '#14a04c'], ['India', '#ff8a1e', '#2f6fe0'], ['New Zealand', '#2b2f3a', '#6b7280'], ['Belgium', '#c8202b', '#d99a00']];
const flag = n => flagSvg(NATIONS[n][0]), nationOf = q => Math.abs(Math.floor(q.s)) % NATIONS.length, natSize = c => Math.max(5, c.size), hasNation = c => Number.isInteger(c.nation) && !!NATIONS[c.nation];
const natList = (c, n) => { const all = c.clubs.flatMap(q => q.list), own = all.filter(q => nationOf(q) === n).sort(byOvr), more = all.filter(q => nationOf(q) === (n + 8) % 16).sort(byOvr); return [...own, ...more].slice(0, natSize(c)); };
const natOvr = (c, n, me) => { const l = natList(c, n).map(q => ovr(q.st, q.k)); if (me) l[l.length - 1] = myOvr(c); return Math.round(l.reduce((a, b) => a + b, 0) / l.length); }, natNeed = (c, n) => Math.max(60, ovr(natList(c, n).at(-1).st, natList(c, n).at(-1).k) - 2);
const worldYear = c => c.phase === 'done' && c.season % 2 === 0, called = c => hasNation(c) && myOvr(c) >= natNeed(c, c.nation);
function worldOf(c) {                                       // three knockout rounds, each against a better country
  if (!worldYear(c)) return null; const W = c.world; if (W && W.s === c.season && W.n === c.nation && Array.isArray(W.foes) && W.foes.length === 3 && W.foes.every(n => NATIONS[n])) return W; if (!called(c)) return null;
  const list = NATIONS.map((_, n) => n).filter(n => n !== c.nation).sort((a, b) => natOvr(c, a) - natOvr(c, b)); c.world = { s: c.season, n: c.nation, r: 0, over: '', foes: [list[whole(2, 6)], list[whole(8, 11)], list[whole(13, 14)]] }; saveCareer(c); return c.world;
}
const WORLD = { prize: [2, 4, 16], sp: [2, 3, 10], skies: ['sunset', 'night', 'night'] }, worldOpen = c => worldYear(c) && !(c.world?.s === c.season && c.world.over);
function worldGame(c) {
  const W = worldOf(c); if (!W || W.over) return; const n = c.nation, f = W.foes[W.r], [nick, color] = NATIONS[n], [foe, main, second] = NATIONS[f]; screen.hide();
  playSide(c, { kind: 'world', r: W.r }, { n: foe, color: farFrom(main, color) > 115 ? main : second, list: natList(c, f), bits: { ...nationKit(f), second: farFrom(main, color) > 115 ? second : main } }, { place: 'stadium', sky: WORLD.skies[W.r], fill: .95, name: `World Cup ${ROUNDS2[W.r].toLowerCase()}, World Stadium` }, -.01 + .05 * W.r, { size: natSize(c), points: c.points, us: [meOf(c), ...natList(c, n).slice(0, natSize(c) - 1)], name: nick, color, bits: nationKit(n) });
}
function worldOver(c, r, won, us, them) {                   // what one World Cup match is worth
  const W = c.world, D = DIVISIONS[myDiv(c)], foe = match.foe.nick, home = match.us.nick; if (!won) { W.over = 'out'; tell2(c, `World Cup: ${home} go out in the ${ROUNDS2[r].toLowerCase()}, ${us}–${them} against ${foe}.`); return { sp: 1, cash: Math.round(D.pay * 1.5), title: '' }; }
  W.r++; if (W.r < 3) { tell2(c, `World Cup: ${home} beat ${foe} ${us}–${them} in the ${ROUNDS2[r].toLowerCase()}.`); return { sp: WORLD.sp[r], cash: Math.round(D.pay * WORLD.prize[r]), title: '', next: NATIONS[W.foes[W.r]][0] }; }
  W.over = 'won'; c.extra = c.extra || {}; c.extra.world = (+c.extra.world || 0) + 1; tell2(c, `World champions! You and ${home} win the World Cup.`); return { sp: WORLD.sp[r], cash: Math.round(D.pay * WORLD.prize[r]), title: 'World champions!' };
}
function worldCard(c) {
  if (!worldYear(c)) return c.retired ? '' : `<p class="fine">The World Cup is every second summer. The next one is after season ${c.season + 1}.</p>`; const W = worldOf(c), mine = hasNation(c) ? c.nation : -1, fixed = mine >= 0 && (c.capped || W && (W.r || W.over)), won = +(c.extra?.world || 0);
  const pick = fixed ? '' : `<p class="fine">Pick the country you play for. Once you have played for it, it is yours for good.</p><div class="pick4">${NATIONS.map(([n], i) => `<button data-pick data-nation="${i}" class="${i === mine ? 'on' : ''}">${flag(i)}<b>${n}</b><small>Rated ${natOvr(c, i)}, needs ${natNeed(c, i)}</small></button>`).join('')}</div>`;
  return `<div class="card next cup world">${viewOf2({ place: 'stadium', sky: 'night' })}<div><small>World Stadium, ${natSize(c)}v${natSize(c)}, first to ${c.points}${won ? ` · Won ${won > 1 ? `${won} times` : 'once'}` : ''}</small><b>${mine >= 0 ? flag(mine) : ''}World Cup</b><span>${W ? `You are in the ${NATIONS[mine][0]} team. Three knockout games.` : mine < 0 ? 'The best in the world, one country against another.' : `Not this time. ${NATIONS[mine][0]} only take players rated ${natNeed(c, mine)} or better. You are ${myOvr(c)}.`}</span>${W ? `<ol class="road">${W.foes.map((n, i) => `<li class="${i < W.r ? 'won' : i === W.r && W.over === 'out' ? 'out' : i === W.r ? 'now' : ''}">${flag(n)}${NATIONS[n][0]} <em>${natOvr(c, n)}</em><small>${ROUNDS2[i]}, ${money(Math.round(DIVISIONS[myDiv(c)].pay * WORLD.prize[i]))}</small></li>`).join('')}</ol>` : ''}</div>${!W ? '' : W.over ? `<span class="done2">${W.over === 'won' ? 'World champions!' : 'Out'}</span>` : '<button data-pick data-world="1" class="go">Play</button>'}</div>${pick}`;
}

/* Legacy: one number for a whole career */
const RANKS = [[0, 'Newcomer'], [60, 'Regular'], [150, 'Fan favorite'], [300, 'Club legend'], [550, 'Star of the game'], [900, 'Icon'], [1400, 'Hall of Famer'], [2200, 'Greatest of all time']], rankOf = n => RANKS.filter(q => n >= q[0]).at(-1)[1];
const LEGENDS = [['Dez Okonma', 2350, 'Handler', '11 pro titles and a hammer nobody could read'], ['Ines Valdarno', 2000, 'Deep threat', 'Three World Cups. Never lost a jump in a final'], ['Big Theo Marsh', 1700, 'Defender', '612 blocks, most of them smiling'], ['Suki Bellweather', 1450, 'Cutter', 'Scored in 94 matches in a row'], ['Cal “Two Step” Brandtley', 1200, 'All-rounder', 'Won a final on one good leg'], ['Noor Halloway', 1000, 'Handler', 'Went a whole season without a turnover. Almost'], ['Otis Quillfeather', 800, 'Cutter', 'Took three clubs from the park to the Pro League'], ['Pia Lindqvarn', 620, 'Defender', 'The reason people learned to pump fake'], ['Rooster Dunleaf', 450, 'Deep threat', 'Loud shorts, louder catches'], ['Mags Tolliver', 280, 'Handler', 'Played 19 seasons for one club']];
function legacy(c) {
  if (c.v !== 2 || !Array.isArray(c.log)) return { sum: 0, parts: [] }; const s = k => total(c, k), worthOf = { mvp: 25, goals: 10, assists: 10, blocks: 10, rookie: 10, finals: 15, star: 5 }, x = c.extra || {};
  const parts = [['Titles', c.cups.reduce((n, v, i) => n + v * [15, 40, 100][i], 0)], ['World Cups', (+x.world || 0) * 150], ['Awards', c.log.reduce((n, l) => n + (Array.isArray(l.awards) ? l.awards : []).reduce((m, k) => m + (worthOf[k] || 0), 0), 0) + (+c.stars || 0) * 3], ['Summer cups and All-Star nights', ((+x.beach || 0) + (+x.street || 0) + (+x.stars || 0)) * 8], ['Goals, assists and blocks', Math.round((s('goals') + s('assists') + s('blocks')) * .55 * 5 / c.points)], ['Wins', s('won')], ['Best rating', Math.max(0, Math.max(myOvr(c), ...c.log.map(l => +l.o || 0)) - 60) * 4]];
  return { sum: parts.reduce((n, q) => n + q[1], 0), parts };
}
function drawFame() {
  const c = career, L = legacy(c), next = RANKS.find(q => q[0] > L.sum), old = Object.values(careers).filter(q => q.retired && q.id !== c.id && q.v === 2).map(q => ({ n: q.name, v: legacy(q).sum, k: KINDS[q.kind][0], say: `${count(q.trophies, 'title')} in ${count(q.log.length, 'season')}. One of yours`, own: true })), all = [...LEGENDS.map(([n, v, k, say]) => ({ n, v, k, say })), ...old, { n: c.name, v: L.sum, k: KINDS[c.kind][0], say: `${count(c.trophies, 'title')} in ${count(c.log.length, 'season')}`, me: true }].sort((a, b) => b.v - a.v);
  const could = c.phase === 'done' && c.season >= 3 && !c.retired;
  return `<div class="card you legacy"><div><small>${c.retired ? `Retired after season ${+c.retired}, aged ${+c.age}` : 'Your legacy so far'}</small><b>${rankOf(L.sum)}</b><span>${next ? `Next: ${next[1].toLowerCase()}, ${next[0] - L.sum} to go` : 'There is nobody above you'}</span></div><em>${L.sum}</em></div><div class="legacy2">${L.parts.map(([n, v]) => `<span>${n}<b>${v}</b></span>`).join('')}</div>
    <h2>Hall of Fame</h2><ol class="fame">${all.map((q, i) => `<li class="${q.me ? 'me' : q.own ? 'own' : ''}"><i>${i + 1}</i><div><b>${esc(q.n)}</b><small>${q.k}. ${esc(q.say)}</small></div><em>${q.v}</em></li>`).join('')}</ol>
    ${could ? `<div class="tabs sets"><button data-pick data-retire="1">${sure === 'retire' ? 'Sure? Press again to retire' : 'Retire and hang up your cleats'}</button></div><p class="fine">You can always come back.</p>` : c.retired ? '<div class="tabs sets"><button data-pick data-comeback="1">Come out of retirement</button></div>' : `<p class="fine">You can retire after a season, from season 3. Retired players stay in the Hall of Fame of your next careers.</p>`}`;
}
function retire(c) { c.retired = c.season; const L = legacy(c); tell2(c, `${c.name} retires at ${c.age}: ${count(c.log.length, 'season')}, ${count(c.trophies, 'title')}, ${count(total(c, 'goals'), 'goal')}. Final word: ${rankOf(L.sum).toLowerCase()}.`); saveCareer(c); }
function older(c) {                                         // legs do not last forever
  if (c.age < 33) return ''; let lost = 0; for (let i = 0; i < 4; i++) { const n = Math.min(c.st[i] - 45, whole(0, 1) + (c.age >= 37 ? 1 : 0)); if (n > 0) { c.st[i] -= n; lost += n; } } return lost ? `You are ${c.age} now. Your legs lost ${lost} ${lost === 1 ? 'point' : 'points'} over the summer.` : '';
}
/* The coach's goals, on screen between points and whenever one of them changes */
const aims = { key: '', until: 0, met: new Set() }, SOFAR = { goals: s => s.goals, assists: s => s.assists, blocks: s => s.myBlocks + s.myTakes, passes: s => s.myDone };
function drawAims(now, s, us, foe, mode) {
  const el = $('aims'), list = match && !match.side && !screen.open ? match.career.goals : null; if (!list) { if (!el.hidden) el.hidden = true; aims.key = ''; return; }
  const state = list.map(q => { const f = SOFAR[q.k], ok = TARGETS[q.k][1](s, q.n, us, foe); return f ? [ok ? 'ok' : '', `${Math.min(q.n, f(s))}/${q.n}`] : q.k === 'gap' ? [ok ? 'ok' : '', ''] : [(q.k === 'limit' ? foe : s.myLost) > q.n ? 'no' : '', '']; }), key = state.join('|');
  if (key !== aims.key) { if (aims.key) { aims.until = now + 4200; list.forEach((q, i) => { if (state[i][0] === 'ok' && SOFAR[q.k] && !aims.met.has(q.k)) { aims.met.add(q.k); toast(`Coach’s goal done: ${goalText(q).toLowerCase()}`, 'tick9'); } }); } else aims.met.clear(); aims.key = key;
    el.innerHTML = '<b>Coach wants</b>' + list.map((q, i) => `<span class="${state[i][0]}">${goalText(q)}${state[i][1] && q.n > 1 ? ` <em>${state[i][1]}</em>` : ''}</span>`).join(''); }
  const on = now < aims.until || mode === 'pull'; if (el.hidden === on) el.hidden = !on;
}
