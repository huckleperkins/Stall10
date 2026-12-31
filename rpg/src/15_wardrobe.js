let WINTER = false;
/* ---------- 3a. Wardrobe: every choice in the character creator ----------
   A look is plain data: one number per choice, so it saves with a career. New choices go at the end of a list, so old saves keep theirs */
const SKINS = ['#ffd0a6', '#f2b98c', '#c98d62', '#b97a50', '#99592f', '#684029', '#ffe0c4', '#e0a577', '#7f4d2f', '#523220', /* folk who are not people: goblin, barrow-dead, ogre, the king */ '#86b23c', '#8fb4b8', '#a39a68', '#b4cfd0'];
const HAIRS = ['#1c1512', '#4a2c1a', '#a5552c', '#c2541d', '#ffc94f', '#8d8f98', '#6f4526', '#e9dcb8', '#f4f1ea', '#d8322b', '#ff6fb1', '#8a45ef', '#1f6bff', '#19b5a5', '#46b32c', '#ff8a1f'];
const EYES = ['#5a3a22', '#3f6f8f', '#4d7a45', '#8a6534', '#2f2219', '#7d8790', '#2fa3d6', '#ff4a1f', '#8dfbff'];
const CLOTHES = ['team', '#fbf7ee', '#eadfc4', '#1b1c22', '#4a4d57', '#a9adb5', '#1d2a57', '#2358d8', '#7fc4f0', '#12958c', '#1f5b36', '#6b7238', '#a6d62f', '#ffd23a', '#f5821f', '#d9302c', '#7c1f2c', '#ff86b7', '#7d3fd1', '#6a4427', '#c9a26d'];
const DENIM = ['#3f5f96', '#7fa3cf', '#b9cfe4', '#26324d', '#1f2025', '#e9e3d3', '#7a5a3a'];
const STYLES = ['Short', 'Bun', 'Ponytail', 'Curls', 'Buzz cut', 'Bald', 'Fade', 'High-top fade', 'Curly top fade', 'Afro', 'Cornrows', 'Box braids', 'Locs', 'Twists', 'Spikes', 'Curtains', 'Bowl cut', 'Mullet', 'Mohawk', 'Long', 'Wavy', 'Bob', 'Space buns', 'Pigtail braids', 'Top knot', 'Slicked back', 'Side part', 'Shaggy', 'Long with bangs', 'Afro puffs'];
const HATS = ['None', 'Headband', 'Cap', 'Cap, backwards', 'Beanie', 'Bucket hat', 'Durag', 'Bandana', 'Visor, backwards', 'Wide sweatband'];
const TOPS = ['Team jersey', 'Baggy tee', 'Layered tee', 'Long sleeve', 'Hoodie', 'Open flannel', 'Hockey jersey', 'Basketball jersey', 'Track jacket', 'Varsity jacket', 'Bowling shirt', 'Puffer vest', 'Tank top', 'Rugby shirt', 'Long-sleeve jersey', 'Sleeveless jersey', 'Retro jersey', 'Color rush jersey', 'Training tee', 'Quarter zip'];
const kitTop = t => !t || t > 13 && t < 18;                 // the team's own jerseys: they always wear the team's colors, number and name
const PRINTS = ['Plain', 'Number', 'STALL 10 arch', 'Flying disc', 'Flames', 'Star', 'Lightning', 'Checker band', 'Chest stripe', 'Tie-dye', 'Smiley', 'Sunset', 'Globe', 'Butterfly', 'Swirl', 'Camo', 'Gothic letters', 'Bubble letters'];
const BOTTOMS = ['Team shorts', 'Long shorts', 'Jorts', 'Baggy jeans', 'Cargo pants', 'Track pants', 'Sweatpants', 'Camo pants'];
const SHOES = ['Cleats', 'Skate shoes', 'High-tops', 'Runners', 'Work boots'];
const CHAINS = ['None', 'Silver chain', 'Gold chain', 'Disc pendant', 'Beads', 'Double chain'];
const SHADES = ['None', 'Clear frames', 'Round tinted', 'Wraparound', 'Square shades', 'Ski goggles'];
const BEARDS = ['None', 'Stubble', 'Mustache', 'Goatee', 'Chin strap', 'Short beard', 'Full beard', 'Soul patch'];
const DISCS = ['Classic', 'Vinyl record', 'Compact disc', 'Flames', 'Tie-dye', 'Smiley', 'Ten count', 'Checkerboard', 'Pizza', 'Glow', 'Chrome rim', 'Gold', 'Donut', 'Speaker', 'Galaxy', 'Mirror ball', 'All-star', 'Eight ball', 'Lightning', 'Crown'];
const MARKS = ['None', 'Freckles', 'Eye black', 'Brow slit', 'Scar', 'Beauty mark', 'Face paint', 'Nose strip'];
/* How each choice is offered: what it is called, and its options as words, or as colours */
const CHOICES = {
  skin: ['Skin', SKINS], build: ['Build', ['Slim', 'Medium', 'Strong', 'Big']], tall: ['Height', ['Short', 'Average', 'Tall']], jaw: ['Face shape', ['Oval', 'Square', 'Round', 'Long', 'Heart', 'Strong jaw']],
  eye: ['Eyes', ['Almond', 'Round', 'Narrow', 'Wide', 'Sleepy', 'Sharp']], iris: ['Eye color', EYES], brow: ['Eyebrows', ['Natural', 'Thick', 'Thin', 'Straight', 'Arched', 'Bushy']], nose: ['Nose', ['Straight', 'Small', 'Wide', 'Long', 'Button', 'Strong']], mouth: ['Mouth', ['Smile', 'Neutral', 'Full lips', 'Smirk', 'Wide smile', 'Serious']],
  ear: ['Earrings', ['None', 'Studs', 'Small hoops', 'Big hoops']], beard: ['Facial hair', BEARDS], mark: ['Details', MARKS],
  hair: ['Hairstyle', STYLES], dye: ['Hair color', HAIRS], tips: ['Tips', ['none', ...HAIRS]], hat: ['Headwear', HATS], hatDye: ['Color', CLOTHES], shades: ['Glasses', SHADES],
  top: ['Top', TOPS], topDye: ['Color', CLOTHES], topDye2: ['Second color', CLOTHES], print: ['Print', PRINTS], bottom: ['Bottoms', BOTTOMS], legDye: ['Color', CLOTHES], jean: ['Wash', DENIM],
  shoe: ['Shoes', SHOES], shoeDye: ['Shoe color', CLOTHES], sock: ['Socks', ['High', 'Crew', 'Low', 'Tube, striped']], chain: ['Chain', CHAINS], wrist: ['Wrists', ['Wristband', 'None', 'Both wrists', 'Watch', 'Arm sleeve', 'Gloves']],
  disc: ['Disc', DISCS],
  party: ['Celebration', ['Surprise me', 'Spike and jump', 'Flex', 'Dance', 'Backflip', 'Airplane lap', 'Show the disc', 'Knee slide', 'Robot', 'Arm wave', 'Brush it off', 'Sprinkler', 'Take a bow']] };
const PLAIN = { skin: 2, build: 1, tall: 1, jaw: 0, eye: 0, iris: 0, brow: 0, nose: 0, mouth: 0, ear: 0, beard: 0, mark: 0, hair: 0, dye: 0, tips: 0, hat: 0, hatDye: 0, shades: 0, top: 0, topDye: 0, topDye2: 1, print: 0, bottom: 0, legDye: 0, jean: 0, shoe: 0, shoeDye: 0, sock: 0, chain: 0, wrist: 0, disc: 0, party: 0 };
function fullLook(l) {                                      // any saved look, old or new, as a complete one
  const out = { ...PLAIN }; if (!l || typeof l !== 'object') return out;
  if ('cut' in l) { out.skin = +l.skin || 0; out.dye = +l.hair || 0; const cut = +l.cut || 0; out.hair = [0, 1, 2, 3, 0][cut] ?? 0; out.hat = cut === 4 ? 2 : cut === 3 ? 1 : 0; out.build = cut === 1 || cut === 2 ? 0 : 1; }
  else for (const k in PLAIN) { const v = +l[k]; if (Number.isInteger(v) && v >= 0 && v < CHOICES[k][1].length) out[k] = v; } if (Number.isInteger(l.gear) && l.gear > 0 && l.gear < 256) out.gear = l.gear; return out;      /* gear: what you bought in the career shop, two bits an item, see wornLook */
}
const dice = seed => { let s = Math.abs(seed | 0) % 2147483646 + 1; const r = n => { s = (s * 16807) % 2147483647; return Math.floor(s / 2147483647 * n); }; r(2); r(2); return r; };
const oneOf = (r, list) => list[r(list.length)];
const SHE = new Set('Maya Ruby Ines Nora Zuri Priya Hana Sofia Amara Freya Aisha Tessa Ivy Rosa Lena Bea Alma Jaya Elsa Naomi Farah Imani Greta Talia Esme Mila Cora Anika Nia Yuki'.split(' ')), HE = new Set('Leo Omar Theo Finn Mateo Jonah Eli Luca Dev Milo Noah Andre Dante Malik Kenji Tariq Cole Darius Ravi Marcus Tomas Isaac Hugo Pablo Zane Bruno Kofi Reza Diego Felix Silas'.split(' '));      // so a Naomi is not handed a full beard. Every other name goes either way
function kitLook(seed, name = '') {                         // somebody in team kit. The same number and name always make the same person
  const r = dice(seed), toss = r(100) < 45, first = String(name).split(' ')[0], her = SHE.has(first) || !HE.has(first) && toss, skin = r(10), dark = [3, 4, 5, 8, 9].includes(skin), l = { ...PLAIN, skin, build: her ? oneOf(r, [0, 0, 0, 1]) : oneOf(r, [0, 1, 1, 1, 2, 2, 3]), tall: oneOf(r, her ? [0, 1, 1, 2] : [0, 1, 1, 2, 2]), jaw: her ? oneOf(r, [0, 0, 2, 3, 4]) : oneOf(r, [0, 1, 1, 2, 3, 5, 5]), eye: r(6), brow: her ? oneOf(r, [0, 2, 4, 4]) : oneOf(r, [0, 1, 3, 5]), nose: r(6), mouth: oneOf(r, [0, 0, 1, 2, 3, 4, 5]) };
  l.iris = dark ? oneOf(r, [0, 0, 4, 4, 3]) : r(7); l.dye = dark ? oneOf(r, [0, 0, 0, 0, 1, 6]) : oneOf(r, [0, 1, 1, 2, 3, 4, 4, 6, 7]); if (r(100) < 9) l.dye = oneOf(r, [7, 8, 9, 10, 11, 12, 13]); if (r(100) < 9) l.tips = 1 + oneOf(r, [4, 7, 9, 10, 12]);
  l.hair = her ? oneOf(r, dark ? [1, 2, 3, 9, 10, 11, 11, 12, 22, 29, 29] : [1, 1, 2, 2, 2, 15, 19, 20, 21, 22, 23, 23, 28]) : oneOf(r, dark ? [3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 12, 12, 13] : [0, 0, 0, 3, 4, 6, 6, 14, 14, 15, 16, 17, 24, 25, 26, 27, 27]);
  if (!her) l.beard = oneOf(r, [0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7]); if (r(100) < 30) l.mark = oneOf(r, dark ? [2, 2, 3, 4, 5, 7] : [1, 1, 1, 2, 2, 5, 7]); if (r(100) < (her ? 45 : 14)) l.ear = 1 + r(her ? 3 : 2);
  if (r(100) < 34) l.hat = oneOf(r, [1, 1, 1, 2, 3, 3, 4, 7, 8, 9, 9]); if (r(100) < 9) l.shades = oneOf(r, [1, 3, 3]); l.wrist = oneOf(r, [0, 0, 1, 2, 4, 5]); l.sock = oneOf(r, [0, 0, 1, 1, 2, 3]); if (r(100) < 7) l.chain = oneOf(r, [1, 2, 4]); if (r(100) < 25) l.bottom = 1; if (r(100) < 12) l.shoe = oneOf(r, [2, 3]); if (WINTER && r(100) < 55) { l.hat = 4; l.hatDye = 0; } return l;
}
/* What the borrowed body and clothes code still asks for */
const BODY = 1.75 / 1.87, COLORS = { ink: '#1c1238' }, JUMP = { off: .09, air: .62 }, fun = () => false, paintKit = () => {}, paintBadge = () => {}, paintFlag = () => {};
