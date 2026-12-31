/* ---------- 3g. Training you play yourself ----------
   Four short drills, one for each kind of training. The better the medal, the better the odds that a rating goes up */
const TESTS = {
  legs: { name: 'Gate run', solo: true, alone: true, size: 3, secs: 30, medals: [12, 16, 20], unit: 'gate', say: k => `Run through the lit gate, then the next one. Hold ${k.RT} to sprint, but save some breath for the end.` },
  arm: { name: 'Quick fire', solo: true, alone: true, size: 5, secs: 45, medals: [22, 36, 50], unit: 'point', say: k => `A new disc every time. Farther is worth more, and the player in the gold ring counts double. ${k.RT} backhand, ${k.LT} forehand.` },
  hands: { name: 'Run it down', solo: true, alone: true, size: 3, tries: 10, medals: [4, 7, 10], unit: 'point', say: k => `Ten discs, each one farther away. 1 point for a catch, 2 for a dive, a jump or one hand: ${k.X} or ${k.B}.` },
  marks: { name: 'Shutdown', solo: true, size: 3, tries: 6, medals: [4, 8, 12], unit: 'point', say: k => `Six possessions. 3 points if you block or steal it, 1 if they lose it any other way. ${k.B} swat, ${k.X} dive, ${k.LT} stance.` } };
const MEDALS = ['No medal', 'Bronze', 'Silver', 'Gold'], gradeOf = (k, n) => TESTS[k].medals.filter(m => n >= m).length, medal = g => g ? `<i class="medal m${g}" title="${MEDALS[g]}"></i>` : '';
let beginTest = () => {};
const lessonNow = () => drill.test ? TESTS[drill.test] : drill.tut ? TUTOR[drill.n] : LESSONS[drill.n] || FREE9, lesson = () => !!drill && !drill.test;
function trainNight(c, k) {                                 // leave early and the week is still gone
  const own = c.clubs[c.team].list, T = TESTS[k], us = [meOf(c), ...mates(c), ...bench(c)].slice(0, T.size), rest = own.filter(q => !us.includes(q)), foes2 = [...rest, ...own].slice(0, T.size), v = venueOf(c), W = TEAMS[c.team].color, bib = farFrom('#f58a07', W) > 150 ? '#f58a07' : '#1c9bd6';
  c.did = k; c.didSay = 'You left training early. Nothing gained.'; c.energy = clip(c.energy + ACTIVITIES[k][2], 0, 100); saveCareer(c);
  playSide(c, { kind: 'test', test: k }, { n: 'Reserves', color: bib, list: foes2, bits: { second: '#fbf7e6', kit: 0, logo: TEAMS[c.team].logo } }, { place: 'park', sky: v.sky === 'night' ? 'sunset' : v.sky, wet: v.wet, snow: v.snow, host: 0, fill: .05, name: 'Training' }, .04, { size: T.size, us, name: TEAMS[c.team].nick, color: W, bits: kitBits(TEAMS[c.team]) }); beginTest(k);
}
function endTest() {
  const c = match.career, k = drill.test, n = drill.pts, g = gradeOf(k, n), T = TESTS[k]; c.train = c.train && typeof c.train === 'object' ? c.train : {}; const best = +c.train[k] || 0; c.did = ''; c.energy = clip(c.energy - ACTIVITIES[k][2], 0, 100);
  const say = doWeek(c, k, g); if (g === 3) c.sp++; c.didSay = `${T.name}: ${count(n, T.unit)}${g ? `, ${MEDALS[g].toLowerCase()}` : ''}. ${say.split(': ').slice(1).join(': ').replace(/^./, s => s.toUpperCase())}`; if (n > best) c.train[k] = n; saveCareer(c);
  drill = null; showDrill(); $('r-me').innerHTML = ''; $('r-title').innerHTML = g ? `${medal(g)} ${MEDALS[g]}!` : 'Good try'; $('r-score').textContent = count(n, T.unit); $('r-stats').hidden = false;
  $('r-stats').innerHTML = [[T.name, n > best && best ? `New best, was ${best}` : best ? `Best: ${Math.max(best, n)}` : 'First time'], ['Training', say.split(': ').slice(1).join(': ')], ...(g === 3 ? [['Skill points', '+1']] : []), ['Medals', T.medals.map((m, i) => `${MEDALS[i + 1]} ${m}`).join(', ')]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join(''); sound.cheer(g === 3); screen.show('result');
}
function drawTest() {
  const pad = input.device === 'controller', k = {}, T = TESTS[drill.test], g = gradeOf(drill.test, drill.pts), left = T.secs ? `${Math.max(0, Math.ceil(drill.left))} s` : `${Math.min(T.tries, drill.n5 + 1)} of ${T.tries}`; for (const b in PAD_BUTTON) k[b] = btn(b); drill.device = input.device;
  const html = `<small>Training</small><b>${T.name}</b><p>${T.say(k)}</p><div class="tally"><em>${drill.pts}</em><span>${left}</span></div><div class="aims">${T.medals.map((m, i) => `<span class="${g > i ? 'got' : ''}">${medal(i + 1)}${m}</span>`).join('')}</div>`; if ($('drill').was !== html) { $('drill').innerHTML = $('drill').was = html; }
}
