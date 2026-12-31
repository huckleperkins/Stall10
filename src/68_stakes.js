/* ---------- 10b. What a point is worth ----------
   One goal from winning is match point. Both sides one goal away is what this sport calls universe point: the next goal wins. The ground gets to
   its feet for it. Every goal is also written down, so the result page can show how the match went. A goal by the team that pulled is a break */
stakes = () => { const n = POINTS_TO_WIN - 1; if (drill || demoing || play.mode === 'over' || n < 1) return ''; if (Math.max(score.home, score.away) > n) return ''; const a = score.home >= n, b = score.away >= n; return a && b ? 'universe' : a ? 'home' : b ? 'away' : ''; };
const big3 = { t: 0 }; play.run = [];
function showStakes() {                                     // both colors slam together behind the words
  const A = match ? match.us : { nick: 'Coral', color: COLORS.home }, B = match ? match.foe : { nick: 'Blue', color: COLORS.away }, el = $('stakes');
  el.style.cssText = `--a:${COLORS.home};--b:${COLORS.away};--ao:${wordsOn(COLORS.home)};--bo:${wordsOn(COLORS.away)}`;
  el.innerHTML = `<i>${iconOf(A, 'big') || ''}<em>${score.home}</em></i><i><em>${score.away}</em>${iconOf(B, 'big') || ''}</i><div><b>Universe point</b><span>Next goal wins</span></div>`;
  el.hidden = false; el.className = ''; void el.offsetWidth; el.className = 'in'; big3.t = 3; hype.home = hype.away = 1; sound.stakes(); rumble(.9, .5, 260);
}
function stepStakes(dt) {
  if (big3.t <= 0) return; const el = $('stakes'); if (play.mode !== 'pull' && big3.t > .3) big3.t = .3;
  if ((big3.t -= dt) <= .28) el.className = 'out'; if (big3.t <= 0) el.hidden = true;
}
const hideStakes = () => { big3.t = 0; $('stakes').hidden = true; };
runOf = () => {                                             // the result page: one square for every goal, yours on top
  const R = play.run, n = R.length; if (!n || drill) return ''; const cell = (q, i) => `<i style="grid-column:${i + 1};grid-row:${q.s === 'home' ? 1 : 2}" class="${q.s}${q.broke ? ' brk' : ''}${i === n - 1 ? ' end' : ''}">${q.n}</i>`, mine = R.filter(q => q.broke && q.s === 'home').length, theirs = R.filter(q => q.broke).length - mine;
  return `<p><b>${R.at(-1).uni ? 'Won on universe point' : 'Goal by goal'}</b><span>${mine || theirs ? `<u></u>Break: scored after pulling (${mine} – ${theirs})` : ''}</span></p><div style="--n:${Math.max(n, 5)};--a:${COLORS.home};--b:${COLORS.away};--ao:${wordsOn(COLORS.home)};--bo:${wordsOn(COLORS.away)}">${R.map(cell).join('')}</div>`;
};
