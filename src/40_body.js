/* Modelling: surfaces are lists of cross-sections, [height, half width, depth in front, depth behind, x, z], smoothed into a tube */
const knot = (K, u, k) => { const n = K.length - 1, f = Math.min(n - .0001, Math.max(0, u * n)), i = Math.floor(f), t = f - i, a = K[Math.max(0, i - 1)][k] || 0, b = K[i][k] || 0, c = K[i + 1][k] || 0, d = K[Math.min(n, i + 2)][k] || 0;
  return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
const newMould = () => ({ pos: [], nor: [], col: [], uv: [], kind: [], bone: [], wt: [], idx: [], line: [], shirt: [] });
function skinOver(out, rows, n, at, { color, shade, tint, weigh, kind = 0, uv, uvAt, line = true, into = 'idx' }) {      // at(i, angle) gives each point; rows run upwards
  const base = out.pos.length / 3, P = [], N = [], id = (i, j) => i * n + j % n, wrap = uv ? n + 1 : n, C1 = new THREE.Color(color || '#fff');
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { P.push(at(i / (rows - 1), j / n * Math.PI * 2)); N.push([0, 0, 0]); }
  const face = (a, b, c) => { const p = P[a], q = P[b], r = P[c], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k][0] += x; N[k][1] += y; N[k][2] += z; } };
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < n; j++) { face(id(i, j), id(i, j + 1), id(i + 1, j)); face(id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)); }
  for (const i of [0, rows - 1]) { const p = P[i * n], q = P[i * n + (n >> 1)]; if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .012) { const s = [0, 0, 0]; for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) s[k] += N[i * n + j][k]; for (let j = 0; j < n; j++) N[i * n + j] = s.slice(); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < wrap; j++) { const p = P[id(i, j)], q = N[id(i, j)], l = Math.hypot(...q) || 1, u = i / (rows - 1), s = shade ? shade(p[0], p[1], p[2], u, j / n * Math.PI * 2) : 1, w = weigh(p[0], p[1], p[2]), c = tint && tint(u, j / n) || C1;
    out.pos.push(...p); out.nor.push(q[0] / l, q[1] / l, q[2] / l); out.col.push(c.r * s, c.g * s, c.b * s); out.kind.push(kind); if (uvAt) out.uv.push(...uvAt(u, j / n, p)); else if (uv) out.uv.push(j / n, .5 + u / 2); else out.uv.push(0, 0);
    for (let k = 0; k < 4; k++) { out.bone.push(w[k * 2] ?? 0); out.wt.push(w[k * 2 + 1] ?? 0); } }
  const v = (i, j) => base + i * wrap + (uv ? j : j % n);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < n; j++) { const q = [v(i, j), v(i, j + 1), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)]; out[into].push(...q); if (line === true || line && line(i)) out.line.push(...q); }
}
const ringed = (K, square = 1) => (u, a) => { const s = Math.sin(a), c = Math.cos(a), f = square === 1 ? x => x : x => Math.sign(x) * Math.abs(x) ** square; return [knot(K, u, 4) + knot(K, u, 1) * f(s), knot(K, u, 0), knot(K, u, 5) + knot(K, u, c > 0 ? 2 : 3) * f(c)]; };
const rod = (p, q, bend, r0, r1) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = d.clone().normalize(), a = new THREE.Vector3(1, 0, 0); if (Math.abs(n.x) > .8) a.set(0, 0, 1); const e = a.clone().cross(n).normalize(), f = n.clone().cross(e);      // a thin limb between two points, round at the far end
  return (u, w) => { const r = (r0 + (r1 - r0) * u) * (u > .72 ? Math.sqrt(Math.max(0, 1 - ((u - .72) / .28) ** 2)) : 1), c = Math.cos(w) * r, s = Math.sin(w) * r; return [0, 1, 2].map(k => { const K = 'xyz'[k]; return p[k] + d[K] * u + bend[k] * u * u + f[K] * c + e[K] * s; }); }; };
function stick(out, geo, m4, color, bone, kind = 3, line = false) {      // any ready-made shape, fixed to one bone
  const base = out.pos.length / 3, P = geo.attributes.position, Nn = geo.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4), c = new THREE.Color(color);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); out.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); out.nor.push(v.x, v.y, v.z); out.col.push(c.r, c.g, c.b); out.uv.push(0, 0); out.kind.push(kind); out.bone.push(bone, 0, 0, 0); out.wt.push(1, 0, 0, 0); }
  const I = geo.index ? [...geo.index.array] : Array.from({ length: P.count }, (_, i) => i); for (const i of I) { out.idx.push(base + i); if (line) out.line.push(base + i); }
}
const put = (px, py, pz, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const ballGeo = new THREE.SphereGeometry(1, 14, 10), lidGeo = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, 1.2), knobGeo = new THREE.IcosahedronGeometry(1, 1), boxGeo = new THREE.BoxGeometry(1, 1, 1), lipGeo = new THREE.TorusGeometry(1, .13, 6, 14, Math.PI * .8);
const THIGH = .44, SHIN = .42, LEG = THIGH + SHIN, HEAD = 1.15;
const SKULL = [[1.574, .024, .07, .0], [1.584, .042, .085, .018], [1.605, .055, .0905, .042], [1.632, .0635, .092, .062], [1.66, .0695, .0925, .08], [1.69, .0735, .092, .092], [1.72, .0755, .0935, .098], [1.75, .0755, .0915, .099], [1.777, .070, .083, .093], [1.80, .058, .067, .077], [1.8175, .038, .043, .052], [1.8265, .015, .017, .022], [1.8275, .001, .001, .001]];
const skullAt = (y, a) => { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (knot(SKULL, m, 0) < y) lo = m; else hi = m; } const s = Math.sin(a), c = Math.cos(a); return [knot(SKULL, lo, 1) * s, y, knot(SKULL, lo, c > 0 ? 2 : 3) * c]; };
const gripQ = new THREE.Quaternion(), gripV = new THREE.Vector3();

/* Cloth: the shirt, sleeves and shorts hang on loose nets of points with real weight. Gravity, wind and the player's own movement pull the points about, the body holds them out, and the fabric is drawn between them */
const CLOTH = { gravity: 9.8, inertia: .85, drag: 1.7, flap: .1, settle: 5, shape: 60, slack: .16, stiff: .4, step: 1 / 100, breeze: [1.4, .5] };
const sliceOf = (K, y) => { let lo = 0, hi = 1; for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2; if (knot(K, m, 0) < y) lo = m; else hi = m; } return [1, 2, 3, 4, 5].map(k => knot(K, lo, k)); };      // half width, depth in front and behind, and centre at this height
const pow3 = (v, e) => e === 1 ? v : Math.sign(v) * Math.abs(v) ** e, rimAt = ([w, f, b, x, z], y, a, sq = 1) => { const s = Math.sin(a), c = Math.cos(a); return [x + w * pow3(s, sq), y, z + (c > 0 ? f : b) * pow3(c, sq)]; };
function makeCloth(size) {
  const P = [], links = [], TURN = Math.PI * 2; let n = 0, A = null, used = [], clock = 0, fresh = true, lx = 0, ly = 0, lz = 0, vx0 = 0, vy0 = 0, vz0 = 0;
  const net = ({ K, sq = 1, cols, rows, body, bodySq = 1, weigh, room, spare = .007, shirt = false, knee = 0 }) => {      // K: the garment's shape. rows: heights from the top, which is sewn on, down to the hem. body: what it hangs over. room: how far each row may stray
    const base = P.length, last = rows.length - 1, id = (r, c) => base + r * cols + (c + cols) % cols;
    rows.forEach((y, r) => { const g = sliceOf(K, y), b = sliceOf(body, y); for (let c = 0; c < cols; c++) { const a = c / cols * TURN, at = rimAt(g, y, a, sq); P.push({ at, under: rimAt(b, y, a, bodySq), w: weigh(...at), pin: !r, up: id(Math.max(0, r - 1), c), down: id(Math.min(last, r + 1), c), left: id(r, c - 1), right: id(r, c + 1), room: room[r], spare, shirt: shirt ? r : 0, knee: r > 1 ? knee : 0, beat: r * -1.25 + c * 2.1 }); } });
    for (let r = 1; r <= last; r++) for (let c = 0; c < cols; c++) links.push([id(r - 1, c), id(r, c)]);
    for (let r = 1; r <= last; r++) for (let c = 0; c < cols; c++) links.push([id(r, c), id(r, c + 1)]);
    return (px, y, pz) => { if (y >= rows[0]) return weigh(px, y, pz);      // each bit of fabric follows the four points round it
      const [w, f, b, x, z] = sliceOf(K, Math.max(y, rows[last])), a = Math.atan2(pow3((px - x) / w, 1 / sq), pow3((pz - z) / (pz > z ? f : b), 1 / sq)), q = ((a / TURN + 1) % 1) * cols, c = Math.floor(q), v = q - c; let r = 0; while (r < last - 1 && y < rows[r + 1]) r++;
      const h = Math.min(1, (rows[r] - y) / (rows[r] - rows[r + 1])), N = B0; return [N + id(r, c), (1 - h) * (1 - v), N + id(r, c + 1), (1 - h) * v, N + id(r + 1, c), h * (1 - v), N + id(r + 1, c + 1), h * v]; };
  };
  let B0 = 0; const start = bones => { B0 = bones; };
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((q, i) => q - b[i]);
  const ready = (inverse, top) => { n = P.length; const F = k => new Float32Array(n * k), I = k => new Uint16Array(n * k);
    A = { at: F(3), nor: F(3), frame: F(9), bi: I(3), bw: F(3), near: I(4), pin: new Uint8Array(n), gap: F(1), room: F(1), beat: F(1), thigh: F(2), ahead: new Int8Array(n), side: new Int8Array(n), knee: new Int8Array(n), x: F(3), v: F(3), was: F(3), to: F(3), aim: F(3), old: F(3), out: F(3), face: F(3), flap: F(1), a: I(0), b: I(0), len: null };
    P.forEach((p, i) => { const t = norm(minus(P[p.right].at, P[p.left].at)), nn = norm(cross3(t, minus(P[p.up].at, P[p.down].at))), e2 = cross3(nn, t); A.at.set(p.at, i * 3); A.nor.set(nn, i * 3); A.frame.set([...t, ...e2, ...nn], i * 9); A.near.set([p.left, p.right, p.up, p.down], i * 4);
      for (let k = 0, o = 0; k < p.w.length; k += 2) if (p.w[k + 1] > .001) { let u = used.indexOf(p.w[k]); if (u < 0) u = used.push(p.w[k]) - 1; A.bi[i * 3 + o] = u; A.bw[i * 3 + o] = p.w[k + 1]; o++; }
      A.pin[i] = p.pin ? 1 : 0; const d = minus(p.at, p.under); A.gap[i] = Math.max(.002, d[0] * nn[0] + d[1] * nn[1] + d[2] * nn[2] - p.spare) * size; A.room[i] = p.room * size; A.beat[i] = p.beat; A.knee[i] = p.knee; A.face.set(nn, i * 3);
      if (p.shirt > 3) for (const s of [0, 1]) A.thigh[i * 2 + s] = Math.min(.134, .01 + Math.hypot(p.at[0] - (s ? .092 : -.092), p.at[2]) - .002) * size; A.ahead[i] = p.shirt > 3 ? p.at[2] > 0 ? 1 : -1 : 0; A.side[i] = p.shirt > 1 && Math.abs(p.at[0]) > .09 ? Math.sign(p.at[0]) : 0; });
    A.a = new Uint16Array(links.map(l => l[0])); A.b = new Uint16Array(links.map(l => l[1])); A.len = new Float32Array(links.map(([a, b]) => Math.hypot(...minus(P[a].at, P[b].at)) * size)); A.pull = new Float32Array(links.map(([a, b]) => A.pin[a] ? 1 : P[b].up === a ? .72 : .5)); A.firm = new Float32Array(links.map(([a, b]) => P[b].up === a ? CLOTH.stiff : CLOTH.slack));
    A.rest = used.map(b => { const e = inverse[b].elements; return [e[12], e[13], e[14]]; }); A.B = new Float32Array(used.length * 12); A.top = top; P.length = links.length = 0; return n; };
  const step = (rig, bones, legs, arms, root, dt, near) => {
    const { at, nor, frame, bi, bw, near: by, pin, knee, gap, room, beat, thigh, ahead, side, x, v, was, to, aim, old, out, face, flap, a, b, len, pull, firm, rest, B } = A, M = rig.boneMatrices, first = B0, X = root.position.x, Y = root.position.y, Z = root.position.z, floor = .012 - Y;
    /* 1. Where the body alone would carry each point, measured from the player's own spot on the ground */
    for (let u = 0; u < used.length; u++) { const e = bones[used[u]].matrixWorld.elements, r = rest[u], q = u * 12; B[q] = e[0]; B[q + 1] = e[1]; B[q + 2] = e[2]; B[q + 3] = e[4]; B[q + 4] = e[5]; B[q + 5] = e[6]; B[q + 6] = e[8]; B[q + 7] = e[9]; B[q + 8] = e[10];
      B[q + 9] = e[0] * r[0] + e[4] * r[1] + e[8] * r[2] + e[12] - X; B[q + 10] = e[1] * r[0] + e[5] * r[1] + e[9] * r[2] + e[13] - Y; B[q + 11] = e[2] * r[0] + e[6] * r[1] + e[10] * r[2] + e[14] - Z; }
    let moved = 0; const lift = A.top.map(q => { const r = legs[q].top.quaternion, dy = 1 - 2 * (r.x * r.x + r.z * r.z), dz = -2 * (r.y * r.z + r.w * r.x), dx = -2 * (r.x * r.y - r.w * r.z); return [Math.atan2(dz, dy), legs[q].side * .092 + dx * .17]; });
    const tidy9 = q => 1 - .68 * ss(1.02, 1.42, Math.abs(lift[q][0])), tidy0 = tidy9(0), tidy1 = tidy9(1);      // sitting down, the legs of the shorts lie on the thighs instead of hanging off them in rags
    for (let i = 0, k = 0; i < n; i++, k += 3) { let py = at[k + 1], pz = at[k + 2], ny = nor[k + 1], nz = nor[k + 2]; const px = at[k], nx = nor[k]; let sx = 0, sy = 0, sz = 0, ox = 0, oy = 0, oz = 0;
      if (ahead[i]) { const o = ahead[i], front = pz * o; let most = 0;       // the front of the shirt lies along a lifted thigh, and the back along one that is stretched out behind: down to the crease, then on along the leg
        for (let q = 0; q < 2; q++) { const an = lift[q][0] * o, gap2 = Math.abs(px - lift[q][1]); if (an < .1 || gap2 > .19) continue; const sn = Math.sin(an), cs = Math.cos(an), hold = 1 - ss(.075, .19, gap2), R = (.124 + .016 * ss(.5, 1.3, an)) * Math.sqrt(Math.max(.12, 1 - gap2 * gap2 / .0256)), al = Math.max(0, (front - R * cs) / sn), crease = Math.min(.1, R * sn - al * cs), over = crease - (at[k + 1] - .94); if (over <= 0 || over * hold <= most) continue;
          most = over * hold; const along = al + over; py = at[k + 1] + (.94 + R * sn - along * cs - at[k + 1]) * hold; pz = at[k + 2] + ((along * sn + R * cs) * o - at[k + 2]) * hold; const m = Math.min(1, over / .04) * hold; ny = nor[k + 1] * (1 - m) + sn * m; nz = nor[k + 2] * (1 - m) + cs * o * m; } }
      for (let j = k; j < k + 3; j++) { const w = bw[j]; if (w === 0) break; const q = bi[j] * 12; sx += w * (B[q] * px + B[q + 3] * py + B[q + 6] * pz + B[q + 9]); sy += w * (B[q + 1] * px + B[q + 4] * py + B[q + 7] * pz + B[q + 10]); sz += w * (B[q + 2] * px + B[q + 5] * py + B[q + 8] * pz + B[q + 11]); ox += w * (B[q] * nx + B[q + 3] * ny + B[q + 6] * nz); oy += w * (B[q + 1] * nx + B[q + 4] * ny + B[q + 7] * nz); oz += w * (B[q + 2] * nx + B[q + 5] * ny + B[q + 8] * nz); }
      const l = 1 / Math.sqrt(ox * ox + oy * oy + oz * oz); out[k] = ox * l; out[k + 1] = oy * l; out[k + 2] = oz * l; was[k] = to[k]; was[k + 1] = to[k + 1]; was[k + 2] = to[k + 2]; to[k] = sx; to[k + 1] = sy; to[k + 2] = sz; if (pin[i]) moved = Math.max(moved, Math.abs(sx - was[k]) + Math.abs(sy - was[k + 1]) + Math.abs(sz - was[k + 2])); }
    /* 2. How the player is moving: the fabric lags behind when they speed up, stop or turn, and the air pushes on it */
    const jump = Math.abs(X - lx) + Math.abs(Y - ly) + Math.abs(Z - lz); let gx = 0, gy = 0, gz = 0;
    if (fresh || jump > 1.2 || moved > .5 || (!dt && moved > .02)) { x.set(to); was.set(to); v.fill(0); vx0 = vy0 = vz0 = 0; fresh = false; }
    else if (dt) { const k = 1 - Math.exp(-20 * dt), ax = ((X - lx) / dt - vx0) * k, ay = ((Y - ly) / dt - vy0) * k, az = ((Z - lz) / dt - vz0) * k, m = CLOTH.inertia * Math.min(1, 32 * dt / (Math.hypot(ax, ay, az) || 1)) / dt; vx0 += ax; vy0 += ay; vz0 += az; gx = -ax * m; gy = -ay * m; gz = -az * m; }
    lx = X; ly = Y; lz = Z;
    if (dt) { clock += dt; const subs = near ? Math.max(1, Math.min(3, Math.ceil(dt / CLOTH.step - .3))) : 1, h = dt / subs, wx = CLOTH.breeze[0] - vx0, wy = -vy0, wz = CLOTH.breeze[1] - vz0, gust = Math.min(70, wx * wx + wy * wy + wz * wz) * CLOTH.flap, damp = 1 - Math.exp(-CLOTH.settle * h), rate = 13 + 1.6 * Math.sqrt(wx * wx + wz * wz), drag = CLOTH.drag, shape = CLOTH.shape, fall = gy - CLOTH.gravity;
      for (let i = 0; i < n; i++) flap[i] = gust * (Math.sin(clock * rate + beat[i]) + .6 * Math.sin(clock * rate * 1.7 + beat[i] * 1.9));
      const legAt = near ? A.top.map(q => { const e = legs[q].top.matrixWorld.elements, L = 1 / size; return [e[12] - X, e[13] - Y, e[14] - Z, e[0] * L, e[1] * L, e[2] * L, -e[4] * L, -e[5] * L, -e[6] * L, e[8] * L, e[9] * L, e[10] * L]; }) : null, kneeAt = near ? legs.map(q => { const e = q.low.matrixWorld.elements; return [e[12] - X, e[13] - Y, e[14] - Z]; }) : null, KR = .078 * size, armAt = near ? arms.map(q => { const e = q.low.matrixWorld.elements, L = -.26; return [e[12] - X, e[13] - Y, e[14] - Z, e[4] * L, e[5] * L, e[6] * L]; }) : null;
      for (let s = 1; s <= subs; s++) { const f = s / subs;
        /* 3. Weight, wind and momentum */
        for (let i = 0, k = 0; i < n; i++, k += 3) { const ax = was[k] + (to[k] - was[k]) * f, ay = was[k + 1] + (to[k + 1] - was[k + 1]) * f, az = was[k + 2] + (to[k + 2] - was[k + 2]) * f; aim[k] = ax; aim[k + 1] = ay; aim[k + 2] = az; if (pin[i]) { x[k] = ax; x[k + 1] = ay; x[k + 2] = az; continue; }
          let vx = v[k], vy = v[k + 1], vz = v[k + 2]; const nx = face[k], ny = face[k + 1], nz = face[k + 2], blow = ((wx - vx) * nx + (wy - vy) * ny + (wz - vz) * nz) * drag + flap[i];
          vx += (gx + blow * nx + (ax - x[k]) * shape) * h; vy += (fall + blow * ny + (ay - x[k + 1]) * shape) * h; vz += (gz + blow * nz + (az - x[k + 2]) * shape) * h;
          vx += ((to[k] - was[k]) / dt - vx) * damp; vy += ((to[k + 1] - was[k + 1]) / dt - vy) * damp; vz += ((to[k + 2] - was[k + 2]) / dt - vz) * damp;
          old[k] = x[k]; old[k + 1] = x[k + 1]; old[k + 2] = x[k + 2]; x[k] += vx * h; x[k + 1] += vy * h; x[k + 2] += vz * h; }
        for (let pass = 0; pass < 2; pass++) {
          /* 4. Cloth hardly stretches, though it folds up easily */
          for (let j = 0; j < a.length; j++) { const p = a[j] * 3, q = b[j] * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, d = (l - len[j]) / l * (l > len[j] ? 1 : firm[j]), g = d * pull[j], o = d - g;
            x[q] -= dx * g; x[q + 1] -= dy * g; x[q + 2] -= dz * g; if (o > 0 || o < 0) { x[p] += dx * o; x[p + 1] += dy * o; x[p + 2] += dz * o; } }
          /* 5. It can't stray too far, go inside the body, through a lifted thigh or into the ground */
          for (let i = 0, k = 0; i < n; i++, k += 3) { if (pin[i]) continue; let dx = x[k] - aim[k], dy = x[k + 1] - aim[k + 1], dz = x[k + 2] - aim[k + 2]; const l = dx * dx + dy * dy + dz * dz, r = knee[i] ? room[i] * (knee[i] > 0 ? tidy1 : tidy0) : room[i], nx = out[k], ny = out[k + 1], nz = out[k + 2]; if (l > r * r * .49) { const m = Math.sqrt(l), e = m / r - .7, c = (m > r ? 1 : pass ? m / r : .7 + e / (1 + e * 1.6)) * r / m; dx *= c; dy *= c; dz *= c; }      // pulls tight gradually
            const deep = -gap[i] - (dx * nx + dy * ny + dz * nz); if (deep > 0) { dx += nx * deep; dy += ny * deep; dz += nz * deep; } let px = aim[k] + dx, py = aim[k + 1] + dy, pz = aim[k + 2] + dz;
            if (legAt && thigh[i * 2] > 0) for (let q = 0; q < 2; q++) { const c = legAt[q], R = thigh[i * 2 + q], ex = px - c[0], ey = py - c[1], ez = pz - c[2], across = ex * c[3] + ey * c[4] + ez * c[5]; if (Math.abs(across) >= R) continue; const along = ex * c[6] + ey * c[7] + ez * c[8], h2 = R * R - across * across - (along < 0 ? along * along : 0); if (h2 <= 0) continue; const o = ahead[i], g = Math.min(.011, Math.sqrt(h2) - (ex * c[9] + ey * c[10] + ez * c[11]) * o); if (g > 0) { px += c[9] * o * g; py += c[10] * o * g; pz += c[11] * o * g; } }
            if (kneeAt && knee[i]) { const c = kneeAt[knee[i] > 0 ? 1 : 0], ex = px - c[0], ey = py - c[1], ez = pz - c[2], d = Math.sqrt(ex * ex + ey * ey + ez * ez); if (d < KR && d > .001) { const g = Math.min(.03, KR - d) / d; px += ex * g; py += ey * g; pz += ez * g; } }      // shorts slide over a bent knee, not through it
            if (armAt && pass && side[i]) { const c = armAt[side[i] > 0 ? 1 : 0], ex = px - c[0], ey = py - c[1], ez = pz - c[2], u = Math.max(0, Math.min(1, (ex * c[3] + ey * c[4] + ez * c[5]) / (c[3] * c[3] + c[4] * c[4] + c[5] * c[5]))), fx = ex - c[3] * u, fy = ey - c[4] * u, fz = ez - c[5] * u, d = Math.sqrt(fx * fx + fy * fy + fz * fz); if (d < .052) { const g = Math.min(.052 - d, Math.max(0, gap[i] + (px - aim[k]) * nx + (py - aim[k + 1]) * ny + (pz - aim[k + 2]) * nz)); px -= nx * g; py -= ny * g; pz -= nz * g; } }
            x[k] = px; x[k + 1] = py < floor ? floor : py; x[k + 2] = pz; }
        }
        const c = 1 / h; for (let k = 0; k < x.length; k++) v[k] = Math.max(-9, Math.min(9, (x[k] - old[k]) * c));
      }
    }
    /* 6. Hand the net to the graphics card: every point is a bone of its own, turned the way the cloth lies there */
    for (let i = 0, k = 0, m = first * 16, f = 0; i < n; i++, k += 3, m += 16, f += 9) {
      if (pin[i]) { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { let s = 0; for (let j = k; j < k + 3; j++) s += bw[j] * B[bi[j] * 12 + c * 3 + r]; M[m + c * 4 + r] = s; } M[m + 3] = M[m + 7] = M[m + 11] = 0; M[m + 12] += X; M[m + 13] += Y; M[m + 14] += Z; M[m + 15] = 1; continue; }
      const l = by[i * 4] * 3, r = by[i * 4 + 1] * 3, u = by[i * 4 + 2] * 3, d = by[i * 4 + 3] * 3; let ax = x[r] - x[l], ay = x[r + 1] - x[l + 1], az = x[r + 2] - x[l + 2]; const bx = x[u] - x[d], by2 = x[u + 1] - x[d + 1], bz = x[u + 2] - x[d + 2];
      let nx = ay * bz - az * by2, ny = az * bx - ax * bz, nz = ax * by2 - ay * bx, q = Math.sqrt(nx * nx + ny * ny + nz * nz); if (q < 1e-7) { nx = out[k]; ny = out[k + 1]; nz = out[k + 2]; } else { q = 1 / q; nx *= q; ny *= q; nz *= q; } q = 1 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1); ax *= q; ay *= q; az *= q; face[k] = nx; face[k + 1] = ny; face[k + 2] = nz;
      const cx = ny * az - nz * ay, cy = nz * ax - nx * az, cz = nx * ay - ny * ax, px = at[k], py = at[k + 1], pz = at[k + 2];
      for (let c = 0; c < 3; c++) { const e1 = frame[f + c] * size, e2 = frame[f + 3 + c] * size, e3 = frame[f + 6 + c] * size; M[m + c * 4] = ax * e1 + cx * e2 + nx * e3; M[m + c * 4 + 1] = ay * e1 + cy * e2 + ny * e3; M[m + c * 4 + 2] = az * e1 + cz * e2 + nz * e3; M[m + c * 4 + 3] = 0; }
      M[m + 12] = x[k] + X - M[m] * px - M[m + 4] * py - M[m + 8] * pz; M[m + 13] = x[k + 1] + Y - M[m + 1] * px - M[m + 5] * py - M[m + 9] * pz; M[m + 14] = x[k + 2] + Z - M[m + 2] * px - M[m + 6] * py - M[m + 10] * pz; M[m + 15] = 1; }
  };
  return { net, start, ready, step, reset() { fresh = true; }, get A() { return A; } };
}

/* Motion helpers: smooth curves through key poses, joints that keep their momentum, and two-bone reaching */
const track = (K, t) => { const n = K.length; if (t <= K[0]) return K[1]; if (t >= K[n - 2]) return K[n - 1]; let i = 0; while (t > K[i + 2]) i += 2;      // time, value, time, value...
  const h = K[i + 2] - K[i], s = (t - K[i]) / h, v0 = K[i + 1], v1 = K[i + 3], m0 = i ? (v1 - K[i - 1]) / (K[i + 2] - K[i - 2]) * h : 0, m1 = i + 4 < n ? (K[i + 5] - v0) / (K[i + 4] - K[i]) * h : 0; return ((2 * s - 3) * s * s + 1) * v0 + ((s - 2) * s + 1) * s * m0 + (3 - 2 * s) * s * s * v1 + (s - 1) * s * s * m1; };
const bounce = (u, air = .66) => { u -= Math.floor(u); return u < air ? [4 * u / air * (1 - u / air), 0] : [0, Math.sin((u - air) / (1 - air) * Math.PI)]; };      // jumping on the spot: height, then how far the knees give
const swing2 = (S, to, k, dt) => { const e = Math.exp(-k * dt), x = S.x - to, j = S.v + x * k; S.x = to + e * (x + j * dt); S.v = e * (S.v - j * k * dt); return S.x; };      // follows a value without ever changing speed suddenly
const mQ = Array.from({ length: 8 }, () => new THREE.Quaternion()), mV = Array.from({ length: 12 }, () => new THREE.Vector3()), DOWN = new THREE.Vector3(0, -1, 0), turned = { x: 0, y: 0, z: 0 };
const asTurn = q => { const s = q.w < 0 ? -1 : 1, l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z), k = s * (l < 1e-6 ? 2 : 2 * Math.atan2(l, s * q.w) / l); turned.x = q.x * k; turned.y = q.y * k; turned.z = q.z * k; return turned; };      // a rotation as an axis times an angle, the short way round
const fromTurn = (x, y, z, q) => { const a = Math.sqrt(x * x + y * y + z * z), k = a < 1e-6 ? .5 : Math.sin(a / 2) / a; return q.set(x * k, y * k, z * k, Math.cos(a / 2)); };
/* When a move starts or stops, a joint does not jump to the new pose. It carries on from where it was, at the speed it had, and the difference dies away */
const EASEL = 19;                                             // per joint: shown (4), shown before (4), difference (3), its speed (3), wanted (4), just changed (1)
function carryOn(joints, B, dt, cut, rate, calm) {
  const D = B.d, e = Math.exp(-rate * dt), limit = 34 * dt + .06, qa = mQ[0], qb = mQ[1];
  for (let i = 0; i < joints.length; i++) { const q = joints[i].quaternion, o = i * EASEL; let hit = cut && B.on;
    if (B.on && !hit) { const dot = Math.abs(q.x * D[o + 14] + q.y * D[o + 15] + q.z * D[o + 16] + q.w * D[o + 17]); hit = !(calm && i > 4 && i < 13) && dot < 1 && 2 * Math.acos(dot) > limit; }      // no move changed, but this joint would still jump. Running legs look after themselves
    if (D[o + 18] && !hit) { const r = asTurn(qb.set(-D[o + 14], -D[o + 15], -D[o + 16], D[o + 17]).premultiply(q)), l = Math.hypot(r.x, r.y, r.z) / dt, k = (l > 14 ? 14 / l : 1) / dt; D[o + 11] -= r.x * k; D[o + 12] -= r.y * k; D[o + 13] -= r.z * k; } D[o + 18] = hit ? 1 : 0;      // now it is known how fast the new pose moves by itself
    D[o + 14] = q.x; D[o + 15] = q.y; D[o + 16] = q.z; D[o + 17] = q.w;
    if (hit) { qa.set(D[o], D[o + 1], D[o + 2], D[o + 3]); let r = asTurn(qb.copy(q).conjugate().premultiply(qa)); D[o + 8] = r.x; D[o + 9] = r.y; D[o + 10] = r.z;
      r = asTurn(qb.set(-D[o + 4], -D[o + 5], -D[o + 6], D[o + 7]).premultiply(qa)); const l = Math.hypot(r.x, r.y, r.z) / B.dt, k = (l > 12 ? 12 / l : 1) / B.dt * .8; D[o + 11] = r.x * k; D[o + 12] = r.y * k; D[o + 13] = r.z * k; }
    let most = 0; for (let k = o + 8; k < o + 11; k++) { const j = D[k + 3] + D[k] * rate; D[k] = e * (D[k] + j * dt); D[k + 3] = e * (D[k + 3] - j * rate * dt); most = Math.max(most, Math.abs(D[k]), Math.abs(D[k + 3]) * .02); }
    if (most > .0015) q.premultiply(fromTurn(D[o + 8], D[o + 9], D[o + 10], qa)); else for (let k = o + 8; k < o + 14; k++) D[k] = 0;
    for (let k = 0; k < 4; k++) D[o + 4 + k] = D[o + k]; D[o] = q.x; D[o + 1] = q.y; D[o + 2] = q.z; D[o + 3] = q.w; }
  B.dt = dt;
}
const softly = (d, most, from = .95) => { const s = most * from; return d <= s ? d : s + (most - s) * (1 - Math.exp(-(d - s) / (most - s))); };      // a limb that never quite locks straight
/* Put a wrist or an ankle at a spot. The elbow or knee keeps pointing the way it already does. All in the body's own space */
function bendTo(limb, A, C, parent, joint, to, sign, soft) {
  const top = limb.top, low = limb.low, k0 = low.rotation.x, d3 = mV[0].copy(to).sub(joint), d = Math.max(.2, soft ? Math.min(A + C - .003, d3.length()) : softly(d3.length(), A + C - .003, .97)), k1 = sign * Math.acos(Math.min(1, Math.max(-1, (d * d - A * A - C * C) / (2 * A * C)))), a0 = Math.atan2(C * Math.sin(k0), A + C * Math.cos(k0)), a1 = Math.atan2(C * Math.sin(k1), A + C * Math.cos(k1));
  const q = mQ[2].copy(parent).multiply(top.quaternion), now = mV[1].set(0, -Math.cos(a0), -Math.sin(a0)).applyQuaternion(q); d3.normalize(); q.premultiply(mQ[3].setFromUnitVectors(now, d3)).multiply(mQ[3].set(Math.sin((a0 - a1) / 2), 0, 0, Math.cos((a0 - a1) / 2)));
  top.quaternion.copy(q.premultiply(mQ[3].copy(parent).conjugate())); low.rotation.x = k1;
}
const reachQ = [new THREE.Quaternion(), new THREE.Quaternion()];
/* The robot, click by click: right arm (swing, spread, elbow), left arm, then the turn and tilt of the chest */
const ROBOT = [[-.15, -.28, -1.55, -.15, -.28, -.05, .32, 0], [-1.57, -1.5, -1.55, 1.57, -1.5, -1.55, 0, 0], [1.57, -1.5, -1.55, -1.57, -1.5, -1.55, 0, 0], [-.15, -.28, -1.55, -.15, -.28, -1.55, -.32, .1], [-1.35, -.12, -.2, -.15, -.28, -1.55, .3, -.1], [-.15, -.28, -1.55, -1.35, -.12, -.2, -.3, .1], [1.57, -1.5, -1.55, 1.57, -1.5, -1.55, 0, .16], [-1.57, -1.5, -1.55, -1.57, -1.5, -1.55, 0, -.16]];
/* What the fingers do: how far the three fingers bend at the knuckle and in the middle, the same for the first finger, how far the thumb folds over, and how far the fingers go under the rim of a disc */
const GRASP = { flat: [.04, .04, .02, .02, 0, 0], open: [.1, .16, .02, .06, -.15, 0], easy: [.34, .5, .22, .38, .15, 0], loose: [.8, 1.15, .62, 1.0, .5, 0], fist: [1.42, 1.72, 1.4, 1.7, 1, 0], point: [1.42, 1.72, .02, .04, 1, 0], hold: [.75, 1.0, .7, .95, .3, 0], grip: [.5, .75, .3, .4, .55, .5] };
const ACTS9 = { flex: 'fist', fist: 'fist', knees: 'fist', dance: 'loose', robot: 'flat', plane: 'flat', pop: 'flat', dust: 'flat', wave: 'open', clap: 'flat', five: 'flat', shake: 'hold', lift: 'hold', present: 'hold', snap: 'hold', phone: 'hold', dive: 'open', jump: 'open', snag: 'open', catch: 'open', swat: 'open', lunge: 'open', ohno: 'easy', puff: 'easy', knee: 'easy', sit: 'easy', flip: 'loose', bow: 'open' };
const quickAct = /^(catch|snag|swat|jump|dive|lunge|fake|pump|juke|pickup|flip)$/;      // moves that start in a blink

function makePlayer({ jersey, trim, sleeve = jersey, number, shorts = '#27336b', wear = null, look = null, name = '', x = 0, z = 0, yaw = 0, controlled = false, fist = false }) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const no = parseInt(number) || 0, F = fullLook(look || kitLook(no * 7919 + 13)), slim = F.build === 0, big = [.1, .35, .75, 1][F.build] + .08 * ((no * 5) % 9) / 8, size = BODY * ([.955, .995, 1.035][F.tall] + .016 * ((no * 3) % 7) / 6), bulk = [.9, .985, 1.05, 1.15][F.build], wide = [.9, .99, 1.05, 1.06][F.build], seatW = slim ? 1.03 : F.build === 3 ? 1.04 : 1;
  const G = F.gear ? [F.gear & 3, F.gear >> 2 & 3, F.gear >> 4 & 3, F.gear >> 6 & 3] : [0, 0, 0, 0]; if (G[0]) F.shoe = [0, 0, 3, 2][G[0]]; if (G[3] && [0, 1, 9].includes(F.hat)) F.hat = G[3] > 1 ? 9 : 1; else G[3] = 0;      // gear from the career shop goes over whatever you chose: cleats, gloves, a sleeve on the throwing arm, a headband
  const hue = (i, team) => i ? CLOTHES[i] : team, kit = { jersey, trim, sleeve, shorts, number, name, wear, top: F.top === 17 ? trim : kitTop(F.top) ? jersey : hue(F.topDye, trim), top2: F.topDye2 ? CLOTHES[F.topDye2] : F.topDye ? trim : jersey, leg: F.bottom < 2 ? hue(F.legDye, shorts) : hue(F.legDye, trim), stripe: trim, denim: DENIM[F.jean], shoe: G[0] ? ['', '#23262f', trim, '#f3f6ff'][G[0]] : hue(F.shoeDye, trim), shoe2: G[0] === 3 ? '#18b8dc' : trim, gear: G, fist };

  /* The skeleton. Knees and elbows have a helper that turns half as far, which keeps the joint full when it folds */
  const bones = [], B = {}, bone = (key, parent, px, py, pz) => { const o = new THREE.Group(); o.position.set(px, py, pz); parent.add(o); B[key] = bones.length; bones.push(o); return o; };
  const hips = bone('hips', body, 0, .98, 0), spine = bone('spine', hips, 0, .09, 0), upper = bone('upper', spine, 0, .18, 0), head = bone('head', upper, 0, .285, .004), tail = bone('tail', head, 0, .223, -.118), SH = .19 * wide;
  const legs = [-1, 1].map(s => { const top = bone('top' + s, hips, s * .092, -.04, 0), knee = bone('knee' + s, top, 0, -THIGH, 0), low = bone('low' + s, top, 0, -THIGH, 0), foot = bone('foot' + s, low, 0, -SHIN, 0), toe = bone('toe' + s, foot, 0, -.055, .115); return { top, knee, low, foot, toe, side: s }; });      // legs[0] is the right leg
  const arms = [-1, 1].map(s => { const top = bone('arm' + s, upper, s * SH, .178, -.004), cap = bone('cap' + s, upper, s * SH, .178, -.004), elbow = bone('elbow' + s, top, 0, -.285, 0), low = bone('fore' + s, top, 0, -.285, 0), hand = bone('hand' + s, low, 0, -.25, 0), knuck = bone('knuck' + s, hand, 0, -.096, 0), tips = bone('tips' + s, knuck, 0, -.032, 0), point = bone('point' + s, hand, 0, -.096, .03), tip = bone('tip' + s, point, 0, -.032, 0), thumb = bone('thumb' + s, hand, -s * .002, -.034, .026); return { top, cap, elbow, low, hand, knuck, tips, point, tip, thumb, f: [.3, .35, .2, .3, .1, 0], side: s, rw: 0, both: 0, rs: 0, rest: new THREE.Vector3() }; });      // arms[0] is the right arm
  /* Places a hand can rest, measured from the pelvis like the arms are: k back from the knee along the thigh and h above it, somewhere on the head, or in front of the chest */
  const hold3b = new THREE.Vector3(), th3 = new THREE.Vector3(), up3 = new THREE.Vector3(), headQ = new THREE.Quaternion();
  const onThigh = (l, k, h, o, x = 0) => { th3.set(0, -1, 0).applyQuaternion(l.top.quaternion).applyQuaternion(hips.quaternion); up3.set(1, 0, 0).applyQuaternion(hips.quaternion); o.set(l.side * .092 + x, -.04, 0).applyQuaternion(hips.quaternion).add(hips.position).addScaledVector(th3, THIGH - k); return o.addScaledVector(up3.crossVectors(th3, up3).normalize(), h); };
  const onChest = (x, y, z, o) => o.set(x, y, z).applyQuaternion(headQ.copy(hips.quaternion).multiply(spine.quaternion).multiply(upper.quaternion)).add(th3.set(0, .18, 0).applyQuaternion(headQ.copy(hips.quaternion).multiply(spine.quaternion))).add(th3.set(0, .09, 0).applyQuaternion(hips.quaternion)).add(hips.position);
  const onHead = (x, y, z, o) => { onChest(0, .285, .004, o); return o.add(th3.set(x, y, z).applyQuaternion(headQ.copy(hips.quaternion).multiply(spine.quaternion).multiply(upper.quaternion).multiply(head.quaternion))); };
  const face = faceBones(bone, head);
  const chest = { rotation: new THREE.Euler() }, grip = new THREE.Group(); grip.rotation.x = Math.PI / 2; arms[0].hand.add(grip);      // chest: how far the whole back bends and turns, shared out between spine and upper. grip: the disc lies flat across the hand, thumb side up
  root.updateMatrixWorld(true); const inverse = bones.map(b => b.matrixWorld.clone().invert()), cloth = makeCloth(size); cloth.start(bones.length);

  /* The skin and the kit */
  const M = newMould(), body3 = { big, bulk, wide, slim, seatW }; makeBody(M, F, { B, cloth, legs, arms, SH, body: body3, no, kit });
  const plan = makeHead(M, F, { B, trim, cloth: G[3] ? ['', '#fbf7ee', trim, '#ffce3a'][G[3]] : hue(F.hatDye, trim), gold: G[3] === 3 });
  /* The picture that wraps round the shirt, legs and face */
  const [c, k] = canvas2d(1024, 1024), shirtTex = new THREE.CanvasTexture(c); shirtTex.colorSpace = THREE.SRGBColorSpace; shirtTex.anisotropy = maxAniso;
  const paintShirt = () => { paintSheet(k, F, plan, kit); shirtTex.needsUpdate = true; }; paintShirt(); displayFont?.then(paintShirt).catch(() => {});

  const geo = new THREE.BufferGeometry(); for (const [key, a, n] of [['position', M.pos, 3], ['normal', M.nor, 3], ['color', M.col, 3], ['uv', M.uv, 2], ['kind', M.kind, 1], ['skinWeight', M.wt, 4]]) geo.setAttribute(key, new THREE.Float32BufferAttribute(a, n)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(M.bone, 4));
  geo.setIndex([...M.idx, ...M.shirt]); geo.addGroup(0, M.idx.length, 0); geo.addGroup(M.idx.length, M.shirt.length, 1);
  const lineGeo = new THREE.BufferGeometry(); for (const key of ['position', 'normal', 'skinWeight', 'skinIndex']) lineGeo.setAttribute(key, geo.attributes[key]); lineGeo.setIndex(M.line);
  const shirtMat = fleshed(new THREE.MeshToonMaterial({ vertexColors: true, map: shirtTex, gradientMap: softLight, side: THREE.DoubleSide })), points = cloth.ready(inverse, [0, 1]), rig = new THREE.Skeleton([...bones, ...Array(points).fill(null)], [...inverse, ...Array(points).fill(inverse[0])]), boneM = new THREE.Matrix4(), veil = { value: 1 }, looks = [];
  for (const [g3, plain] of [[geo, [partMat, shirtMat]], [lineGeo, bodyInk]]) { const m = new THREE.SkinnedMesh(g3, plain); m.bind(rig, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.5); m.frustumCulled = false; m.castShadow = m.receiveShadow = plain !== bodyInk; root.add(m); looks.push([m, plain, Array.isArray(plain) ? plain.map(q => veiled(q, veil)) : veiled(plain, veil)]); }
  body.scale.setScalar(size); rig.update = () => { const out = rig.boneMatrices, e = boneM.elements; for (let i = 0, o = 0; i < bones.length; i++) { boneM.multiplyMatrices(bones[i].matrixWorld, inverse[i]); for (let k = 0; k < 16; k++) out[o++] = e[k]; } if (!worn.equals(hips.matrixWorld)) carry(out); if (rig.boneTexture) rig.boneTexture.needsUpdate = true; };      // the rest are filled in by the cloth
  const worn = new THREE.Matrix4(), carry = out => { const D = boneM.copy(worn).invert().premultiply(hips.matrixWorld).elements; worn.copy(hips.matrixWorld);      // moved or turned since the cloth was worked out: the clothes come along
    for (let m = bones.length * 16; m < out.length; m += 16) for (let c = 0; c < 16; c += 4) { const x = out[m + c], y = out[m + c + 1], z = out[m + c + 2], w = c === 12 ? 1 : 0; out[m + c] = D[0] * x + D[4] * y + D[8] * z + D[12] * w; out[m + c + 1] = D[1] * x + D[5] * y + D[9] * z + D[13] * w; out[m + c + 2] = D[2] * x + D[6] * y + D[10] * z + D[14] * w; } };
  const drape = (dt, again) => { if (again) cloth.reset();
    for (const a of arms) { const q = a.top.quaternion, s = (q.x * q.w > 0 && Math.abs(q.w) < .35) === q.w < 0 ? 1 : -1, high = ss(.4, -.95, 1 - 2 * (q.x * q.x + q.z * q.z)); a.cap.quaternion.set(q.x * s, q.y * s, q.z * s, q.w * s + 1).normalize(); a.cap.position.set(a.side * (SH - .014 * high), .178 + .045 * high, -.004); }      // the shoulder follows the arm half of the way, and lifts when the arm goes up
    root.updateWorldMatrix(false, true); worn.copy(hips.matrixWorld); cloth.step(rig, bones, legs, arms, root, dt, Math.hypot(camera.position.x - root.position.x, camera.position.z - root.position.z) < 26); };

  // Soft contact shadow, and the marker under the player you control
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, opacity: .5, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .012; root.add(blob);
  const ring = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: SNOW ? '#ff9a1a' : '#fff7a8', transparent: true, opacity: .95, depthWrite: false });
  ring.add(new THREE.Mesh(new THREE.RingGeometry(.58, .67, 48), glow));
  const tip = new THREE.Mesh(new THREE.CircleGeometry(.17, 3), glow); tip.position.y = -.88; tip.rotation.z = -Math.PI / 2; ring.add(tip);
  ring.rotation.x = -Math.PI / 2; ring.position.y = .03; ring.visible = controlled; root.add(ring);
  scene.add(root);

  const lidSet = EYESETS[F.eye], browY = face.brow.position.y, swings = F.hair === 2 && ![4, 5].includes(F.hat) ? 1 : swept.includes(F.hair) || [6, 7].includes(F.hat) ? .42 : 0;      // how much the hair swings
  const L = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, S01 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2;
  const joints = [body, hips, spine, upper, head, ...legs.flatMap(l => [l.top, l.low, l.foot, l.toe]), ...arms.flatMap(a => [a.top, a.low, a.hand])], blend = { on: false, key: '', at: 0, follow: 0, charging: false, rate: 18, dt: .016, d: new Float32Array(joints.length * EASEL), was: [0, 0, 0, 0], v: [0, 0, 0, 0], off: [0, 0, 0, 0], ov: [0, 0, 0, 0] };
  for (const l of legs) l.step = { up: false, us: 0, u: 0, X: 0, x: 0, y: 0, p: 0 };
  for (const l of legs) l.plant = { on: false, x: 0, z: 0, ox: 0, oz: 0, vx: 0, vz: 0, step: 1, sx: 0, sz: 0, lx: 0, lz: 0, gx: 0, gz: 0 };
  const jointAt = new THREE.Vector3(), ankleAt = new THREE.Vector3(), ballAt = new THREE.Vector3(), heelAt = new THREE.Vector3(), footQ = new THREE.Quaternion(), legV = new THREE.Vector3();
  const standOn = (l, placed) => {                             // where this foot is: hip joint and ankle in the body's own space, heel and ball of the foot as the body leans (and in its place, once it has one)
    jointAt.set(l.side * .092, -.04, 0).applyQuaternion(hips.quaternion).add(hips.position); footQ.copy(hips.quaternion).multiply(l.top.quaternion); ankleAt.set(0, -THIGH, 0).applyQuaternion(footQ).add(jointAt); footQ.multiply(l.low.quaternion); ankleAt.add(legV.set(0, -SHIN, 0).applyQuaternion(footQ)); footQ.multiply(l.foot.quaternion);
    ballAt.set(0, -.078, .105).applyQuaternion(footQ).add(ankleAt); heelAt.set(0, -.078, -.055).applyQuaternion(footQ).add(ankleAt); if (placed) { ballAt.multiply(body.scale); heelAt.multiply(body.scale); } ballAt.applyQuaternion(body.quaternion); heelAt.applyQuaternion(body.quaternion); if (placed) { ballAt.add(body.position); heelAt.add(body.position); }
  };
  const chestAt = new THREE.Vector3(), chestQ = new THREE.Quaternion(), hold3 = new THREE.Vector3(), size3 = new THREE.Vector3();
  const p = { no, party: F.party, hands: arms.map(a => a.hand), root, body, ring, seen01: .97, show(v) { p.seen01 = v; veil.value = v; const i = v > .995 ? 1 : 2; for (const l of looks) if (l[0].material !== l[i]) l[0].material = l[i]; }, bones, legs, arms, size, fw: 1, sd: 0, up0: 0, sq: 0, pos: new THREE.Vector3(x, 0, z), prev: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw, prevYaw: yaw, phase: 0, lean: 0, bank: 0, sprinting: false,
    hand: grip, holding: false, charging: false, hold: 0, wind: 0, follow: 0, act: null, stance: false, arms: 0, rise: 0, throwType: 'X', hail: 0, hailArm: 1, calling: false, askAt: 0, stam: 1, tired: false, cool: 0, fooled: 0, bit: 0, bitDir: 0, guard: 0, puff: 0, run: false, slow: 0, twist: 0, tw: 0, spd: 0, lookY: 0, lookX: 0, lunge: 0, grip: 0, tight: 0, puffed: 0, tailX: 0, tailV: 0, tailWas: 0,
    leanS: { x: 0, v: 0 }, mA: { x: 0, v: 0 }, gA: { x: 0, v: 0 }, jk: { x: 0, v: 0, kind: '', side: 1 }, bankS: { x: 0, v: 0 }, twS: { x: 0, v: 0 }, hailS: { x: 0, v: 0 }, face: yaw, faceV: 0, mx: Math.sin(yaw), mz: Math.cos(yaw), set: false, wasX: x, wasZ: z, over: 0, sunk: 0, stoop: 0, mvx: 0, mvz: 0, heavy: { vx: 0, vz: 0, f0: 0, r0: 0, f: 0, fv: 0, r: 0, rv: 0, a: 0, av: 0 }, dig: { vx: 0, vz: 0, l: null, t: 0, w: 0, S: { x: 0, v: 0 }, x: 0, z: 0, off: false }, rw: 0, both: 0, slap: 0, reach: { x: 0, y: 0, z: 0, w: 0, how: 'right', on: false, ox: 0, oy: 0, oz: 0 },      // face: the way the body is turned right now, always a moment behind yaw. reach: where the hands are going, and how surely
    animate(speed, dt, t, look) {
      const ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-k * dt)), toward = (v, to, up, down = up) => v + clamp(to - v, -down * dt, up * dt), act = p.act, type = act ? act.type : '', at = act ? act.t : 0, dur = act ? act.dur : 1;
      let slip = false, legW = 0;                                                                        // how far something other than running has taken over the legs
      const leg = (l, w, hip, knee, ankle = -(hip + knee)) => { if (w <= 0) return; l.top.rotation.x = L(l.top.rotation.x, hip, w); l.low.rotation.x = L(l.low.rotation.x, knee, w); l.foot.rotation.x = L(l.foot.rotation.x, ankle, w); legW = Math.max(legW, Math.min(1, w)); };
      const arm = (a, w, x, z, elbow) => { a.top.rotation.x = L(a.top.rotation.x, x, w); a.top.rotation.y = L(a.top.rotation.y, 0, w); a.top.rotation.z = L(a.top.rotation.z, -a.side * z, w); a.low.rotation.x = L(a.low.rotation.x, elbow, w); };   // z above 0 brings the arm across the body

      const bend5 = (a, w, x, y, z, elbow, hx = 0, hz = 0) => { arm(a, w, x, -z, elbow); a.top.rotation.y = L(a.top.rotation.y, a.side * y, w); a.hand.rotation.x = L(a.hand.rotation.x, hx, w); a.hand.rotation.z = L(a.hand.rotation.z, a.side * hz, w); };      // a whole arm worked out beforehand: where the elbow and the hand end up on the body

      let restOn = null, restW = 0; const rests = (w, f) => { restOn = f; restW = w; };      // hands that lie on something: f(arm, out) says where the wrist goes, in 12b, once the legs and the back are where they will be

      /* 1. What the body is doing: which way it faces, speed, direction, lean */
      const moved = Math.hypot(root.position.x - p.wasX, root.position.z - p.wasZ); p.wasX = root.position.x; p.wasZ = root.position.z;
      if (moved > 1.2 || !blend.on) { p.face = root.rotation.y; p.faceV = 0; blend.on = p.set = false; Object.assign(p.heavy, { vx: p.vel.x, vz: p.vel.z, f0: 0, r0: 0, f: 0, fv: 0, r: 0, rv: 0, a: 0, av: 0 }); p.dig.l = null; p.dig.w = p.dig.S.x = p.dig.S.v = 0; for (const l of legs) Object.assign(l.plant, { on: false, ox: 0, oz: 0, vx: 0, vz: 0, step: 1 }); }      // put somewhere new
      if (dt) { let off = p.face - root.rotation.y; off -= TAU * Math.round(off / TAU); const K = type === 'dive' || type === 'lunge' ? 30 : 23, e = Math.exp(-K * dt), j = p.faceV + off * K, most = K > 25 ? 16 : 12, go5 = clamp(e * (off + j * dt) - off, -most * dt, most * dt); p.faceV = clamp(e * (p.faceV - j * K * dt), -most, most); p.face = root.rotation.y + off + go5; }      // the body swings round and settles, it never snaps
      const lag = clamp(Math.atan2(Math.sin(root.rotation.y - p.face), Math.cos(root.rotation.y - p.face)), -1, 1); root.rotation.y = p.face;
      p.spd = ease(p.spd, speed, 14); swing2(p.leanS, p.lean, 17, dt); swing2(p.bankS, p.bank, 17, dt); if (p.spd < .12) p.set = false; else if (!p.set && speed > p.spd) { p.set = true; const to = v2 => p.vel.x * Math.cos(v2) - p.vel.z * Math.sin(v2); const first = to(root.rotation.y) > .35 * speed ? 1 : 0; p.phase = TAU * (first ? .24 : .74); legs.forEach((l, i) => Object.assign(l.step, { up: i === first, us: .74, u: i === first ? .74 : .24, X: 0, x: 0, y: 0, p: 0 })); }      // off the mark: the foot on that side goes first, or the back one
      const v = p.spd, run = Math.min(1, v / 8.4), move = S01((v - .12) / 1.1), gait = S01((v - 1.7) / 1.1), idle = 1 - move, leans = p.leanS.x, banks = p.bankS.x, work = Math.min(1, (Math.abs(banks) + Math.abs(leans)) * 2.2) * move;
      const stride = L(.62 + .5 * v, 1.02 + .405 * v - .0072 * v * v, gait) * (1 - .5 * Math.abs(p.sd) - .26 * Math.max(0, -p.fw)); p.phase += v * dt * TAU / (stride * size);      // metres covered by two steps. The feet use the same number, so they never skate
      const sway = Math.sin(t * 1.3 + x), breath = Math.sin(t * (2.2 + 2.4 * (1 - p.stam)) + x), pant = .6 + 1.6 * (1 - p.stam);
      const faceX = Math.sin(root.rotation.y), faceZ = Math.cos(root.rotation.y), v3 = p.vel.length(), going = v > .5 && v3 > .3, turnTo = v < 1 ? 26 : 15, e5 = Math.exp(-turnTo * dt), gx = going ? p.vel.x / v3 : faceX, gz = going ? p.vel.z / v3 : faceZ, ax = p.mx - gx, az = p.mz - gz, jx5 = p.mvx + ax * turnTo, jz5 = p.mvz + az * turnTo;
      p.mx = gx + e5 * (ax + jx5 * dt); p.mvx = e5 * (p.mvx - jx5 * turnTo * dt); p.mz = gz + e5 * (az + jz5 * dt); p.mvz = e5 * (p.mvz - jz5 * turnTo * dt);
      p.fw = p.mx * faceX + p.mz * faceZ; p.sd = p.mx * faceZ - p.mz * faceX;      // the legs work the way you are really going, wherever the body is turned: backpedal and shuffle, not just forward
      const u0 = p.phase / TAU % 1, ahead = Math.max(0, p.fw), swing = Math.cos(u0 * TAU);      // swing: 1 when the right leg is furthest in front
      p.hold = ease(p.hold, p.holding ? 1 : 0, 12); p.wind = ease(p.wind, p.charging ? 1 : 0, p.charging ? 10 : 40); p.guard = toward(p.guard, p.stance ? 1 : 0, 6);
      const fake = type === 'fake' || type === 'pump' ? act : null, T = fake ? (fake.side > 0 ? 'X' : 'B') : p.throwType, right = arms[0], left = arms[1], load = S01(p.wind), plant = 1 - S01((v - .5) / 2.5), g = S01(p.guard);      // plant: 0 while still running, so the legs keep striding under a throw
      const throwing = p.charging || fake && fake.t < fake.dur * .6 || (p.follow > .3 - .16 * (p.big ?? 0) && !p.fancy); p.lunge = toward(p.lunge, throwing ? plant : 0, 3.9, 2.9); p.reach01 = ease(p.reach01 ?? .7, p.tight ? 1 : .68, 6);
      const lg = S01(p.lunge), far = p.reach01, sec = (1 - p.follow) * .5, whip = p.follow > 0 && !p.fancy ? S01(sec / .13) : 0, big = p.big ?? .4, thru = p.follow > 0 && !p.fancy ? S01((sec - .07) / .34) * (.3 + .7 * big) : 0;      /* thru: the weight that keeps going after the disc has left, more on a long throw */ p.coil = toward(p.coil ?? 0, p.charging ? 1 : 0, 1.35, 2.2); const coil = S01(p.coil), sway4 = Math.sin(t * 3.1 + x * 3) * load * (1 - whip), pump4 = Math.sin(t * 4.4 + x) * load * (.4 + .6 * coil) * (1 - whip);      // sec: seconds since the button was let go

      /* 2. The throwing step. The left foot is the pivot and stays put; the right foot steps out and round the marker, the hips sink, and the body goes with it */
      p.keen = ease(p.keen ?? 0, look && !p.holding && !type && !p.stoop && !p.calling ? .72 + .28 * ((no * 7) % 5) / 4 : 0, 5); const keen = p.keen * idle * (1 - g) * (1 - lg), hop = keen * Math.sin(t * 6.2 + x * 3);      // on their toes: knees bent, hands ready, a little bounce while the game is on
      const ready = Math.max(p.hold * .6, keen), px = .135 + .05 * ready, pz = .045 + .05 * ready;
      /* Changing sides in the middle of a windup: the foot comes up and over, and the arm swings across with it */
      if (p.sideT !== T) { p.sideW = p.charging && !fake && p.sideT && (p.lunge > .06 || p.wind > .1) ? p.sideT : T; p.sideT = T; p.sideK = p.sideW === T ? 1 : 0; } p.sideK = toward(p.sideK ?? 1, 1, 5.4); const sk9 = S01(p.sideK), T0 = p.sideW, mix9 = f => { const a = f(T); if (sk9 >= 1 || T0 === T) return a; const b = f(T0); if (typeof a === 'number') return L(b, a, sk9); const o = Array.isArray(a) ? [] : {}; for (const k in a) o[k] = L(b[k], a[k], sk9); return o; }, over9 = Math.sin(Math.PI * sk9);
      const STEP = mix9(T => (T === 'B' ? { fx: -.33 - .4 * far, fz: .2 + .05 * far, hx: -.13 - .15 * far, hz: .06, H: .8 - .14 * far, yaw: -.42, lx: .22, lz: .16 + .24 * far } : T === 'Y' ? { fx: -.17, fz: .46, hx: -.02, hz: .12, H: .79, yaw: -.3, lx: -.1, lz: .1 } : { fx: .24 + .3 * far, fz: .36 + .16 * far, hx: .1 + .1 * far, hz: .12 + .06 * far, H: .8 - .14 * far, yaw: .62 + .2 * far, lx: .22 + .14 * far, lz: -.05 - .1 * far }));
      if (p.rise) STEP.H += p.rise > 0 ? .06 : -.07;
      /* Winding up: the longer you hold, the further you coil and the lower you sit. Letting go: the hips ride out over the front foot, the back foot comes off its heel and follows */
      STEP.H += (-.062 * coil - .012 * pump4) * (1 - whip) + .05 * thru; STEP.hx = L(STEP.hx + .024 * sway4, STEP.fx * .62, thru * .85); STEP.hz = L(STEP.hz - (.065 * coil + .014 * pump4) * (1 - whip), STEP.fz * (.8 + .32 * big), thru * .95); STEP.lx += .16 * thru * big; STEP.yaw += mix9(T => T === 'X' ? .1 : -.1) * coil * (1 - whip) + (T === 'X' ? -.22 : .2) * thru;
      const back2 = T === 'B' ? [-.2, .5 + .06 * far] : T === 'Y' ? [-.03, .74] : [.1, .62 + .1 * far], stepped = p.follow > 0 && !p.fancy ? clamp((sec - .1) / .25, 0, 1) : 0, reach4 = S01((big - .12) / .4), drag = S01(stepped) * reach4;

      /* 3. Hips first: they turn with the leading leg and dip on the free side, and the chest turns against them */
      const hipTurn = swing * (.1 + .1 * run) * move * p.fw * (1 - lg), mid = u0 - .15;
      const lazy = idle * (1 - lg) * (1 - g) * (1 - .7 * p.hold) * (1 - .9 * p.keen), easy = lazy * (no % 2 ? 1 : -1);      // standing about: weight on one leg, that hip up, shoulders the other way
      hips.rotation.set(0, L(hipTurn, L(STEP.yaw, STEP.yaw + mix9(T => T === 'X' ? -.45 : .5), whip), lg) + .1 * easy, -.05 * Math.cos(mid * TAU) * move * (1 - lg) + .055 * easy); const hy = hips.rotation.y, hz = hips.rotation.z;
      const hox = L(-.018 * Math.cos(mid * TAU) * move + (.018 * sway + .02 * keen * Math.sin(t * 3.1 + x * 3)) * idle + .042 * easy + .055 * g * idle * Math.sin(t * 2.6 + no), STEP.hx, lg), hoz = L(.0, STEP.hz, lg); hips.position.x = hox; hips.position.z = hoz;
      let tilt = (leans * (leans < 0 ? .5 - .22 * p.dig.w : .5) + .07 * run * ahead) * (1 - lg), bank = banks * .9 * (1 - .55 * g);            // the whole body leans from the feet
      const footTo = (l, w, bx, up0, bz, pitch, H) => {                                      // two-bone reach: put an ankle at a spot on the ground
        if (w <= 0) return; const cz = Math.cos(hz), sz = Math.sin(hz), jr = l.side * .092 * cz + .04 * sz, dx = bx - hox - jr * Math.cos(hy), dz = bz - hoz + jr * Math.sin(hy), f0 = dx * Math.cos(hy) - dz * Math.sin(hy), fz = dx * Math.sin(hy) + dz * Math.cos(hy), y0 = -H + up0 + bz * Math.tan(tilt) - bx * Math.tan(bank) - l.side * .092 * sz - .04 * (1 - cz), fx = f0 * cz + y0 * sz, fy = y0 * cz - f0 * sz;
        let d = Math.hypot(fx, fy, fz); const m = softly(d, LEG - .002 - .0 * gait, .95 - .12 * gait) / d, X = fx * m, Y = Math.min(-.12, fy * m), Z = fz * m; d = clamp(Math.hypot(X, Y, Z), .16, LEG - .004);
        const knee = Math.acos(clamp((d * d - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN), -1, 1)), A = THIGH + SHIN * Math.cos(knee), K = SHIN * Math.sin(knee), out = Math.asin(clamp(X / A, -.9, .9)); let hip = Math.atan2(Z, Y) - Math.atan2(-K, -A * Math.cos(out)); hip = Math.atan2(Math.sin(hip), Math.cos(hip));
        l.top.rotation.x = L(l.top.rotation.x, hip, w); l.top.rotation.y = L(l.top.rotation.y, 0, w); l.top.rotation.z = L(l.top.rotation.z, out, w); l.low.rotation.x = L(l.low.rotation.x, knee, w); l.foot.rotation.x = L(l.foot.rotation.x, pitch - hip - knee, w); l.foot.rotation.z = L(l.foot.rotation.z, -out - hz - bank * .8, w);
      };

      /* 4. Legs. Standing: feet apart, knees soft, weight shifting. Moving: each foot lands, stays still on the grass while the body passes over it, pushes off the toes, folds up and swings through */
      const Hs = LEG - .045 - .06 * ready - .045 * keen + .011 * hop - .012 * breath * pant * .4, beta = L(.62, .4 - .18 * run, gait), len = beta * stride, lead = L(.5, .43 - .05 * run, gait);
      const Hm = LEG - L(.03, .05 + .012 * run, gait) - .085 * work - .15 * g - .05 * Math.max(0, -p.fw) - .03 * Math.abs(p.sd), bob = -Math.cos((u0 - (p.beta = ease(p.beta ?? beta, beta, 7)) / 2) * TAU * 2) * L(-.013, .034 - .006 * run, gait) * (1 - .6 * g), Hw = L(Hs - .19 * g - .026 * g * Math.sin(t * 5.2 + no * 2) ** 2, Hm + bob, move) - .2 * p.stoop;
      // Digging in: on a hard stop, cut or turn the outside foot reaches out against the run, stays on that spot while the hips drop, and pushes off again
      const D = p.dig; if (dt) { const ax = (p.vel.x - D.vx) / dt, az = (p.vel.z - D.vz) / dt, am = Math.hypot(ax, az), s = am > 1 ? -(p.vel.x * ax + p.vel.z * az) / am : 0, far = .6 * size; D.vx = p.vel.x; D.vz = p.vel.z;
        if (!D.l && !act && lg < .05 && g < .5 && !p.stoop && am > 15 && am < 160 && s > 4.2) { const rest = s * s / 2 / am, ox = -ax / am, oz = -az / am, bx = ox * faceZ - oz * faceX;
          if (rest - s * .1 < .5) { const l = Math.abs(bx) > .4 ? legs[legs[0].side * bx > 0 ? 0 : 1] : legs[0].step.up === legs[1].step.up ? legs[legs[0].step.bz > legs[1].step.bz ? 0 : 1] : legs[legs[0].step.up ? 0 : 1], k = rest + .2 * size;
            Object.assign(D, { l, hard: S01((s - 4.2) / 2.8), t: 0, off: false, x: root.position.x + ox * k + l.side * .08 * faceZ, z: root.position.z + oz * k - l.side * .08 * faceX }); } }
        if (D.l) { D.t += dt; const dx = D.x - root.position.x, dz = D.z - root.position.z; const d = Math.hypot(dx, dz), out = dx * p.vel.x + dz * p.vel.z < 0;
          if (act || lg > .3 || D.t > .6 || (out && d > far) || (v < .5 && v3 < .3 && D.t > .2)) D.off = true; D.w = clamp(swing2(D.S, swing2(D.S0 ??= { x: 0, v: 0 }, D.off ? 0 : 1, D.off ? 30 : 38 + 12 * D.hard, dt), D.off ? 20 : 26 + 8 * D.hard, dt), 0, 1); if (D.off && D.w < .02) { D.l = null; D.w = D.S.x = D.S.v = D.S0.x = D.S0.v = 0; }
          else if (!D.off) { const u = (u0 + (D.l.side > 0 ? .5 : 0)) % 1, need = (1.3 - u) % 1; if (need < .8) p.phase += Math.min(need, dt * 1.6 * D.w * D.hard) * TAU; } }
      }
      const dug = D.w;
      { const I = p.heavy; if (dt) { const h = Math.min(dt, .033), ax = (p.vel.x - I.vx) / dt, az = (p.vel.z - I.vz) / dt, calm = act || Math.hypot(ax, az) > 90 ? 0 : 1, f = (ax * faceX + az * faceZ) * calm, r = (ax * faceZ - az * faceX) * calm, toF = clamp(-f * (f < 0 ? .0125 : .003), -.08, .34), toR = clamp(r * .006, -.2, .2), W2 = 150, C2 = 12; I.f0 += (toF - I.f0) * (1 - Math.exp(-22 * h)); I.r0 += (toR - I.r0) * (1 - Math.exp(-22 * h)); I.vx = p.vel.x; I.vz = p.vel.z;
          for (let k = 0; k < 2; k++) { I.fv += ((I.f0 - I.f) * W2 - I.fv * C2) * h / 2; I.f += I.fv * h / 2; I.rv += ((I.r0 - I.r) * W2 - I.rv * C2) * h / 2; I.r += I.rv * h / 2; I.av += ((I.f - I.a) * 95 - I.av * 8) * h / 2; I.a += I.av * h / 2; } } }      // a: the arms hang on behind the chest
      const heavyF = p.heavy.f * (1 - lg) * (1 - .5 * g), heavyR = p.heavy.r * (1 - lg), heavyA = p.heavy.a * (1 - lg) * (1 - g);
      const apart = .5 - .22 * p.sd * Math.abs(p.sd), other5 = D.l ? legs[D.l === legs[0] ? 1 : 0] : null;      // sideways the feet go lead, trail, lead, trail and never meet
      let sink = 0; for (const l of legs) { const s = l.side, G = l.step; l.swings = false; if (move > .001 || dug > 0) { const u = (u0 + (s > 0 ? apart : 0)) % 1, off = L(.5, .84 + .1 * run, gait) * (.35 + .65 * ahead), roll2 = th => [.115 * (1 - Math.cos(th)) + .08 * Math.sin(th), .08 * Math.cos(th) + .115 * Math.sin(th) - .08]; let X, Y, pitch;
          // On the ground the foot stays put, so it slips back under the body exactly as fast as the body moves. It lifts when the leg has reached far enough behind, and is down again half a stride after the other one
          if (!G.up) G.X -= v * dt / size; else if (u < G.u - .5) { G.up = false; G.hit = v > .8; G.X = len * lead - u * stride; }
          if (!G.up) { const past = Math.max(0, len * (lead - 1) - G.X), q = clamp(lead - G.X / len, 0, 1); G.X += past; pitch = off * (gait > .999 ? 0 : S01((q - .5) / .5) * (1 - gait)) + off * gait * clamp((q - .12) / .88, 0, 1) ** 1.9 - .22 * (1 - gait) * (1 - S01(q / .18)) * ahead; const r = pitch > 0 ? roll2(pitch) : [0, .05 * Math.sin(-pitch)]; X = G.X + r[0] * ahead; Y = r[1]; if (q >= 1 || (u > .66 && u < .96)) { G.up = true; G.us = Math.max(.02, u - Math.min(past / stride, .06)); G.x = X; G.y = Y; G.p = pitch; } }
          if (G.up) { const w = clamp((u - G.us) / (1 - G.us), 0, 1), b = len * lead, m0 = -stride * (1 - G.us) * L(.4, .63, gait), m1 = -stride * (1 - G.us) * L(.35, .66, gait), w2 = w * w, w3 = w2 * w;      // leaves and lands already moving at about the speed of the ground
            X = (2 * w3 - 3 * w2 + 1) * G.x + (w3 - 2 * w2 + w) * m0 + (3 * w2 - 2 * w3) * b + (w3 - w2) * m1;
            const kick = L(.06, .15 + .25 * run, gait) * (.38 + .62 * ahead * ahead) * (1 - .5 * Math.abs(p.sd)); Y = G.y * (1 - S01(w * 2.6)) + kick * Math.sin(Math.PI * Math.min(1, w ** .82)) ** 1.35 + .05 * gait * Math.sin(Math.PI * w);
            pitch = L(G.p + .75 * gait * ahead * Math.sin(Math.PI * Math.min(1, w * 1.5)), L(-.2, -.06, gait) * (1 - Math.abs(p.sd)), S01(w * 1.12)); }
          G.u = u; l.swings = move > .4 && G.up;
          G.bx = s * L(.085, .045, gait * ahead) + s * (.14 * g + .1 * Math.abs(p.sd) * (1 - .5 * g) + .06 * work) + X * p.sd * .97; G.bz = X * p.fw - .02 * gait; G.by = Y; G.pitch = pitch; if (G.hit) { G.hit = false; if (dt) tread(root.position.x + (G.bx * faceZ + G.bz * faceX) * size, root.position.z + (G.bz * faceZ - G.bx * faceX) * size, root.rotation.y, v); }
          if (l === D.l) { let dx = (D.x - root.position.x) / size, dz = (D.z - root.position.z) / size; const k = dug, d = Math.hypot(dx, dz) || 1, near2 = softly(d, .74, .76) / d; dx *= near2; dz *= near2; G.bx = L(G.bx, dx * faceZ - dz * faceX, k); G.bz = L(G.bz, dx * faceX + dz * faceZ, k); G.by = L(G.by, 0, k) + (D.off ? 0 : .05 * Math.sin(Math.PI * D.w)); G.pitch = L(G.pitch, -.12 * (1 - S01((D.t - .08) / .14)), k); l.swings = D.w < .98; }
          else if (l === other5 && lg < .05) { const dx = (D.x - root.position.x) / size, dz = (D.z - root.position.z) / size, d = Math.hypot(dx, dz) || 1, k = dug * (1 - .75 * S01((v - 3) / 3.5)), r = .3; G.bx = L(G.bx, -(dx * faceZ - dz * faceX) / d * r + s * .1, k); G.bz = L(G.bz, -(dx * faceX + dz * faceZ) / d * r, k); G.pitch = L(G.pitch, .42, k); G.by = Math.max(G.by * (1 - k), k * .05 * Math.sin(Math.PI * D.w)); if (k > .02 && D.w < .9) l.swings = true; }
          const near = l === D.l ? dug : G.up ? S01((u - .72) / .22) : 1, dx = G.bx - hox - s * .092, dz = G.bz - hoz; if (near > 0) sink = Math.max(sink, near * (Hw - (Math.sqrt(Math.max(.2, (LEG * .965) ** 2 - dx * dx - dz * dz)) + Y + G.bz * Math.tan(tilt) - G.bx * Math.tan(bank)))); }      // reaching far for the ground, as when you brake, takes the hips down with it
      }
      p.sunk = ease(p.sunk, clamp(sink, 0, .24 + .05 * dug) * Math.max(move, dug), 16 + 10 * dug); const H = Hw - p.sunk - .045 * dug;
      for (const l of legs) { const s = l.side, G = l.step; l.top.rotation.set(0, 0, 0); l.low.rotation.x = 0; l.foot.rotation.set(0, 0, 0);
        const heel = keen * (.13 + .15 * Math.max(0, Math.sin(t * 3.1 + x * 3) * s)); footTo(l, 1, s * (px + .13 * g + .035 * keen), .08 * Math.cos(heel) + .115 * Math.sin(heel) - .08, s * pz * (1 - g) + .03 * g + (s * easy < 0 ? .06 * lazy : 0), heel, H); const m9 = l === D.l ? Math.max(move, dug) : move; if (m9 > .001) footTo(l, m9, G.bx, G.by, G.bz, G.pitch, H);
        if (lg > .001) { if (s < 0) footTo(l, lg, STEP.fx, Math.sin(Math.PI * clamp(p.lunge, 0, 1)) * .13 + .13 * over9, STEP.fz, .1 * (1 - lg), STEP.H); else { if (stepped > .04 && stepped < .97 && reach4 > .15) l.swings = true; footTo(l, lg, px + back2[0] * drag, .13 * Math.sin(Math.PI * stepped) * reach4, pz + back2[1] * drag, L((.3 + .25 * far) * (T === 'B' ? .6 : 1) + .4 * Math.sin(Math.PI * Math.min(1, stepped * 1.5)) * reach4, .02, S01(stepped) * reach4), STEP.H); } }
      }
      const wantH = L(H, STEP.H, lg); for (const l of legs) l.foot.rotation.y = l.side * (.17 * idle * (1 - lg) + .12 * g);

      /* 5. Arms and back. Elbows stay bent at a right angle and drive from the shoulder; hands cross toward the middle in front. The chest leads into a turn */
      const mA = clamp(swing2(p.mA, move, 15, dt), 0, 1), gA = clamp(swing2(p.gA, S01((speed - .9) / 1.8), 12, dt), 0, 1);
      for (const a of arms) { const f = a.side * swing * p.fw, reach2 = L(.38, .64 + .42 * run, gA), front = Math.max(0, f), behind = Math.max(0, -f);
        a.top.rotation.x = L(-.12 - .2 * ready - .06 * keen + .02 * hop * a.side + .02 * breath, -(.9 + .25 * f * gA) * f * reach2 + .04 * gA, mA); a.top.rotation.y = -a.side * (.1 * (1 - mA) + .42 * front * gA) * 1;
        a.top.rotation.x -= heavyA * 1.5; a.top.rotation.z = a.side * L(.17 + .06 * ready, .15 + .3 * Math.abs(p.sd) + .12 * Math.max(0, -p.fw) + .06 * behind - .1 * front + .12 * work, mA);
        a.low.rotation.x = -L(.42 + .4 * ready + .45 * keen + .03 * breath, L(.35 + .25 * front, 1.42 + .42 * front - .34 * behind, gA), mA); a.hand.rotation.set(.12 * (1 - mA), 0, 0); if (dug > 0) { a.top.rotation.z += a.side * .42 * dug; a.top.rotation.x = L(a.top.rotation.x, -.1 - .3 * a.side * (D.l ? D.l.side : 0), .5 * dug); a.low.rotation.x = L(a.low.rotation.x, -1.05, .6 * dug); } }
      chest.rotation.set(L(.075 + .13 * ready + .12 * keen + .014 * breath * pant, .07 + (.12 + .16 * run) * ahead * gA + .2 * Math.max(0, -p.fw) + .1 * Math.abs(p.sd), mA) + Math.max(-.02, leans * .55) + .1 * dug + heavyF, -swing * (.2 + .2 * run) * mA * p.fw + lag * .42, .05 * Math.cos(mid * TAU) * mA - .03 * sway * idle - .085 * easy - bank * .3 + heavyR);
      let up = 0, forward = 0, pitch = 0, ground = 1, roll = 0, headDown = 0, spin = 0, leanX = 0, leanZ = 0;   // up: height off the ground

      p.hail = swing2(p.hailS, p.calling ? 1 : 0, 13, dt); if (p.hail > .01) { const wave = arms[p.hailArm]; arm(wave, p.hail, -.15, -2.6 + .26 * Math.sin(t * 9), -.12); }      // open: hand up, calling for it

      /* 6. Holding, winding up and throwing. The arm goes all the way out to the side, away from the marker, then the hips lead, the arm whips and the wrist snaps last */
      const strideW = S01((v - 1.2) / 2.6); arm(right, p.hold * (1 - .55 * strideW), -.5 + .03 * sway, .1, -1.22 - .1 * strideW); arm(left, p.hold * .85 * (1 - .85 * strideW), -.52 + .03 * sway, .3, -1.26); let wrist = 0;
      const W = mix9(T => (T === 'B' ? [-.22 + .2 * coil, -1.18, -.36 - .3 * coil, -.36 - .22 * coil, .2] : T === 'Y' ? [-2.44 - .22 * coil, -.42, -1.45 - .42 * coil, -.4 - .12 * coil, -.12 - .14 * coil] : [-1.32, .26 + .24 * coil, -.18 - .16 * coil, .54 + .24 * coil, .26]));      // right arm forward, across and elbow; chest turn and lean
      const F = T === 'B' ? [-1.62, -.5, -.06, .4, .24] : T === 'Y' ? [-1.0, .16, -.1, .35, .5] : [-1.36, -.76, -.04, -.5, .28], F2 = T === 'B' ? [-1.2, .02, -.62, .62, .2] : T === 'Y' ? [-.42, .5, -.3, .55, .42] : [-.98, -1.12, -.5, -.72, .18];      // where it finishes
      if (load > .001) { arm(right, load, W[0] + .06 * pump4, W[1] + .07 * sway4, W[2] - .11 * pump4); arm(left, load, ...mix9(T => T === 'Y' ? [-1.35, -.25, -.4] : T === 'B' ? [-.35, -.55, -.95] : [.55, -.42, -.75]));
        chest.rotation.y = L(chest.rotation.y, W[3] + (T === 'X' ? .07 : -.07) * pump4, load); chest.rotation.x = L(chest.rotation.x, W[4] + STEP.lx * lg * .6, load); chest.rotation.z = L(chest.rotation.z, STEP.lz * lg, load); wrist = L(0, mix9(T => T === 'B' ? -.6 - .4 * coil : T === 'Y' ? 0 : .4 + .35 * coil), load); }
      if (p.wind > .01 && p.rise) { const w = p.wind; right.top.rotation.x += w * (p.rise > 0 ? -.85 : .28); chest.rotation.x += w * (p.rise > 0 ? -.14 : .2); }
      if (p.follow > 0 && p.fancy) {                        // round behind the hips, and a look the other way
        const w = S01(p.follow / .4), g4 = S01(sec / .17); arm(right, w, L(.2, .95, g4), L(-.6, .75, g4), L(-.4, -1, g4)); arm(left, w, -.5, -.7, -.6); chest.rotation.y = L(chest.rotation.y, L(-.5, .55, g4), w); chest.rotation.x += .16 * w;
      } else if (p.follow > 0) {
        const w = S01(p.follow / .5), body2 = S01(sec / .14), sho = S01((sec - .015) / .16), elb = S01((sec - .045) / .14), snap = S01((sec - .075) / .11), set = S01((sec - .15) / .34) * (.45 + .55 * big);      /* set: the arm never stops dead, it swings on round and comes to rest */ const f9 = i => L(F[i], F2[i], set);      // big parts first, small parts last
        arm(right, w, L(W[0], f9(0), sho), L(W[1], f9(1), sho), L(T === 'B' ? -1.1 : W[2] - .25, f9(2), elb)); arm(left, w, L(L(.45, .7, body2), T === 'X' ? -.35 : .2, set), -.45, L(-.7, -.95, set));
        chest.rotation.y = L(chest.rotation.y, L(W[3], f9(3), body2), w); chest.rotation.x = L(chest.rotation.x, L(W[4] + STEP.lx * .6 * lg, f9(4) + STEP.lx * .3 * lg, body2), w); chest.rotation.z = L(chest.rotation.z, STEP.lz * lg * L(1, .6, body2), w); wrist = L(0, L(T === 'B' ? -.95 : T === 'Y' ? .2 : .7, T === 'B' ? .45 : T === 'Y' ? -.3 : -.5, snap), w);
      }
      right.hand.rotation.z = wrist; if (T === 'Y') { right.hand.rotation.x = -wrist; right.hand.rotation.z = 0; }
      p.tw = swing2(p.twS, p.twist, 19, dt); chest.rotation.y += p.tw * .8;

      /* Defensive stance: low and wide, arms out, shuffling sideways. p.arms raises (1) or lowers (-1) them */
      if (g > .01) { for (const a of arms) { const w4 = Math.sin(t * 2.3 + x + (a.side > 0 ? 2.2 : 0)), hi = a.side * (p.sd * move * .3 + .1 * Math.sin(t * .9 + no)); a.top.rotation.x = L(a.top.rotation.x, -.42 - .2 * w4 - .25 * Math.max(0, p.arms), g); a.top.rotation.y = L(a.top.rotation.y, 0, g); a.top.rotation.z = L(a.top.rotation.z, a.side * (.98 + p.arms * .95 + hi + .17 * w4), g); a.low.rotation.x = L(a.low.rotation.x, -.62 + .3 * Math.abs(p.arms) - .26 * w4, g); a.hand.rotation.x = L(a.hand.rotation.x, -.3, g); }
        chest.rotation.x = L(chest.rotation.x, .4, g); chest.rotation.y = L(chest.rotation.y, .1 * Math.sin(t * 1.7 + no), g); chest.rotation.z = L(chest.rotation.z, -.1 * p.sd * move, g); }

      /* Bending down for a disc on the grass, still running if need be */
      if (p.stoop > .01) { const w = S01(p.stoop); chest.rotation.x = L(chest.rotation.x, 1.02, w); arm(right, w, -1.25, -.05, -.12); arm(left, w * .8, .35, -.3, -.6); headDown = -.35 * w; }

      /* A juke: drop the hips and throw the shoulders the way you are going, and run on out of it */
      { const on = type === 'juke' && act.kind !== 'spin' && at >= 0 && at < dur * .8; if (on) { p.jk.kind = act.kind; p.jk.side = act.side || 1; } const j = clamp(swing2(p.jk, on ? 1.12 : 0, on ? 22 : 17, dt), 0, 1.06) * (act && type !== 'juke' ? 0 : 1), k = p.jk.kind, d = p.jk.side;
        if (j > .002) { if (k === 'burst') chest.rotation.x += .34 * j; else { chest.rotation.x += (k === 'stop' ? -.3 : .2) * j; if (k === 'side') { hips.rotation.z -= d * .38 * j; chest.rotation.z += d * .3 * j; } leg(legs[0], j * .85, -.7 + .3 * d, 1.2); leg(legs[1], j * .85, -.7 - .3 * d, 1.2); for (const l of legs) l.top.rotation.z = L(l.top.rotation.z, l.side * .45, j * .85); } } }

      /* 7. Catches, dives, swats and celebrations */
      if (act) {
        const quick = /^(catch|snag|swat|jump|dive|lunge|fake|pump|juke|pickup|flip)$/.test(type), w = S01(at / (quick ? .1 : .22)) * S01((dur - at) / .22), curve = (...K) => track(K, at);
        if (type === 'catch') {                             // clap it between two hands, then pull it in
          const pull = S01((at - .15) / .26), reach3 = w * (1 - pull); for (const a of arms) arm(a, w, L(-1.35, -.3, pull), L(.22, -.12, pull), L(-.3, -1.5, pull)); rests(w * S01((dur - at - .02) / .2), (a, o) => onChest(a.side * L(.05, .035, pull), L(.02, -.06, pull) - .045 * a.side, L(.42, .235, pull), o)); chest.rotation.x += .16 * reach3 + .05 * w * pull; const set2 = reach3 * .7 * (1 - S01((v - 1) / 2.4)); leg(legs[0], set2, -.62, .75); leg(legs[1], set2, .02, .42, .1);
        } else if (type === 'snag') {                       // one hand, with some style, then swing it in
          const { style, side: d } = act, hop = S01(clamp(at / .1, 0, 1)) * Math.sin(clamp(at / .46, 0, 1) * Math.PI), out = w * (1 - S01((at - .36) / .32)); up += (style === 'high' ? .34 : .16) * hop;
          if (style === 'high') { arm(right, out, -3.0, -.12, -.06); arm(left, out, .35, -1.15, -.35); chest.rotation.z = L(chest.rotation.z, .24, out); chest.rotation.x = L(chest.rotation.x, -.2, out); leg(legs[0], out * hop, .45, 1.2, .5); leg(legs[1], out * hop, -.95, 1.35, .4); }
          else if (style === 'back') { arm(right, out, .85, .5, -.5); right.top.rotation.y = L(right.top.rotation.y, -.6, out); arm(left, out, -.7, -1.2, -.4); chest.rotation.y = L(chest.rotation.y, -.75, out); chest.rotation.x = L(chest.rotation.x, .22, out); leg(legs[0], out * hop, .5, 1.1, .5); leg(legs[1], out * hop, -.85, 1.2, .3); }
          else { arm(right, out, d < 0 ? -.75 : -1.5, d < 0 ? -1.45 : .8, -.05); arm(left, out, d < 0 ? .1 : .5, d < 0 ? -1.35 : -.9, -.3); chest.rotation.y = L(chest.rotation.y, d < 0 ? -.35 : .75, out); chest.rotation.z = L(chest.rotation.z, -d * .32, out); leg(legs[d < 0 ? 1 : 0], out * hop, .8, .9, .6); leg(legs[d < 0 ? 0 : 1], out * hop, -.3, .5); }
        } else if (type === 'jump') {                       // sink, spring, hang there with one hand up, land soft
          const u = clamp((at - JUMP.off) / JUMP.air, 0, 1), down = JUMP.off + JUMP.air, squat = S01(at / .06) * S01((JUMP.off + .05 - at) / .07), air = S01((at - .05) / .1) * S01((down + .02 - at) / .16), land = S01((at - down + .03) / .07) * S01((dur - at) / .16);
          up += (act.high ?? (fun('jumps') ? 1.5 : .55)) * 4 * u * (1 - u); ground = 1 - air; for (const l of legs) leg(l, squat, -.72, 1.32); chest.rotation.x += .2 * squat;
          arm(right, S01((at - .02) / .16) * S01((down + .05 - at) / .22), curve(0, -1.6, .14, -2.75, .3, -3.02, .6, -2.9, .8, -1.6), .06, curve(0, -1, .16, -.3, .3, -.05, .62, -.2, .8, -1)); arm(left, air, curve(.05, -1.5, .22, -1.2, .42, -.55, .7, -.3), -.72, curve(.05, -1, .3, -.55, .7, -.7));
          leg(legs[0], air, curve(.08, .3, .24, .42, .48, .12, .7, -.3), curve(.08, .2, .26, 1.05, .5, .75, .7, .42), curve(.08, .7, .5, .55, .7, -.1)); leg(legs[1], air, curve(.08, -.7, .22, -1.12, .46, -.55, .7, -.34), curve(.08, 1.1, .22, 1.5, .46, .85, .7, .46), curve(.08, .3, .5, .4, .7, -.1));
          chest.rotation.x = L(chest.rotation.x, -.14, air); chest.rotation.y = L(chest.rotation.y, .28, air); chest.rotation.z = L(chest.rotation.z, .13, air); leg(legs[0], land, -.9, 1.3); leg(legs[1], land, -.55, 1.24); for (const l of legs) l.top.rotation.z = L(l.top.rotation.z, l.side * .15, land); chest.rotation.x += .24 * land;
        } else if (type === 'dive') {                       // drive off one leg, lay out flat, land on the chest and slide, then hands, a knee, and up
          const own = S01(at / .06) * S01((dur - at) / .2), pow = act.pow || 0, flat = curve(0, 0, .1, .34, .24, 1.0, .38, 1.42, .5, 1.57, .8, 1.54, .97, 1.04, 1.13, .46, 1.3, 0), high = curve(0, .92, .08, .83, .2, .87 + .1 * pow, .33, .68 + .05 * pow, .46, .2, .53, .142, .61, .17, .7, .142, .82, .17, .97, .43, 1.13, .72, 1.3, .92);
          pitch = flat; ground = 1 - own; up = own * (high - .98 * Math.cos(flat)) * size; forward = -own * .98 * Math.sin(flat) * size; const toes = (hip, knee) => L(.65, .35 - flat - hip - knee, S01((at - .84) / .12));
          let hip = curve(0, -.2, .1, .3, .24, .34, .45, .08, .8, 0, .94, -.5, 1.05, -1.62, 1.16, -1.25, 1.3, -.15), knee = curve(0, .5, .1, .2, .24, .14, .44, .28, .55, .62, .7, .2, .82, .15, .94, 1.3, 1.05, 2.05, 1.16, 1.6, 1.3, .3); leg(legs[0], own, hip, knee, toes(hip, knee));
          hip = curve(0, -.2, .1, -1.0, .2, -.62, .33, .04, .5, .05, .8, 0, .97, -.35, 1.12, -.25, 1.3, -.1); knee = curve(0, .5, .1, 1.3, .22, .9, .35, .3, .46, .36, .57, .8, .72, .25, .84, .3, .97, 1.4, 1.12, 1.15, 1.3, .3); leg(legs[1], own, hip, knee, toes(hip, knee));
          arm(right, own, curve(0, -.6, .1, -1.3, .2, -2.5, .31, -2.95, .52, -2.95, .74, -2.7, .87, -1.5, 1.0, -1.1, 1.15, -.8, 1.3, -.3), curve(0, .05, .5, .04, .74, -.1, .9, -.22, 1.3, 0), curve(0, -.8, .16, -.5, .28, -.1, .52, -.08, .73, -.35, .86, -1.75, 1.0, -.7, 1.13, -.4, 1.3, -.6));
          arm(left, own, curve(0, .3, .12, -.9, .26, -2.35, .5, -2.55, .74, -2.4, .87, -1.5, 1.0, -1.1, 1.15, -.6, 1.3, -.1), curve(0, 0, .3, -.06, .74, -.14, .9, -.22, 1.3, 0), curve(0, -.8, .26, -.42, .5, -.35, .73, -.5, .86, -1.75, 1.0, -.7, 1.13, -.5, 1.3, -.6));
          chest.rotation.set(L(chest.rotation.x, curve(0, .25, .12, .1, .3, -.26, .75, -.3, .92, .1, 1.1, .3, 1.3, .06), own), L(chest.rotation.y, .1, own), L(chest.rotation.z, 0, own)); hips.rotation.y *= 1 - own; hips.rotation.z *= 1 - own;
        } else if (type === 'lunge') {                      // a quick step and a slap, whichever way you push
          const { lx, lz } = act, j = S01(at / .14) * S01((dur - at) / .28), lead2 = lx > .2 ? legs[1] : legs[0], back2 = lead2 === legs[0] ? legs[1] : legs[0], a = lx > .2 ? left : right, b = a === right ? left : right, hit = S01((at - .07) / .13), stepUp = Math.sin(clamp(at / .17, 0, 1) * Math.PI) * .1, low3 = LEG - .2 + .12 * (act.hop || 0);
          leanX = .3 * lz; leanZ = -.36 * lx; tilt = L(tilt, leanX, j); bank = L(bank, leanZ, j); if (act.hop) up += act.hop * .42 * Math.sin(clamp((at - .06) / .36, 0, 1) * Math.PI);
          footTo(lead2, j, lx * .5 + lead2.side * .1 * (1 - Math.abs(lx)), stepUp, lz * .5, 0, low3); footTo(back2, j, -lx * .36 + back2.side * .1 * (1 - Math.abs(lx)), 0, -lz * .42, .55, low3); legW = Math.max(legW, j);
          arm(a, j, L(L(-2.5, -.9, hit), L(-2.7, -1.15, hit), Math.max(0, lz)) + (lz < 0 ? 1.3 * -lz : 0), -1.25 * Math.abs(lx) * L(.75, 1, hit), L(-.8, -.05, hit)); arm(b, j, .4, -.8, -.75);
          chest.rotation.x = L(chest.rotation.x, .2 + .16 * Math.abs(lz), j); chest.rotation.y = L(chest.rotation.y, -a.side * L(-.1, .5, hit) * (1 - .5 * Math.abs(lx)), j); chest.rotation.z = L(chest.rotation.z, -.2 * lx, j);
        } else if (type === 'swat') {                       // one big slap down across the body
          const hit = S01((at - .11) / .14), hop = S01(at / .08) * Math.sin(clamp(at / .44, 0, 1) * Math.PI); up += .2 * hop;
          arm(right, w, L(-2.7, -.8, hit), L(-.35, .5, hit), L(-.6, -.1, hit)); arm(left, w, .2, -.6, -.7); chest.rotation.y = L(chest.rotation.y, L(-.4, .45, hit), w); chest.rotation.x = L(chest.rotation.x, L(-.08, .36, hit), w);
        } else if (type === 'juke') {                       // drop the hips and throw the shoulders the way you are going
          const j = S01(Math.sin(clamp(at / dur, 0, 1) * Math.PI) * 1.15);
          if (act.kind === 'spin') { spin = TAU * S01(at / dur) * (act.side || 1); for (const a of arms) arm(a, j, -.9, .35, -1.5); chest.rotation.x += .18 * j; up += .1 * j; for (const l of legs) leg(l, j, -.45 * (1 + .5 * l.side), .9); }
        } else if (type === 'fake' || type === 'pump') {    // sell it with the shoulders, then snap back
          const j = S01(at / .17) * S01((dur - at) / .19), d = act.side; chest.rotation.y = L(chest.rotation.y, d * .8, j); chest.rotation.z += -d * .25 * j; chest.rotation.x += .15 * j;
          arm(right, j, d > 0 ? -1.2 : -.2, d > 0 ? .5 : -1.1, -.25); arm(left, j, .2, -.4, -.8);
        } else if (type === 'spike') {                      // wind up overhead and slam the disc into the turf
          const slam = S01((at - .34) / .15), hop = S01(at / .1) * Math.sin(clamp(at / .46, 0, 1) * Math.PI);
          up += .34 * hop; arm(right, w, L(-3.05, -.55, slam), .1, L(-.7, -.05, slam)); arm(left, w, L(-.9, .5, slam), -.5, -.6); chest.rotation.x = L(chest.rotation.x, L(-.25, .75, slam), w); leg(legs[0], w * hop, .2, 1.1, .4); leg(legs[1], w * hop, -.4, 1.1, .4); for (const l of legs) leg(l, w * slam, -.6, 1);
        } else if (type === 'toss') {                       // flick it away, there is dancing to do
          const go3 = S01((at - .08) / .2); arm(right, w, L(-.4, -1.3, go3), L(.7, -.7, go3), L(-1.2, -.1, go3)); chest.rotation.y = L(chest.rotation.y, L(.5, -.4, go3), w);
        } else if (type === 'flip') {                       // crouch, backflip, stick the landing
          const u = clamp((at - .24) / .62, 0, 1), push = clamp((at - .11) / .13, 0, 1), dip = S01(at / .13) * (1 - push * push), air = u > 0 && u < 1 ? 1 : 0, loose = S01(u / .2) * S01((1 - u) / .2), tuck = Math.sin(u * Math.PI), give = clamp((at - .86) / .1, 0, 1), land = give * (2 - give) * S01((dur - at) / .2);
          roll = -TAU * S01(u); const c = 1.0; up += .75 * 4 * u * (1 - u) + c * (1 - Math.cos(roll)); forward -= c * Math.sin(roll); ground = 1 - air;
          for (const l of legs) { leg(l, dip, -.95, 1.6); leg(l, air * S01(tuck * 1.6), -1.75, 2.1, .4); leg(l, land, -.85, 1.45); }
          for (const a of arms) { arm(a, dip, .8, -.25, -.2); arm(a, loose, L(-2.9, -1.2, S01(tuck * 1.4)), .1, L(-.1, -1.1, tuck)); arm(a, land, -1.1, -.9, -.2); } chest.rotation.x = L(chest.rotation.x, .45, Math.max(dip, land));
        } else if (type === 'flex') {                       // both arms, then one after the other
          const b = Math.sin(at * 4.2); for (const a of arms) { const k = Math.max(0, b * a.side); bend5(a, w, -1.36, -.34 - .05 * k, 1.63 + .06 * k, -1.66 - .16 * k, -.66, .03); } chest.rotation.z += .13 * b * w; chest.rotation.y += .25 * b * w; for (const l of legs) { leg(l, w, -.32, .55); l.top.rotation.z = L(l.top.rotation.z, l.side * .32, w); }
        } else if (type === 'dance') {                      // hips one way, arms the other
          const b = at * 6.6, sw = Math.sin(b), dip = .5 + .5 * Math.cos(b * 2), up2 = s => S01(sw * s * 1.2); hips.rotation.y = L(hips.rotation.y, .4 * sw, w); hips.rotation.z += .16 * sw * w; chest.rotation.y = L(chest.rotation.y, -.75 * sw, w); chest.rotation.z -= .2 * sw * w;
          for (const a of arms) arm(a, w, -1.35 - .75 * sw * a.side, -.1, -1.35 + .3 * sw * a.side); for (const l of legs) { leg(l, w, -.3 - .4 * up2(l.side) - .12 * dip, .55 + .75 * up2(l.side) + .2 * dip); l.top.rotation.z = L(l.top.rotation.z, l.side * .24, w); }
        } else if (type === 'plane') {                      // arms out, engine noises
          for (const a of arms) arm(a, w, -.1, -1.5 + .16 * Math.sin(at * 3.5) * a.side, -.04); chest.rotation.x = L(chest.rotation.x, .5, w); chest.rotation.z += .26 * Math.sin(at * 3.5) * w;
        } else if (type === 'show') {                       // hold it up for the crowd
          const b = .5 - .5 * Math.cos(at * 8); arm(right, w, -.2, -2.65 + .1 * Math.sin(at * 4), -.05); arm(left, w, .25, -.75, -1.75); chest.rotation.z += -.1 * w; chest.rotation.x = L(chest.rotation.x, -.12, w); for (const l of legs) { leg(l, w * .6, -.12 - .14 * b, .24 + .3 * b); l.top.rotation.z = L(l.top.rotation.z, l.side * .24, w); }
        } else if (type === 'robot') {                      // stiff, one click at a time
          const beat = at * 2.9, k = Math.floor(beat), f = beat - k, u = S01(clamp(f * 3.4, 0, 1)), A = ROBOT[(k + ROBOT.length - 1) % ROBOT.length], C = ROBOT[k % ROBOT.length], jolt = .07 * Math.exp(-9 * f) * Math.sin(f * 42), q = i => L(A[i], C[i], u);
          arm(right, w, q(0), q(1), q(2) + jolt); arm(left, w, q(3), q(4), q(5) - jolt); chest.rotation.set(L(chest.rotation.x, .02, w), L(chest.rotation.y, q(6), w), L(chest.rotation.z, q(7), w)); for (const l of legs) { const on = (k % 2 ? 1 : -1) === l.side ? Math.sin(u * Math.PI) : 0; leg(l, w, -.1 - .42 * on, .2 + .62 * on); l.top.rotation.z = L(l.top.rotation.z, l.side * .12, w); }
        } else if (type === 'pop') {                        // a wave runs out of one hand, across the shoulders and into the other
          const u = (at * .62) % 1, f = u < .5 ? u * 2 : 2 - u * 2, x = -.2 + 1.4 * f, hump = c => Math.exp(-(((x - c) / .15) ** 2));      // there and back again
          arm(right, w, -1.57, -1.42 - .5 * hump(.2) + .3 * hump(.02), -.12 - .95 * hump(0) - .35 * hump(.4)); arm(left, w, -1.57, -1.42 - .5 * hump(.8) + .3 * hump(.98), -.12 - .95 * hump(1) - .35 * hump(.6));
          chest.rotation.x = L(chest.rotation.x, .1 - .22 * hump(.5), w); chest.rotation.y = L(chest.rotation.y, .28 * (f - .5), w); chest.rotation.z = L(chest.rotation.z, .3 * (f - .5), w); const b = .5 - .5 * Math.cos(at * 7.8); for (const l of legs) { leg(l, w, -.2 - .16 * b, .38 + .32 * b); l.top.rotation.z = L(l.top.rotation.z, l.side * .22, w); }
        } else if (type === 'dust') {                       // brush it off one shoulder, then the other
          const s = Math.floor(at / 1.15) % 2, f = at % 1.15, a = s ? left : right, b = s ? right : left, e = S01(f / .2) * S01((1.15 - f) / .2), flick = f > .22 && f < .98 ? Math.sin((f - .22) / .76 * Math.PI * 4) : 0;
          arm(b, w, .12, -.24, -.35); arm(a, w, L(.12, -1.08 + .1 * flick, e), L(-.24, .16, e), L(-.35, -2.12 + .4 * Math.max(0, flick), e)); a.top.rotation.y = L(a.top.rotation.y, -a.side * .98 * e, w); chest.rotation.y = L(chest.rotation.y, -a.side * .16 * e, w); chest.rotation.x = L(chest.rotation.x, -.1, w); chest.rotation.z = L(chest.rotation.z, a.side * .09 * e, w);
          const b2 = .5 - .5 * Math.cos(at * 10.9); for (const l of legs) { leg(l, w, -.08 - .08 * b2, .16 + .16 * b2); l.top.rotation.z = L(l.top.rotation.z, l.side * .2, w); }
        } else if (type === 'sprinkler') {                  // tick, tick, tick across, then all the way back
          const f = (at * .56) % 1, n = f / .78 * 6, k = Math.floor(n), tick2 = f < .78 ? (k + S01(clamp((n - k) * 2.6, 0, 1))) / 6 : 1 - S01((f - .78) / .22), turn = L(-.95, .8, tick2);
          arm(right, w, -1.5, -.42, -.06); arm(left, w, -2.35, -1.0, -2.2); hips.rotation.y = L(hips.rotation.y, turn * .45, w); chest.rotation.y = L(chest.rotation.y, turn * .75, w); chest.rotation.x = L(chest.rotation.x, .1, w); const b = Math.sin(tick2 * 6 * Math.PI) ** 2; for (const l of legs) { leg(l, w, -.3 - .1 * b, .52 + .18 * b); l.top.rotation.z = L(l.top.rotation.z, l.side * .26, w); }
        } else if (type === 'bow') {                        // one arm across, the other out behind
          const b = S01((at - .15) / .55) * S01((2.1 - at) / .55); arm(right, w, L(-.5, -.95, b), .1, L(-1.2, -1.55, b)); right.top.rotation.y = L(right.top.rotation.y, .75, w); arm(left, w, L(.1, .75, b), L(-.6, -1.05, b), -.12);
          hips.rotation.x = .5 * b * w; chest.rotation.x = L(chest.rotation.x, .85 * b, w); headDown = .1 * b; leg(legs[0], w, .34 - .5 * b, .2 - .1 * b); leg(legs[1], w, -.14 - .5 * b, .06); 
        } else if (type === 'knees') {                      // drop to both knees, lean back, arms wide, then get up again
          const d = S01((at - .08) / .24) * S01((dur - .12 - at) / .42), wide2 = S01((at - .2) / .3) * S01((dur - .3 - at) / .3), pump = Math.max(0, at - .9), b = Math.sin(pump * 9) * S01(pump / .3); slip = d > .02 && at < dur - .3; for (const l of legs) { leg(l, d, -.12, 1.68, 1.02); l.top.rotation.z = L(l.top.rotation.z, l.side * .2, d); }
          for (const a of arms) arm(a, w, L(-.7, -1.15 - .35 * b, wide2), L(-.3, -1.05, wide2), L(-1.0, -.9 - .5 * b, wide2)); chest.rotation.x = L(chest.rotation.x, L(.3, -.36 + .1 * b, wide2), w);
        } else if (type === 'five') {                       // jump into a high five
          const u = clamp((at - .15) / .42, 0, 1), push = clamp((at - .07) / .08, 0, 1), give = clamp((at - .57) / .09, 0, 1), dip = S01(at / .09) * (1 - push * push), land = give * (2 - give) * S01((dur - at) / .18), air = S01(u / .25) * S01((1 - u) / .3); ground = u > 0 && u < 1 ? 0 : 1; up += .36 * 4 * u * (1 - u); arm(right, w, L(-2.0, -2.8, S01(at / .28)), -.2, L(-.8, -.1, S01(at / .28))); arm(left, w, .5, -.4, -.6); for (const l of legs) leg(l, Math.max(dip, land), -.6, 1.15); leg(legs[0], w * air, .3, 1.1, .4); leg(legs[1], w * air, -.6, 1.1, .3);
        } else if (type === 'tell') {                       // the coach has something to say: a chopping hand, a point, open arms, and round to the next face
          const b = Math.sin(at * 5.2), k = Math.floor(at / 1.9) % 3, u = S01((at % 1.9) / .3) * S01((1.9 - at % 1.9) / .3), turn8 = Math.sin(at * .75);
          arm(right, w, -.75 - u * (k === 1 ? .62 : .28 + .2 * b), k === 2 ? -.35 * u : .12, L(-1.5, k === 1 ? -.35 : -1.05 + .22 * b, u)); arm(left, w, -.62 - .1 * u * (k === 2), k === 2 ? -.3 * u : .16, L(-1.55, -1.1, k === 2 ? u : 0));
          chest.rotation.y = L(chest.rotation.y, .34 * turn8, w); chest.rotation.x = L(chest.rotation.x, .09 + .03 * b * u, w); for (const l of legs) { leg(l, w, -.05, .1); l.top.rotation.z = L(l.top.rotation.z, l.side * .15, w); }
        } else if (type === 'mic') {                        // holding a microphone out to somebody, nodding along
          const b = Math.sin(at * 2.1), n = Math.max(0, Math.sin(at * 1.3)) ** 6; arm(right, w, -1.34 + .02 * b, .1, -.32); arm(left, w, -.5, .2, -1.35); chest.rotation.x = L(chest.rotation.x, .07, w); chest.rotation.y = L(chest.rotation.y, .2, w); headDown = .16 * n * w; for (const l of legs) { leg(l, w, -.04, .09); l.top.rotation.z = L(l.top.rotation.z, l.side * .12, w); }
        } else if (type === 'speak') {                      // answering: one easy hand, a little weight from foot to foot
          const b = Math.sin(at * 3.4), s = Math.sin(at * 1.1); arm(right, w, -.62 - .16 * b, .1, -1.18 + .22 * b); arm(left, w, .1, -.1, -.35); chest.rotation.y = L(chest.rotation.y, .08 * s, w); chest.rotation.z = L(chest.rotation.z, .03 * s, w); for (const l of legs) { leg(l, w, -.04, .09); l.top.rotation.z = L(l.top.rotation.z, l.side * .14, w); }
        } else if (type === 'knee') {                       // down on one knee, listening
          const b = Math.sin(at * 1.6 + no), f = no % 2; leg(legs[f], w, -1.52, 1.5, .02); leg(legs[1 - f], w, .12, 1.5, .55); legs[f].top.rotation.z = L(legs[f].top.rotation.z, legs[f].side * .2, w); chest.rotation.x = L(chest.rotation.x, .26 + .02 * b, w);
          for (const a of arms) bend5(a, w, .48, -1, 1.14, -1.41, .4, .05); rests(w, (a, o) => onThigh(legs[f], .13, .1, o, a.side === legs[f].side ? 0 : -legs[f].side * .06));
        } else if (type === 'puff') {                       // hands on knees, catching their breath
          const b = Math.sin(at * 4.6 + no); for (const l of legs) { leg(l, w, -.78, .84, .02); l.top.rotation.z = L(l.top.rotation.z, l.side * .19, w); } chest.rotation.x = L(chest.rotation.x, .96 + .045 * b, w); headDown = -.32 * w; for (const a of arms) bend5(a, w, -.8 - .04 * b, .5, .16, -.5); rests(w, (a, o) => onThigh(legs[a === right ? 0 : 1], .09, .1, o, a.side * .01));
        } else if (type === 'sit') {                        // on the bench: elbows on knees, leaning back on the hands, or hands in the lap
          const k = no % 3, b = Math.sin(at * 1.4), s = Math.sin(at * .5 + no); for (const l of legs) { leg(l, w, -1.42 + .1 * (k === 1) * (l.side > 0), 1.42 - .32 * (k === 1) * (l.side > 0), 0); l.top.rotation.z = L(l.top.rotation.z, l.side * (k ? .16 : .27), w); }
          chest.rotation.x = L(chest.rotation.x, [.52, -.2, .16][k] + .018 * b, w); chest.rotation.y = L(chest.rotation.y, .12 * s, w); headDown = [.02, 0, .1][k] * w; for (const a of arms) k === 0 ? bend5(a, w, .5, -.94, 1.12, -1.36, .4, .1) : k === 1 ? arm(a, w, .52, -.2, -.16) : bend5(a, w, .54, -.88, 1.11, -1.32, .46, .29);
          if (k === 0) rests(w, (a, o) => { onThigh(legs[0], -.04, .05, o); hold3b.copy(o); onThigh(legs[1], -.04, .05, o); o.add(hold3b).multiplyScalar(.5); o.x += a.side * .045; o.y += a.side * .012; }); else if (k === 2) rests(w, (a, o) => onThigh(legs[a === right ? 0 : 1], .17, .085, o, -a.side * .015));
        } else if (type === 'cross') {                      // arms folded, weight on one leg
          const b = Math.sin(at * 1.5); bend5(right, w, -.69, -1.21, 0, -1.57 + .012 * b, -.39, -.46); bend5(left, w, -.35, -1.36, .25, -1.59 + .012 * b, -.18, -.39); chest.rotation.x = L(chest.rotation.x, -.07 + .015 * b, w); chest.rotation.z += .035 * w; for (const l of legs) { leg(l, w, -.03, .07); l.top.rotation.z = L(l.top.rotation.z, l.side * .13, w); }
        } else if (type === 'snap') {                       // a camera held up to the eye
          const b = Math.sin(at * 2.1 + no); for (const a of arms) bend5(a, w, -.9 + .015 * b, -.57, .33, -2.15, .12, .4); headDown = .07 * w; chest.rotation.x = L(chest.rotation.x, .13 + .02 * b, w); for (const l of legs) { leg(l, w, -.2, .34); l.top.rotation.z = L(l.top.rotation.z, l.side * .2, w); }
        } else if (type === 'phone') {                      // reading a text, one thumb busy
          const b = Math.sin(at * 1.5), t = Math.max(0, Math.sin(at * 9)) * (Math.sin(at * .9) > -.2 ? 1 : 0); arm(right, w, -.46 + .015 * b, .02, -1.72 - .03 * t); right.top.rotation.y = L(right.top.rotation.y, .46, w); arm(left, w, .1, -.12, -.42); headDown = .4 * w; chest.rotation.x = L(chest.rotation.x, .05 + .012 * b, w); chest.rotation.z += .03 * w; for (const l of legs) { leg(l, w, -.03, .07); l.top.rotation.z = L(l.top.rotation.z, l.side * .14, w); }
        } else if (type === 'ready') {                      // hands on hips, chin up
          const b = Math.sin(at * 1.7); for (const a of arms) bend5(a, w, 1, -.46, .98 + .012 * b, -1.66, .06, .36); chest.rotation.x = L(chest.rotation.x, -.08 + .015 * b, w); chest.rotation.y += .1 * b * w; for (const l of legs) { leg(l, w, -.04, .08); l.top.rotation.z = L(l.top.rotation.z, l.side * .17, w); }
        } else if (type === 'wave') {                       // hello to the crowd
          arm(right, w, -.35, -2.35 + .22 * Math.sin(at * 7), -.55 + .25 * Math.sin(at * 7)); bend5(left, w, 1, -.46, .98, -1.66, .06, .36); chest.rotation.z += .07 * w; for (const l of legs) { leg(l, w, -.04, .08); l.top.rotation.z = L(l.top.rotation.z, l.side * .15, w); }
        } else if (type === 'clap') {
          const c = .5 + .5 * Math.sin(at * 13); for (const a of arms) arm(a, w, -.95, .3 - .3 * c, -1.15); rests(w, (a, o) => onChest(a.side * (.03 + .13 * c), -.05 + .02 * a.side, .4, o)); chest.rotation.x = L(chest.rotation.x, .02, w); for (const l of legs) leg(l, w * .5, -.1 - .1 * c, .2 + .2 * c);
        } else if (type === 'fist') {                       // one arm pumping
          const b = Math.sin(at * 8), [h, dip] = bounce(at / .7855, .6); arm(right, w, -1.9 - .75 * b, -.35, -1.2 + .8 * b); arm(left, w, -.4, -.2, -1.5); chest.rotation.y = L(chest.rotation.y, .3 * b, w); up += .16 * h * w; for (const l of legs) leg(l, w, -.22 - .3 * dip, .42 + .6 * dip);
        } else if (type === 'ohno') {                       // hands on head
          for (const a of arms) bend5(a, w, -2.02, -.83, .77, -1.73, .08, -.13); rests(w, (a, o) => onHead(a.side * .125, .225, .02, o)); chest.rotation.x = L(chest.rotation.x, -.12 + .06 * Math.sin(at * 3), w); chest.rotation.y += .2 * Math.sin(at * 2) * w;
        } else if (type === 'sulk') {                       // hands on hips, looking at the grass
          for (const a of arms) bend5(a, w, .86, -.46, .98, -1.66, .06, .36); chest.rotation.x = L(chest.rotation.x, .24, w); headDown = .55 * w; for (const l of legs) l.top.rotation.z = L(l.top.rotation.z, l.side * .16, w * idle);
        } else if (type === 'present') {                    // a new shirt, held up by the shoulders for the cameras
          const h = S01((at - .1) / .4), sway = Math.sin(at * 1.5), [b2] = bounce(Math.max(0, at - .5) / .9, .5); for (const a of arms) arm(a, w, L(-.55, -1.3 - .03 * sway, h), L(.1, -.02, h), L(-1.25, -.42, h)); chest.rotation.x = L(chest.rotation.x, -.06, w); chest.rotation.y = L(chest.rotation.y, .05 * sway, w); up += .02 * b2 * w * (1 - S01((at - 1.4) / .4)); for (const l of legs) l.top.rotation.z = L(l.top.rotation.z, l.side * .13, w);
        } else if (type === 'shake') {                      // a handshake, two or three pumps
          const j = S01((at - .08) / .3), pump = Math.sin(clamp((at - .4) / .95, 0, 1) * TAU * 2.5) * .11 * j; arm(right, w * j, -.92 + pump, .34, -.5 - pump); arm(left, w, .12, -.05, -.35); chest.rotation.x = L(chest.rotation.x, .1, w * j); chest.rotation.y = L(chest.rotation.y, .16, w * j);
        } else if (type === 'lift') {                       // a cup in both hands: held low, then up over the head
          const h = S01((at - 1.05) / .34), sink = S01((at - .75) / .22) * (1 - S01((at - 1.0) / .16)), [b, dip] = bounce(Math.max(0, at - 1.5) / .74, .5), j = S01((at - 1.5) / .4); up += .1 * b * j * w;
          for (const a of arms) arm(a, w, L(-.95 + .2 * sink, -2.78 + .1 * dip * j, h), L(.2, .1, h), L(-1.0, -.3 - .3 * dip * j, h)); chest.rotation.x = L(chest.rotation.x, L(.05 + .22 * sink, -.16, h), w); chest.rotation.y = L(chest.rotation.y, .16 * Math.sin(at * 1.7) * j, w); for (const l of legs) { leg(l, w, -.06 - .4 * sink - .26 * dip * j, .12 + .75 * sink + .5 * dip * j); l.top.rotation.z = L(l.top.rotation.z, l.side * .17, w); }
        } else if (type === 'cheer') {                      // jumping with both arms up
          const [h, dip] = bounce(at / .68 + .69, .68); up += .36 * h * w; for (const a of arms) arm(a, w, -2.7 + .16 * Math.sin(at * 9 + a.side), -.28, -.4 - .25 * Math.sin(at * 9) - .3 * dip); chest.rotation.x = L(chest.rotation.x, -.12 + .2 * dip, w); chest.rotation.y += .22 * Math.sin(at * 2.8) * w;
          for (const l of legs) leg(l, w, -.16 - .55 * dip - .1 * h, .4 + .8 * dip + .3 * h, L(-(.24 + .25 * dip + .2 * h), .2, S01(h * 2.4)));
        }
      }

      /* 8. Settle the body on its lowest foot, let it leave the ground between strides, then share the bend of the back between its joints */
      body.rotation.set(pitch + roll + tilt * (1 - Math.min(1, pitch)), spin, bank * (1 - Math.min(1, pitch)));
      let low = 0; for (const l of legs) { const th = l.top.rotation.x + l.low.rotation.x + l.foot.rotation.x; l.toe.rotation.x = -clamp(th, 0, 1.1) * .8 * (l === legs[0] && lg > .5 ? 0 : 1); if (ground > 0) { standOn(l, false); low = Math.max(low, LEG - Math.min(ballAt.y, heelAt.y)); } }
      const base2 = L(low, wantH, 1 - legW); p.over = dt ? ease(p.over, Math.max(0, low - base2), 24) : Math.max(0, low - base2); const stand = base2 + p.over;      // eased, so changing feet never jolts the body
      body.position.set(0, (stand - LEG) * size * ground + up, forward);
      if (dt) { const rise = clamp((up - p.up0) / dt * .009, -.035, .045); if (p.up0 > .1 && up < p.up0 && up < .06) p.sq = -.05; p.up0 = up; p.sq = ease(p.sq, roll || ground < 1 ? 0 : rise, 13); const q = p.sq * (1 - clamp(pitch, 0, 1)); body.scale.set(size * (1 - .5 * q), size * (1 + q), size * (1 - .5 * q)); }      // a hint of stretch on the way up and give on landing
      spine.rotation.set(chest.rotation.x * .5, chest.rotation.y * .42, chest.rotation.z * .55); upper.rotation.set(chest.rotation.x * .5, chest.rotation.y * .58, chest.rotation.z * .45);

      /* 9. Eyes on the disc, and a ponytail that swings after the head */
      let ly = 0, lx = 0;
      if (look && pitch < .1) { const dx = look.x - p.pos.x, dz = look.z - p.pos.z, a = Math.atan2(dx, dz) - p.face, rel = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(rel) < 2.2) { ly = clamp(rel - chest.rotation.y - hips.rotation.y, -1.15, 1.15); lx = clamp(-(look.y - 1.5) / Math.max(1.5, Math.hypot(dx, dz)), -.6, .5); } } else ly = p.tw + lag * .5 - chest.rotation.y - hips.rotation.y;
      p.lookY = ease(p.lookY, ly, 9); p.lookX = ease(p.lookX, lx, 9);
      head.scale.setScalar(fun('heads') ? 1.85 : 1); head.rotation.set(headDown - chest.rotation.x * .85 - tilt * .7 + p.lookX * .7 - pitch * .55, clamp(p.lookY, -1.2, 1.2), -bank * .55 - chest.rotation.z * .85);
      if (swings && dt) { const pull = clamp(-v * .085 - (up - p.tailWas) / dt * .1, -1.1, .5); p.tailWas = up; p.tailV += ((pull - p.tailX) * 120 - p.tailV * 11) * Math.min(dt, .03); p.tailX += p.tailV * Math.min(dt, .03); const sw = swings; tail.rotation.set((-p.tailX - .1 * move * Math.cos(u0 * TAU * 2) * gait * .8) * sw + chest.rotation.x * .3, 0, .16 * swing * move * sw); }

      /* 10. No sudden changes: when a move starts or stops, every joint keeps the speed it had and flows into the new one */
      if (dt) { const B = blend, key = (act ? type + (act.kind || act.style || '') : '') + T, thrown = p.follow > B.follow + .2, cut = B.on && (key !== B.key || at < B.at - .04 || thrown || p.charging !== B.charging); if (cut) B.rate = thrown ? 30 : quickAct.test(type) ? 21 : 15;
        carryOn(joints, B, dt, cut, B.rate, !act); const e = Math.exp(-B.rate * dt), now = [body.position.y, body.position.z, hips.position.x, hips.position.z];
        for (let i = 0; i < 4; i++) { if (cut) { B.off[i] = B.was[i] - now[i]; B.ov[i] = clamp(B.v[i], -4, 4); } const j = B.ov[i] + B.off[i] * B.rate; B.off[i] = e * (B.off[i] + j * dt); B.ov[i] = e * (B.ov[i] - j * B.rate * dt); const to = now[i] + B.off[i]; B.v[i] = B.on ? (to - B.was[i]) / dt : 0; B.was[i] = to; }
        body.position.y = B.was[0]; body.position.z = B.was[1]; hips.position.x = B.was[2]; hips.position.z = B.was[3]; Object.assign(B, { on: true, key, at, follow: p.follow, charging: p.charging }); }

      /* 11. Feet stay where they land. If the body moves on or turns too far for that, they take a proper step: up, across and down, one at a time */
      const cy = Math.cos(p.face), sy = Math.sin(p.face), Bq = body.quaternion, Bp = body.position, Bs = body.scale, hq2 = mQ[4].copy(Bq).conjugate();
      if (dt) for (const l of legs) { const k = l.plant, other = legs[l === legs[0] ? 1 : 0].plant;
        standOn(l, true); const joint = jointAt, qf = footQ, ankle = ankleAt, ball = ballAt, heel = heelAt, wx = root.position.x + ball.x * cy + ball.z * sy, wz = root.position.z - ball.x * sy + ball.z * cy;
        const free = ground < .9 || roll || spin || slip, down = !free && !l.swings && ball.y < .03 && up < .05, most = move > .5 ? .3 : l === legs[1] && p.hold > .5 ? .24 : .13; let lift = 0;
        if (k.step < 1) { k.step = Math.min(1, k.step + dt / .24); const e = 1 - S01(k.step); k.ox = k.sx * e; k.oz = k.sz * e; lift = Math.sin(k.step * Math.PI) * Math.min(.075, .025 + .35 * Math.hypot(k.sx, k.sz)); k.vx = k.vz = 0; k.on = false; }
        else if (down) { if (!k.on) { k.on = true; k.x = wx + k.ox; k.z = wz + k.oz; const mx5 = k.x - k.lx, mz5 = k.z - k.lz, m5 = Math.hypot(mx5, mz5), c = m5 < .5 ? .62 * Math.min(1, 9 * dt / Math.max(m5, 1e-6)) / dt : 0; if (c) { k.x = k.lx; k.z = k.lz; } k.gx = mx5 * c; k.gz = mz5 * c; } k.x += k.gx * dt; k.z += k.gz * dt; k.gx *= Math.exp(-dt / .024); k.gz *= Math.exp(-dt / .024);      // lands with a little give
          const ox = k.x - wx, oz = k.z - wz, far2 = Math.hypot(ox, oz), px0 = k.ox, pz0 = k.oz;
          if (far2 <= most || (far2 < most * 1.7 && other.step < 1 && move < .5)) { k.ox = ox; k.oz = oz; k.vx = clamp((ox - px0) / dt, -3, 3); k.vz = clamp((oz - pz0) / dt, -3, 3); } else if (move < .5) { k.step = 0; k.sx = ox; k.sz = oz; k.ox = ox; k.oz = oz; k.on = false; } else { const c = most / far2; k.ox = ox * c; k.oz = oz * c; k.x = wx + k.ox; k.z = wz + k.oz; k.vx = k.vz = 0; } }
        else { k.on = false; const R = 17, e = Math.exp(-R * dt), jx = k.vx + k.ox * R, jz = k.vz + k.oz * R; k.ox = e * (k.ox + jx * dt); k.vx = e * (k.vx - jx * R * dt); k.oz = e * (k.oz + jz * dt); k.vz = e * (k.vz - jz * R * dt); }
        k.lx = wx + k.ox; k.lz = wz + k.oz; const dig = free && !(pitch > 0) ? 0 : Math.max(0, -Math.min(ball.y, heel.y)), dy = Math.min(.4, dig + lift);
        if (Math.abs(k.ox) + Math.abs(k.oz) + dy > .0015) { const to = mV[6].set(k.ox * cy - k.oz * sy, dy, k.ox * sy + k.oz * cy).applyQuaternion(hq2).divide(Bs).add(ankle), was = mQ[6].copy(qf); bendTo(l, THIGH, SHIN, hips.quaternion, joint, to, 1); l.foot.quaternion.copy(mQ[5].copy(hips.quaternion).multiply(l.top.quaternion).multiply(l.low.quaternion).conjugate().multiply(was)); }
      }
      for (const l of legs) l.knee.rotation.x = l.low.rotation.x * .5;

      /* 12. Hands go to the disc: they come up as it nears, meet it, then the arms fold it in */
      chestQ.copy(hips.quaternion).multiply(spine.quaternion); chestAt.set(0, .09, 0).applyQuaternion(hips.quaternion).add(hips.position).add(mV[2].set(0, .18, 0).applyQuaternion(chestQ)); chestQ.multiply(upper.quaternion);
      const R = p.reach, pair = R.how === 'two' ? 1 : 0, hand1 = R.how === 'left' ? left : right; if (dt) { p.rw = toward(p.rw, R.w, 6.5, 6.5); for (const a of arms) { const on = pair || a === hand1; if (on) a.both = a.rw < .01 ? pair : ease(a.both, pair, 13); a.rw = toward(a.rw, on ? R.w : 0, 6.5, 5.5); } }      // each arm on its own, so going from two hands to one lets the other hand drop away gently
      if (R.w > 0) { const x = R.x - root.position.x, z = R.z - root.position.z, k = R.on ? 1 - Math.exp(-26 * dt) : 1; R.ox += (x - R.ox) * k; R.oy += (R.y - R.oy) * k; R.oz += (z - R.oz) * k; R.on = true; } else if (p.rw < .003) R.on = false;      // a steady hand, however the guess at where to meet it changes
      if (R.w > 0) hold3.set(R.ox * cy - R.oz * sy, R.oy, R.ox * sy + R.oz * cy).sub(Bp).applyQuaternion(hq2).divide(Bs);
      const palms = S01(Math.min(left.rw, right.rw)) * Math.min(left.both, right.both);
      if (left.rw > .003 || right.rw > .003) { const ahead3 = mV[7].copy(hold3).sub(chestAt); ahead3.y *= .25; ahead3.normalize();
        for (const a of arms) { if (a.rw <= .003) continue; const sh = mV[8].set(a.side * SH, .178, -.004).applyQuaternion(chestQ).add(chestAt), qa = mQ[7].copy(chestQ).multiply(a.top.quaternion), wrist2 = mV[9].set(0, -.285, 0).applyQuaternion(qa).add(sh); wrist2.add(mV[10].set(0, -.25, 0).applyQuaternion(qa.multiply(a.low.quaternion)));
          const to = mV[10].copy(hold3).addScaledVector(mV[11].copy(hold3).sub(sh).normalize(), (R.how === 'slap' ? -.16 : -.27) * (1 - a.both)).addScaledVector(ahead3, -.1 * a.both); to.y += (a === right ? -.05 : .06) * a.both;
          const k9 = a.rw * a.rw * a.rw * (a.rw * (a.rw * 6 - 15) + 10), was9 = reachQ[0].copy(a.top.quaternion), bent9 = a.low.rotation.x; bendTo(a, .285, .25, chestQ, sh, to, -1); if (k9 < .999) { const el = a.low.rotation.x; reachQ[1].copy(a.top.quaternion); a.top.quaternion.copy(was9).slerp(reachQ[1], k9); a.low.rotation.x = bent9 + (el - bent9) * k9; } }
      }
      /* 12b. Hands that rest on a knee, on the head, or on each other. The last place is kept, so an arm eases off it when the move is over */
      if (restOn) for (const a of arms) restOn(a, a.rest); for (const a of arms) { a.rs = dt ? toward(a.rs, restOn && a.rw < .01 ? restW : 0, 7, 5) : restOn ? restW : 0; if (a.rs < .003) continue;
        const sh = mV[8].set(a.side * SH, .178, -.004).applyQuaternion(chestQ).add(chestAt), qa = mQ[7].copy(chestQ).multiply(a.top.quaternion), wrist2 = mV[9].set(0, -.285, 0).applyQuaternion(qa).add(sh); wrist2.add(mV[10].set(0, -.25, 0).applyQuaternion(qa.multiply(a.low.quaternion))); bendTo(a, .285, .25, chestQ, sh, wrist2.lerp(a.rest, S01(a.rs)), -1); }
      for (const a of arms) a.elbow.rotation.x = a.low.rotation.x * .5;

      /* 12c. Fingers: loosely closed on the run, open for a catch, round the rim of the disc, a fist when it calls for one */
      for (const a of arms) { const mine = a === right, busy = act && at < (act.dur ?? 9) - .18 ? type === 'cheer' ? (no % 2 ? 'fist' : 'open') : type === 'sprinkler' ? (mine ? 'point' : 'loose') : type === 'tell' ? (mine && Math.floor(at / 1.9) % 3 === 1 ? 'point' : 'easy') : ACTS9[type] : '';
        const to = GRASP[mine && p.hold > .4 || mine && type === 'show' ? 'grip' : a.rw > .15 || p.hail > .3 && a === arms[p.hailArm] ? 'open' : busy || (g > .5 ? 'open' : move > .35 ? 'loose' : 'easy')], k = dt ? 1 - Math.exp(-(mine && p.hold > .4 ? 24 : 13) * dt) : 1; for (let i = 0; i < 6; i++) a.f[i] += (to[i] - a.f[i]) * k;
        const [k1, k2, i1, i2, th, under] = a.f, s = -a.side; a.knuck.rotation.set(under, 0, s * k1); a.tips.rotation.z = s * k2; a.point.rotation.set(under * .4, 0, s * i1); a.tip.rotation.z = s * i2; a.thumb.rotation.set(.62 * th, 0, s * .95 * th); }

      /* 13. The wrist rolls to keep the disc level, whatever the arm is doing. For a two-handed catch the palms turn to face each other */
      if (p.hold > .02 || p.follow > .3) { gripQ.copy(Bq).multiply(chestQ).multiply(right.top.quaternion).multiply(right.low.quaternion).invert(); gripV.set(mix9(T => T === 'Y' ? -.9 : T === 'B' ? .22 : -.12), 1, 0).applyQuaternion(gripQ); const flat2 = Math.hypot(gripV.x, gripV.z), to = flat2 > .1 ? clamp(Math.atan2(gripV.x, gripV.z), -2.3, 2.3) * S01((flat2 - .12) / .3) : 0; p.grip = ease(p.grip, to, 22); } else p.grip = ease(p.grip, 0, 10);
      right.hand.rotation.y = L(p.grip, -1.35, palms); left.hand.rotation.y = -1.35 * palms;
      blob.material.opacity = .5 * (1 - Math.min(.7, Math.max(0, up - .1))); blob.position.x = hox * size * .8; blob.position.z = hoz * size * .8;
      /* 14. The face: eyes lead the head and blink, the mouth and brows show the effort, the joy or the misery */
      if (dt || !p.faced) { const E = lidSet, G = p.look3, hot = /^(dive|jump|lunge|swat|snag|spike)$/.test(type), glad = /^(flex|dance|plane|show|five|clap|fist|cheer|flip|toss|knees|pop|dust|sprinkler|wave|bow|lift)$/.test(type), sad = type === 'sulk' || type === 'ohno', open = p.calling ? .8 : glad ? .75 + .25 * Math.sin(t * 7 + no) : hot ? .55 : p.tired ? .3 + .16 * Math.sin(t * 9) : move > .8 && p.sprinting ? .16 : 0; p.faced = true;
        G.blink -= dt; if (G.blink < -.16) G.blink = 1.2 + 3.4 * Math.random(); const shut = G.blink < 0 ? Math.sin(-G.blink / .16 * Math.PI) : 0; G.gaze -= dt; if (G.gaze < 0) { G.gaze = .7 + 2 * Math.random(); G.gx = look ? 0 : (Math.random() - .5) * .42; G.gy = look ? 0 : (Math.random() - .5) * .14; }
        G.ey = ease(G.ey, clamp((ly - p.lookY) * .8 + G.gx, -.42, .42), 26); G.ex = ease(G.ex, clamp((lx - p.lookX) * .7 + G.gy, -.22, .22), 26); for (const q of face.eyes) q.rotation.set(G.ex, G.ey, 0);
        face.lid.rotation.x = shut * (E.up + E.low * .8) + (1 - shut) * (G.ex * .5 + (glad ? .1 : 0) + (sad ? .16 : 0) - (hot ? .1 : 0)); G.open = ease(G.open, open, 14); G.brow = ease(G.brow, glad ? .0062 : hot ? -.0025 : sad ? .003 : G.gy > .04 ? .002 : 0, 10); const o = G.open; face.mouth.scale.set(.66 + .34 * o, .12 + .98 * o, o < .03 ? .02 : .3 + .7 * Math.min(1, o * 1.6)); face.brow.position.y = browY + G.brow * HEAD; face.brow.rotation.x = -G.brow * 4; }
      drape(dt);
    }, drape, cloth, look3: { blink: 1 + 2 * Math.random(), gaze: 0, gx: 0, gy: 0, ex: 0, ey: 0, open: 0, brow: 0 }, faced: false };
  return p;
}

const kept = window.claude?.hot?.data?.menu ? null : window.claude?.hot?.data;                      // keeps your spot if the page updates while open
const SEEDS = [[7, 43, 14, 334, 46, 2884, 96], [104, 121, 115, 108, 127, 111, 133]];
let attackDir = kept?.attackDir === 1 ? 1 : -1;             // -1 attacks the far (coral) end, +1 the near (blue) end
const score = { home: run > 1 ? 0 : +kept?.score?.home || 0, away: run > 1 ? 0 : +kept?.score?.away || 0 };
BEACHWEAR = BEACH;
const LOOKS = match ? match.looks : [['7', '12', '3', '24', '9', '18', '31'], ['4', '21', '15', '8', '27', '11', '33']].map((side, i) => side.map((number, n) => ({ number, look: { ...kitLook(SEEDS[i][n]), ...(STREET || BEACH ? ownClothes(SEEDS[i][n], n + i * 5) : {}), ...(!i && !n ? { ...PLAIN, ...HERO, ...prefs.look, ...((STREET || BEACH) && !prefs.look?.top ? ownClothes(7, 4) : {}) } : {}) } })));      // both sides, in the order they join as teams get bigger
const pools = LOOKS.map((list, side) => list.map(({ number, look: face, who }) => {
  const look = { ...(side ? { jersey: COLORS.away, trim: STREET || BEACH ? COLORS.away : '#fbf7e6', shorts: '#f3efe0' } : { jersey: '#fbf7e6', trim: COLORS.home, sleeve: COLORS.home }), wear: match && !STREET && !BEACH ? wearOf(side ? match.foe : match.us, !!side) : null, number, look: face };
  if (who) look.name = who.trim().split(/\s+/).pop().slice(0, 12); return () => { const p = makePlayer(look); p.side = side ? 'away' : 'home'; p.who = who || ''; p.st = null; p.seen = p.pos.clone(); p.man = p.cut = p.tried = null; p.idle = p.bendPlan = 0; return p; };
}));
const team = [], foes = [], all = [], others = () => (seatSide === 'home' ? team : foes).filter(p => p !== player), dirOf = side => side === 'home' ? attackDir : -attackDir, sideOf = p => p.side === 'home' ? team : foes;
const my = (p, stat, by) => match && p.st ? 1 + by * rating(p.st[stat]) : 1, edge = (p, stat) => match && p.st && p !== team[0] ? (p.st[stat] - match.mean) / 100 : 0;      // what a career rating does: 1 at 70, and up to `by` either way. edge: how a player nobody steers compares with the other club
const lift = p => fun('jumps') ? 1.25 : match && p.st ? Math.max(-.12, .16 * rating(p.st.jumping)) + (perk(p, 'sky') ? .35 : 0) + (perk(p, 'moon') ? 1 : 0) : 0, topOf = (p, k) => k.high + (k.type === 'jump' ? lift(p) : 0);      // how much higher this player can get to
const arm = p => match && p.st ? 6 * rating(p.st.power) + (perk(p, 'cannon') ? 7 : 0) : 0, nervy = () => Math.max(score.home, score.away) === POINTS_TO_WIN - 1; let stakes = () => '';
function rate() { if (!match) return; [team, foes].forEach((list, k) => list.forEach((p, i) => { p.slotNo = i; p.st = match.squads[k][i]?.st || null; })); match.mean = match.squads[1].reduce((n, q) => n + KEYS9.reduce((m, k) => m + q.st[k], 0) / 9, 0) / match.squads[1].length; }
const credit = (p, k) => { if (match?.sheet && p?.slotNo !== undefined) match.sheet[p.side][p.slotNo][k]++; };
let seatSide = 'home'; const G9 = {}, H9 = {}, led9 = p => p === player || duo.vs && p === (seatSide === 'home' ? duo.p : H9.player), mind9 = p => p === player ? play : duo.vs && led9(p) ? seatSide === 'home' ? G9 : H9 : null;      // seatSide: whose controls are being read right now. led9: a person is steering this one. mind9: what that person is doing (69_versus.js)
let player;                                                 // the player you control; changes with possession, except in Player mode
function setTeams(n) {
  pools.forEach((pool, s) => { const list = s ? foes : team; list.length = 0; pool.forEach((p, i) => { if (i < n && typeof p === 'function') pool[i] = p(); if (typeof pool[i] !== 'function') pool[i].root.visible = i < n; if (i < n) list.push(pool[i]); }); });
  all.splice(0, all.length, ...team, ...foes); player = team[0];
}
setTeams(teamSize);
function control(p) { if (solo() && p !== team[0]) return; if (player !== p) player.cut = null; player = p; for (const q of team) q.ring.visible = q === p; }
window.claude?.hot?.snapshot?.(() => ({ x: player.pos.x, z: player.pos.z, attackDir, score, menu: !!match || !!screen.open, draft: screen.open === 'create' ? draft : null }));

