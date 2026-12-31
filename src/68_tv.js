/* ---------- 10. TV cards ----------
   A strip along the bottom with someone's portrait, rating and day so far, the way sports on TV does it: the scorer during a replay,
   whoever just got a block or a steal, and at the start the opponent to watch */
const tv1 = { left: 0, seen: false }; $('tv').hidden = true;
const lineOf = p => { const s = match?.sheet?.[p.side]?.[p.slotNo]; return s ? [[s.g, 'goal'], [s.a, 'assist'], [s.b, 'block']].filter(q => q[0]).map(q => count(q[0], q[1])).join(', ') : ''; };
function tvCard(p, small, say = '', secs = 3.6) {
  if (hush || demoing || drill || !p) return; const T = match ? p.side === 'away' ? match.foe : match.us : { color: COLORS[p.side] }, q = match?.squads?.[p.side === 'away' ? 1 : 0]?.[p.slotNo], mine = serious() && p === team[0] && match.career.tally, day = lineOf(p);
  const more = [say, day && !(say && day === '1 goal') && `${day} today`, mine && mine.goals + stats.goals > 2 && small === 'Goal' ? `${mine.goals + stats.goals} goals this season` : ''].filter(Boolean).slice(0, 2).join(' · ');
  $('tv').style.setProperty('--c', T.color); $('tv').style.setProperty('--co', wordsOn(T.color)); $('tv').innerHTML = `${picFor(p, 'big')}<div><small>${match ? iconOf(T) : ''}${esc(small)}</small><b>${esc(nameOf(p))}${q?.st ? badge(ovrOf(q)) : ''}</b>${more ? `<span>${esc(more)}</span>` : ''}</div>`;
  $('tv').hidden = false; $('tv').className = ''; void $('tv').offsetWidth; $('tv').className = 'in'; tv1.left = secs;
}
function stepTv(dt) {                                       // called every frame. It sits just above the button hints
  if (tv1.left <= 0) return; if ((tv1.left -= dt) <= 0) { $('tv').className = 'out'; const el = $('tv'); setTimeout(() => { if (tv1.left <= 0) el.hidden = true; }, 320); return; }
  const low = play.replay ? innerHeight * .92 - 18 : ($('hints').offsetHeight ? $('hints').offsetTop : innerHeight) - 12; $('tv').style.bottom = `${Math.round(innerHeight - low)}px`;
}
const hideTv = () => { tv1.left = 0; $('tv').hidden = true; };
function toWatch() {                                        // before the first pull: the best player on the other side
  if (tv1.seen || !match?.squads || score.home + score.away) return; tv1.seen = true; const l = match.squads[1], i = l.reduce((b, q, j) => ovrOf(q) > ovrOf(l[b]) ? j : b, 0), top = foes[i]; if (!top) return;
  const met = serious() && !match.side ? foes.findIndex(p => p.who && p.who === findRival(match.career)?.q.n) : -1; const who = met >= 0 ? met : i, best2 = KEYS9.map((k, n) => [n, l[who].st[k]]).sort((a, b) => b[1] - a[1])[0]; tvCard(foes[who], met >= 0 ? 'Your rival' : 'One to watch', `${STATS[best2[0]][1]} ${Math.round(best2[1])}`, 5);
}
