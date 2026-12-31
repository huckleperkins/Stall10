/* ---------- 5b. Wind you can see ----------
   Long soft streaks that swim along with the wind, some with a curl at the end, and a little arrow by the field map */
const streaks = (() => {
  if (!gale.on) return null; const N = [0, 14, 26][gale.on], SEG = 34, P9 = [], ix = []; for (let i = 0; i <= SEG; i++) for (const e of [-1, 1]) P9.push(i / SEG, e, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const G = new THREE.InstancedBufferGeometry(); G.setIndex(ix); G.setAttribute('position', new THREE.Float32BufferAttribute(P9, 3)); const k = new Float32Array(N * 4); for (let i = 0; i < k.length; i++) k[i] = Math.random(); G.setAttribute('k', new THREE.InstancedBufferAttribute(k, 4)); G.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: wind, at: TURF.at, way: { value: new THREE.Vector2(0, 1) }, tint: { value: new THREE.Color(MOOD.dark ? '#c9d8ff' : '#ffffff') } },
    vertexShader: `uniform float t; uniform vec2 at, way; attribute vec4 k; varying float a; varying float e;
void main() { float beat = t * (.2 + .07 * k.x) + k.y * 7., run = fract(beat), turn = floor(beat), s = position.x; vec2 r = fract(vec2(k.z, k.w) + turn * vec2(.618, .381)), base = mod(r * 48. - at, 48.) - 24. + at, side = vec2(way.y, -way.x);
  float len = 5. + 4. * k.w, along = (run - .5) * 20. + (s - .5) * len, up = .7 + 3.6 * fract(k.x * 7. + turn * .27), sway = .35 * sin(s * 5. + t * 1.6 + k.y * 20.);
  float curl = step(.55, fract(k.z * 5. + turn * .5)) * smoothstep(.62, .66, s), an = clamp((s - .64) / .36, 0., 1.) * 5.4, R = .42 * (1. - .45 * clamp((s - .64) / .36, 0., 1.)); vec2 loop = vec2(sin(an) * R - (s - .64) * len, R * (1. - cos(an))) * curl;
  vec3 p = vec3(base.x + way.x * (along + loop.x) + side.x * sway, up + .16 * sin(s * 6. + t) + loop.y, base.y + way.y * (along + loop.x) + side.y * sway);
  float reveal = smoothstep(0., .12, run * 1.25 - (1. - s) * .22) * smoothstep(0., .3, 1. - run); a = reveal * sin(3.14159 * clamp(s, .02, .98)); e = position.y; vec4 v = modelViewMatrix * vec4(p, 1.); a *= smoothstep(3.5, 9., -v.z) * smoothstep(70., 40., -v.z) ; v.y += position.y * (.02 + .0021 * -v.z) * sin(3.14159 * clamp(s, .04, .96)); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform vec3 tint; varying float a; varying float e; void main() { float f = a * (1. - smoothstep(.45, 1., abs(e))) * .9; if (f < .01) discard; gl_FragColor = vec4(tint, f); }' });
  m.uniforms.tint.value.multiplyScalar(MOOD.dark ? .8 : 1.05); const o = new THREE.Mesh(G, m); o.frustumCulled = false; scene.add(o); return o; })();
const galeWay = new THREE.Vector3();
function drawWind() {
  const on = airy() && play.mode !== 'off' && !screen.open, el = $('gale'); if (el.hidden === on) { el.hidden = !on; el.querySelector('span').textContent = gale.on > 1 ? 'Windy' : 'Breezy'; }
  if (streaks) { streaks.visible = !drill; streaks.material.uniforms.way.value.set(Math.sin(gale.way), Math.cos(gale.way)); } if (!on) return;
  camera.getWorldDirection(galeWay); const l = Math.hypot(galeWay.x, galeWay.z) || 1, fx = galeWay.x / l, fz = galeWay.z / l, gx = Math.sin(gale.way), gz = Math.cos(gale.way); el.firstElementChild.style.transform = `rotate(${Math.round(Math.atan2(gz * fx - gx * fz, gx * fx + gz * fz) * 57.2958)}deg)`;      // up means away from you
}
