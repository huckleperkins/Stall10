/* ---------- 3l. After the match, and the news ---------- */
const markBadge = m => `<b class="mark ${m >= 8 ? 'hi' : m >= 6.3 ? 'mid' : 'lo'}">${m.toFixed(1)}</b>`;
const myCard = (picture, name, did, mark) => `<div class="mine3">${picture}<div><small>Your match</small><b>${esc(name)}</b><span>${did || 'Nothing on the sheet this time'}</span></div>${markBadge(mark)}</div>`;
const gains = list => `<ul class="gains">${list.map(([i, v, k]) => `<li>${ico(i)}<b>${v}</b><small>${k}</small></li>`).join('')}</ul>`;
const didOf = (g, a, b) => [[g, 'goal'], [a, 'assist'], [b, 'block']].filter(q => q[0]).map(q => count(q[0], q[1])).join(', ');
function tugs() {                                           // both teams' numbers, pulling against each other
  const S = match?.sheet; if (!S) return ''; const sum = (l, k) => l.reduce((n, q) => n + (q[k] || 0), 0), [A, B] = [S.home, S.away], rate2 = l => { const p = sum(l, 'p'), n = p + sum(l, 'l'); return n ? Math.round(p / n * 100) : 0; };
  return `<div class="tugs" style="--a:${match.us.color};--b:${match.foe.color}">${[['Passes', sum(A, 'p'), sum(B, 'p')], ['Kept the disc', rate2(A), rate2(B), '%'], ['Blocks and steals', sum(A, 'b'), sum(B, 'b')], ['Turnovers', sum(A, 'l'), sum(B, 'l')]].map(([k, a, b, u = '']) => `<div><p><b>${a}${u}</b><span>${k}</span><b>${b}${u}</b></p><i style="--k:${a + b ? Math.round(a / (a + b) * 100) : 50}%"></i></div>`).join('')}</div>`;
}
/* The news. Every line in the feed is one sentence of text, so what it is about is read back out of the words: that way old careers get the new page too */
const STORIES = [
  [/^You (beat|lost to) the .*match rating/, 'Your match', 'week', 6], [/^World Cup|^World champions/, 'World Cup', 'cups', 7], [/^Champions!|champion! /, 'Champions', 'awards', 9], [/^Player of the week/, 'Player of the week', 'star', 4], [/^Play of the match/, 'Play of the match', 'film', 3],
  [/^Milestone/, 'Milestone', 'star', 3], [/^All-Star/, 'All-Star night', 'star', 5], [/^Upset of the week|^Nobody saw it/, 'Upset', 'perks', 4.5], [/rival/i, 'Your rival', 'clutch', 3.5], [/ joins the /, 'Transfer', 'offers', 4.2], [/ pays you|the bet|record store/, 'Money', 'deals', 2.5], [/fit again|You picked up/, 'Fitness', 'physio', 2.2],
  [/new building|bigger and better/, 'Clubhouse', 'house', 2.4], [/ retires at /, 'Farewell', 'history', 9], [/in the cage|^Out of the/, 'Street and beach', 'street', 3.2], [/on camera/, 'Interview', 'film', 2.6], [/^Welcome to|^New season/, 'New season', 'news', 2.8]
];
function storyOf(c, q) {
  const t = q.t, clubs = c.clubs.map((_, i) => i).filter(i => t.includes(TEAMS[i].nick)).sort((a, b) => t.indexOf(TEAMS[a].nick) - t.indexOf(TEAMS[b].nick)), score2 = /(\d+)–(\d+)/.exec(t), won9 = DIVISIONS.some(d => t.includes(`win the ${d.name}`));
  let who = null; for (let i = 0; i < c.clubs.length && !who; i++) { const p = c.clubs[i].list.find(p => p.n && t.includes(p.n)); if (p) who = { p, t: i }; }
  const K = STORIES.find(k => k[0].test(t)) || (won9 ? [0, 'Champions', 'awards', 8] : clubs.length > 1 && score2 ? [0, 'Results', 'league', 1] : [0, 'News', 'news', 2]), mine = K[1] === 'Your match', me = mine || /: you\b|: your\b|best player on the field/.test(t) || t.includes(c.name);
  const words = t.replace(/^(Player of the week|Play of the match|Milestone|World Cup): /, ''), say = (words[0].toUpperCase() + words.slice(1)).replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2'), foe = clubs.find(i => i !== c.team);
  return { q, kind: K[1], icon: K[2], rank: K[3], mine, me, who: me ? null : who, clubs, foe, score: score2 && score2[0], won: /^You beat|^Champions!|champion! |^World champions/.test(t), lost: /^You lost/.test(t), mark: mine ? +(/rating: (\d+(?:\.\d)?)/.exec(t) || [0, 0])[1] : 0, say };
}
function drawNews() {
  const c = career, list = c.feed.map(q => storyOf(c, q)); if (!list.length) { redo('news-main', '<p class="fine">No news yet. Play a match first.</p>'); return; }
  const first = list[0].q, fresh = list.filter(n => n.q.s === first.s && n.q.w === first.w), top = fresh.reduce((a, b) => b.rank > a.rank ? b : a), T = TEAMS[top.who ? top.who.t : top.me ? c.team : top.clubs[0] ?? c.team], face = n => n.me ? picOf(c, { me: true }, c.team, n === top ? 'big' : '') : n.who ? picOf(c, n.who.p, n.who.t, n === top ? 'big' : '') : '';
  const cutAt = top.say.search(/[.!] /), head = cutAt > 0 ? top.say.slice(0, cutAt + 1) : top.say, rest = cutAt > 0 ? top.say.slice(cutAt + 2) : '', when = n => `Season ${+n.q.s}, ${n.q.w.toLowerCase()}`; let last = '';
  const row = n => { const crests = n.clubs.slice(0, 2).map(i => chip(i)).join(''), two = n.kind === 'Results' || n.kind === 'Upset', pic2 = n.mine ? n.foe >= 0 ? chip(n.foe) : ico(n.icon) : two ? crests : face(n) || ico(n.icon), day = when(n), h = day !== last ? `<h2>${esc(last = day)}</h2>` : '';
    const line = n.mine ? n.say.replace(/ Your match rating: [\d.]+\./, '').replace(/ \d+\u2060?–\u2060?\d+\./, '.') : n.say;
    return `${h}<div class="item${n.me ? ' me' : ''}"><div class="tile2${two ? ' two' : n.mine ? ' one' : ''}">${pic2}</div><div><small${n.won ? ' class="won"' : n.lost ? ' class="lost"' : ''}>${n.mine ? `Your match: ${n.won ? 'won' : 'lost'}` : n.kind}</small><p>${esc(line)}</p></div>${n.mine ? `<b class="sc">${n.score || ''}</b>${markBadge(n.mark)}` : ''}</div>`; };
  redo('news-main', `<div class="top3" style="--c:${T.color};--co:${wordsOn(T.color)}">${face(top) || `<div class="crest3">${iconOf(T, 'big')}</div>`}<div><small>${ico(top.icon)}${top.kind}</small><b>${esc(head)}</b>${rest ? `<p>${esc(rest)}</p>` : ''}</div></div><div class="stories">${list.filter(n => n !== top).map(row).join('')}</div>`);
}
