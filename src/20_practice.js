/* ---------- 3o. The practice page: every lesson as a card with a little drawing of it, and a check mark once you have done it ---------- */
const FIELD9 = '<rect width="120" height="76" fill="#5fba3c"/><path d="M0 0h20v76H0zM40 0h20v76H40zM80 0h20v76H80z" fill="#6fc848"/><path d="M8 -2v80M112 -2v80" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>';
const me9 = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#ff4a2e" stroke="#fff" stroke-width="2.5"/>`, foe9 = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#1c74ff" stroke="#fff" stroke-width="2.5"/>`;
const fly9 = d => `<path d="${d}" fill="none" stroke="#141a45" stroke-opacity=".28" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`, run9 = d => `<path d="${d}" fill="none" stroke="#ffe03a" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/>`;
const disc9 = (x, y) => `<circle cx="${x}" cy="${y}" r="4.600" fill="#fffdf2" stroke="#141a45" stroke-width="2"/>`, hit9 = (x, y) => `<path d="M${x} ${y - 9}v-6M${x} ${y + 9}v6M${x - 9} ${y}h-6M${x + 9} ${y}h6" stroke="#ffe03a" stroke-width="3.4" stroke-linecap="round"/>`;
const DRAW9 = {
  'Backhand': fly9('M26 54L86 26') + me9(20, 57) + me9(98, 20) + disc9(84, 27),
  'Forehand and hammer': fly9('M26 52C44 66 74 62 88 50') + fly9('M24 46C38 4 76 2 90 34') + me9(20, 52) + me9(100, 43) + disc9(66, 13),
  'Bend it': fly9('M25 60C34 12 76 6 94 30') + foe9(58, 44) + me9(20, 62) + me9(100, 36) + disc9(74, 17),
  'Catch and go': fly9('M22 60L52 22') + fly9('M62 20L96 46') + me9(18, 62) + me9(57, 17) + me9(100, 50) + disc9(80, 34),
  'Catch in traffic': fly9('M22 60L66 34') + me9(18, 62) + hit9(80, 27) + me9(76, 32) + foe9(90, 22),
  'Fakes': run9('M44 38H20') + run9('M44 38H60') + me9(48, 38) + `<path d="M22 32l-6 6 6 6" fill="none" stroke="#ffe03a" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>` + foe9(28, 22) + fly9('M58 36L96 20') + disc9(96, 20),
  'Block the throw': fly9('M30 38L54 38') + foe9(22, 38) + hit9(66, 38) + me9(66, 38) + `<path d="M66 22v32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".001"/>` + foe9(102, 20),
  'Break up a pass': fly9('M24 58L64 34') + foe9(18, 60) + run9('M84 58L70 38') + foe9(100, 16) + hit9(66, 32) + me9(66, 32),
  'Call your defense': ['M34 20', 'M34 56', 'M66 38', 'M94 20', 'M94 56'].map(q => { const [x, y] = q.slice(1).split(' '); return `<circle cx="${x}" cy="${y}" r="15" fill="#ffe03a" fill-opacity=".32" stroke="#ffe03a" stroke-width="2.400"/>${me9(x, y)}`; }).join(''),
  'The pull': fly9('M20 40C44 6 78 8 100 34') + me9(16, 44) + disc9(100, 34) + run9('M26 58H70'),
  'Call for it': fly9('M22 58L44 24') + run9('M24 62C50 68 76 60 88 44') + fly9('M52 20L88 34') + me9(18, 60) + me9(48, 18) + me9(96, 40),
  'Free throwing': fly9('M58 40L22 16') + fly9('M58 40L98 14') + fly9('M58 40C76 62 90 62 102 54') + fly9('M58 40L20 60') + me9(58, 40) + disc9(98, 14) + disc9(22, 16) + disc9(20, 60) };
const ABOUT9 = { 'Backhand': 'Your bread and butter', 'Forehand and hammer': 'Other side, over the top', 'Bend it': 'Curve it around somebody', 'Catch and go': 'Throw on the move', 'Catch in traffic': 'Meter, jump or dive', 'Fakes': 'Make your defender bite', 'Block the throw': 'Right at their hand', 'Break up a pass': 'Swat, dive or steal it', 'Call your defense': 'Zone, force or man to man', 'The pull': 'It starts every point', 'Call for it': 'Run, then ask for it', 'Free throwing': 'Nobody in your way' };
const FREE9 = { name: 'Free throwing', need: 1e6, side: 'home', alone: true, free: true, say: k => `Throw whatever you like: ${k.RT}, ${k.LT} or both. Bend it with ${k.bend}. Pause when you have had enough.`, hit: () => false };
LESSONS.push(CALL_LESSON);
const knows9 = l => Array.isArray(prefs.learned) && prefs.learned.includes(l.name), next9 = () => Math.max(0, LESSONS.findIndex(l => !knows9(l)));
learned = l => { if (l.free || knows9(l)) return; prefs.learned = [...(Array.isArray(prefs.learned) ? prefs.learned : []), l.name].slice(-40); savePrefs(); };
$('setup').insertAdjacentHTML('afterend', '<section id="lessons" class="screen side" aria-label="Practice" hidden><h1>Practice</h1><p id="l-done"></p><div class="desk" id="l-list"></div><div class="acts"><button data-pick data-learn="" id="l-go" class="big"></button><button data-pick data-do="tutorial">Tutorial</button><button data-pick data-do="controls">How to play</button><button data-pick data-do="menu">Main menu</button></div></section>');
function drawLessons() {
  const done = LESSONS.filter(knows9).length, all = [...LESSONS, FREE9], n = next9();
  $('l-list').innerHTML = `<div class="les6">${all.map((l, i) => `<button data-pick data-learn="${i}" class="${knows9(l) ? 'done' : ''}"><svg viewBox="0 0 120 76" aria-hidden="true">${FIELD9}${DRAW9[l.name] || ''}</svg><span><b>${l.name}</b><small>${ABOUT9[l.name] || ''}</small></span>${l.free ? '' : `<i>${knows9(l) ? '' : i + 1}</i>`}</button>`).join('')}</div>`;
  $('l-done').innerHTML = `<b>${done} of ${LESSONS.length} done</b><i><i style="width:${done / LESSONS.length * 100}%"></i></i>`;
  $('l-go').dataset.learn = n; $('l-go').textContent = done === LESSONS.length ? 'Start over' : done ? 'Continue' : 'Start'; $('l-go').setAttribute('aria-label', `${$('l-go').textContent}: ${LESSONS[n].name}`);
}
Object.assign(actions, {
  practice() { stage(null); screen.show('lessons'); drawLessons(); screen.at = screen.items().findIndex(el => el.id === 'l-go'); screen.mark(); },
  learn(n) { stage(null); screen.hide(); newGame(); drill = { n, done: 0, free: n >= LESSONS.length }; startLesson(); },
  skip() { if (!drill) return; screen.hide(); if (drill.tut) { if (drill.n + 1 >= TUTOR.length) { endTutor(); return; } drill = { n: drill.n + 1, done: 0, tut: true }; startLesson(); return; } if (drill.free || drill.n + 1 >= LESSONS.length) { endPractice(); return; } drill = { n: drill.n + 1, done: 0 }; startLesson(); }
});
