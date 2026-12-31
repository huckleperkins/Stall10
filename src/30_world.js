function start() {
const me = ++run; demoing = hush = false; document.body.classList.remove('demo');
if (live) { live.dispose(); live.forceContextLoss(); const old = $('view'), fresh = old.cloneNode(false); old.replaceWith(fresh); holdFocus(fresh); $('goal').hidden = $('cmeter').hidden = $('cue').hidden = $('meter').hidden = true; }
/* ---------- 4. Scene, light and pitch ---------- */
// Three times of day. Everything about the light comes from here: where the sun is, the painted sky, the haze and the colours in the shade
const SKIES = {
  day: { sun: [-.78, .66, .36], sunC: '#ffeac0', sunI: 3.35, sky: '#d3e6ff', ground: '#c3cf9a', amb: 1.32, fog: ['#c4ecff', 90, 330], at: [0, .46, .79, .945, 1], grad: ['#0b62df', '#2394ff', '#63c3ff', '#bdeaff', '#fff1d2'], cloud: ['#93bff2', '#ffffff'], halo: '255,240,190', shine: .32, over: .92, haze: ['#ffe9b8', 1], shade: '#4a3f7a', rich: 1.05, edge: .1, dark: 0 },
  sunset: { sun: [-.84, .31, .42], sunC: '#ffc28a', sunI: 3.5, sky: '#c3baff', ground: '#cfae8a', amb: 1.35, fog: ['#ffc09a', 70, 300], at: [0, .5, .74, .9, 1], grad: ['#3a56bd', '#6d63cf', '#c96fc0', '#ff9a86', '#ffd890'], cloud: ['#a86aa8', '#ffd9a8'], halo: '255,214,140', shine: .42, over: .9, haze: ['#ff9d4d', 1.9], shade: '#4b2a78', rich: 1.08, edge: .24, dark: 0 },
  night: { sun: [-.42, .84, .34], sunC: '#eef4ff', sunI: 2.4, sky: '#8fa6ff', ground: '#5a7f78', amb: .95, fog: ['#1b2c63', 45, 260], at: [0, .5, .78, .93, 1], grad: ['#040a24', '#091540', '#132763', '#243c82', '#4458a4'], cloud: ['#101c4a', '#33487f'], halo: '190,210,255', shine: .62, over: .86, haze: ['#9fb8ff', 0], shade: '#1c1a5c', rich: 1.1, edge: .3, dark: 1 },
};
function damp(m) {                                          // the same sky with rain clouds over it
  const mixTo = (c, to, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString(), grey = m.dark ? '#151b3c' : '#7f9bd0', k = m.dark ? .55 : .5;
  return { ...m, sunI: m.sunI * (m.dark ? .85 : .62), sunC: mixTo(m.sunC, '#dfe8ff', .6), amb: m.amb * (m.dark ? 1.05 : 1.12), sky: mixTo(m.sky, '#c3cfea', .5), fog: [mixTo(m.fog[0], grey, k), m.fog[1] * .7, m.fog[2] * .85], grad: m.grad.map(c => mixTo(c, grey, k)), cloud: m.cloud.map((c, i) => mixTo(c, m.dark ? '#1a2146' : i ? '#c9d2e4' : '#7f8dab', .75)), haze: [m.haze[0], 0], rich: m.rich * 1.04, over: Math.min(m.over, .95), shine: m.shine * 1.15 };
}
function snowy(m) {                                         // a pale winter sky, and light thrown back up by white ground
  const mixTo = (c, to, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(to), k).getHexString(), pale = m.dark ? '#26386f' : '#cfe0f7', k = m.dark ? .3 : .46;
  return { ...m, sunI: m.sunI * (m.dark ? .84 : .86), sunC: mixTo(m.sunC, '#fff4e6', .35), amb: m.amb * (m.dark ? 1.08 : 1), sky: mixTo(m.sky, '#cfe0ff', .5), ground: m.dark ? '#7f92c8' : '#d9e2f7', fog: [mixTo(m.fog[0], m.dark ? '#31457f' : '#e3ecfa', .6), m.fog[1] * .62, m.fog[2] * .8], grad: m.grad.map(c => mixTo(c, pale, k)), cloud: m.cloud.map((c, i) => mixTo(c, m.dark ? '#22315f' : i ? '#ffffff' : '#b9cbe8', .5)), haze: [m.haze[0], m.haze[1] * .4], shade: m.dark ? '#1e2468' : '#4c5aa6', rich: m.rich * 1.02 };
}
const VENUE = match ? match.venue || {} : { sky: prefs.sky, place: prefs.place, wet: prefs.rain === true, snow: prefs.snow === true, wind: +prefs.wind || 0 }, SNOW = !!VENUE.snow && VENUE.place !== 'beach', WET = VENUE.wet && !SNOW ? { street: 1, beach: .16 }[VENUE.place] || .5 : 0, MOOD = (WET ? damp : SNOW ? snowy : m => m)(SKIES[VENUE.sky] || SKIES.day), PLACE = ['park', 'stadium', 'beach', 'street'].includes(VENUE.place) ? VENUE.place : 'park', BIG = PLACE === 'stadium', BEACH = PLACE === 'beach', STREET = PLACE === 'street', PARK = PLACE === 'park';
const COLORS = { home: match ? match.us.color : '#ff4a2e', away: match ? match.foe.color : '#1c74ff', ...{ beach: { grassA: '#e2c283', grassB: '#dab873', rough: '#dcba78' }, street: { grassA: '#2aa399', grassB: '#25958d', rough: SNOW ? '#c3cde4' : '#5b6070' } }[PLACE] || (SNOW ? { grassA: '#eef4ff', grassB: '#dfe9fa', rough: '#e9f0fd' } : { grassA: '#79cc4c', grassB: '#5fba3c', rough: '#52a93a' }), ink: '#1b2350' };
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
live = renderer; 
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(MOOD.fog[0]);
scene.fog = new THREE.Fog(...MOOD.fog);
const camera = new THREE.PerspectiveCamera(42, 1, .5, 400);

const hemi = new THREE.HemisphereLight(MOOD.sky, MOOD.ground, MOOD.amb); scene.add(hemi);
const sun = new THREE.DirectionalLight(MOOD.sunC, MOOD.sunI);
const sunDir = new THREE.Vector3(...MOOD.sun).normalize(); if (MOOD.dark) { const other = new THREE.DirectionalLight('#9db8ff', .55); other.position.set(.7, .5, -.5); scene.add(other); }      // at night the floodlights shine from both sides
sun.castShadow = true;
const SHADE = Math.min(4096, renderer.capabilities.maxTextureSize); sun.shadow.mapSize.set(SHADE, SHADE); sun.shadow.radius = 1.6;
Object.assign(sun.shadow.camera, { left:-32, right:32, top:32, bottom:-32, near:1, far:140 });
sun.shadow.bias = -.0003; sun.shadow.normalBias = .025;
scene.add(sun, sun.target);
const sunRight = new THREE.Vector3(0, 1, 0).cross(sunDir).normalize(), sunUp = sunDir.clone().cross(sunRight);
let sunBox = 32; function aimSun(p, half = 32) {                                    // shadow area follows play, moving in whole texels so edges do not crawl. Up close it shrinks, which makes every shadow sharper
  if (half !== sunBox) { sunBox = half; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = half < 20 ? .012 : .025; }
  const texel = half * 2 / SHADE, r = p.dot(sunRight), u = p.dot(sunUp);
  sun.target.position.copy(p).addScaledVector(sunRight, Math.round(r / texel) * texel - r).addScaledVector(sunUp, Math.round(u / texel) * texel - u);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 70);
}

let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const steps = new THREE.DataTexture(new Uint8Array(64), 64, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.LinearFilter;      // how light falls off round a shape: three tones with soft edges, so it still reads as a cartoon but has real volume
const toneOf = (dark, mid, from, to) => { for (let i = 0; i < 64; i++) { const d = i / 31.5 - 1, S = THREE.MathUtils.smoothstep; steps.image.data[i] = 255 * (dark + (mid - dark) * S(d, from, from + .26) + (1 - mid) * S(d, to, to + .3)); } steps.needsUpdate = true; }; toneOf(.3, .8, -.12, .34);
let snowing = WINTER = SNOW;                                        // while the place is being built, snow settles on everything that faces up
const settle = (m, lo = .7, hi = .84) => { const was = m.onBeforeCompile; m.onBeforeCompile = sh => { was?.call(m, sh); sh.vertexShader = 'varying vec3 vUpAt;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  { vec3 un = objectNormal; vec3 ua = position;
  #ifdef USE_INSTANCING
    un = mat3(instanceMatrix) * un; ua = (instanceMatrix * vec4(ua, 1.)).xyz;
  #endif
    vUpAt = vec3(normalize(mat3(modelMatrix) * un).y, (modelMatrix * vec4(ua, 1.)).xz); }`);
  sh.fragmentShader = 'varying vec3 vUpAt;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float ragged = .09 * sin(vUpAt.y * 9. + 2. * sin(vUpAt.z * 7.)) + .05 * sin(vUpAt.z * 23. + vUpAt.y * 17.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .94, 1.), smoothstep(${lo.toFixed(2)}, ${hi.toFixed(2)}, vUpAt.x + ragged)); }`); }; const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'snow' + lo + hi + key.call(m); return m; };
const mat = (color, more) => { const m = new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more }); return snowing ? settle(m) : m; };
const inkMat = new THREE.MeshBasicMaterial({ color: COLORS.ink, side: THREE.BackSide });                                          // outline: the same shape, slightly fatter, inside out
inkMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * (.007 + .0011 * min(30., length((modelViewMatrix * vec4(position, 1.)).xyz)));'); };
const rim = (m, k = .5) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += (diffuseColor.rgb * .7 + .12) * smoothstep(.55, .8, 1. - saturate(dot(normalize(vViewPosition), normal))) * ${k.toFixed(2)};\n#include <opaque_fragment>`); }; return m; };   // a crisp light edge on the players
const wind = { value: 0 };
const breeze = (m, amount, base = '1.') => { const was = snowing && m.isMeshToonMaterial ? m.onBeforeCompile : null; m.onBeforeCompile = sh => { was?.call(m, sh); sh.uniforms.wind = wind; sh.vertexShader = 'uniform float wind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat gust = sin(wind * 1.7 + instanceMatrix[3].x * .21 + instanceMatrix[3].z * .16) + .45 * sin(wind * 3.9 + instanceMatrix[3].z * .7); transformed += vec3(gust, 0., gust * .6) * ${amount} * ${base};`); }; m.customProgramCacheKey = () => 'breeze' + (was ? 'snow' : '') + amount + base; return m; };
const ink = m => { const o = new THREE.Mesh(m.geometry, inkMat); o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.copy(m.scale); m.parent.add(o); return o; };
THREE.InstancedMesh.prototype.setMatrixAt = function (i, m) { const a = this.instanceMatrix.array, e = m.elements; for (let k = 0, o = i * 16; k < 16; k++) a[o + k] = e[k]; };      // written out: browsers do not always speed up the library's own, and the crowd does this hundreds of times a frame
const mesh = (geo, material, x=0, y=0, z=0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const maxAniso = renderer.capabilities.getMaxAnisotropy();

// The whole pitch is one painted texture: mowing stripes, end zones, lines and lettering.
const PPM = teamSize > 3 ? 34 : 40, pitchW = FIELD.width + FIELD.apron * 2, pitchL = backZ * 2 + FIELD.apron * 2;
const [pitchCanvas, g] = canvas2d(pitchW * PPM, pitchL * PPM);
const pitchTex = new THREE.CanvasTexture(pitchCanvas);
pitchTex.colorSpace = THREE.SRGBColorSpace; pitchTex.anisotropy = maxAniso;
// Whose ground is this? The host's badge is painted at midfield, its flags stand behind the end zones and its name is on the boards. Finals and cups are on neutral ground
const HOST = match ? [match.us, match.foe][VENUE.host] || null : null, SIDES = match ? [match.us, match.foe] : [null, null], onto = c => lumOf(c) > 176 ? '#1b2350' : '#fffdf2', hasMark = T => !!T && (!!T.flag || Number.isInteger(T.logo) && !!MARKS24[T.logo]);
function paintMark(k, T, c, x, y, s) { k.save(); k.translate(x, y); if (T.flag) { k.scale(s / 100, s / 100); paintFlag(k, 0, 0, 100, 66, T.flag); } else paintBadge(k, 0, 0, s, c, T.logo, T.second && farFrom(T.second, c) > 110 ? T.second : '#fffdf2'); k.restore(); }
function paintPitch() {
  g.setTransform(PPM, 0, 0, PPM, pitchCanvas.width / 2, pitchCanvas.height / 2);   // now drawing in metres, x and z
  g.fillStyle = COLORS.rough; g.fillRect(-pitchW/2, -pitchL/2, pitchW, pitchL);
  const stripes = 18, sh = backZ * 2 / stripes;
  for (let i = 0; i < stripes; i++) { g.fillStyle = i % 2 ? COLORS.grassA : COLORS.grassB; g.fillRect(-halfW, -backZ + i * sh, FIELD.width, sh + .05); }
  const lanes = 8, lw = FIELD.width / lanes; g.fillStyle = SNOW && !STREET ? 'rgba(110,150,225,.07)' : PARK || BIG ? 'rgba(240,255,150,.13)' : 'rgba(255,255,255,.05)'; for (let i = 0; i < lanes; i += 2) g.fillRect(-halfW + i * lw, -backZ, lw, backZ * 2);      // mown both ways, so it checks
  if (HOST && hasMark(HOST) && !STREET) {                     // the host's badge, rolled on with a big brush: a little grass shows through
    const c = VENUE.host ? COLORS.away : COLORS.home; g.save(); g.globalAlpha = .5; g.strokeStyle = '#fffef0'; g.lineWidth = .3; g.beginPath(); g.arc(0, 0, 5.3, 0, 7); g.stroke(); g.globalAlpha = .34; g.fillStyle = '#fffef0'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.globalAlpha = .86; paintMark(g, HOST, c, 0, 0, 7.4); g.restore();
  } else {
  g.save(); g.globalAlpha = .3; g.strokeStyle = g.fillStyle = '#fffef0'; g.lineWidth = .28; g.beginPath(); g.arc(0, 0, 4.2, 0, 7); g.stroke(); g.lineWidth = .14; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.stroke();      // a big disc mown into midfield
  g.beginPath(); g.ellipse(0, 0, 2.3, 1.25, -.35, 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = COLORS.grassB; g.lineWidth = .13; g.beginPath(); g.ellipse(0, -.08, 1.65, .82, -.35, 0, 7); g.stroke(); g.restore(); }
  if (STREET) {                                              // the court: a brush stroke across the middle and loose shapes, like a paper cup from 1994
    const zig = (dx, dz, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 14; i++) { const x = -halfW + 2.2 + (FIELD.width - 4.4) * i / 14 + dx, z = (i % 2 ? 1 : -1) * (2.1 + .8 * Math.sin(i * 1.7)) + dz; i ? g.lineTo(x, z) : g.moveTo(x, z); } g.stroke(); };
    zig(0, 0, 2.3, '#5a37b8'); zig(.5, .55, 1.1, '#7a52e0'); zig(.2, -.5, .32, '#ffffff'); zig(-.2, 1.25, .22, '#ff8fc4');
    for (let i = 0; i < 34; i++) { const x = (rand() - .5) * (FIELD.width - 4), z = (rand() < .5 ? -1 : 1) * (7 + rand() * (goalZ - 10)), k = i % 4; g.save(); g.translate(x, z); g.rotate(rand() * 6); g.globalAlpha = .75; g.fillStyle = g.strokeStyle = ['#ffd23a', '#ff8fc4', '#7a52e0', '#ffffff'][(i >> 2) % 4]; g.lineWidth = .16; g.beginPath(); if (k === 0) { g.moveTo(0, -.5); g.lineTo(.45, .35); g.lineTo(-.45, .35); g.closePath(); g.fill(); } else if (k === 1) { g.arc(0, 0, .32, 0, 7); g.stroke(); } else if (k === 2) { for (let q = 0; q < 5; q++) g[q ? 'lineTo' : 'moveTo'](q * .32 - .64, q % 2 ? .16 : -.16); g.stroke(); } else { g.moveTo(-.4, 0); g.lineTo(.4, 0); g.moveTo(0, -.4); g.lineTo(0, .4); g.stroke(); } g.restore(); } }
  if (BEACH || SNOW && !STREET) for (let i = 0; i < 1500; i++) { const x = (rand() - .5) * pitchW, z = (rand() - .5) * pitchL, a = rand() * 6.28; g.save(); g.translate(x, z); g.rotate(a); g.fillStyle = SNOW ? 'rgba(92,120,190,.2)' : 'rgba(150,100,45,.2)'; for (let q = 0; q < 3; q++) { g.beginPath(); g.ellipse(q % 2 ? .1 : -.1, q * .62, .055, .14, 0, 0, 7); g.fill(); } g.restore(); }      // footprints
  for (const [side, color] of [[-1, COLORS.home], [1, COLORS.away]]) {
    g.save(); g.scale(-side, -side); g.translate(0, -(goalZ + FIELD.endZone / 2));    // each end reads correctly when attacked
    g.globalAlpha = BEACH ? .74 : .9; g.fillStyle = color; g.fillRect(-halfW, -FIELD.endZone / 2, FIELD.width, FIELD.endZone);
    g.save(); g.beginPath(); g.rect(-halfW, -FIELD.endZone / 2, FIELD.width, FIELD.endZone); g.clip(); g.globalAlpha = .13; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;      // diagonal stripes
    for (let x = -halfW - 24; x < halfW + 24; x += 4.2) { g.beginPath(); g.moveTo(x, FIELD.endZone / 2); g.lineTo(x + FIELD.endZone, -FIELD.endZone / 2); g.stroke(); } g.restore();
    g.globalAlpha = .55; g.strokeStyle = '#fffdf2'; g.lineWidth = .16; g.strokeRect(-halfW + .9, -FIELD.endZone / 2 + .9, FIELD.width - 1.8, FIELD.endZone - 1.8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; const T = SIDES[side < 0 ? 0 : 1], tall = Math.min(7.4, FIELD.endZone * .56), big = hasMark(T) ? tall * .95 : 0, room = FIELD.width - 4 - (big ? big * 2 + 2.4 : 0), words = T ? T.nick.toUpperCase() : 'STALL 10';
    g.font = `800 ${tall}px "Barlow Condensed",Impact,sans-serif`; const wide = Math.min(room, g.measureText(words).width); g.globalAlpha = .3; g.fillStyle = '#10173f'; g.fillText(words, .2, tall * .07 + .24, room); g.globalAlpha = .95; g.fillStyle = onto(color); g.fillText(words, 0, tall * .07, room);
    if (big) for (const e of [-1, 1]) paintMark(g, T, T.flag ? color : mixHex(color, '#0d1436', .22), e * (wide / 2 + big * .5 + 1.2), 0, big);
    g.restore();
  }
  g.lineCap = 'round';
  g.lineCap = 'butt';
  for (let i = 0; i < 4500; i++) {                                                 // grass flecks over grass and paint alike
    if (STREET) { g.fillStyle = rand() > .35 ? 'rgba(40,44,60,.22)' : 'rgba(255,255,255,.12)'; g.fillRect((rand() - .5) * pitchW, (rand() - .5) * pitchL, .03 + rand() * .12, .03 + rand() * .12); continue; }      // worn paint
    if (BEACH) { g.fillStyle = rand() > .5 ? 'rgba(255,250,225,.16)' : 'rgba(170,115,50,.1)'; g.fillRect((rand() - .5) * pitchW, (rand() - .5) * pitchL, .3 + rand() * .7, .04 + rand() * .05); continue; }
    if (SNOW) { const r = i % 9 ? .03 + rand() ** 3 * .3 : .5 + rand() * .9; g.fillStyle = i % 9 ? 'rgba(250,252,255,.55)' : 'rgba(120,150,215,.045)'; g.beginPath(); g.ellipse((rand() - .5) * pitchW, (rand() - .5) * pitchL, r, r * (.35 + rand() * .5), rand() * 3, 0, 7); g.fill(); continue; }      // drifts
    g.fillStyle = rand() > .5 ? 'rgba(255,255,190,.07)' : 'rgba(20,60,20,.09)';
    g.fillRect((rand() - .5) * pitchW, (rand() - .5) * pitchL, .07, .2 + rand() * .22);
  }
  if (SNOW && STREET) for (let i = 0; i < 2600; i++) {         // the court is swept, but it keeps snowing: thick along the edges, thin in the middle
    const edge = rand() < .62, long = rand() < .7, x = edge && long ? (rand() < .5 ? -1 : 1) * (pitchW / 2 - rand() ** 2 * (FIELD.apron + 3.2)) : (rand() - .5) * pitchW, z = edge && !long ? (rand() < .5 ? -1 : 1) * (pitchL / 2 - rand() ** 2 * (FIELD.apron + 3.2)) : (rand() - .5) * pitchL, r = edge ? .25 + rand() * .9 : .04 + rand() ** 3 * .5;
    g.fillStyle = edge ? `rgba(240,246,255,${.3 + rand() * .45})` : `rgba(240,246,255,${.12 + rand() * .4})`; g.beginPath(); g.ellipse(x, z, r, r * (.4 + rand() * .6), rand() * 3, 0, 7); g.fill(); }
  g.strokeStyle = SNOW && !STREET ? '#2348c8' : '#fffef5'; g.lineWidth = SNOW ? .22 : .2;      // lines swept clear and sprayed blue, so they show on white
  g.strokeRect(-halfW, -backZ, FIELD.width, backZ * 2);
  g.beginPath(); for (const z of [-goalZ, goalZ]) { g.moveTo(-halfW, z); g.lineTo(halfW, z); } g.stroke();
  g.beginPath(); for (const z of [-goalZ + FIELD.brick, goalZ - FIELD.brick]) { g.moveTo(-.4, z - .4); g.lineTo(.4, z + .4); g.moveTo(.4, z - .4); g.lineTo(-.4, z + .4); } g.stroke(); // brick marks
  pitchTex.needsUpdate = true;
}
paintPitch();
const displayFont = document.fonts?.load('800 40px "Barlow Condensed"'); document.fonts?.load('40px "Titan One"').catch(() => {}); document.fonts?.load('40px "UnifrakturCook"').catch(() => {});
displayFont?.then(f => { if (f.length) { seed = 7; paintPitch(); } }).catch(() => {});

// Close-up grass detail, tiled over everything so the ground never looks flat
const [dc, dg] = canvas2d(512, 512);
for (let i = 0; i < 9000; i++) {
  const x = rand() * 512, y = rand() * 512, l = 7 + rand() * 13, a = (rand() - .5) * 1.1;
  if (SNOW && !STREET) { const r = .5 + rand() * 1.6; dg.fillStyle = rand() > .5 ? `rgba(255,255,255,${.1 + rand() * .3})` : `rgba(90,120,200,${.05 + rand() * .13})`; dg.fillRect(x, y, r, r); if (i < 200) { dg.strokeStyle = 'rgba(110,140,215,.09)'; dg.lineWidth = 5; dg.beginPath(); dg.moveTo(x - 30, y); dg.quadraticCurveTo(x, y - 9 * rand(), x + 30, y); dg.stroke(); } continue; }
  if (BEACH || STREET) { const r = .5 + rand() * (STREET ? 1.5 : 1.1); dg.fillStyle = rand() > .5 ? `rgba(255,255,240,${.08 + rand() * .2})` : `rgba(${STREET ? '20,24,40' : '120,75,30'},${.08 + rand() * .2})`; dg.fillRect(x, y, r, r); if (i < (BEACH ? 260 : 0)) { dg.strokeStyle = 'rgba(150,100,45,.1)'; dg.lineWidth = 3; dg.beginPath(); dg.moveTo(x - 26, y); dg.quadraticCurveTo(x, y - 7 * rand(), x + 26, y); dg.stroke(); } continue; }
  dg.strokeStyle = rand() > .5 ? `rgba(240,255,170,${.05 + rand() * .13})` : `rgba(15,50,10,${.06 + rand() * .16})`; dg.lineWidth = 1 + rand() * 1.4;
  for (const ox of [0, -512]) for (const oy of [0, -512]) { dg.beginPath(); dg.moveTo(x + ox, y + oy); dg.lineTo(x + ox + Math.sin(a) * l, y + oy + Math.cos(a) * l); dg.stroke(); }
}
const detailTex = new THREE.CanvasTexture(dc); detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.repeat.set(48, 48); detailTex.colorSpace = THREE.SRGBColorSpace; detailTex.anisotropy = maxAniso;
const soft = (inner, outer) => { const [c, k] = canvas2d(128, 128), gr = k.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); k.fillStyle = gr; k.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
const shadeTex = BEACH ? soft('rgba(74,40,18,1)', 'rgba(74,40,18,0)') : STREET ? soft('rgba(10,12,26,1)', 'rgba(10,12,26,0)') : SNOW ? soft('rgba(34,48,120,1)', 'rgba(34,48,120,0)') : soft('rgba(12,34,16,1)', 'rgba(12,34,16,0)');

// The light that falls on the ground: warmer and cooler patches in the grass, and on top of that cloud shadows by day, long evening light between the trees, or pools under the floodlights.
// ground9(where, how green) is what the ground's colour is multiplied by. The pitch, the rough round it and every blade of grass use the same one
const NIGHT9 = !!MOOD.dark, DUSK9 = VENUE.sky === 'sunset', LAMPS = [[-1, -.62], [1, -.62], [-1, .62], [1, .62]].map(([x, z]) => [x * (halfW + 15), z * backZ]), GROUND9 = `
float h9(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
float n9(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h9(i), h9(i + vec2(1., 0.)), f.x), mix(h9(i + vec2(0., 1.)), h9(i + 1.), f.x), f.y); }
vec3 ground9(vec2 w, float green) {
  float broad = n9(w * .05 + 3.) * .6 + n9(w * .17 + 40.) * .4, fine = n9(w * .9 + 7.); vec3 k = mix(vec3(1.), mix(vec3(.80, .915, .90), vec3(1.05, 1.0, .82), smoothstep(.2, .8, broad)) * (.95 + .1 * fine), green * ${SNOW ? '.0' : '1.'});
${SNOW ? `  { vec2 q = w * .15 + vec2(3., 9.); float dr = n9(q) * .62 + n9(q * 2.6) * .38, dr2 = n9(q + vec2(.13, -.06)) * .62 + n9(q * 2.6 + vec2(.34, -.16)) * .38, near9 = 1. - smoothstep(.4, 1.1, fwidth(w.x) * 22.); vec2 c9 = floor(w * 22.); k *= mix(vec3(.80, .875, .985), vec3(1.), smoothstep(.30, .62, dr)) * (1. + clamp((dr - dr2) * 1.5, -.12, .06))${MOOD.dark ? ' * vec3(.80, .83, .88)' : ''};
    k += near9 * step(.9965, h9(c9)) * (.25 + .75 * step(.6, fract(h9(c9 + 5.) + wind * .35))) * .9; }      // drifts with a blue side, and crystals that catch the light\n` : ''}${BEACH ? `  { float ph = w.y * 6.2 + w.x * 1.9 + n9(w * .33) * 9., thin = 1. - smoothstep(.5, 1.8, fwidth(ph)), where = smoothstep(.36, .62, n9(w * .1 + 11.)); k *= mix(vec3(.94, .905, .90), vec3(1.06, 1.04, .98), smoothstep(.25, .75, broad)) * (1. + (.085 * sin(ph) + .035 * sin(ph * 2.1 + 1.)) * where * thin); }      // ripples the wind left in the sand, and lower, damper stretches
` : ''}  ${NIGHT9 ? `float pool = 0.; ${LAMPS.map(([x, z]) => `pool += exp(-dot(w - vec2(${(x * .42).toFixed(1)}, ${z.toFixed(1)}), w - vec2(${(x * .42).toFixed(1)}, ${z.toFixed(1)})) * .0058);`).join(' ')} k *= mix(${BEACH ? 'vec3(.46, .56, .98), vec3(1.2, 1.02, .90)' : 'vec3(.66, .73, .92), vec3(1.16, 1.15, 1.08)'}, min(1., pool));`
  : DUSK9 ? `vec2 to = vec2(${(MOOD.sun[0] / Math.hypot(MOOD.sun[0], MOOD.sun[2])).toFixed(4)}, ${(MOOD.sun[2] / Math.hypot(MOOD.sun[0], MOOD.sun[2])).toFixed(4)}); float along = dot(w, to), across = dot(w, vec2(-to.y, to.x)), reach = smoothstep(-${(halfW * 1.3).toFixed(1)}, ${(halfW * 1.1).toFixed(1)}, along);
  float crowns = n9(vec2(across * .16 + 5., along * .022)) * .68 + n9(vec2(across * .47, along * .05 + 9.)) * .32, dim = smoothstep(.40, .60, crowns) * (.2 + .8 * reach); k *= mix(vec3(1.17, 1.06, .86), vec3(.60, .63, .86), dim * ${PARK ? '.85' : '.4'});`
  : `vec2 drift = w * .02 + vec2(wind * .011, wind * .004); float cloud = smoothstep(.5, .72, n9(drift) * .66 + n9(drift * 2.7 + 20.) * .34); k *= mix(vec3(1.03, 1.02, 1.), vec3(.70, .78, .92), cloud * ${WET || SNOW ? '.25' : BIG ? '.0' : '.62'});${BIG && !WET && !SNOW ? ` float roof = ${(-halfW + (teamSize > 3 ? 7 : 5)).toFixed(1)} + .5 * sin(w.y * .06); k *= mix(vec3(1.03, 1.02, 1.), vec3(.45, .54, .80), 1. - smoothstep(roof - .35, roof + .35, w.x));` : ''}`}
  return k; }
`;
const lit9 = m => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.wind = wind; sh.vertexShader = 'varying vec2 vW9;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW9 = (modelMatrix * vec4(position, 1.)).xz;');
  sh.fragmentShader = 'varying vec2 vW9;\nuniform float wind;\n' + GROUND9 + sh.fragmentShader.replace('uniform float wind;\n', '').replace('#include <opaque_fragment>', 'outgoingLight *= ground9(vW9, smoothstep(.02, .16, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)));\n' + (SNOW ? '' : 'float most9 = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (most9 > .92) outgoingLight *= (.92 + (most9 - .92) * .3) / most9;\n') + '#include <opaque_fragment>'); }; const key = m.customProgramCacheKey; m.customProgramCacheKey = () => 'lit9' + key.call(m); return m; };
// In tiles of about 8 m: as two huge triangles, half the pitch could vanish from some camera positions
const flat = (w, l, material, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, Math.ceil(w / 8), Math.ceil(l / 8)), material); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
flat(500, 500, lit9(mat(COLORS.rough)), -.03);
const pitchMat = mat('#fff', { map: pitchTex });
pitchMat.onBeforeCompile = sh => { sh.uniforms.wind = wind; sh.fragmentShader = 'uniform float wind;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `vec2 at = vMapUv * vec2(${pitchW.toFixed(1)}, ${pitchL.toFixed(1)});
  float gust = sin(at.x * .2 + at.y * .13 - wind * .9 + 1.4 * sin(at.y * .11 + wind * .2)) * .5 + .5, green = smoothstep(.04, .2, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
  outgoingLight *= 1. + green * (.13 * smoothstep(.72, .9, gust) - .02);\n#include <opaque_fragment>`); };      // bands of light roll over the grass with the wind
lit9(pitchMat); flat(pitchW, pitchL, pitchMat, 0);
flat(150, 150, mat('#fff', { map: detailTex, transparent: true, opacity: .3, depthWrite: false }), .004).renderOrder = -2;

// Real blades of grass round the action. One patch of tufts that wraps along with play; each blade takes its colour from the painted pitch under it, so lines and end zones are painted grass
const TURF = { n: 56000, size: 34, at: { value: new THREE.Vector2() }, wide: { value: 1 } }, turf = (() => {
  const G = new THREE.InstancedBufferGeometry(), v = [], tipAt = []; for (let b = 0; b < 3; b++) { const a = b * 2.2 + .4, x = Math.cos(a) * .028, z = Math.sin(a) * .028, w = .0095, dx = Math.cos(a * 1.7), dz = Math.sin(a * 1.7); v.push(x - w * dx, 0, z - w * dz, x + w * dx, 0, z + w * dz, x * 2.1, 1 - .22 * b, z * 2.1); tipAt.push(0, 0, 1); }
  G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, 1, 0]).flat(), 3)); G.setAttribute('tip', new THREE.Float32BufferAttribute(tipAt, 1));
  const seat = new Float32Array(TURF.n * 4); for (let i = 0; i < TURF.n; i++) seat.set([rand() * TURF.size, rand() * TURF.size, rand() * 6.283, rand()], i * 4); G.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 4)); G.instanceCount = TURF.n;
  const m = mat('#fff', { side: THREE.DoubleSide }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { wind, at: TURF.at, wide: TURF.wide, pitchMap: { value: pitchTex } });
    sh.vertexShader = `uniform float wind, wide; uniform vec2 at; uniform sampler2D pitchMap; attribute float tip; attribute vec4 seat; centroid varying vec3 vTurf;\n${GROUND9}` + sh.vertexShader.replace('#include <begin_vertex>', `vec2 spot = mod(seat.xy - at, ${TURF.size.toFixed(1)}) - ${(TURF.size / 2).toFixed(1)}; float edge = max(abs(spot.x), abs(spot.y)); spot += at;
  float grow = (1. - smoothstep(${(TURF.size * .33).toFixed(1)}, ${(TURF.size * .49).toFixed(1)}, edge)), tall = (.036 + .034 * seat.w) * grow, cs = cos(seat.z), sn = sin(seat.z), band = step(.5, fract((spot.y + ${backZ.toFixed(1)}) / ${(backZ * 4 / 18).toFixed(4)}));
  float gust = sin(spot.x * .2 + spot.y * .13 - wind * .9 + 1.4 * sin(spot.y * .11 + wind * .2)) * .5 + .5, sway = .35 * sin(wind * 3.1 + spot.x * 1.3 + spot.y * .9) * gust;
  vec3 transformed = vec3((position.x * cs - position.z * sn) * wide * (.6 + .4 * grow) + spot.x, position.y * tall, (position.x * sn + position.z * cs) * wide * (.6 + .4 * grow) + spot.y);
  transformed.x += tip * tall * (.35 * sn + sway); transformed.z += tip * tall * ((band - .5) * .9 + .3 * cs);
  vec2 uvAt = vec2(spot.x / ${pitchW.toFixed(2)} + .5, .5 - spot.y / ${pitchL.toFixed(2)}); vec3 paint = texture2D(pitchMap, uvAt).rgb; float green = smoothstep(.02, .2, paint.g - max(paint.r, paint.b));
  vTurf = paint * mix(mix(.95, .84, green), 1.03 + green * (.17 + .24 * seat.w + .14 * smoothstep(.72, .9, gust)), tip) * mix(1., .97 + .07 * fract(seat.w * 7.3), green) * ground9(spot, green);`);
    sh.fragmentShader = 'centroid varying vec3 vTurf;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= clamp(vTurf, .02, 1.6);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); };      // both sides of a blade catch the light like the ground does
  const o = new THREE.Mesh(G, m); o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; })();
// At night every tower throws a shadow of its own: a soft streak away from each lamp, fainter than the main one
const lampShade = NIGHT9 ? (() => { const [c, k] = canvas2d(64, 128), im = k.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = 1 - y / 127, w = .3 + .16 * Math.sin(Math.min(1, u * 1.3) * 3), e = Math.abs(x / 63 - .5) / w; im.data[(y * 64 + x) * 4 + 3] = 255 * Math.max(0, 1 - e * e) ** 1.4 * Math.min(1, u * 12) * (1 - u) ** 1.25; } k.putImageData(im, 0, 0);
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#071a1c', transparent: true, opacity: .46, depthWrite: false }), 64); o.frustumCulled = false; o.renderOrder = -1; o.count = 0; scene.add(o); return o; })() : null, STREAK = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
function drawStreaks(list) {
  if (!lampShade) return; const [m, at, turn, size, upward] = STREAK; let n = 0; lampShade.visible = !den.on;
  for (const p of list) for (const [x, z] of LAMPS) { if (n >= 64 || p.root?.visible === false) break; const dx = p.pos.x - x, dz = p.pos.z - z, d = Math.hypot(dx, dz), long = Math.min(4.2, 1.8 * d / 20); if (dx * sunDir.x + dz * sunDir.z < -.5 * d) continue;      // the lamp behind the real shadow has done its job already
    lampShade.setMatrixAt(n++, m.compose(at.set(p.pos.x, .014, p.pos.z), turn.setFromAxisAngle(upward, Math.atan2(-dx, -dz)), size.set(.78, 1, long))); }
  lampShade.count = n; lampShade.instanceMatrix.needsUpdate = true;
}
function drawTurf() { drawStreaks(all); puffy.rotation.y = wind.value * .0016; const far = camera.position.distanceTo(cam.focus); TURF.at.value.set(cam.focus.x, cam.focus.z); TURF.wide.value = THREE.MathUtils.clamp(far / 9, .9, 2.4); turf.visible = !den.on && far < 42 && (PARK || BIG) && !SNOW; turf.geometry.instanceCount = Math.round(TURF.n * [1, .7, .45, .25][quality]); }

// Sky: a painted dome that travels with the camera, and hills on the horizon
const [skyC, sk] = canvas2d(2048, 1024);
{ const gr = sk.createLinearGradient(0, 0, 0, 512); (MOOD.at || [0, .42, .74, .93, 1]).forEach((k, i) => gr.addColorStop(k, MOOD.grad[i])); sk.fillStyle = gr; sk.fillRect(0, 0, 2048, 1024);
  const sunX = ((Math.atan2(sunDir.z, -sunDir.x) / (Math.PI * 2) + 1) % 1) * 2048, sunY = (.5 - Math.asin(sunDir.y) / Math.PI) * 1024, H3 = MOOD.halo; if (MOOD.dark) for (let i = 0; i < 400; i++) { const y = 20 + rand() ** .7 * 430, r = .5 + rand() ** 6 * 1.7; sk.fillStyle = `rgba(${rand() < .2 ? '255,226,190' : '225,235,255'},${(.1 + .25 * rand()) * (1 - y / 520)})`; sk.beginPath(); sk.arc(rand() * 2048, y, r, 0, 7); sk.fill(); }
  for (const [r, c] of MOOD.dark ? [[210, `rgba(${H3},.2)`], [80, `rgba(${H3},.35)`], [27, 'rgba(255,253,240,1)']] : [[430, `rgba(${H3},.36)`], [190, `rgba(${H3},.5)`], [62, 'rgba(255,253,235,1)']]) for (const o of [-2048, 0, 2048]) { const q = sk.createRadialGradient(sunX + o, sunY, r * (r < 70 ? .72 : 0), sunX + o, sunY, r); q.addColorStop(0, c); q.addColorStop(1, `rgba(${H3},0)`); sk.fillStyle = q; sk.fillRect(sunX + o - r, sunY - r, r * 2, r * 2); }
  sk.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = rand() * 2048, y = 90 + rand() * 150, l = 60 + rand() * 170; sk.strokeStyle = MOOD.dark ? `rgba(140,165,255,${.03 + rand() * .04})` : MOOD === SKIES.sunset ? `rgba(255,190,150,${.12 + rand() * .2})` : `rgba(255,255,255,${.08 + rand() * .12})`; sk.lineWidth = 3 + rand() * 9; sk.beginPath(); sk.moveTo(x, y); sk.quadraticCurveTo(x + l * .5, y - 14, x + l, y - 4); sk.stroke(); } }      // wisps, high up
const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
const sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -5; scene.add(sky);

if (MOOD.dark && !(WET > 0)) {      // stars: sharp points that twinkle, more of them along a pale band
  const n = 1200, P = [], K = [], up = new THREE.Vector3(.35, .55, -.76).normalize(), v = new THREE.Vector3(); let sd = 99; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { do v.set(rnd() * 2 - 1, rnd() ** 1.5 * .95 + .05, rnd() * 2 - 1); while (v.length() > 1 || v.length() < .2 || v.normalize().y < .07 || (i % 2 && Math.abs(v.dot(up)) > .32 * (.4 + rnd()))); P.push(v.x * 325, v.y * 325, v.z * 325); K.push(rnd() ** 3.2, rnd() * 6.3, rnd()); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('k', new THREE.Float32BufferAttribute(K, 3));
  const o = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { wind, dpr: { value: 1 } }, vertexShader: `attribute vec3 k; uniform float wind, dpr; varying vec4 vC; void main() { vec4 q = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = q; gl_Position.z = q.w * .99995; gl_PointSize = (3. + 3.2 * k.x) * dpr; float tw = .72 + .28 * sin(wind * (1.2 + 2. * k.z) + k.y); vC = vec4(mix(vec3(.75, .86, 1.), vec3(1., .86, .68), step(.78, k.z)), (.8 + .2 * k.x) * tw * smoothstep(.04, .2, normalize(position).y)); }`,
    fragmentShader: `varying vec4 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC.rgb * (1. + 1.2 * exp(-d * d * 5.)), vC.a * (1. - smoothstep(.45, 1., d))); }` }));
  o.frustumCulled = false; o.renderOrder = -4.5; o.onBeforeRender = r => { o.material.uniforms.dpr.value = r.getPixelRatio() * Math.max(.62, innerHeight / 900); }; sky.add(o);
}

// Clouds: real shapes a few hundred metres away, lit by the same sun, drifting slowly. They always count as "far", behind the hills and out of reach of the floodlights
const puffy = (() => {
  const g = new THREE.Group(); g.name = 'clouds'; let sd = 4242 + (BIG ? 9 : 0) + (BEACH ? 77 : 0) + (STREET ? 150 : 0); const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, list = [[], [], [], []], sunA = Math.atan2(sunDir.z, sunDir.x), wet = WET > 0;
  const put = (a, up, half, fade, k) => { const D = 305, e = up * Math.PI / 180, o = new THREE.Object3D(); o.position.set(Math.cos(a) * Math.cos(e) * D, Math.sin(e) * D, Math.sin(a) * Math.cos(e) * D); o.rotation.y = -a + Math.PI / 2 + (rnd() - .5) * .5 + (rnd() < .5 ? Math.PI : 0); o.scale.set(half * (.92 + .2 * rnd()), half * (.86 + .25 * rnd()), half); o.updateMatrix(); list[k].push([o.matrix, fade]); };
  const round = (n, up0, up1, h0, h1, fade, kinds) => { for (let i = 0; i < n; i++) { const a = (i + .15 + .7 * rnd()) / n * Math.PI * 2, up = up0 + (up1 - up0) * rnd(), near = Math.abs(Math.atan2(Math.sin(a - sunA), Math.cos(a - sunA))); if (near < .3 && Math.abs(up - Math.asin(sunDir.y) * 57.3) < 13) continue; put(a, up, h0 + (h1 - h0) * rnd(), fade, kinds[Math.floor(rnd() * kinds.length)]); } };
  round(12, 5, 8, 20, 34, .5, [2, 0, 1]); round(wet ? 13 : 9, 12, 17, 40, 62, .14, [0, 2, 1]); round(wet ? 11 : 6, 27, 44, 50, 80, 0, [0, 1, 2]); round(8, 14, 30, 12, 20, .1, [3, 1]);
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { sun: { value: sunDir }, lit: { value: new THREE.Color(MOOD.cloud[1]) }, dim: { value: new THREE.Color(MOOD.cloud[0]) }, low: { value: new THREE.Color(MOOD.grad[3]) }, halo: { value: new THREE.Color(`rgb(${MOOD.halo})`) }, night: { value: MOOD.dark ? 1 : 0 }, wet: { value: wet ? 1 : 0 } },
    vertexShader: `attribute float open, fade; varying vec3 vN, vW; varying float vO, vF, vY; void main() { mat3 k = mat3(instanceMatrix); vN = normalize(mat3(modelMatrix) * (k * (normal / vec3(dot(k[0], k[0]), dot(k[1], k[1]), dot(k[2], k[2]))))); vec4 w = modelMatrix * (instanceMatrix * vec4(position, 1.)); vW = w.xyz - cameraPosition; vO = open; vF = fade; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * (.9996 + .0003 * clamp((length(vW) - 200.) / 200., 0., 1.)); }`,
    fragmentShader: `uniform vec3 sun, lit, dim, low, halo; uniform float night, wet; varying vec3 vN, vW; varying float vO, vF, vY; void main() { vec3 n = normalize(vN), eye = normalize(-vW); float l = dot(n, sun), toSun = max(0., dot(-eye, sun)), rim = 1. - max(0., dot(n, eye));
      float t = l * .5 + n.y * .3 + vO * .5 + min(vY, .9) * .2 - .12, a = smoothstep(.16, .44, t) * .55 + smoothstep(.5, .78, t) * .45; vec3 c = mix(dim, lit, a); c = mix(c, mix(dim, low, .2), smoothstep(.25, -.7, n.y) * .75);
      c += halo * (pow(toSun, 6.) * .3 + pow(toSun, 26.) * .5) * (.25 + .75 * pow(rim, 1.6)) * (1. - wet); c += lit * pow(rim, 3.) * .12 * (1. - night * .3); c = mix(c, low, vF); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  list.forEach((at, k) => { if (!at.length) return; const S = cloudShape(k), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(S.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(S.N, 3)); G.setAttribute('open', new THREE.BufferAttribute(S.A, 1)); G.setIndex(new THREE.BufferAttribute(S.I, 1)); G.setAttribute('fade', new THREE.InstancedBufferAttribute(new Float32Array(at.map(q => q[1])), 1));
    const o = new THREE.InstancedMesh(G, m, at.length); at.forEach((q, i) => o.setMatrixAt(i, q[0])); o.frustumCulled = false; o.renderOrder = -4; g.add(o); }); scene.add(g); return g; })();
const hills = []; if (!STREET) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + rand() * .2, sea = BEACH && Math.cos(a) < .1, d = 165 + rand() * 45, h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), mat((SNOW ? ['#dbe6fa', '#eef4ff', '#cfdcf5'] : ['#58c763', '#7fdc6a', '#49b86e'])[i % 3])); h.position.set(Math.cos(a) * d * (sea ? 1.35 : 1), -6, Math.sin(a) * d * (sea ? 1.35 : 1)); h.scale.set(42 + rand() * 25, 14 + rand() * 14, 42 + rand() * 20); if (sea) { h.scale.multiplyScalar(.62); h.visible = i % 3 === 0; } if (h.visible) hills.push(h); scene.add(h); }      // out at sea, a few islands

if (!STREET && !BIG) {      // little woods on the hills, so they look far away and not just round
  const at = [], v = new THREE.Vector3(), c = new THREE.Color(); let sd = 611; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (const h of hills) for (let g = 0; g < 5; g++) { const a0 = Math.atan2(-h.position.z, -h.position.x) + (rnd() - .5) * 2.6, q0 = .25 + .6 * rnd(), n = 5 + Math.floor(rnd() * 8); for (let i = 0; i < n; i++) { const a = a0 + (rnd() - .5) * .32, q = Math.min(.93, q0 + (rnd() - .5) * .14), k = 1.15 + 1.2 * rnd(); v.set(Math.cos(a) * q, Math.sqrt(1 - q * q), Math.sin(a) * q).multiply(h.scale).add(h.position); if (v.y > -1) at.push([v.x, v.y + k * .45, v.z, k, '#' + h.material.color.getHexString()]); } }
  const G = new THREE.IcosahedronGeometry(1, 2), m = new THREE.InstancedMesh(G, mat('#fff'), at.length), X = new THREE.Matrix4(), id = new THREE.Quaternion(), p = new THREE.Vector3(), k3 = new THREE.Vector3();
  at.forEach(([x, y, z, k, col], i) => { m.setMatrixAt(i, X.compose(p.set(x, y, z), id, k3.set(k, k * 1.12, k))); m.setColorAt(i, c.set(col).multiplyScalar(.74 + .16 * rnd())); }); m.frustumCulled = false; scene.add(m);
}

// Cones on the eight corners
const coneGeo = new THREE.ConeGeometry(.2, .42, 14), coneMat = mat('#ff7a1a');
for (const x of [-halfW, halfW]) for (const z of [-backZ, -goalZ, goalZ, backZ]) { const c = mesh(coneGeo, coneMat, x, .22, z); c.scale.setScalar(1.05); scene.add(c); ink(c); }

// Sideline: team tents, benches and coolers
if (PARK || BEACH) for (const [z, color] of [[-10, COLORS.home], [10, COLORS.away]]) {
  const tent = new THREE.Group(), x = -halfW - 9;
  const roof = mesh(new THREE.ConeGeometry(3.4, 1.4, 4), mat(color), 0, 3, 0); roof.rotation.y = Math.PI / 4; tent.add(roof);
  for (const px of [-2.2, 2.2]) for (const pz of [-2.2, 2.2]) tent.add(mesh(new THREE.CylinderGeometry(.05, .05, 2.4), mat('#f4f4ee'), px, 1.2, pz));
  tent.add(mesh(new THREE.BoxGeometry(.5, .1, 3.6), mat('#c98f55'), 1, .5, 0));
  for (const bz of [-1.5, 1.5]) tent.add(mesh(new THREE.BoxGeometry(.4, .45, .12), mat('#7b5a3a'), 1, .23, bz));
  tent.add(mesh(new THREE.BoxGeometry(.6, .5, .9), mat('#f4f4ee'), 2, .25, 2.6), mesh(new THREE.BoxGeometry(.64, .12, .94), mat(color), 2, .55, 2.6));
  tent.position.set(x, 0, z); scene.add(tent);
}

// Trees, kept well behind the ends so they never block the camera
const spots = [];
for (let tries = 0; PARK && spots.length < 95 && tries < 4000; tries++) {
  const x = (rand() - .5) * 165, z = (rand() - .5) * 230;
  if (Math.abs(x) < halfW + 15 && Math.abs(z) < backZ + 36) continue;
  if (spots.some(s => Math.hypot(s.x - x, s.z - z) < 5)) continue;
  spots.push({ x, z, s: .8 + rand() * .7 });
}
const trunkGeo = (() => { const G = new THREE.CylinderGeometry(.2, .3, 3.4, 10, 5), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 + 1.1 * Math.max(0, (-1 - y) / .7) ** 2 * (1 + .25 * Math.sin(Math.atan2(P.getZ(i), P.getX(i)) * 5)); P.setXYZ(i, P.getX(i) * k + .09 * Math.sin(y * 1.3), y, P.getZ(i) * k); } G.computeVertexNormals(); return G; })();
const trunks = new THREE.InstancedMesh(trunkGeo, mat('#a5673a'), spots.length);
const crownMat = breeze(SNOW ? settle(new THREE.MeshToonMaterial({ color: '#fff', gradientMap: steps, vertexColors: true, side: THREE.DoubleSide }), .02, .34) : mat('#fff', { vertexColors: true, side: THREE.DoubleSide }), '.035');
{ const was = crownMat.onBeforeCompile; crownMat.onBeforeCompile = (sh, r) => { was.call(crownMat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'); }; }      // the back of a leaf is lit like the crown it sits on
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const crowns = [0, 1, 2].map(k => { const mine = spots.map((t, i) => [t, i]).filter(q => (q[1] * 7 + 1) % 3 === k), A = crownShape(k), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(A.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(A.N, 3)); G.setAttribute('color', new THREE.BufferAttribute(A.C, 3)); G.setIndex(new THREE.BufferAttribute(A.I, 1));
  const m = new THREE.InstancedMesh(G, crownMat, mine.length); mine.forEach(([t], n) => { const kind = rand(), hue = kind < .1 ? .94 : kind < .18 ? .11 : .27 + rand() * .11, lit = kind < .18 ? .72 : .47 + rand() * .07, r = (2.35 + .35 * rand()) * t.s;      // mostly green, with some blossom and gold
    m.setMatrixAt(n, M.compose(P.set(t.x, (4.35 + (k === 1 ? .35 : 0)) * t.s, t.z), Q.setFromEuler(E.set((rand() - .5) * .16, rand() * 6.3, (rand() - .5) * .16)), S.set(r, r * (.94 + .12 * rand()), r))); m.setColorAt(n, C.setHSL(SNOW ? .4 + .12 * hue : hue, SNOW ? .42 : kind < .18 ? .85 : .68, SNOW ? .3 : lit + .06)); }); return m; });
spots.forEach((t, i) => trunks.setMatrixAt(i, M.compose(P.set(t.x, 1.7 * t.s, t.z), Q.setFromEuler(E.set(0, rand() * 6.3, 0)), S.setScalar(t.s))));
{ const under = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, opacity: .42, depthWrite: false }), spots.length); under.frustumCulled = false; under.renderOrder = -1;
  spots.forEach((t, i) => under.setMatrixAt(i, M.compose(P.set(t.x, .02, t.z), Q.identity(), S.setScalar(6.4 * t.s)))); scene.add(under); }
for (const m of [trunks, ...crowns]) { m.frustumCulled = false; scene.add(m); }

// Meadow around the pitch: grass tufts and daisies, all instanced
const tuftGeo = new THREE.BufferGeometry(), tv3 = [], tn = [];
for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .09, z = Math.sin(a) * .09, w = .035; tv3.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x * 2.4, .26 + .07 * (i % 2), z * 2.4); for (let j = 0; j < 3; j++) tn.push(0, 1, 0); }
tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(tv3, 3)); tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
const meadow = (geo, material, n, colour) => { if (!PARK) return; const im = new THREE.InstancedMesh(geo, material, n);
  for (let i = 0; i < n; i++) { let x, z; do { x = (rand() - .5) * (FIELD.width + 34); z = (rand() - .5) * (backZ * 2 + 52); } while (Math.abs(x) < pitchW / 2 - 1.5 && Math.abs(z) < pitchL / 2 - 1.5);
    im.setMatrixAt(i, M.compose(P.set(x, 0, z), Q.setFromEuler(E.set(0, rand() * 6, 0)), S.setScalar(.6 + rand() * .8))); im.setColorAt(i, colour()); }
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im); };
meadow(tuftGeo, breeze(mat('#fff', { side: THREE.DoubleSide }), '.05', 'step(.05, position.y)'), SNOW ? 1500 : 6500, () => C.setHSL(SNOW ? .2 + rand() * .1 : .26 + rand() * .07, SNOW ? .3 : .62, (SNOW ? .5 : .36) + rand() * .14));
const daisy = new THREE.CircleGeometry(.1, 7); daisy.rotateX(-Math.PI / 2); daisy.translate(0, .16, 0);
if (!SNOW) meadow(daisy, mat('#fff'), 700, () => C.set(['#ffffff', '#ffe14a', '#ff7fb0', '#ff9a3d', '#c08bff'][Math.floor(rand() * 5)]));

// Park fence
const fenceX = halfW + 13, fenceZ = backZ + 27, posts = [];
for (let x = -fenceX; x <= fenceX; x += fenceX / 8) posts.push([x, -fenceZ], [x, fenceZ]);
for (let z = -fenceZ + 4; z < fenceZ; z += 4) posts.push([-fenceX, z], [fenceX, z]);
if (PARK) { const post = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, 1.1, .14), mat('#ffffff'), posts.length); posts.forEach(([x, z], i) => post.setMatrixAt(i, M.makeTranslation(x, .55, z))); post.castShadow = true; post.frustumCulled = false; scene.add(post);
for (const y of [.5, .92]) for (const d of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(fenceX * 2, .09, .05), mat('#ffffff'), 0, y, d * fenceZ), mesh(new THREE.BoxGeometry(.05, .09, fenceZ * 2), mat('#ffffff'), d * fenceX, y, 0)); }

// Strings of pennants along the fence
if (PARK) { const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-.24, 0, 0, .24, 0, 0, 0, -.5, 0], 3)); tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const at = []; for (let z = -fenceZ + 1; z < fenceZ; z += .8) at.push([-fenceX, z, 1.57], [fenceX, z, 1.57]); for (let x = -fenceX + 1; x < fenceX; x += .8) at.push([x, -fenceZ, 0], [x, fenceZ, 0]);
  const flags = new THREE.InstancedMesh(tri, breeze(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), '.16', '-position.y'), at.length); flags.frustumCulled = false;
  at.forEach(([x, z, a], i) => { flags.setMatrixAt(i, M.compose(P.set(x, 1.16 - .1 * Math.abs(Math.sin(i * .19)), z), Q.setFromEuler(E.set(0, a, 0)), S.setScalar(1))); flags.setColorAt(i, C.set(['#ff4a2e', '#ffd23d', '#1c74ff', '#ffffff', '#ff7fb0', '#22c39a'][(i >> 1) % 6])); }); scene.add(flags); }

// Bleachers and spectators. They follow their own team: up with their arms in the air for a goal or a big play.
const STAND = { rows: 4, length: 15, x: halfW + 7.6, at: [-goalZ * .52, goalZ * .52] };
if (BIG) STAND.at = []; for (const z of STAND.at) for (let i = 0; i < STAND.rows; i++) { const x = STAND.x + i * .95, h = .42 + i * .42; scene.add(mesh(new THREE.BoxGeometry(.5, .1, STAND.length), mat(i % 2 ? '#ffd23d' : '#ff9a3d'), x, h, z), mesh(new THREE.BoxGeometry(.9, h - .06, STAND.length - .3), mat('#3f62c9'), x + .1, (h - .06) / 2, z)); }
const pick = list => list[Math.floor(rand() * list.length)], fans = [];
for (let i = 0; i < 14; i++) fans.push({ x: halfW + 5.2 + rand() * 1.1 * (BIG ? .4 : 1), z: (rand() - .5) * FIELD.length * 1.05, y: 0 });
for (let i = 0; i < 12; i++) fans.push({ x: -halfW - 5.8 - rand(), z: (i % 2 ? -10 : 10) + (rand() - .5) * 9, y: 0 });
for (const z of STAND.at) for (let r = 0; r < STAND.rows; r++) for (let i = 0; i < 17; i++) if (rand() < .82) fans.push({ x: STAND.x + r * .95, z: z + (i - 8) * .85 + (rand() - .5) * .2, y: .47 + r * .42, sit: true });
fans.forEach(f => { f.s = .86 + rand() * .13; f.off = rand() * 6; f.fun = .6 + rand() * .7; f.root = Math.floor(rand() * 2); });
const FN = fans.length, crowdOf = (geo, n = FN, more) => { const m = new THREE.InstancedMesh(geo, mat('#fff', more), n); m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; };
/* A fan is a few simple shapes joined up: shirt, sleeves, arms, head, face, hair or hat, trousers, shoes. Hips are the origin; heads and arms move on their own */
const joinGeo = list => { const v = [], nn = [], c = [], ix = []; for (const [g, color] of list) { const base = v.length / 3, A = g.attributes.position, N = g.attributes.normal; C.set(color || '#fff'); for (let i = 0; i < A.count; i++) { v.push(A.getX(i), A.getY(i), A.getZ(i)); nn.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(C.r, C.g, C.b); } for (const k of g.index.array) ix.push(base + k); }
  const o = new THREE.BufferGeometry(); o.setIndex(ix); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o; };
const hoops = (rows, seg = 14) => {                        // a rounded shape from hoops: [height, half width, half depth, shift forward]
  const v = [], ix = []; rows.forEach(([y, w, d, z = 0, x = 0]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); v.push(x + Math.sign(s) * Math.abs(s) ** .84 * w, y, z + Math.sign(k) * Math.abs(k) ** .84 * d); } });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const o = new THREE.BufferGeometry(); o.setIndex(ix); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.computeVertexNormals(); return o; };
const ballAt = (r, x, y, z, sx = 1, sy = 1, sz = 1, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z), dome = (r, drop, sx, sy, sz, y, z) => new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, drop).scale(sx, sy, sz).translate(0, y, z);
const leg4 = (s, sit) => sit ? [new THREE.CapsuleGeometry(.088, .3, 3, 9).rotateX(Math.PI / 2).translate(s * .095, 0, .2), new THREE.CylinderGeometry(.082, .086, .38, 9).translate(s * .1, -.2, .4)] : [hoops([[-.78, .086, .092, .005, s * .1], [-.62, .08, .084, 0, s * .098], [-.4, .086, .09, .005, s * .094], [-.12, .1, .112, 0, s * .086], [.04, .1, .115, 0, s * .078]], 10)];
const shoe4 = (s, sit) => { const y = sit ? -.4 : -.785, z = sit ? .44 : .045; return [new THREE.CapsuleGeometry(.05, .13, 3, 8).rotateX(Math.PI / 2).scale(.92, .8, 1).translate(s * .1, y, z)]; };
const shirtGeo = joinGeo([[hoops([[-.13, .178, .132], [-.05, .176, .13], [.14, .166, .118], [.32, .182, .12], [.44, .2, .114], [.51, .19, .1], [.555, .13, .08], [.585, .07, .066]])], [new THREE.TorusGeometry(.066, .012, 5, 12).rotateX(Math.PI / 2).translate(0, .578, 0), '#d8d8d8']]);
const headGeo = (() => { const g = new THREE.SphereGeometry(1, 16, 12), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), low = Math.max(0, -y), k = 1 - .3 * low ** 1.6; A.setXYZ(i, x * .112 * k, .185 + y * .152, z * .128 * (1 - .16 * low) + .012 * low); } g.computeVertexNormals();
  return joinGeo([[g], [new THREE.CylinderGeometry(.05, .058, .15, 9).translate(0, .015, -.012)], [ballAt(.021, 0, .165, .13, .8, 1.15, 1, 7, 5)], [ballAt(.026, -.11, .178, -.004, .5, 1.1, .8, 6, 5)], [ballAt(.026, .11, .178, -.004, .5, 1.1, .8, 6, 5)]]); })();
const faceGeo = joinGeo([-1, 1].flatMap(s => [[ballAt(.0225, s * .044, .2, .1115, 1, .86, .42, 8, 6), '#fbfaf5'], [ballAt(.0125, s * .044, .199, .1195, 1, 1.1, .5, 7, 5), '#1c1512'], [new THREE.BoxGeometry(.046, .01, .014).rotateZ(-s * .1).translate(s * .045, .236, .114), '#2b1b14']]).concat([[ballAt(.034, 0, .112, .106, 1, .5, .5, 9, 6), '#6d1f22'], [new THREE.BoxGeometry(.044, .011, .008).translate(0, .121, .121), '#ffffff']]));
const sleeveGeo = joinGeo([[hoops([[-.235, .074, .078], [-.2, .073, .076], [-.06, .066, .068], [.02, .056, .058], [.05, .02, .024]], 9)]]);
const armGeo = joinGeo([[new THREE.CylinderGeometry(.042, .037, .2, 8).translate(0, -.24, 0)], [ballAt(.039, 0, -.335, .002, 1, 1, 1, 8, 6)], [new THREE.CylinderGeometry(.038, .028, .22, 8).translate(0, -.11, 0).rotateX(-.42).translate(0, -.335, .002)], [ballAt(.042, 0, -.565, .108, .78, 1.15, .95, 8, 6)]]);
const HAIRDO = [joinGeo([[dome(1, 1.45, .122, .165, .138, .186, -.006)], [ballAt(.1, 0, .2, -.055, 1.12, 1.1, .9, 10, 7)]]), joinGeo([[dome(1, 1.5, .126, .17, .142, .186, -.006)], [hoops([[-.08, .095, .035, -.085], [.02, .118, .05, -.075], [.16, .126, .075, -.055], [.26, .1, .07, -.04]], 12)]]), joinGeo([[dome(1, 1.45, .121, .163, .137, .186, -.006)], [ballAt(.058, 0, .36, -.05)], [ballAt(.098, 0, .19, -.05, 1.1, 1, .85, 9, 6)]]),
  joinGeo([[ballAt(.178, 0, .262, -.03, 1.05, .94, 1, 14, 10)], [ballAt(.075, -.12, .19, -.045, 1, 1.2, 1, 8, 6)], [ballAt(.075, .12, .19, -.045, 1, 1.2, 1, 8, 6)]]), joinGeo([[dome(1, 1.5, .124, .15, .14, .2, -.006)], [new THREE.CylinderGeometry(.088, .094, .014, 12, 1, false, -Math.PI / 2, Math.PI).scale(1.05, 1, 1.25).translate(0, .222, .098), '#cfcfcf'], [ballAt(.014, 0, .35, -.006, 1, .7, 1, 6, 4)]]), joinGeo([[dome(1, 1.5, .126, .185, .142, .2, -.008)], [new THREE.TorusGeometry(.124, .021, 6, 16).rotateX(Math.PI / 2).scale(1, 1.1, 1.12).translate(0, .214, -.008), '#d4d4d4'], [ballAt(.034, 0, .392, -.008, 1, 1, 1, 8, 6)]])];
const fanBody = crowdOf(shirtGeo, FN, { vertexColors: true }), fanHead = crowdOf(headGeo), fanFace = crowdOf(faceGeo, FN, { vertexColors: true }), fanSleeves = crowdOf(sleeveGeo, FN * 2), fanArms = crowdOf(armGeo, FN * 2), pants = [crowdOf(joinGeo([...leg4(-1), ...leg4(1)].map(g => [g]))), crowdOf(joinGeo([...leg4(-1, 1), ...leg4(1, 1), hoops([[-.09, .15, .12], [.03, .17, .125]], 12)].map(g => [g])))], shoes4 = [crowdOf(joinGeo([...shoe4(-1), ...shoe4(1)].map(g => [g]))), crowdOf(joinGeo([...shoe4(-1, 1), ...shoe4(1, 1)].map(g => [g])))];
fanFace.instanceMatrix = fanHead.instanceMatrix; fanArms.instanceMatrix = fanSleeves.instanceMatrix; shoes4.forEach((m, i) => { m.instanceMatrix = pants[i].instanceMatrix; m.castShadow = false; }); fanFace.castShadow = fanSleeves.castShadow = false;
fans.forEach((f, i) => { const own = rand() < .62; f.team = own ? ['home', 'away'][f.root] : null; f.nerve = .12 + .6 * ((f.off * 7.3) % 1); f.e = 0; f.turn = 0; const tone = own ? [COLORS.home, COLORS.away][f.root] : pick(['#fbf7e6', '#ffc62e', '#1fc0a0', '#ff7fb0', '#a86bff', '#2b2f3d', '#8ed06a']), plain = own && rand() < .3 ? '#fbf7e6' : tone;
  C.set(plain); fanBody.setColorAt(i, C); C.set(rand() < .2 ? '#fbf7e6' : tone); fanSleeves.setColorAt(i * 2, C); fanSleeves.setColorAt(i * 2 + 1, C); C.set(pick(['#f2b98c', '#c77f4e', '#99592f', '#ffd0a6', '#6f452c', '#e0a070'])); fanHead.setColorAt(i, C); fanArms.setColorAt(i * 2, C); fanArms.setColorAt(i * 2 + 1, C);
  C.set(pick(['#33445c', '#5b5348', '#24303a', '#3f62c9', '#4f6a96', '#7d8aa0', '#6b7238', '#c9a26d'])); for (const m of pants) m.setColorAt(i, C); C.set(pick(['#fbf7e6', '#fbf7e6', '#2b2f3d', '#ff4a2e', '#1c74ff'])); for (const m of shoes4) m.setColorAt(i, C);
  f.style = SNOW && rand() < .72 ? HAIRDO.length - 1 : rand() < .06 ? -1 : Math.floor(rand() * HAIRDO.length); f.dye = f.style > 3 ? own && rand() < .7 ? tone : pick(['#1b2350', '#ff4a2e', '#ffd23a', '#22c39a', '#fbf7e6']) : pick(['#241d2b', '#3a2418', '#3a2418', '#7a4524', '#a5552c', '#e9b94c', '#1b1620', '#8e8f98']); });
const hairs = HAIRDO.map((geo, k) => { const who = fans.map((f, i) => i).filter(i => fans[i].style === k); if (!who.length) return null; const m = crowdOf(geo, who.length, { vertexColors: true }); m.castShadow = false; who.forEach((i, j) => m.setColorAt(j, C.set(fans[i].dye))); return { m, who }; }).filter(Boolean);
for (const m of [fanBody, fanHead, fanSleeves, fanArms, ...pants, ...hairs.map(h => h.m)]) { const o = new THREE.InstancedMesh(m.geometry, inkMat, m.count); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; scene.add(o); }
/* A few of them brought a sign from home */
const signs = []; { const lines = [['GO DEEP!', '#ff4a2e'], ['STALL 10', '#1c74ff'], ['LAY OUT!', '#1b2350'], ['CALL ME, 7', '#a8309a'], ['NICE GRAB', '#12755f'], ['HUCK IT!', '#ff4a2e']]; fans.filter((f, i) => i % (FN > 60 ? 17 : 5) === 3).slice(0, 6).forEach((f, i) => { const [c5, g] = canvas2d(256, 160), [text, ink5] = lines[i]; g.fillStyle = ['#fffdf2', '#ffe98a', '#ffffff'][i % 3]; g.fillRect(0, 0, 256, 160); const t5 = new THREE.CanvasTexture(c5), write = () => { g.save(); g.translate(128, 82); g.rotate((i % 2 ? 1 : -1) * .05); g.font = '800 68px "Barlow Condensed",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink5; g.fillText(text, 0, 0, 228); g.restore(); t5.needsUpdate = true; }; t5.colorSpace = THREE.SRGBColorSpace; write(); displayFont?.then(() => { g.fillRect(0, 0, 0, 0); g.fillStyle = ['#fffdf2', '#ffe98a', '#ffffff'][i % 3]; g.fillRect(0, 0, 256, 160); write(); }).catch(() => {});
  const o = new THREE.Group(); o.add(mesh(new THREE.BoxGeometry(.82, .5, .02), [mat('#e6dcc2'), mat('#e6dcc2'), mat('#e6dcc2'), mat('#e6dcc2'), mat('#cfccc4', { map: t5 }), mat('#e6dcc2')])); scene.add(o); f.sign = o; signs.push(o); }); }
const fanQ = new THREE.Quaternion();
const hype = { home: 0, away: 0, last: -9 };
function wow(size, side) {                                  // a big play. Its own fans get up, a few of the others admire it too
  const other = side === 'home' ? 'away' : 'home', now = performance.now() / 1000; hype[side] = Math.max(hype[side], size); hype[other] = Math.max(hype[other], size * .4);
  if (now - hype.last < .8) return; hype.last = now; sound.ooh(size); if (size > .55) sound.clap(size * .7);
}
const heard = p => THREE.MathUtils.clamp(1.25 - flatDist(p.pos, cam.focus) / 32, .25, 1);      // moves further away are quieter
function stirFans(dt) {                                     // how worked up is each side, and how loud is the murmur
  const f = play.mode === 'flight' && play.flight, best = play.mode === 'scored' ? play.scorer.side : play.mode === 'over' ? (score.home > score.away ? 'home' : 'away') : null;
  const at = stakes(); for (const side of ['home', 'away']) hype[side] = best ? +(side === best) : Math.max(at === 'universe' ? .5 : at === side ? .26 : 0, hype[side] - dt * .55);
  const deep = f && !f.pull && f.D > 24 ? THREE.MathUtils.clamp(f.t / f.time, 0, 1) : 0, late = play.mode === 'held' && play.counting && play.stall < 3.5 ? 1 - play.stall / 3.5 : 0;
  if (deep > .35) hype[f.thrower.side] = Math.max(hype[f.thrower.side], .4);      // on their feet for a long one
  sound.tense(screen.open ? 0 : Math.max(deep, late, (at === 'universe' ? .9 : .5) * Math.max(hype.home, hype.away)));
}
const NONE16 = new Float32Array(16), copy16 = (to, i, from, k) => { for (let q = 0, a = i * 16, b = k * 16; q < 16; q++) to[a + q] = from[b + q]; };
function drawFans(t, dt) {
  const at = play.holder && play.mode === 'held' ? play.holder.pos : play.pos, ease5 = 1 - Math.exp(-5 * dt), body = fanBody.instanceMatrix.array;
  fans.forEach((f, i) => { const lift = f.team ? hype[f.team] : .85 * Math.max(hype.home, hype.away), e = f.e += ((lift > f.nerve ? 1 : 0) - f.e) * (1 - Math.exp(-(6 + 5 * f.fun) * dt)), hop = e * Math.min(1, .35 + lift) * Math.abs(Math.sin(t * 6 * f.fun + f.off)), k = f.s, up = f.sit ? .1 + .72 * e : .82, y = f.y + hop * .34 + up * k + Math.sin(t * 1.6 + f.off) * .008 * (1 - e), side = f.x > 0 ? -1 : 1, lean = Math.sin(t * .9 + f.off) * .03;
    Q.setFromEuler(E.set(0, side * 1.57, lean)); S.setScalar(k); fanBody.setMatrixAt(i, M.compose(P.set(f.x, y, f.z), Q, S)); const down = f.sit && e < .45 ? 1 : 0; copy16(pants[down].instanceMatrix.array, i, body, i); copy16(pants[1 - down].instanceMatrix.array, i, NONE16, 0);
    /* Heads follow the disc */
    const want = side * Math.max(-1.05, Math.min(1.05, Math.atan2(-(at.z - f.z), Math.abs(at.x - f.x)))); f.turn += (want - f.turn) * ease5 * (.5 + .5 * f.fun); fanQ.setFromEuler(E.set(0, side * 1.57 + f.turn, lean + .05 * Math.sin(t * 5 * f.fun + f.off) * e)); fanHead.setMatrixAt(i, M.compose(P.set(f.x, y + .6 * k, f.z), fanQ, S));
    const hold = f.sign ? .95 + .05 * e : e;
    for (const a of [0, 1]) { const d = a ? 1 : -1, wave = (.16 + .04 * Math.sin(t * 1.6 + f.off)) * (1 - hold) + (f.sign ? 2.62 : 2.6 + .3 * Math.sin(t * 9 + f.off + a)) * hold; fanQ.setFromEuler(E.set(0, side * 1.57, d * wave, 'YXZ')); fanSleeves.setMatrixAt(i * 2 + a, M.compose(P.set(f.x, y + .475 * k, f.z - side * d * .185 * k), fanQ, S)); }
    if (f.sign) { f.sign.position.set(f.x + side * .1, y + (1.2 + .05 * Math.sin(t * 1.4 + f.off)) * k, f.z); f.sign.rotation.set(0, side * 1.57, .05 * Math.sin(t * 2.2 * f.fun + f.off) + .1 * e * Math.sin(t * 7 + f.off)); } });
  const heads = fanHead.instanceMatrix.array; for (const { m, who } of hairs) { const to = m.instanceMatrix.array; for (let j = 0; j < who.length; j++) copy16(to, j, heads, who[j]); m.instanceMatrix.needsUpdate = true; }
  for (const m of [fanBody, fanHead, fanSleeves, ...pants]) m.instanceMatrix.needsUpdate = true;
}

// Painted boards along the sidelines and behind each end
{ const words = [['STALL 10', '#ff4a2e', '#fffdf2'], ['GO DEEP!', '#ffd23d', '#1b2350'], ['SPIRIT OF THE GAME', '#1c74ff', '#fffdf2'], ['LAY OUT!', '#22c39a', '#fffdf2'], ['GIVE AND GO', '#ff7fb0', '#1b2350'], ['HAMMER TIME', '#a86bff', '#fffdf2']], [bc, b] = canvas2d(2048, 64);
  { const c = match && !match.friendly && !match.side ? deal(match.career) : null; if (c) words[4] = [c.n.toUpperCase(), brandOf(c.n)[0], '#fffdf2']; if (HOST) { const h = VENUE.host ? COLORS.away : COLORS.home; words[3] = [`GO ${HOST.nick.toUpperCase()}!`, h, onto(h)]; } }      // your sponsor pays for a board, and the home fans get one
  const paint = () => { words.forEach(([w, back, front], i) => { const x = i * 2048 / 6; b.fillStyle = back; b.fillRect(x, 0, 342, 64); b.fillStyle = 'rgba(255,255,255,.2)'; b.beginPath(); b.moveTo(x + 14, 64); b.lineTo(x + 40, 0); b.lineTo(x + 58, 0); b.lineTo(x + 32, 64); b.fill();
    b.fillStyle = front; b.textAlign = 'center'; b.textBaseline = 'middle'; b.font = '800 46px "Barlow Condensed",Impact,sans-serif'; b.fillText(w, x + 184, 35, 250); }); tex.needsUpdate = true; };
  const tex = new THREE.CanvasTexture(bc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso; tex.wrapS = THREE.RepeatWrapping; paint(); displayFont?.then(paint).catch(() => {});
  const board = new THREE.MeshBasicMaterial({ map: tex }), long = backZ * 2 + 4, wide = FIELD.width + 8, line = (w, x, z, turn, from) => { const o = new THREE.Group(), face = new THREE.PlaneGeometry(w, .72), u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * Math.round(w / 4) / 6 + from / 6);
    o.add(new THREE.Mesh(face, board)); face.translate(0, .42, 0); o.add(mesh(new THREE.BoxGeometry(w + .12, .86, .14), mat(COLORS.ink), 0, .43, -.08)); o.position.set(x, 0, z); o.rotation.y = turn; scene.add(o); };
  line(long, -halfW - 4.85, 0, Math.PI / 2, 0); line(long, halfW + 4.85, 0, -Math.PI / 2, 2); line(wide, 0, -backZ - 9, 0, 1); line(wide, 0, backZ + 9, Math.PI, 4); }

// Tall flags on bent poles behind the end zones, in the host's colors, or one end each on neutral ground
function flagArt(T, color, w = 128, h = 448) {
  const [c, k] = canvas2d(w, h), t = new THREE.CanvasTexture(c), front = onto(color), paint = () => { const b = T?.second && farFrom(T.second, color) > 90 ? T.second : mixHex(color, '#0d1436', .35); k.fillStyle = color; k.fillRect(0, 0, w, h); k.fillStyle = b; for (const y of [.8, .9]) { k.beginPath(); k.moveTo(0, h * y); k.lineTo(w, h * (y - .1)); k.lineTo(w, h * (y - .055)); k.lineTo(0, h * (y + .045)); k.fill(); }
    if (hasMark(T)) paintMark(k, T, T.flag ? color : mixHex(color, '#0d1436', .22), w / 2, h * .155, w * .72); else { k.fillStyle = front; k.font = `800 ${w * .6}px "Barlow Condensed",Impact,sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('10', w / 2, h * .16); }
    k.save(); k.translate(w / 2 + 3, h * .505); k.rotate(-Math.PI / 2); k.fillStyle = front; k.font = `800 ${w * .62}px "Barlow Condensed",Impact,sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(T ? T.nick.toUpperCase() : 'STALL 10', 0, 0, h * .44); k.restore(); t.needsUpdate = true; };
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; paint(); displayFont?.then(paint).catch(() => {}); return t;
}
const hostArt = [[HOST || SIDES[0], HOST && VENUE.host ? COLORS.away : COLORS.home], HOST ? [null, '#1b2350'] : [SIDES[1], COLORS.away]].map(([T, c]) => flagArt(T, c));
if (!STREET) {
  const H = 3.7, W = 1.04, cloth = new THREE.PlaneGeometry(W, H, 4, 14).translate(W / 2, H / 2 + .75, 0), A = cloth.attributes.position; for (let i = 0; i < A.count; i++) { const f = (A.getY(i) - .75) / H, x = A.getX(i), r = f > .8 ? Math.sqrt(Math.max(0, 1 - ((f - .8) / .2) ** 2)) : 1, bow = .5 * Math.max(0, f - .45) ** 2; A.setX(i, x * Math.min(1, r * .9 + .1) + bow); } cloth.computeVertexNormals();
  const pole = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .3, .55, .8, 1].map(f => { const y = f * (H + .72), q = Math.max(0, (y - .75) / H - .45); return new THREE.Vector3(.5 * q * q - .02, y, 0); })), 12, .028, 6), at = [[], []], z0 = backZ + 10.6, n = Math.max(2, Math.round(FIELD.width / 14)) * 2;      // an even number, with room in the middle for the scoreboard
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) at[HOST ? i % 3 === 1 ? 1 : 0 : e < 0 ? 0 : 1].push([(q => Math.sign(q || 1) * (6.4 + Math.abs(q) * Math.max(.5, (FIELD.width + 5) / 2 - 6.4) * 2))((i - (n - 1) / 2) / n), e * z0, e > 0 ? Math.PI : 0]);
  at.forEach((list, k) => { if (!list.length) return; const m = new THREE.InstancedMesh(cloth, breeze(new THREE.MeshToonMaterial({ map: hostArt[k], gradientMap: steps, side: THREE.DoubleSide }), '.2', 'position.x'), list.length), p = new THREE.InstancedMesh(pole, mat('#f4f2e6'), list.length); m.castShadow = !prefs.light; m.frustumCulled = p.frustumCulled = false; list.forEach(([x, z, a], i) => { M.compose(P.set(x, 0, z), Q.setFromEuler(E.set(0, a, 0)), S.setScalar(1)); m.setMatrixAt(i, M); p.setMatrixAt(i, M); }); scene.add(m, p); }); }

// A scoreboard behind each end zone, showing the real score
const [boardC, bd] = canvas2d(512, 224), boardTex = new THREE.CanvasTexture(boardC); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = maxAniso;
let boardSays = ''; displayFont?.then(() => drawBoard(true)).catch(() => {});
function drawBoard(force) {
  const says = score.home + '-' + score.away; if (says === boardSays && !force) return; boardSays = says; bd.textAlign = 'center'; bd.textBaseline = 'middle';
  bd.fillStyle = '#fffdf2'; bd.fillRect(0, 0, 512, 224); bd.fillStyle = COLORS.ink; bd.fillRect(10, 10, 492, 204);
  [[COLORS.home, match ? match.us.nick.toUpperCase() : 'CORAL', score.home, 24], [COLORS.away, match ? match.foe.nick.toUpperCase() : 'BLUE', score.away, 264]].forEach(([c, name, n, x]) => { bd.fillStyle = c; bd.fillRect(x, 24, 224, 176); bd.fillStyle = 'rgba(255,255,255,.16)'; bd.fillRect(x, 24, 224, 50); bd.fillStyle = '#fffdf2'; bd.font = '800 44px "Barlow Condensed",Impact,sans-serif'; bd.fillText(name, x + 112, 51, 208); bd.font = '800 138px "Barlow Condensed",Impact,sans-serif'; bd.fillText(n, x + (match?.us.logo !== undefined || match?.us.flag ? 140 : 112), 142); });
  if (match) [[match.us, COLORS.home, 24], [match.foe, COLORS.away, 264]].forEach(([T, c, x]) => { if (T.flag) paintFlag(bd, x + 46, 140, 62, 42, T.flag); else if (Number.isInteger(T.logo)) paintBadge(bd, x + 46, 140, 84, c, T.logo); });
  boardTex.needsUpdate = true;
}
if (!BIG) for (const e of [-1, 1]) { const o = new THREE.Group(), leg = new THREE.CylinderGeometry(.16, .2, 3, 8), face = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 4.55), new THREE.MeshBasicMaterial({ map: boardTex, color: MOOD.dark ? new THREE.Color(1.12, 1.12, 1.12) : '#fff' })); face.position.set(0, 4.3, .22);
  o.add(face, mesh(new THREE.BoxGeometry(10.9, 5, .4), mat(COLORS.ink), 0, 4.3, 0), mesh(leg, mat('#fffdf2'), -3.6, 1.2, -.1), mesh(leg, mat('#fffdf2'), 3.6, 1.2, -.1)); o.position.set(0, 0, e * (backZ + 23)); if (e > 0) o.rotation.y = Math.PI; scene.add(o); }

// Hot-air balloons drifting over the hills
const balloons = [[-70, 25, -135, '#ff4a2e', '#ffe03a'], [38, 31, -160, '#1c74ff', '#ffffff'], [95, 23, 90, '#ff7fb0', '#ffe03a'], [-60, 28, 150, '#22c39a', '#ffffff'], [120, 30, -60, '#a86bff', '#ffd23d']].map(([x, y, z, a, b], i) => {
  const geo = new THREE.LatheGeometry([[.02, -7.2], [1.3, -6.6], [2.6, -4.6], [4.6, -1.6], [5.3, 1], [4.8, 3.4], [3, 5.3], [.02, 6]].map(p => new THREE.Vector2(...p)), 24).toNonIndexed(), col = []; const A = geo.attributes.position;
  for (let k = 0; k < A.count; k += 3) { const cx = (A.getX(k) + A.getX(k + 1) + A.getX(k + 2)) / 3, cz = (A.getZ(k) + A.getZ(k + 1) + A.getZ(k + 2)) / 3; C.set(Math.floor((Math.atan2(cz, cx) + Math.PI) / (Math.PI / 6)) % 2 ? a : b); for (let j = 0; j < 3; j++) col.push(C.r, C.g, C.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const o = new THREE.Group(); o.add(new THREE.Mesh(geo, MOOD.dark ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: THREE.DoubleSide, fog: false })));
  const basket = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), mat('#a5673a', { fog: false })); basket.position.y = -9.2; o.add(basket); o.position.set(x, y, z); o.home = o.position.clone(); o.off = i * 1.9; if (!STREET) scene.add(o); return o; });
function drawPark(t) { wind.value = t * (1 + .55 * gale.on); for (const o of balloons) { o.position.set(o.home.x + Math.sin(t * .05 + o.off) * 12, o.home.y + Math.sin(t * .4 + o.off) * 1.6, o.home.z + Math.cos(t * .04 + o.off) * 8); o.rotation.y = t * .06 + o.off; if (MOOD.dark) o.children[0].material.color.setScalar(1.7 + 1.1 * Math.max(0, Math.sin(t * .8 + o.off * 3)) + .06 * Math.sin(t * 13 + o.off)); } }      // lit from inside at night, with a flicker from the burner

// Slow cloud shadows drifting across the park
const clouds = [0, 1, 2].map(i => { const m = flat(46 + i * 10, 34 + i * 6, new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, opacity: .17, depthWrite: false }), .008); m.renderOrder = -1; m.position.set(i * 45 - 50, .008, i * 34 - 34); return m; });

// Bits of turf kicked up by cuts, dives and landings
const bits = [], bitMesh = new THREE.InstancedMesh(SNOW ? new THREE.SphereGeometry(.048, 9, 7) : WET > .2 && !BEACH ? new THREE.SphereGeometry(.03, 8, 6) : BEACH ? new THREE.IcosahedronGeometry(.032, 0) : STREET ? new THREE.TetrahedronGeometry(.045) : new THREE.ConeGeometry(.021, .13, 3), mat('#fff'), 90); bitMesh.frustumCulled = false; scene.add(bitMesh);
for (let i = 0; i < 90; i++) { bits.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }); bitMesh.setColorAt(i, C.set(SNOW ? (i % 3 ? '#ffffff' : '#c9dafa') : WET && !BEACH ? (i % 3 ? '#cfe4ff' : '#9fc0ee') : BEACH ? (i % 3 ? '#f3dba4' : '#d9b777') : STREET ? (i % 3 ? '#cfd3de' : '#8a90a2') : i % 3 ? '#86c850' : '#94703f')); }
let bitAt = 0, puffAt = 0;
function softMat(color) {                                   // round and soft at the edges, like a puff of dust
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float fade; varying float vFade, vSoft, vUp; varying vec3 vAt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vFade = fade; vSoft = abs(dot(normalize(normalMatrix * mat3(instanceMatrix) * normal), normalize(mvPosition.xyz))); vUp = normal.y; vAt = position * 1.7 + float(gl_InstanceID) * vec3(3.1, 5.7, 1.3);');
    sh.fragmentShader = 'varying float vFade, vSoft, vUp; varying vec3 vAt;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'float curl = .5 + .25 * sin(vAt.x * 2.3 + 1.7 * sin(vAt.y * 2.1 + vAt.z)) + .25 * sin(vAt.z * 2.9 + 1.5 * sin(vAt.x * 1.9 - vAt.y)); diffuseColor.a *= vFade * smoothstep(.12, 1., vSoft) * mix(.35, 1.25, curl); diffuseColor.rgb *= .84 + .2 * smoothstep(-.6, .8, vUp);\n  #include <alphatest_fragment>');
  };
  return m;
}
const puffs = Array.from({ length: 24 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: .1 })), puffGeo = new THREE.SphereGeometry(1, 14, 10), puffFade = new THREE.InstancedBufferAttribute(new Float32Array(24), 1), puffMesh = new THREE.InstancedMesh(puffGeo, softMat(SNOW ? '#ffffff' : WET > .2 && !BEACH ? '#dcebf7' : BEACH ? '#f4dcaa' : STREET ? (MOOD.dark ? '#7f90b4' : '#c6c3cc') : MOOD.dark ? '#8fb98a' : '#dcefb0'), 24), puffK = SNOW || BEACH ? .62 : STREET ? .34 : .36; puffGeo.setAttribute('fade', puffFade); puffMesh.frustumCulled = false; puffMesh.visible = false; scene.add(puffMesh);
function drawPuffs(dt) { let any = false; puffs.forEach((q, i) => { if (q.life > 0) { any = true; q.life -= dt; q.v.multiplyScalar(Math.exp(-4 * dt)); q.p.addScaledVector(q.v, dt); } const u = 1 - Math.max(0, q.life) / q.long; const k = q.life > 0 ? q.r * (.35 + 1.05 * (1 - (1 - u) * (1 - u))) : 0; puffFade.array[i] = q.life > 0 ? puffK * Math.min(1, u * 8) * (1 - u) : 0; puffMesh.setMatrixAt(i, M.compose(q.p, Q.identity(), S.set(k, k * .72, k))); }); puffMesh.visible = any; if (any) { puffMesh.instanceMatrix.needsUpdate = true; puffFade.needsUpdate = true; } }
function kick(pos, n, power = 1) { if (n > 6) for (let i = 0; i < (n > 12 ? 6 : 3); i++) { const q = puffs[puffAt++ % 24], a = Math.random() * 6.3; q.life = q.long = .5 - Math.random() * .16; q.r = (.15 + Math.random() * .1) * power; q.p.set(pos.x + Math.cos(a) * .15, .1, pos.z + Math.sin(a) * .15); q.v.set(Math.cos(a) * 1.7, .7, Math.sin(a) * 1.7); }      // cartoon dust
  for (let i = 0; i < n; i++) { const b = bits[bitAt++ % 90]; b.life = .35 + Math.random() * .3; b.p.set(pos.x + (Math.random() - .5) * .3, .05, pos.z + (Math.random() - .5) * .3); b.v.set((Math.random() - .5) * 3 * power, 1 + Math.random() * 1.8 * power, (Math.random() - .5) * 3 * power); } }
function drawBits(dt) { bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .03) { b.p.y = .03; b.v.set(0, 0, 0); } } bitMesh.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(E.set(i, b.life * 9, i)), S.setScalar(b.life > 0 ? Math.min(1, b.life * 6) * (.45 + i * 7 % 10 / 13) : 0))); }); bitMesh.instanceMatrix.needsUpdate = true; }

// Fresh footprints: every step on the beach leaves one, and the sand slowly fills it in
const TREADS = 260, treads = [], treadFade = new THREE.InstancedBufferAttribute(new Float32Array(TREADS), 1); let treadAt = 0, treadMesh = null;
const FRESH = SNOW ? 22 : 9; if (BEACH || SNOW) {
  const deep = SNOW ? ['rgba(84,112,192,.9)', 'rgba(112,142,214,.62)', 'rgba(140,166,228,0)'] : ['rgba(116,70,28,.95)', 'rgba(126,78,32,.75)', 'rgba(140,90,40,0)'], geo = new THREE.PlaneGeometry(.2, .36).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ map: (d => { const [c5, g] = canvas2d(64, 128); d(g); const t5 = new THREE.CanvasTexture(c5); t5.colorSpace = THREE.SRGBColorSpace; return t5; })(g => { g.clearRect(0, 0, 64, 128); for (const [y, rx, ry] of [[40, 21, 30], [98, 16, 20]]) { const q = g.createRadialGradient(32, y, 2, 32, y, ry); q.addColorStop(0, deep[0]); q.addColorStop(.75, deep[1]); q.addColorStop(1, deep[2]); g.fillStyle = q; g.beginPath(); g.ellipse(32, y, rx, ry, 0, 0, 7); g.fill(); } }), color: MOOD.dark ? '#8a7a90' : '#ffffff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float fade; varying float vFade;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vFade = fade;'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= vFade;\n  #include <alphatest_fragment>'); };
  geo.setAttribute('fade', treadFade); treadMesh = new THREE.InstancedMesh(geo, m, TREADS); treadMesh.frustumCulled = false; treadMesh.renderOrder = -1; for (let i = 0; i < TREADS; i++) { treads.push(0); treadMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); } scene.add(treadMesh);
}
function tread(x, z, yaw, v) { if (WET > .2 && v > 3.5) for (let k = 0; k < 3; k++) { const b = bits[bitAt++ % 90]; b.life = .28; b.p.set(x, .04, z); b.v.set((Math.random() - .5) * 2.4, 1.1 + Math.random(), (Math.random() - .5) * 2.4); } if (!treadMesh) return; const i = treadAt++ % TREADS; treads[i] = FRESH; treadMesh.setMatrixAt(i, M.compose(tv.set(x, .013, z), Q.setFromEuler(E.set(0, yaw, 0)), S.set(1, 1, 1 + Math.min(.35, v * .04)))); treadMesh.instanceMatrix.needsUpdate = true; if (v > 5) for (let k = 0; k < 2; k++) { const b = bits[bitAt++ % 90]; b.life = .3; b.p.set(x, .04, z); b.v.set((Math.random() - .5) * 1.6 - Math.sin(yaw) * 1.4, .8 + Math.random(), (Math.random() - .5) * 1.6 - Math.cos(yaw) * 1.4); } }
/* Laid out on something loose or wet: a furrow behind you, and a spray at the shoulders. How far you slide is SLIP */
const SLIP = SNOW ? .5 : WET > .2 && !STREET && !BEACH ? .64 : 1;
const RUTS = 90, ruts = Array(RUTS).fill(0), rutFade = new THREE.InstancedBufferAttribute(new Float32Array(RUTS), 1); let rutAt = 0, rutMesh = null;
if (SNOW || BEACH || SLIP < 1) {                             // short pieces that join up into one groove: dark in the middle, pushed up along the edges
  const [deep, soft, rim] = SNOW ? ['rgba(96,124,204,.8)', 'rgba(132,158,222,.55)', 'rgba(255,255,255,.95)'] : BEACH ? ['rgba(122,74,30,.62)', 'rgba(140,90,42,.4)', 'rgba(255,232,178,.7)'] : ['rgba(58,44,20,.62)', 'rgba(52,58,22,.4)', 'rgba(150,190,90,.3)'], [c5, g] = canvas2d(64, 8), q = g.createLinearGradient(0, 0, 64, 0), clear = rim.replace(/[\d.]+\)$/, '0)'); for (const [at, col] of [[0, clear], [.13, rim], [.24, soft], [.4, deep], [.6, deep], [.76, soft], [.87, rim], [1, clear]]) q.addColorStop(at, col); g.fillStyle = q; g.fillRect(0, 0, 64, 8);
  const t5 = new THREE.CanvasTexture(c5); t5.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ map: t5, color: !MOOD.dark ? '#ffffff' : SNOW ? '#c3cdf6' : '#8a7a90', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float fade; varying float vFade;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vFade = fade;'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= vFade;\n  #include <alphatest_fragment>'); };
  geo.setAttribute('fade', rutFade); rutMesh = new THREE.InstancedMesh(geo, m, RUTS); rutMesh.frustumCulled = false; rutMesh.renderOrder = -1; for (let i = 0; i < RUTS; i++) rutMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); scene.add(rutMesh);
}
function plough(p, dt) {
  const v = Math.hypot(p.vel.x, p.vel.z); if (!rutMesh) return; const was = p.rut ||= { x: 0, z: 0, t: -9 }, now = p.act?.t || 0; if (now < was.t || now - was.t > .3 || Math.hypot(p.pos.x - was.x, p.pos.z - was.z) > 1) { was.x = p.pos.x; was.z = p.pos.z; was.n = 0; } was.t = now;
  const dx = p.pos.x - was.x, dz = p.pos.z - was.z, d = Math.hypot(dx, dz); if (d < .13) return; const nx = dx / d, nz = dz / d, i = rutAt++ % RUTS, wide = .34 + .16 * Math.min(1, was.n++ / 2) * Math.min(1, v / 2);
  ruts[i] = SNOW ? 22 : 11; rutMesh.setMatrixAt(i, M.compose(tv.set(p.pos.x - dx / 2, .011 + (i % 7) * .0004, p.pos.z - dz / 2), Q.setFromEuler(E.set(0, Math.atan2(nx, nz), 0)), S.set(wide, 1, d))); rutMesh.instanceMatrix.needsUpdate = true; was.x = p.pos.x; was.z = p.pos.z; if (v < .9) return;
  for (let k = 0; k < 4; k++) { const b = bits[bitAt++ % 90], side = k % 2 ? 1 : -1; b.life = .32 + Math.random() * .2; b.p.set(p.pos.x + nx * .75 + nz * side * .22, .06, p.pos.z + nz * .75 - nx * side * .22); b.v.set(nz * side * (1 + Math.random()) + nx * v * .55, .7 + Math.random() * .22 * v, -nx * side * (1 + Math.random()) + nz * v * .55); }
  if (v > 2.4) { const q = puffs[puffAt++ % 24], side = Math.random() < .5 ? 1 : -1; q.life = q.long = .5; q.r = SNOW ? .3 : .2; q.p.set(p.pos.x + nx * .6 + nz * side * .25, .1, p.pos.z + nz * .6 - nx * side * .25); q.v.set(nz * side * 1.1 + nx * v * .3, .6, -nx * side * 1.1 + nz * v * .3); }
}
function drawTreads(dt) { if (rutMesh) { for (let i = 0; i < RUTS; i++) { if (ruts[i] > 0) ruts[i] = Math.max(0, ruts[i] - dt); rutFade.array[i] = Math.min(1, ruts[i] / 5); } rutFade.needsUpdate = true; } if (!treadMesh) return; for (let i = 0; i < TREADS; i++) { if (treads[i] > 0) treads[i] = Math.max(0, treads[i] - dt); treadFade.array[i] = Math.min(1, treads[i] / 4) * .85; } treadFade.needsUpdate = true; }

// Rain: lampShade in a box that travels with the camera, and rings where drops land. The graphics chip moves them all
const rain = WET ? (() => {
  const N = 1500, R = 420, box = new THREE.Vector3(34, 17, 34), time = { value: 0 }, near = { value: new THREE.Vector3() }, seeds = n => new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => Math.random())), 4), quad = g => { const q = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); q.index = p.index; q.setAttribute('position', p.attributes.position); q.setAttribute('seed', seeds(g)); q.instanceCount = g; return q; };
  const fall = new THREE.Mesh(quad(N), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, box: { value: box }, tone: { value: new THREE.Color(MOOD.dark ? '#a9c4ff' : '#ffffff').multiplyScalar(MOOD.dark ? .9 : 1.1) } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 seed; uniform float time; uniform vec3 box; varying float a; void main() { vec3 vel = vec3(1.6, -21., .9) * (.85 + .3 * seed.w), o = seed.xyz * box + vel * time, c = cameraPosition + vec3(0., 1., 0.); vec3 p = mod(o - c + box * .5, box) - box * .5 + c, up = normalize(vel), s = normalize(cross(up, p - cameraPosition)); float len = .55 + .5 * seed.w, d = distance(p, cameraPosition); p += up * position.y * len + s * position.x * (.006 + d * .0011); a = smoothstep(.8, 3., d) * (1. - smoothstep(12., 17., d)) * (.5 + .5 * seed.x) * (position.y > 0. ? .15 : 1.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (p.y < 0.) gl_Position.w = 0.; }',
    fragmentShader: 'uniform vec3 tone; varying float a; void main() { gl_FragColor = vec4(tone, a * .42); }' })); fall.frustumCulled = false; fall.renderOrder = 9; scene.add(fall);
  const drops = new THREE.Mesh(quad(R), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, near, tone: { value: new THREE.Color(MOOD.dark ? '#b9d0ff' : '#ffffff') } }, polygonOffset: true, polygonOffsetFactor: -3,
    vertexShader: 'attribute vec4 seed; uniform float time; uniform vec3 near; varying vec2 q; varying float u; float h(float n) { return fract(sin(n) * 43758.5453); } void main() { float t = time * (1.7 + seed.w) + seed.z * 9., n = floor(t); u = fract(t); vec2 at = vec2(h(n + seed.x * 91.), h(n * 1.7 + seed.y * 57.)); at = near.xz + (at - .5) * 30.; q = position.xy * 2.; vec3 p = vec3(at.x + position.x * (.08 + .3 * u), .02, at.y + position.y * (.08 + .3 * u)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform vec3 tone; varying vec2 q; varying float u; void main() { float r = length(q); gl_FragColor = vec4(tone, smoothstep(.55, .8, r) * (1. - smoothstep(.85, 1., r)) * (1. - u) * .55); }', side: THREE.DoubleSide })); drops.frustumCulled = false; drops.renderOrder = 1; if (!BEACH) scene.add(drops);
  return t => { time.value = t % 600; near.value.copy(cam.focus); };
})() : SNOW ? (() => {                                    // Snow: soft flakes, big and small, that swing on their way down
  const N = 2600, box = new THREE.Vector3(38, 16, 38), time = { value: 0 }, blow = { value: new THREE.Vector2() }, geo = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); geo.index = p.index; geo.setAttribute('position', p.attributes.position); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N * 4 }, () => Math.random())), 4)); geo.instanceCount = prefs.light ? 1100 : N;
  const fall = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, blow, box: { value: box }, tone: { value: new THREE.Color(MOOD.dark ? '#dbe6ff' : '#ffffff').multiplyScalar(MOOD.dark ? 1 : 1.12) } },
    vertexShader: 'attribute vec4 seed; uniform float time; uniform vec2 blow; uniform vec3 box; varying float a; varying vec2 q; void main() { float slow = .7 + .6 * seed.w; vec3 vel = vec3(blow.x, -1.5, blow.y) * slow, o = seed.xyz * box + vel * time, c = cameraPosition + vec3(0., 2., 0.); o.x += .35 * sin(time * (.8 + seed.w) + seed.y * 40.); o.z += .3 * cos(time * (.7 + seed.x) + seed.z * 40.); vec3 p = mod(o - c + box * .5, box) - box * .5 + c; float d = distance(p, cameraPosition), size = (.03 + .046 * seed.w * seed.w) * (1. + d * .028); vec4 e = viewMatrix * vec4(p, 1.); e.xy += position.xy * size; q = position.xy * 2.; a = smoothstep(.9, 3.2, d) * (1. - smoothstep(14., 19., d)) * (.55 + .45 * seed.x); gl_Position = projectionMatrix * e; if (p.y < 0.) gl_Position.w = 0.; }',
    fragmentShader: 'uniform vec3 tone; varying float a; varying vec2 q; void main() { gl_FragColor = vec4(tone, a * smoothstep(1., .35, length(q)) * .92); }' })); fall.frustumCulled = false; fall.renderOrder = 9; scene.add(fall);
  return t => { time.value = t % 900; blow.value.set(.35 + gale.x * .5, gale.z * .5); };
})() : () => {};
/* On a cold day you can see everyone breathe */
let gasp = 0; const cold = new THREE.Vector3();
function breathe(dt) {
  if (!SNOW || frozen() || !all.length) return; gasp -= dt; if (gasp > 0) return; gasp = .42 / all.length * 6; const p = all[Math.floor(Math.random() * all.length)], m = p.root; if (!m.visible || p.act && /dive|jump/.test(p.act.type)) return;
  const k = m.scale.y || 1, s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y); cold.set(m.position.x + s * .2 * k, m.position.y + 1.63 * k, m.position.z + c * .2 * k); const q = puffs[puffAt++ % 24]; q.life = q.long = .95; q.r = .1; q.p.copy(cold); q.v.set(s * .9 + p.vel.x * .75, .25, c * .9 + p.vel.z * .75);
}

// Cartoon pops on catches and blocks, and confetti when you score
const starShape = new THREE.Shape(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, q = i % 2 ? .5 : 1; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
const pops = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.ShapeGeometry(starShape), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true, depthWrite: false })); o.scale.setScalar(1.16); o.position.z = -.01; m.add(o); m.visible = false; m.renderOrder = 6; o.renderOrder = 5; m.life = 0; scene.add(m); return m; });
let popAt = 0;
const openTri = new THREE.Shape([[-.5, .42], [.5, .42], [0, -.42]].map(p => new THREE.Vector2(...p))), openGeo = new THREE.ShapeGeometry(openTri), openMarks = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(openGeo, new THREE.MeshBasicMaterial({ color: '#35e0ff', depthWrite: false, transparent: true })), o = new THREE.Mesh(openGeo, new THREE.MeshBasicMaterial({ color: COLORS.ink, depthWrite: false, transparent: true })); o.scale.setScalar(1.42); o.position.set(0, .03, -.01); m.add(o); m.renderOrder = 6; o.renderOrder = 5; m.visible = false; scene.add(m); return m; });
function drawOpen(t) {                                      // a small marker over teammates who are open, in the same blue as a safe target ring
  openMarks.forEach((m, i) => { const p = team.filter(q => q !== player)[i], k = p && play.mode === 'held' && play.holder === player ? p.hail : 0; m.visible = k > .08; if (!m.visible) return; const far = camera.position.distanceTo(p.root.position); m.position.copy(p.root.position); m.position.y += 2.35 + far * .008 + .09 * Math.sin(t * 7 + i); m.quaternion.copy(camera.quaternion); m.scale.setScalar(k * (.3 + far * .006)); });
}
function pop(pos, color, size = .34, who = null) { const m = pops[popAt++ % 3]; m.who = who; m.position.copy(pos); m.position.y = Math.max(.6, pos.y); m.material.color.set(color); m.life = .3; m.size = size; }
const paper9 = () => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvec3 n9 = normalize(mat3(instanceMatrix) * vec3(0., 0., 1.)); vColor.rgb *= .62 + .5 * abs(n9.y) + .5 * pow(abs(dot(n9, normalize(vec3(-.6, .7, .4)))), 12.);'); }; return m; };      // paper that catches the light as it tumbles
const FLAKES = 160, flakes = Array.from({ length: FLAKES }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6 })), flakeMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .11), paper9(), FLAKES); flakeMesh.frustumCulled = false; flakeMesh.visible = false; scene.add(flakeMesh);
flakes.forEach((_, i) => flakeMesh.setColorAt(i, C.set(['#ff4a2e', '#ffe03a', '#1c74ff', '#ffffff', '#ff7fb0', '#22c39a'][i % 6])));
function party(pos) { flakes.forEach((f, i) => { const a = Math.random() * 6.3, s = 1 + Math.random() * 4; f.life = 2.4 + Math.random() * 1.4; f.p.set(pos.x + Math.cos(a) * .6, .8, pos.z + Math.sin(a) * .6); f.v.set(Math.cos(a) * s, 6 + Math.random() * 6, Math.sin(a) * s); }); }
function drawParty(dt, t) {
  for (const m of pops) { m.visible = m.life > 0; if (m.life > 0) { m.life -= dt; if (m.who && (play.mode === 'held' ? play.holder : play.scorer) === m.who) disc.getWorldPosition(m.position).addScaledVector(camera.getWorldDirection(tv), .4); const u = 1 - m.life / .3; m.quaternion.copy(camera.quaternion); m.rotateZ(u * .5); m.scale.setScalar(m.size * (u < .5 ? .3 + .7 * Math.sin(u * Math.PI) : Math.max(.01, 1 - (u - .5) * 2))); } }
  let any = false; flakes.forEach((f, i) => { if (f.life > 0) { any = true; f.life -= dt; f.v.y = Math.max(-1.6, f.v.y - 11 * dt); f.v.x *= 1 - 1.3 * dt; f.v.z *= 1 - 1.3 * dt; f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(t * 5 + f.r) * .6 * dt; if (f.p.y < .04) f.p.y = .04; } flakeMesh.setMatrixAt(i, M.compose(f.p, Q.setFromEuler(E.set(t * 5 + f.r, f.r * 3, t * 3)), S.setScalar(f.life > 0 ? Math.min(1, f.life * 2) * THREE.MathUtils.clamp((f.p.distanceTo(camera.position) - 1) / 2.4, 0, 1) : 0))); });
  flakeMesh.visible = any; if (any) flakeMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- 5. Players: makePlayer() builds any player. One smooth skin over a skeleton, modelled 1.86 m tall and scaled to fit ---------- */
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const softLight = (() => { const d = new Uint8Array(128); for (let i = 0; i < 128; i++) { const x = i / 127; d[i] = 255 * (.12 + .5 * ss(.46, .58, x) + .38 * ss(.6, .95, x)); } const t = new THREE.DataTexture(d, 128, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();      // light rolls round the body, with a clear edge where the shade begins
const fleshed = m => { m.onBeforeCompile = sh => { sh.uniforms.wind = wind;          // kind: 0 skin, 1 cloth, 2 hair, 3 smooth things like shoes and eyes
  sh.vertexShader = 'uniform float wind;\nattribute float kind;\nvarying float vKind;\nvarying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vBind = position; if (kind > .5 && kind < 1.5) transformed += normal * .0032 * sin(wind * 11. + position.x * 42. + position.y * 24.) * max(smoothstep(1.08, .87, position.y) * step(.8, position.y), smoothstep(.76, .58, position.y) * step(.55, position.y));').replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_MAP
  float nudge = uv.y > .5 ? .03 * (1. - smoothstep(1., 1.12, position.y)) + .03 * (1. - smoothstep(.93, 1.04, position.y)) : uv.x < .66 && uv.y < .26 ? .014 * (1. - smoothstep(.1, .2, position.y)) : 0.;
  gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - nudge / max(1., length(mvPosition.xyz))), 1.);      // the hem always hangs over the shorts
#endif`);
  sh.fragmentShader = `varying float vKind;\nvarying vec3 vBind;
float folds(vec3 p) { return sin(p.y * 31. + 2.6 * sin(p.x * 14. + p.z * 9.) + p.x * 16.) * .55 + sin(p.y * 17. - p.x * 34. + 2. * sin(p.z * 21. + p.y * 8.)) * .45 + .3 * sin(p.y * 71. + p.x * 40. - p.z * 33.); }
` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vKind > .5 && vKind < 2.5) {
    float far = 1. - smoothstep(9., 26., length(vViewPosition)), hh = vKind < 1.5 ? folds(vBind) * .0033 : (sin(vBind.x * 190. + 2.4 * sin(vBind.z * 31. + vBind.y * 14.)) + .5 * sin(vBind.x * 410. + 3. * sin(vBind.z * 47.))) * .0007;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
    normal = normalize(abs(det) * normal - sign(det) * far * (dFdx(hh) * r1 + dFdy(hh) * r2));
  }`).replace('#include <opaque_fragment>', `
  { vec3 eye = normalize(vViewPosition); float edge = 1. - saturate(dot(eye, normal));
  #if NUM_DIR_LIGHTS > 0
    vec3 sunAt = directionalLights[0].direction; float lit = dot(normal, sunAt), shine = pow(saturate(dot(normal, normalize(sunAt + eye))), vKind < .5 ? 22. : vKind < 1.5 ? 10. : 34.);
    if (vKind < .5) outgoingLight += diffuseColor.rgb * vec3(.55, .13, .05) * exp(-lit * lit * 14.) * .5;                       // skin glows a little where light turns to shade
    if (vKind < .5) { float deep = 1. - smoothstep(.03, .3, dot(diffuseColor.rgb, vec3(.3, .59, .11))), shadeside = 1. - smoothstep(-.1, .5, lit); outgoingLight += (diffuseColor.rgb * vec3(1.15, 1., .92) + vec3(.012, .007, .005)) * deep * (.3 + .95 * shadeside) * min(1., directionalLights[0].color.g * .4); }      // light thrown back up by the ground, so a dark face in the shade is still a face
    outgoingLight += (vKind < .5 ? .13 : vKind < 1.5 ? .05 : .2) * shine * vec3(1., .95, .82);
    outgoingLight += (diffuseColor.rgb * .75 + .14) * smoothstep(.58, .9, edge) * (.22 + .6 * saturate(lit + .35));             // sun catching the edges
${MOOD.dark ? `{ vec3 up9 = inverseTransformDirection(normal, viewMatrix); outgoingLight += (diffuseColor.rgb * .8 + .1) * smoothstep(.42, .86, edge) * (.25 + .75 * saturate(up9.y * .7 + .55)) * vec3(.62, .74, .98); }      // at night the floodlights draw a cool line round everybody` : VENUE.sky === 'sunset' ? `outgoingLight += (diffuseColor.rgb * .5 + .14) * smoothstep(.38, .84, edge) * saturate(lit + .2) * vec3(1.25, .74, .36);      // low sun, gold along the sunny side` : ''}
    ${MOOD.dark ? `if (vKind < .5) { float grey9 = dot(outgoingLight, vec3(.3, .59, .11)), pale9 = smoothstep(.12, .5, dot(diffuseColor.rgb, vec3(.3, .59, .11))), dim9 = 1. - smoothstep(.12, .5, grey9); vec3 tone9 = diffuseColor.rgb / max(.001, dot(diffuseColor.rgb, vec3(.3, .59, .11))) * vec3(1.1, .97, .9); outgoingLight = mix(outgoingLight, tone9 * (grey9 * 1.16 + .03), pale9 * (.3 + .55 * dim9)); }
    else { float grey9 = dot(outgoingLight, vec3(.3, .59, .11)), rich9 = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); outgoingLight += diffuseColor.rgb * vec3(1.04, .98, 1.) * smoothstep(.2, .6, rich9) * (1. - smoothstep(.1, .42, grey9)) * .27; }      // and team colors stay team colors in the dark` : ''}
    if (vKind < .5) { float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), over = most - .68; if (over > 0.) outgoingLight *= (.68 + over / (1. + over * 2.3)) / most; }      // pale skin in low sun keeps its shape and colour instead of burning out
  #endif
  }
  #include <opaque_fragment>`); }; return m; };
const partMat = fleshed(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: softLight, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
const bodyInk = new THREE.MeshBasicMaterial({ color: '#141a3a', side: THREE.BackSide });
bodyInk.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'float away = length((modelViewMatrix * vec4(position, 1.)).xyz); vec3 transformed = position + normal * (.0022 + .00068 * min(34., away));'); };      // a fine line, much thinner than the scenery's
const veiled = (m, veil) => { const v = m.clone(), base = m.onBeforeCompile; v.alphaToCoverage = true;      // the same look, but see-through: each pixel keeps part of its four samples, with a fine pattern to fill in the steps. No insides showing, no sorting trouble
  v.onBeforeCompile = (sh, r) => { base(sh, r); sh.uniforms.veil = veil; sh.fragmentShader = 'uniform float veil;\nfloat bay(vec2 a) { a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat seen9 = veil + (bay(gl_FragCoord.xy * .5) * .25 + bay(gl_FragCoord.xy) - .47) * .24; if (seen9 < .05) discard; gl_FragColor.a = clamp(seen9, 0., 1.);'); };
  return v; };

