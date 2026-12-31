/* ---------- 6e. The finishing pass ----------
   The scene is drawn into a picture first, and then this works on the picture: soft shade where things touch, a glow round bright things,
   haze toward the sun, a little colour grading, and a blurred background when the camera is in close. */
const lens = (() => {
  const V = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; page.add(quad);
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 v;\n' + frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), U = value => ({ value });
  const target = (type = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const shade = target(THREE.UnsignedByteType), shade2 = target(THREE.UnsignedByteType), glow = [target(), target(), target(), target()], rise = [target(), target(), target()], back = [target(), target()];
  const WHOLE = `vec3 whole(sampler2D t, vec2 u, vec2 e) { vec3 c = texture2D(t, u).rgb; if (any(isnan(c)) || any(isinf(c))) { c = texture2D(t, u + e * 2.).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.); } return c; }      // a broken pixel takes its neighbour's colour, so no blur can spread it\n`;
  const eye = { depth: U(main.depthTexture), k: U(new THREE.Vector2()), nf: U(new THREE.Vector2(.5, 400)), px: U(new THREE.Vector2()) };
  const see = `uniform sampler2D depth; uniform vec2 k, nf, px;
float far(vec2 u) { float d = texture2D(depth, u).r * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)); }
vec3 at(vec2 u) { float z = far(u); return vec3((u * 2. - 1.) * k * z, -z); }\n`;
  const ao = pass(see + `uniform float size;
void main() {
  vec3 p = at(v); if (-p.z > 90.) { gl_FragColor = vec4(1.); return; }
  vec3 l = p - at(v - vec2(px.x, 0.)), r = at(v + vec2(px.x, 0.)) - p, d = p - at(v - vec2(0., px.y)), t = at(v + vec2(0., px.y)) - p, n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(t.z) ? d : t));
  float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0.; vec2 reach = .5 * size / k / -p.z;
  for (int i = 0; i < 12; i++) { float q = (float(i) + .5) / 12., a = spin + float(i) * 2.39996; vec3 s = at(v + vec2(cos(a), sin(a)) * reach * sqrt(q)) - p; float dd = dot(s, s); sum += max(0., dot(n, s) - .012 - .0016 * -p.z) / (dd + .012) * max(0., 1. - dd / (size * size)); }
  gl_FragColor = vec4(vec3(mix(max(0., 1. - sum * size * .3), 1., smoothstep(55., 90., -p.z))), 1.);
}`, { ...eye, size: U(.62) });
  const calm = pass(see + `uniform sampler2D tex; uniform vec2 way;
void main() { float z = far(v), sum = 0., w = 0.; for (int i = -3; i <= 3; i++) { vec2 u = v + way * px * float(i); float q = exp(-float(i * i) * .16) * max(.001, 1. - abs(far(u) - z) * 2.2); sum += texture2D(tex, u).r * q; w += q; } gl_FragColor = vec4(vec3(sum / w), 1.); }`, { ...eye, tex: U(null), way: U(new THREE.Vector2(1, 0)) });
  const bright = pass(WHOLE + `uniform sampler2D tex; uniform vec2 px; uniform float over;
vec3 take(vec2 o) { vec3 c = min(whole(tex, v + o * px, px), vec3(6.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(over, over + .5, l); }
void main() { gl_FragColor = vec4((take(vec2(-1., -1.)) + take(vec2(1., -1.)) + take(vec2(-1., 1.)) + take(vec2(1., 1.))) * .25, 1.); }`, { tex: U(main.texture), px: U(new THREE.Vector2()), over: U(MOOD.over) });
  const down = pass(`uniform sampler2D tex; uniform vec2 px; void main() { gl_FragColor = (texture2D(tex, v) * 4. + texture2D(tex, v - px) + texture2D(tex, v + px) + texture2D(tex, v + vec2(px.x, -px.y)) + texture2D(tex, v - vec2(px.x, -px.y))) / 8.; }`, { tex: U(null), px: U(new THREE.Vector2()) });
  const up = pass(`uniform sampler2D tex, own; uniform vec2 px; void main() { vec4 c = texture2D(tex, v + vec2(-px.x * 2., 0.)) + texture2D(tex, v + vec2(px.x * 2., 0.)) + texture2D(tex, v + vec2(0., px.y * 2.)) + texture2D(tex, v - vec2(0., px.y * 2.)) + 2. * (texture2D(tex, v + px) + texture2D(tex, v - px) + texture2D(tex, v + vec2(px.x, -px.y)) + texture2D(tex, v - vec2(px.x, -px.y))); gl_FragColor = c / 12. * .75 + texture2D(own, v) * .6; }`, { tex: U(null), own: U(null), px: U(new THREE.Vector2()) });
  const loose = pass(WHOLE + see + `uniform sampler2D tex; uniform float focus; void main() { vec4 sum = vec4(0.); for (int i = 0; i < 4; i++) { vec2 u = v + (vec2(mod(float(i), 2.), floor(float(i) * .5)) - .5) * px * 2.; float a = smoothstep(focus * 1.3, focus * 2.4, far(u)) + .0005; sum += vec4(min(whole(tex, u, px), vec3(3.)) * a, a); } gl_FragColor = sum * .25; }`, { ...eye, tex: U(main.texture), focus: U(3) });
  const blur = pass(`uniform sampler2D tex; uniform vec2 px; void main() { vec4 sum = vec4(0.); for (int i = 0; i < 18; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 18.); sum += texture2D(tex, v + vec2(cos(a), sin(a)) * r * px); } gl_FragColor = sum / 18.; }`, { tex: U(null), px: U(new THREE.Vector2()) });
  const last = pass(WHOLE + see + `uniform sampler2D tex, shade, glow, back; uniform float deepen, shine, soft, focus, rich, dusk, dark, wet, clock; uniform vec3 air; uniform vec3 eyeAt; uniform vec2 lit; uniform vec3 sun, haze, tint, toned; uniform float lift, grain; uniform mat3 turn;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
vec3 puddle(vec3 c, vec3 p, vec3 w) {      // wet ground: follow the view as it bounces off the water, and look up what it meets in the picture we already have
  float pool = smoothstep(.5, .62, cloudy(w.xz * .23) * .65 + cloudy(w.xz * .71 + 9.) * .35), dist = -p.z; vec3 flat3 = vec3(turn[0][1], turn[1][1], turn[2][1]); vec2 rip = vec2(cloudy(w.xz * 9. + clock * 2.3), cloudy(w.xz * 9. - clock * 2.1 + 40.)) - .5; rip *= mix(.09, .018, pool) / (1. + dist * .05);
  vec3 n = normalize(flat3 + vec3(rip, 0.)), d = normalize(reflect(normalize(p), n)); float face = 1. - max(0., dot(-normalize(p), flat3)), much = (.05 + .95 * pow(face, 3.4)) * mix(.4, 1., pool) * wet; vec3 seen = air, q = p; float step2 = .22 + dist * .02, got = 0.;
  for (int i = 0; i < 22; i++) { q += d * step2; step2 *= 1.17; if (q.z > -.5) break; vec2 u = q.xy / (-q.z) / k * .5 + .5; if (u.x < 0. || u.x > 1. || u.y > 1. || u.y < 0.) break; float z = far(u), gap = -q.z - z; if (gap > 0. && gap < step2 * 1.6 + .5) { vec2 u2 = (q - d * step2 * .45).xy / (-(q - d * step2 * .45).z) / k * .5 + .5; seen = min(texture2D(tex, abs(far(u2) - z) < 1.5 ? u2 : u).rgb, vec3(3.)); got = 1.; float edge = min(min(u.x, 1. - u.x) * 2., 1. - u.y); seen = mix(air, seen, smoothstep(0., .3, edge)); break; } if (i == 21 && z > 200.) seen = mix(air, texture2D(tex, u).rgb, .6); }
  much *= mix(.6, 1., got); return mix(c * mix(1., mix(.78, .6, pool), wet), seen, clamp(much, 0., .92) * (1. - smoothstep(60., 110., dist)));
}
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec3 c = whole(tex, v, px * .5); float z = far(v);
  if (wet > 0.) { vec3 p = at(v), w = eyeAt + turn * p; if (w.y < .07 && w.y > -.6 && abs(w.x) < 70.) c = puddle(c, p, w); }
  c *= mix(vec3(1.), mix(tint, vec3(1.), texture2D(shade, v).r), deepen);
  if (soft > .01) { vec4 b = texture2D(back, v); float a = smoothstep(focus * 1.3, focus * 2.4, z) * soft; c = mix(c, b.rgb / max(b.a, .0005), a); }
  vec3 ray = normalize(turn * vec3((v * 2. - 1.) * k, -1.)); float toSun = max(0., dot(ray, sun)); c += haze * (pow(toSun, 5.) * .22 + pow(toSun, 40.) * .3) * smoothstep(6., 120., z);
  if (dark > 0.) { vec3 w = eyeAt + turn * at(v); float out2 = length(max(abs(w.xz) - lit, 0.)) + max(0., w.y - 7.) * .8; c *= z > 290. || eyeAt.y > 50. ? 1. : mix(1., .3, dark * smoothstep(0., 34., out2)); }      // only the pitch is under the floodlights (the halftime room sits high above it, with its own light)
  c += texture2D(glow, v).rgb * shine;
  c = srgb(clamp(c, 0., 1.)); float g = dot(c, vec3(.299, .587, .114)); c = mix(vec3(g), c, rich); c = mix(c, c * c * (3. - 2. * c), .16); vec2 q = v - .5; c *= 1. - dusk * smoothstep(.18, .62, dot(q, q));
  c = c * toned * (1. - lift) + lift; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * grain / 255.; gl_FragColor = vec4(c, 1.);
}`, { ...eye, tex: U(main.texture), shade: U(shade2.texture), glow: U(rise[0].texture), back: U(back[1].texture), deepen: U(1), shine: U(MOOD.shine), soft: U(0), focus: U(3), rich: U(MOOD.rich), toned: U(new THREE.Vector3(1, 1, 1)), lift: U(0), grain: U(1), dusk: U(MOOD.edge), dark: U(0), eyeAt: U(camera.position), lit: U(new THREE.Vector2(1, 1)), sun: U(sunDir), haze: U(new THREE.Color(MOOD.haze[0]).multiplyScalar(MOOD.haze[1])), tint: U(new THREE.Color(MOOD.shade)), turn: U(new THREE.Matrix3()), wet: U(0), clock: U(0), air: U(new THREE.Color(MOOD.fog[0]).lerp(new THREE.Color(MOOD.grad[2]), .5).multiplyScalar(MOOD.dark ? 1 : .72)) });
  const P = { on: true, soft: 0, focus: 3, last, bright, main }; let W = 0, H = 0;
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(page, flatCam); };
  P.fit = () => { const s = renderer.getDrawingBufferSize(new THREE.Vector2()), smooth = [4, 2, 2, 0][quality]; if (main.samples !== smooth) { main.samples = smooth; main.dispose(); } if (s.x === W && s.y === H) return; W = s.x; H = s.y; const f = (t, k) => t.setSize(Math.max(1, Math.ceil(W / k)), Math.max(1, Math.ceil(H / k))); main.setSize(W, H); f(shade, 2); f(shade2, 2); glow.forEach((t, i) => f(t, 2 << i)); rise.forEach((t, i) => f(t, 2 << i)); back.forEach(t => f(t, 3)); };
  P.mood = () => { const L = last.uniforms; bright.uniforms.over.value = MOOD.over; L.rich.value = MOOD.rich; L.dusk.value = MOOD.edge; L.sun.value = sunDir; L.haze.value.set(MOOD.haze[0]).multiplyScalar(MOOD.haze[1]); L.tint.value.set(MOOD.shade); };
  P.draw = () => {
    if (!P.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    P.fit(); renderer.setRenderTarget(main); renderer.render(scene, camera); const e = camera.projectionMatrix.elements, tools = quality < 2, light = quality < 3; last.uniforms.shine.value = light ? MOOD.shine : 0;  eye.k.value.set(1 / e[0], 1 / e[5]); eye.nf.value.set(camera.near, camera.far); eye.px.value.set(2 / W, 2 / H);
    last.uniforms.deepen.value = tools ? 1 : 0; if (tools) { run(ao, shade); calm.uniforms.tex.value = shade.texture; calm.uniforms.way.value.set(1, 0); run(calm, shade2); calm.uniforms.tex.value = shade2.texture; calm.uniforms.way.value.set(0, 1); run(calm, shade); last.uniforms.shade.value = shade.texture; }
    if (light) { bright.uniforms.px.value.set(1 / W, 1 / H); run(bright, glow[0]); for (let i = 1; i < 4; i++) { down.uniforms.tex.value = glow[i - 1].texture; down.uniforms.px.value.set(1 / glow[i - 1].width, 1 / glow[i - 1].height); run(down, glow[i]); }
    for (let i = 2; i >= 0; i--) { const from = i === 2 ? glow[3] : rise[i + 1]; up.uniforms.tex.value = from.texture; up.uniforms.own.value = glow[i].texture; up.uniforms.px.value.set(.5 / from.width, .5 / from.height); run(up, rise[i]); } }
    const s = tools ? P.soft : 0; last.uniforms.soft.value = s; last.uniforms.focus.value = loose.uniforms.focus.value = P.focus; if (s > .01) { run(loose, back[0]); blur.uniforms.tex.value = back[0].texture; blur.uniforms.px.value.set(.011 * H / W * s, .011 * s); run(blur, back[1]); }
    last.uniforms.turn.value.setFromMatrix4(camera.matrixWorld);  run(last, null);
  };
  return P;
})();
