/* ---------- 3p. The rival's story, and the press ----------
   Before a match against your rival you meet at midfield. After big matches somebody has a question. c.heat runs from -4 (respect) to 4 (bad blood), and both ends lead somewhere */
const heatOf = c => clip(Math.round(+c.heat || 0), -4, 4), warm = (c, n) => { c.heat = clip(heatOf(c) + n, -4, 4); }, sayFrom = (list, n) => list[Math.abs(Math.round(n)) % list.length];
const duelOf = c => { const [w, l] = c.duel || [0, 0]; return !w && !l ? 'First meeting' : w === l ? `${w} ${w === 1 ? 'win' : 'wins'} each` : w > l ? `You lead ${+w}–${+l}` : `They lead ${+l}–${+w}`; };
const mood9 = c => { const h = heatOf(c); return h >= 3 ? 'Bad blood' : h >= 1 ? 'It is getting heated' : h <= -3 ? 'Real respect' : h <= -1 ? 'Friendly rivals' : 'Nothing settled yet'; };
function rivalLine(c) {                                      // what they say when you walk up
  const [w, l] = c.duel || [0, 0], h = heatOf(c), n = c.season * 3 + w + l + c.week; if (!w && !l) return sayFrom(['So you are the new one. I expected somebody taller.', 'Everybody keeps telling me about you. I do not see it.', 'I hear you call me your rival. That is cute.'], n);
  if (h <= -3) return sayFrom(['Best match of the year, this one. Play hard.', 'I told my team you are the one to watch.', 'Whoever wins buys dinner. Deal?'], n); if (h <= -1) return sayFrom(['Good to see you. I still plan to win.', 'You have been working. It shows.', 'No hard feelings about last time.'], n);
  if (c.duelLast > 0) return h >= 2 ? sayFrom(['You got lucky last time. I have been counting the days.', 'Enjoy that last win? It was your last one.', 'I watched our last match forty times. You are finished.'], n) : sayFrom(['You got me last time. Not today.', 'Last time was my mistake. I do not make them twice.'], n);
  return h >= 2 ? sayFrom(['Still here? I thought you quit.', 'Your shirt looks clean. That ends today.', 'I saved you a spot in my highlights.'], n) : sayFrom(['Same field, same result.', 'Last time was easy. Make it harder today.', 'Let us see if you got any better.'], n);
}
const FACE9 = {                                              // name, what it does, their answer
  shake: ['Shake hands', 'Chemistry +3, and less bad blood', c => heatOf(c) >= 2 ? 'Fine. Good luck. You will need it.' : heatOf(c) <= -2 ? 'Always a pleasure. Now let us play.' : 'All right. Good luck out there.', c => { gel(c, 3); warm(c, -1); }],
  talk: ['Talk back', 'You both play better today. Win and your fans go wild', c => heatOf(c) >= 2 ? 'Say that again after the match.' : 'Big words. Let us see it.', c => { warm(c, 1); }],
  stare: ['Say nothing', 'Catching and field sense +6 for you today', () => 'Nothing to say? Good. Save your breath.', () => {}]
};
const ASK9 = {                                               // what they ask, and three ways to answer: the words, then chemistry, fans (in fan days), heat and energy
  champ: [() => 'You are the champions. What is going through your head?', ['This one is for the whole team.', 6, 3], ['Get used to it.', 0, 10], ['Where do I put a cup this big?', 2, 6]],
  lost: [() => 'So close today. What do you tell your team?', ['That one is on me.', 7, 0], ['We will be back, and better.', 3, 5], ['Can we play it again tomorrow?', 2, 4]],
  semi: [() => 'One match away from the title. Nervous?', ['One throw at a time.', 5, 0], ['They should be nervous.', 0, 9], ['I have not slept since Tuesday.', 2, 5]],
  beat: [m => `You beat ${m.rival} today. What is it like between you two?`, ['They make me better.', 3, 2, -1], ['I own this matchup.', 0, 9, 1], ['I still owe them a soda.', 2, 4]],
  fell: [m => `${m.rival} got the better of you today. Does it hurt?`, ['They were better. Credit to them.', 3, 1, -1], ['Next time is mine.', 0, 7, 1], ['Only when I laugh.', 2, 4]],
  big: [m => `${m.did} today. What is your secret?`, ['My teammates find me.', 6, 1], ['I am just that good.', -2, 11], ['Breakfast. A lot of breakfast.', 2, 5]],
  bad: [() => 'Not your day out there. What went wrong?', ['Everything. I will fix it.', 5, 0], ['The wind. The sun. The grass.', -1, 5], ['Ask me again next week.', 0, 0, 0, 8]],
  hot: [m => `${m.run} wins in a row. How far can this team go?`, ['Ask me after the next one.', 5, 0], ['All the way.', 0, 9], ['As far as the van takes us.', 2, 5]],
  cold: [m => `${-m.run} losses in a row. Is the team worried?`, ['We stick together.', 7, 0], ['I will turn this around.', 0, 7], ['Worried? We ran out of snacks.', 3, 3]]
};
function questionFor(c, m) {                                 // after a match you really played: is it worth a question, and which one?
  const top = m.mark >= 8.4 && (m.g + m.a + m.b) > 3, k = m.phase === 'final' ? m.won ? 'champ' : 'lost' : m.phase === 'semi' ? m.won ? 'semi' : 'lost' : m.rival ? m.won ? 'beat' : 'fell' : top && Math.random() < .5 ? 'big' : c.run >= 3 && Math.random() < .5 ? 'hot' : c.run <= -3 && Math.random() < .5 ? 'cold' : m.mark < 4.6 && !m.won && Math.random() < .45 ? 'bad' : '';
  return k && !(k === c.lastAsk && !['champ', 'lost', 'semi', 'beat', 'fell'].includes(k)) ? { k, m: { ...m, run: c.run, did: didOf(m.g, m.a, m.b) } } : null;
}
const list9 = l => l.filter(Boolean).map((s, i) => i && !/^\+/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).join(', ');
const effects9 = ([, chem = 0, fans = 0, heat = 0, rest = 0]) => list9([chem && `Chemistry ${chem > 0 ? '+' : '−'}${Math.abs(chem)}`, fans && (fans > 7 ? 'Lots of new fans' : fans > 3 ? 'New fans' : 'A few new fans'), heat && (heat > 0 ? 'More bad blood' : 'More respect'), rest && `Energy +${rest}`]) || 'Nothing changes';
function answerPress(c, q, i) {                              // returns what came of it, for the headline
  const A = ASK9[q.k][i + 1], [words, chem = 0, fans = 0, heat = 0, rest = 0] = A, n = fans ? fanDay(c, fans) : 0; if (chem) gel(c, chem); c.fans += n; if (heat) warm(c, heat); if (rest) tire(c, rest); c.lastAsk = q.k; tell2(c, `You told the press: “${words}”${heat && findRival(c) ? heat > 0 ? ` ${findRival(c).q.n} has seen it.` : ` ${findRival(c).q.n} sent you a message to say thanks.` : ''}`);
  return [chem && `Chemistry ${chem > 0 ? '+' : '−'}${Math.abs(chem)}`, n && `+${short(n)} fans`, heat && (heat > 0 ? 'More bad blood' : 'More respect'), rest && `Energy +${rest}`].filter(Boolean);
}
/* Respect all the way: your rival would rather play with you. Whoever is next in line becomes the new one */
CHOICES2.join = { rival: 1, when: c => c.week === 0 && c.phase === 'season' && heatOf(c) <= -3 && !!findRival(c) && findRival(c).t !== c.team && (c.duel?.[0] || 0) + (c.duel?.[1] || 0) >= 3, say: (c, e) => `${e.r} calls you. After all these matches against each other, they want to play next to you.`,
  a: ['Bring them in', () => 'Your rival joins your team, and somebody new wants your spot', (c, e) => { const r = findRival(c); if (!r) return 'They changed their mind.'; const L = c.clubs[c.team].list, out = [...L].sort(byOvr).reverse()[0], i = L.indexOf(out), was = r.q.n; c.clubs[r.t].list[r.i] = out; L[i] = r.q; out.no = r.q.no = 0; numberUp(c.clubs[r.t].list, []); c.clubs[r.t].list.sort(byOvr); numberUp(L, [c.number]); L.sort(byOvr); c.duel = [0, 0]; c.duelLast = 0; c.heat = 0; gel(c, 6); chooseRival(c); const n = findRival(c); tell2(c, `${was} joins the ${TEAMS[c.team].nick}. From rival to teammate.`); tell2(c, `${n.q.n} of the ${TEAMS[n.t].nick} says you only win because of ${was}. You have a new rival.`); return `${was} is on your team now. ${out.n} goes the other way.`; }],
  b: ['Stay rivals', () => 'New fans, and the matches stay special', c => { c.fans += fanDay(c, 6); warm(c, 2); return 'They laugh. “Fair enough. See you out there.”'; }] };
let playPress = (c, q, done) => done(), goFace = () => false, asked9 = null;      // 69_rival.js
