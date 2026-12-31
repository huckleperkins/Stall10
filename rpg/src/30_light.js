/* ---------- 3. Picture: light, sky, materials ----------
   The look comes from Stall 10: three soft tones of toon light, painted skies, melted clouds, and ink round the characters */
const SKIES = {
  day: { name: 'day', sun: [-.62, .66, -.42], sunC: '#ffeac0', sunI: 3.3, sky: '#d3e6ff', ground: '#c3cf9a', amb: 1.3, fog: ['#c4ecff', 60, 250], at: [0, .46, .79, .945, 1], grad: ['#0b62df', '#2394ff', '#63c3ff', '#bdeaff', '#fff1d2'], cloud: ['#93bff2', '#ffffff'], halo: '255,240,190', shine: .32, over: .92, haze: ['#ffe9b8', 1], shade: '#4a3f7a', rich: 1.06, edge: .14, dark: 0 },
  dusk: { name: 'dusk', sun: [-.72, .4, .52], sunC: '#ffbe82', sunI: 3.3, sky: '#b9b4ff', ground: '#a98a72', amb: 1.2, fog: ['#c98fa0', 26, 150], at: [0, .5, .74, .9, 1], grad: ['#2c3f96', '#5d56bd', '#b765b4', '#f58d86', '#ffd08a'], cloud: ['#8a5a9c', '#ffcf9e'], halo: '255,214,140', shine: .46, over: .86, haze: ['#ff9d4d', 1.5], shade: '#3d2570', rich: 1.1, edge: .3, dark: 0, dusk: 1 },
  crypt: { name: 'crypt', sun: [-.32, .88, -.36], sunC: '#9db9ff', sunI: 1.25, sky: '#7288d8', ground: '#4c4a72', amb: 1.0, fog: ['#141a38', 14, 62], at: [0, .5, .78, .93, 1], grad: ['#05070f', '#070a18', '#0a1024', '#0d1530', '#101a38'], cloud: ['#101c4a', '#33487f'], halo: '190,210,255', shine: .62, over: .8, haze: ['#9fb8ff', 0], shade: '#1b1650', rich: 1.12, edge: .42, dark: 1 },
  throne: { name: 'throne', sun: [.2, .82, -.54], sunC: '#a8f0e0', sunI: 1.6, sky: '#6f8fd0', ground: '#4a4a7c', amb: 1.0, fog: ['#10243a', 24, 95], at: [0, .5, .78, .93, 1], grad: ['#040a24', '#091540', '#10275c', '#1c4a78', '#2f7f94'], cloud: ['#101c4a', '#33487f'], halo: '170,255,235', shine: .66, over: .8, haze: ['#7fffe0', 0], shade: '#141a5c', rich: 1.14, edge: .4, dark: 1 },
};
let MOOD = SKIES.day; const SNOW = false, match = null, displayFont = null;
const renderer = new THREE.WebGLRenderer({ canvas: viewEl, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .12, 420); scene.background = new THREE.Color(MOOD.fog[0]); scene.fog = new THREE.Fog(...MOOD.fog);
const maxAniso = renderer.capabilities.getMaxAnisotropy(), hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = new THREE.DirectionalLight('#fff', 1), sunDir = new THREE.Vector3(0, 1, 0), SHADE = matchMedia('(pointer: coarse)').matches ? 2048 : 4096, SUNBOX = 17;
sun.castShadow = true; sun.shadow.mapSize.set(SHADE, SHADE); sun.shadow.radius = 1.6; Object.assign(sun.shadow.camera, { left: -SUNBOX, right: SUNBOX, top: SUNBOX, bottom: -SUNBOX, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(hemi, sun, sun.target);
const sunRight = new THREE.Vector3(), sunUp = new THREE.Vector3();
function aimSun(p) { const texel = SUNBOX * 2 / SHADE, r = p.dot(sunRight), u = p.dot(sunUp); sun.target.position.copy(p).addScaledVector(sunRight, Math.round(r / texel) * texel - r).addScaledVector(sunUp, Math.round(u / texel) * texel - u); sun.position.copy(sun.target.position).addScaledVector(sunDir, 55); }
const LAMPS = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#ffa04a', 0, 13, 1.5); scene.add(l); return l; });      // the nearest torches get real light

let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const canvasTex = (c, repeat) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const steps = new THREE.DataTexture(new Uint8Array(64), 64, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.LinearFilter;
{ const S = THREE.MathUtils.smoothstep; for (let i = 0; i < 64; i++) { const q = i / 31.5 - 1; steps.image.data[i] = 255 * (.3 + .5 * S(q, -.12, .14) + .2 * S(q, .34, .64)); } steps.needsUpdate = true; }
const mat = (color, more) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more });
const inkMat = new THREE.MeshBasicMaterial({ color: '#141a3a', side: THREE.BackSide }); inkMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * (.004 + .0009 * min(30., length((modelViewMatrix * vec4(position, 1.)).xyz)));'); };
const wind = { value: 0 }, flashMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const breeze = (m, amount, base = '1.') => { m.onBeforeCompile = sh => { sh.uniforms.wind = wind; sh.vertexShader = 'uniform float wind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat gust = sin(wind * 1.7 + instanceMatrix[3].x * .21 + instanceMatrix[3].z * .16) + .45 * sin(wind * 3.9 + instanceMatrix[3].z * .7); transformed += vec3(gust, 0., gust * .6) * ${amount} * ${base};`); }; m.customProgramCacheKey = () => 'breeze' + amount + base; return m; };
const mesh = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const softTex = (inner, outer) => { const [c, k] = canvas2d(128, 128), g = k.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer); k.fillStyle = g; k.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, shadeTex = softTex('rgba(12,18,40,1)', 'rgba(12,18,40,0)');

/* The sky: a painted dome and real clouds */
const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }), skyDome = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), skyMat); skyDome.renderOrder = -5; skyDome.frustumCulled = false; scene.add(skyDome);
function paintSky() {
  const [c, k] = canvas2d(2048, 1024), g = k.createLinearGradient(0, 0, 0, 512); MOOD.at.forEach((q, i) => g.addColorStop(q, MOOD.grad[i])); k.fillStyle = g; k.fillRect(0, 0, 2048, 1024); const sunX = ((Math.atan2(sunDir.z, -sunDir.x) / (Math.PI * 2) + 1) % 1) * 2048, sunY = (.5 - Math.asin(sunDir.y) / Math.PI) * 1024, H = MOOD.halo;
  if (MOOD.dark) for (let i = 0; i < 500; i++) { k.fillStyle = `rgba(225,240,255,${.2 + .6 * rand()})`; k.beginPath(); k.arc(rand() * 2048, rand() ** .7 * 450, .6 + rand() ** 6 * 2, 0, 7); k.fill(); }
  for (const [r, col] of MOOD.dark ? [[230, `rgba(${H},.25)`], [90, `rgba(${H},.4)`], [40, 'rgba(255,255,248,1)']] : [[430, `rgba(${H},.36)`], [190, `rgba(${H},.5)`], [62, 'rgba(255,253,235,1)']]) for (const o of [-2048, 0, 2048]) { const q = k.createRadialGradient(sunX + o, sunY, r * (r < 70 ? .72 : 0), sunX + o, sunY, r); q.addColorStop(0, col); q.addColorStop(1, `rgba(${H},0)`); k.fillStyle = q; k.fillRect(sunX + o - r, sunY - r, r * 2, r * 2); }
  skyMat.map?.dispose(); skyMat.map = canvasTex(c); skyMat.needsUpdate = true;
}
const cloudU = { sun: { value: sunDir }, lit: { value: new THREE.Color() }, dim: { value: new THREE.Color() }, low: { value: new THREE.Color() }, halo: { value: new THREE.Color() } };
const clouds = (() => { const g = new THREE.Group(); let sd = 4242; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, list = [[], [], [], []];
  const ring = (n, up0, up1, h0, h1, fade, kinds) => { for (let i = 0; i < n; i++) { const a = (i + .15 + .7 * rnd()) / n * Math.PI * 2, e = (up0 + (up1 - up0) * rnd()) * Math.PI / 180, half = h0 + (h1 - h0) * rnd(), o = new THREE.Object3D(); o.position.set(Math.cos(a) * Math.cos(e) * 305, Math.sin(e) * 305, Math.sin(a) * Math.cos(e) * 305); o.rotation.y = -a + Math.PI / 2 + (rnd() - .5) * .5; o.scale.set(half * (.92 + .2 * rnd()), half * (.86 + .25 * rnd()), half); o.updateMatrix(); list[kinds[Math.floor(rnd() * kinds.length)]].push([o.matrix, fade]); } }; ring(12, 7, 10, 20, 34, .5, [2, 0, 1]); ring(9, 13, 18, 40, 60, .14, [0, 2, 1]); ring(6, 27, 44, 50, 78, 0, [0, 1, 2]); ring(8, 15, 30, 12, 20, .1, [3, 1]);
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: cloudU, vertexShader: `attribute float open, fade; varying vec3 vN, vW; varying float vO, vF, vY; void main() { mat3 k = mat3(instanceMatrix); vN = normalize(mat3(modelMatrix) * (k * (normal / vec3(dot(k[0], k[0]), dot(k[1], k[1]), dot(k[2], k[2]))))); vec4 w = modelMatrix * (instanceMatrix * vec4(position, 1.)); vW = w.xyz - cameraPosition; vO = open; vF = fade; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * (.9996 + .0003 * clamp((length(vW) - 200.) / 200., 0., 1.)); }`,
    fragmentShader: `uniform vec3 sun, lit, dim, low, halo; varying vec3 vN, vW; varying float vO, vF, vY; void main() { vec3 n = normalize(vN), eye = normalize(-vW); float l = dot(n, sun), toSun = max(0., dot(-eye, sun)), rim = 1. - max(0., dot(n, eye)); float t = l * .5 + n.y * .3 + vO * .5 + min(vY, .9) * .2 - .12, a = smoothstep(.16, .44, t) * .55 + smoothstep(.5, .78, t) * .45; vec3 c = mix(dim, lit, a); c = mix(c, mix(dim, low, .2), smoothstep(.25, -.7, n.y) * .75); c += halo * (pow(toSun, 6.) * .3 + pow(toSun, 26.) * .5) * (.25 + .75 * pow(rim, 1.6)); c += lit * pow(rim, 3.) * .12; c = mix(c, low, vF); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  list.forEach((at, k) => { if (!at.length) return; const S = cloudShape(k), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(S.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(S.N, 3)); G.setAttribute('open', new THREE.BufferAttribute(S.A, 1)); G.setIndex(new THREE.BufferAttribute(S.I, 1)); G.setAttribute('fade', new THREE.InstancedBufferAttribute(new Float32Array(at.map(q => q[1])), 1)); const o = new THREE.InstancedMesh(G, m, at.length); at.forEach((q, i) => o.setMatrixAt(i, q[0])); o.frustumCulled = false; o.renderOrder = -4; g.add(o); }); scene.add(g); return g; })();

/* ---------- Characters' materials ---------- */
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const softLight = (() => { const q = new Uint8Array(128); for (let i = 0; i < 128; i++) { const x = i / 127; q[i] = 255 * (.12 + .5 * ss(.46, .58, x) + .38 * ss(.6, .95, x)); } const t = new THREE.DataTexture(q, 128, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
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
${MOOD.dark ? `{ vec3 up9 = inverseTransformDirection(normal, viewMatrix); outgoingLight += (diffuseColor.rgb * .8 + .1) * smoothstep(.42, .86, edge) * (.25 + .75 * saturate(up9.y * .7 + .55)) * vec3(.62, .74, .98); }      // at night the floodlights draw a cool line round everybody` : MOOD.dusk ? `outgoingLight += (diffuseColor.rgb * .5 + .14) * smoothstep(.38, .84, edge) * saturate(lit + .2) * vec3(1.25, .74, .36);      // low sun, gold along the sunny side` : ''}
    ${MOOD.dark ? `if (vKind < .5) { float grey9 = dot(outgoingLight, vec3(.3, .59, .11)), pale9 = smoothstep(.12, .5, dot(diffuseColor.rgb, vec3(.3, .59, .11))), dim9 = 1. - smoothstep(.12, .5, grey9); vec3 tone9 = diffuseColor.rgb / max(.001, dot(diffuseColor.rgb, vec3(.3, .59, .11))) * vec3(1.1, .97, .9); outgoingLight = mix(outgoingLight, tone9 * (grey9 * 1.16 + .03), pale9 * (.3 + .55 * dim9)); }
    else { float grey9 = dot(outgoingLight, vec3(.3, .59, .11)), rich9 = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); outgoingLight += diffuseColor.rgb * vec3(1.04, .98, 1.) * smoothstep(.2, .6, rich9) * (1. - smoothstep(.1, .42, grey9)) * .27; }      // and team colors stay team colors in the dark` : ''}
    if (vKind < .5) { float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), over = most - .68; if (over > 0.) outgoingLight *= (.68 + over / (1. + over * 2.3)) / most; }      // pale skin in low sun keeps its shape and colour instead of burning out
  #endif
  }
  #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'flesh' + (MOOD.dark ? 'n' : MOOD.dusk ? 's' : 'd'); return m; };

const veiled = (m, veil) => { const v = m.clone(), base = m.onBeforeCompile; v.alphaToCoverage = true;      // the same look, but see-through: each pixel keeps part of its four samples, with a fine pattern to fill in the steps. No insides showing, no sorting trouble
  v.onBeforeCompile = (sh, r) => { base(sh, r); sh.uniforms.veil = veil; sh.fragmentShader = 'uniform float veil;\nfloat bay(vec2 a) { a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat seen9 = veil + (bay(gl_FragCoord.xy * .5) * .25 + bay(gl_FragCoord.xy) - .47) * .24; if (seen9 < .05) discard; gl_FragColor.a = clamp(seen9, 0., 1.);'); };
  v.customProgramCacheKey = () => 'veil' + (m.customProgramCacheKey?.() || ''); return v; };
let partMat = null;
const bodyInk = new THREE.MeshBasicMaterial({ color: '#141a3a', side: THREE.BackSide }); bodyInk.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'float away = length((modelViewMatrix * vec4(position, 1.)).xyz); vec3 transformed = position + normal * (.0022 + .00068 * min(34., away));'); };
/* Metal and leather: toon light plus a hard shine and a bright edge */
const shiny = (m, k = .5) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 eye = normalize(vViewPosition); float edge = 1. - saturate(dot(eye, normal));
  #if NUM_DIR_LIGHTS > 0
  float shine = pow(saturate(dot(normal, normalize(directionalLights[0].direction + eye))), 40.); outgoingLight += (diffuseColor.rgb + .25) * smoothstep(.25, .55, shine) * ${k.toFixed(2)};
  #endif
  outgoingLight += (diffuseColor.rgb * .8 + .1) * smoothstep(.6, .85, edge) * ${(k * .7).toFixed(2)}; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'shiny' + k; return m; };
const gearMat = shiny(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: THREE.DoubleSide }), .55), propMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
function setMood(name) {
  MOOD = SKIES[name]; sunDir.set(...MOOD.sun).normalize(); sunRight.set(0, 1, 0).cross(sunDir).normalize(); sunUp.copy(sunDir).cross(sunRight); hemi.color.set(MOOD.sky); hemi.groundColor.set(MOOD.ground); hemi.intensity = MOOD.amb; sun.color.set(MOOD.sunC); sun.intensity = MOOD.sunI;
  scene.background.set(MOOD.fog[0]); scene.fog.color.set(MOOD.fog[0]); scene.fog.near = MOOD.fog[1]; scene.fog.far = MOOD.fog[2]; cloudU.lit.value.set(MOOD.cloud[1]); cloudU.dim.value.set(MOOD.cloud[0]); cloudU.low.value.set(MOOD.grad[3]); cloudU.halo.value.set(`rgb(${MOOD.halo})`); clouds.visible = !MOOD.dark; paintSky();
  partMat = fleshed(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: softLight, side: THREE.DoubleSide, shadowSide: THREE.BackSide })); lens.mood();
}

/* ---------- Building things out of simple shapes ----------
   A Lump collects shapes with their colours and turns into one mesh, so a whole house is a single draw */
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C3 = new THREE.Color(), N3 = new THREE.Matrix3();
class Lump {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { const base = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, v = V3; M4.compose(new THREE.Vector3(x, y, z), Q4.setFromEuler(E3.set(rx, ry, rz)), S3.set(sx, sy, sz)); N3.getNormalMatrix(M4); C3.set(color); const jit = this.jitter ? 1 + (rand() - .5) * this.jitter : 1;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(C3.r * jit, C3.g * jit, C3.b * jit); }
    if (geo.index) for (const k of geo.index.array) this.i.push(base + k); else for (let k = 0; k < P.count; k++) this.i.push(base + k); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(material = propMat, ink = false) { const o = mesh(this.geo(), material); if (ink) { const l = new THREE.Mesh(o.geometry, inkMat); o.add(l); } return o; }
}
const blocks = new Map(), block = (w, h, dd, r = .04) => { const key = [w, h, dd, r].map(q => q.toFixed(3)).join(); let g = blocks.get(key); if (g) return g; g = new THREE.BoxGeometry(w, h, dd, 3, 3, 3); r = Math.min(r, w / 2.01, h / 2.01, dd / 2.01); const P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, dd / 2];      // a box with soft edges that catch the light
  for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)].map((q, k) => { const u = q / H[k]; return Math.abs(u) > .99 ? Math.sign(u) * H[k] : Math.sign(u) * (H[k] - r); }), inner = v.map((q, k) => clampN(q, -H[k] + r, H[k] - r)), n = v.map((q, k) => q - inner[k]), l = Math.hypot(...n) || 1; P.setXYZ(i, ...inner.map((q, k) => q + n[k] / l * r)); N.setXYZ(i, ...n.map(q => q / l)); } blocks.set(key, g); return g; };
const GEO = { ball: new THREE.SphereGeometry(1, 16, 12), low: new THREE.IcosahedronGeometry(1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 14), cone4: new THREE.ConeGeometry(1, 1, 4), cyl6: new THREE.CylinderGeometry(1, 1, 1, 7), ring: new THREE.TorusGeometry(1, .12, 8, 24), half: new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), disc: new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2) };
const tube = (r0, r1, h, seg = 14, open = false) => new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), lathe = (pts, seg = 20, a0 = 0, a1 = Math.PI * 2) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg, a0, a1); return g; };
const rockGeo = k => { const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { V3.fromBufferAttribute(P, i); const n = 1 + .16 * Math.sin(V3.x * 4 + k) * Math.cos(V3.y * 3 + k * 2) + .1 * Math.sin(V3.z * 7 + k * 3); V3.multiplyScalar(Math.min(n, 1.02 + .1 * Math.sin(k))); V3.y = Math.max(V3.y, -.4); P.setXYZ(i, V3.x, V3.y, V3.z); } g.computeVertexNormals(); return g; };
