/* ---------- 5d. The play of the match ----------
   Every goal, interception and block gets a mark for how hard and how pretty it was. The film of the best one is kept, and shown again before the result */
const best = { keep: null, due: null };
const HOWS = { dive: 'layout catch', jump: 'sky-high catch', snag: 'one-handed catch', catch: 'catch' };
function rateGoal(p, steal) {                               // [mark, words]
  const f = play.flight, c = play.lastCatch || {}, far = steal ? 0 : flatDist(f.from, p.pos), hammer = f.type === 'Y', won = score[p.side] >= POINTS_TO_WIN, close = Math.abs(score.home - score.away) < 2, how = c.type === 'snag' && c.style === 'back' ? 'behind-the-back catch' : HOWS[c.type] || 'catch';
  const mark = 1 + Math.min(4.5, far / 9) + ({ dive: 2.6, jump: 1.6, snag: 1.3 }[c.type] || 0) + (hammer ? .8 : 0) + (f.fancy ? 1 : 0) + (steal ? 5 : 0) + (won ? close ? 1.8 : .9 : 0) + (p === player || f.thrower === player ? .9 : 0) - (p.side === 'home' ? 0 : 1);
  const threw = hammer ? 'Hammer' : far > 22 ? 'Huck' : f.fancy ? 'Behind-the-back throw' : '', say = steal ? 'Callahan: a goal straight from the defense' : `${threw && how === 'catch' ? threw : threw ? `${threw} and ${how}` : how}, ${Math.round(far)} m`;
  return [mark, say[0].toUpperCase() + say.slice(1) + (won && !steal ? ', for the win' : '')];
}
function weigh(p, mark, say, kind) {                        // worth keeping? Then wait a second, so the film has an ending
  if (drill || !prefs.replay || match?.side?.kind === 'test' || mark <= Math.max(best.keep?.mark || 0, best.due?.mark || 0)) return;
  best.due = { p, mark, say, kind, at: reel.clock, flight: play.flight, scoreThen: `${score.home}–${score.away}`, mine: p === player };
}
function keepBest() {                                       // cut the film: from just before the throw to just after the catch
  const D = best.due; best.due = null; if (!D) return; const S = reel.shots.filter(q => q.t > D.at - 5.5 && q.t < D.at + 1.5); if (S.length < 25 || !S.some(q => q.flight === D.flight)) return;
  best.keep = { ...D, shots: S.map(q => ({ t: q.t, flight: q.flight === D.flight ? D.flight : null, d: q.d.slice() })) };
}
const nameOf = p => p.who || `${p.side === 'home' ? 'Coral' : 'Blue'} number ${p.no}`;
const bestReady = () => { if (best.due) keepBest(); return !!best.keep; };
function showBest() {
  const K = best.keep; if (!K) { showResult(); return; } reel.spare.push(...reel.shots); reel.shots = K.shots; reel.goalAt = K.at; startReplay(K);
  $('reel').classList.add('best'); $('reel').querySelector('b').textContent = 'Play of the match'; const from = K.kind === 'goal' && K.flight.thrower !== K.p && K.flight.thrower.side === K.p.side && K.flight.thrower.who; tvCard(K.p, 'Play of the match', `${K.say}${from ? `, from ${from}` : ''}`, 99); if (K.p.side === 'home') sound.cheer();
}
function hideBest() { $('reel').classList.remove('best'); $('reel').querySelector('b').textContent = 'Replay'; }
function tellBest() {                                       // on the result screen, and in your career if it was you
  bestReady(); const K = best.keep; if (!K || match?.side?.kind === 'test') return; const c = serious() && match.career, threw = c && K.kind === 'goal' && K.flight.thrower === team[0] && K.p !== team[0], me = c && (K.p === team[0] || threw); let extra = '';
  if (me) { const f = Math.max(5, Math.round(DIVISIONS[myDiv(c)].fans * 1.5)); c.sp++; c.fans += f; c.extra = c.extra || {}; c.extra.plays = (+c.extra.plays || 0) + 1; tell2(c, `Play of the match: ${threw ? `your throw to ${nameOf(K.p)}` : `your ${K.say[0].toLowerCase() + K.say.slice(1)}`}. +1 skill point, ${short(f)} new fans.`); saveCareer(c); extra = ' · +1 skill point'; }
  const L9 = K.p.side === 'home' ? team : foes, face = match?.looks ? inPic(K.p.side === 'home' ? match.us : match.foe, L9.indexOf(K.p), 'big') : '', by = K.kind === 'goal' && K.flight.thrower !== K.p && K.flight.thrower.side === K.p.side && !threw && nameOf(K.flight.thrower);
  if (face) $('r-stats').insertAdjacentHTML('beforeend', `<div class="mine3 play9">${face}<div><small>Play of the match</small><b>${threw ? `You, to ${esc(nameOf(K.p))}` : me ? 'You' : esc(nameOf(K.p))}</b><span>${esc(K.say)}${by ? `, from ${esc(by)}` : ''}${extra}</span></div>${ico('film')}</div>`);
  else $('r-stats').insertAdjacentHTML('beforeend', `<dt class="potm">Play of the match<small>${esc(K.say)}</small></dt><dd class="potm">${threw ? `You, to ${esc(nameOf(K.p))}` : me ? 'You' : esc(nameOf(K.p))}${extra}</dd>`);
}
