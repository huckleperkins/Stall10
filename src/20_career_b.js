/* Saving. Always in this browser, and in the player's own private space on their account when the page has one. Each career is a document of its own, and the newest copy wins */
const careers = {}, vault = { docs: null, state: window.claude?.use ? 'looking' : 'local', queue: new Set(), busy: false };
const sane = c => { const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n, nums = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite); if (!c || typeof c.id !== 'string' || !/^c[a-z0-9]+$/.test(c.id) || !Number.isFinite(c.saved)) return false; if (c.gone === true) return true; if (c.fr) return saneF(c);
  if (typeof c.name !== 'string' || !int(c.number, 100) || !FORMATS[c.size] || !LENGTHS.includes(c.points) || !KINDS[c.kind] || !Number.isFinite(c.sp) || !Array.isArray(c.weeks) || c.weeks.length !== 7 || !['season', 'semi', 'final', 'done'].includes(c.phase)) return false;
  if (c.v !== 2) return int(c.team, 8) && ['speed', 'agility', 'stamina', 'throwing', 'catching', 'defense'].every(k => Number.isFinite(c.stats?.[k]));      // made before the three leagues: brought up to date when it is opened
  return int(c.team, 24) && nums(c.st, 9) && !!c.look && Array.isArray(c.feed) && Array.isArray(c.perks) && !!c.gear && !!c.helpers && Array.isArray(c.goals) && Array.isArray(c.clubs) && c.clubs.length === 24 && c.clubs.every(q => int(q?.d, 3) && Array.isArray(q.list) && q.list.length === 8 && q.list.every(p => typeof p?.n === 'string' && KINDS[p.k] && nums(p.st, 9) && nums(p.z, 4))); };
try { for (const c of Object.values(JSON.parse(localStorage.getItem('ultimate.careers.v1')) || {})) if (sane(c)) careers[c.id] = c; } catch {}
let keptHere = true; const keepLocal = () => { try { localStorage.setItem('ultimate.careers.v1', JSON.stringify(careers)); keptHere = true; } catch { keptHere = false; } };
function saveCareer(c) { if (c.fr && !c.gone) face1(c); else if (!c.gone) checkMiles(c); c.saved = Math.max(Date.now(), (c.saved || 0) + 1); careers[c.id] = c; keepLocal(); vault.queue.add(c.id); flush(); }
async function flush() {
  if (!vault.docs || vault.busy) return; vault.busy = true;
  while (vault.queue.size) { const id = [...vault.queue][0]; vault.queue.delete(id); const body = JSON.parse(JSON.stringify(careers[id])); let ok = false;
    for (let go = 0; go < 3 && !ok; go++) { try { await vault.docs.doc(id).set(body); ok = true; } catch (e) { if (e?.code !== 'unavailable' && e?.code !== 'resource_exhausted') break; await new Promise(r => setTimeout(r, 1500 + Math.random() * 1500)); } }
    vault.state = ok ? 'account' : 'failed'; if (!ok) { vault.queue.add(id); break; } }
  vault.busy = false; showVault();
}
(async () => {
  if (!window.claude?.use) return; const late = setTimeout(() => { if (vault.state === 'looking') { vault.state = 'slow'; showVault(); } }, 10000);
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = db && user && await user.id(); if (!id) { vault.state = 'local'; clearTimeout(late); showVault(); return; }
    const docs = db.collection('data/users/' + id); let first = true;
    docs.onSnapshot(snap => {
      const seen = {}; let news = false; for (const d of snap.docs) { const c = JSON.parse(JSON.stringify(d.data() || {})); if (!sane(c)) continue; seen[c.id] = c.saved; if ((careers[c.id]?.saved || 0) < c.saved && !(match && career?.id === c.id)) { careers[c.id] = c; news = true; if (career?.id === c.id) { career = c; modern(c); } } }
      if (news) keepLocal();
      if (!snap.metadata.fromCache && first) { first = false; clearTimeout(late); vault.docs = docs; vault.state = 'account'; for (const c of Object.values(careers)) if ((seen[c.id] || 0) < c.saved) vault.queue.add(c.id); flush(); }      // anything made before the account answered goes up once
      if (news) refresh(); else showVault();
    }, () => { clearTimeout(late); vault.docs = null; vault.state = keptHere ? 'failed' : 'lost'; showVault(); });
  } catch { clearTimeout(late); vault.state = 'failed'; showVault(); }
})();
function showVault() {
  const text = !keptHere && !vault.docs ? 'This browser is not letting the game save. Your career will be lost when you close the page.' : { looking: 'Checking your account for saved careers…', slow: 'Can’t reach your account yet. Saving in this browser for now.', local: 'Saved in this browser only.', account: 'Saved to your account.', failed: 'Can’t reach your account. Saved in this browser only.' }[vault.state] || '';
  for (const el of document.querySelectorAll('.vault')) el.textContent = text;
}

