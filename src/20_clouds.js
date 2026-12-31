/* ---------- The shapes of the clouds: heaps of soft balls melted together, worked out once and kept ---------- */
const cloudShapes = [];
function cloudShape(k) {
  if (cloudShapes[k]) return cloudShapes[k];
  let sd = 7919 * (k + 3); const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, balls = [], n = [6, 5, 7, 4][k], wide = [1.05, .8, 1.3, .55][k], high = [.5, .56, .42, .5][k];
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, dome = Math.sqrt(1 - .72 * u * u), r = high * (.5 + .38 * dome * (.7 + .6 * rnd())); balls.push([u * wide + (rnd() - .5) * .1, r * .5 + dome * high * .34 * rnd(), (rnd() - .5) * .34 * dome, r]); }
  for (let i = 0; i < 2; i++) { const u = (rnd() - .5) * .9; balls.push([u * wide, high * (.78 + .3 * rnd()), (rnd() - .5) * .16, high * (.44 + .16 * rnd())]); }      // the tall middle
  for (const [x, y, z, r] of balls.slice()) for (let j = 0; j < 9; j++) { const h = 1 - 1.25 * (j + .5) / 9, a = j * 2.39996 + rnd() * 1.2, q = Math.sqrt(Math.max(0, 1 - h * h)), s = r * (.3 + .24 * rnd()), d = r * .84; balls.push([x + Math.cos(a) * q * d, y + h * d, z + Math.sin(a) * q * d, s]); }
  const K = .055, far = (x, y, z) => { let d = 9; for (const b of balls) { const X = x - b[0], Y = y - b[1], Z = z - b[2], e = Math.sqrt(X * X + Y * Y + Z * Z) - b[3], h = Math.max(0, K - Math.abs(d - e)) / K; d = Math.min(d, e) - h * h * K * .25; } const f = -.02 - y + .03 * Math.sin(x * 7 + k), h = Math.max(0, .16 - Math.abs(d - f)) / .16; return Math.max(d, f) + h * h * .04; };      // melted together, and cut off soft and flat underneath
  const U = 76, V = 38, P = [], N = [], A = [], I = [], reach = wide + .75; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const t = j / V * Math.PI, a = i / U * Math.PI * 2, dx = Math.sin(t) * Math.cos(a), dy = Math.cos(t), dz = Math.sin(t) * Math.sin(a), cx = dx * wide * .8, cy = .16, L = Math.hypot(dx * (reach - wide * .8), dy, dz) || 1; let x = dx * reach, y = cy + dy, z = dz; const vx = (cx - x) / L, vy = (cy - y) / L, vz = -z / L;
    for (let s = 0, run = 0; s < 20 && run < L * .98; s++) { const d = far(x, y, z); if (d < .004) break; const g = Math.min(d * .9, L * .98 - run); x += vx * g; y += vy * g; z += vz * g; run += g; }
    const e = .012, a1 = far(x + e, y - e, z - e), a2 = far(x - e, y - e, z + e), a3 = far(x - e, y + e, z - e), a4 = far(x + e, y + e, z + e); let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    P.push(x, y, z); N.push(nx, ny, nz); A.push(Math.min(1, Math.max(0, far(x + nx * .13, y + ny * .13, z + nz * .13) / .13)));
    if (i < U && j < V) { const o = j * (U + 1) + i; I.push(o, o + U + 1, o + 1, o + 1, o + U + 1, o + U + 2); } }
  return cloudShapes[k] = { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), I: new Uint16Array(I) };
}
/* The crowns of the trees: the same melted balls, with a coat of leaves that breaks up the outline. Three shapes, kept once made */
const crownShapes = [];
function crownShape(k) {
  if (crownShapes[k]) return crownShapes[k];
  let sd = 5381 * (k + 2); const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, balls = [[0, 0, 0, .66]], tall = [.86, 1.12, .72][k], n = [13, 15, 14][k];
  for (let i = 0; i < n; i++) { const h = 1 - 1.72 * (i + .5) / n, a = i * 2.39996 + rnd() * .5, q = Math.sqrt(Math.max(0, 1 - h * h)) * (h < 0 ? .98 : 1), d = .6 + .08 * rnd(); balls.push([Math.cos(a) * q * d, h * d * tall, Math.sin(a) * q * d, .32 + .13 * rnd()]); }
  for (const [x, y, z, r] of balls.slice(1)) for (let j = 0; j < 3; j++) { const a = rnd() * 6.3, h = rnd() * 1.3 - .3, q = Math.sqrt(Math.max(0, 1 - h * h)), l = Math.hypot(x, y, z); balls.push([x + (Math.cos(a) * q * .6 + x / l * .5) * r, y + (h * .6 + y / l * .5) * r, z + (Math.sin(a) * q * .6 + z / l * .5) * r, r * (.42 + .2 * rnd())]); }
  const K = .05, far = (x, y, z) => { let d = 9; for (const b of balls) { const X = x - b[0], Y = y - b[1], Z = z - b[2], e = Math.sqrt(X * X + Y * Y + Z * Z) - b[3], h = Math.max(0, K - Math.abs(d - e)) / K; d = Math.min(d, e) - h * h * K * .25; } return d; };
  const seat = (dx, dy, dz) => { let t = 1.7; for (let s = 0; s < 16 && t > .1; s++) { const d = far(dx * t, dy * t, dz * t); if (d < .004) break; t -= d * .92; } const x = dx * t, y = dy * t, z = dz * t, e = .015, a1 = far(x + e, y - e, z - e), a2 = far(x - e, y - e, z + e), a3 = far(x - e, y + e, z - e), a4 = far(x + e, y + e, z + e), nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4, l = Math.hypot(nx, ny, nz) || 1; return [x, y, z, nx / l, ny / l, nz / l, Math.min(1, Math.max(0, far(x + nx / l * .14, y + ny / l * .14, z + nz / l * .14) / .14))]; };
  const toneAt = (y, o) => (.66 + .4 * (y / tall * .5 + .5)) * (.6 + .42 * o), U = 44, V = 26, P = [], N = [], C = [], I = [], add = (p, q, l) => { P.push(...p); N.push(...q); C.push(l * .96, l, l * .86); };
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const t = j / V * Math.PI, a = i / U * Math.PI * 2, s = seat(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)); add(s.slice(0, 3), s.slice(3, 6), toneAt(s[1], s[6])); if (i < U && j < V) { const o = j * (U + 1) + i; I.push(o, o + 1, o + U + 1, o + 1, o + U + 2, o + U + 1); } }
  for (let i = 0; i < 560; i++) {      // leaves: little diamonds that lie half flat on the crown and point outward and down
    const h = 1 - 1.86 * (i + .5) / 560, a0 = i * 2.39996, q = Math.sqrt(1 - h * h), [x, y, z, nx, ny, nz, o] = seat(Math.cos(a0) * q, h, Math.sin(a0) * q), a = rnd() * 6.3; let tx = Math.cos(a), ty = Math.sin(a) * .8 - .45, tz = Math.sin(a + 1.9); const k2 = tx * nx + ty * ny + tz * nz; tx -= nx * k2; ty -= ny * k2; tz -= nz * k2; const l = Math.hypot(tx, ty, tz) || 1, up = .34 + .5 * rnd(), L = .115 + .085 * rnd(), W = L * .3; tx = tx / l + nx * up; ty = ty / l + ny * up; tz = tz / l + nz * up;
    const sx = ty * nz - tz * ny, sy = tz * nx - tx * nz, sz = tx * ny - ty * nx, g = Math.hypot(sx, sy, sz) || 1, at = P.length / 3, c = toneAt(y, .45 + .55 * o) * (.9 + .3 * rnd()), nn = [nx, ny, nz], p = (f, w) => [x - nx * .02 + tx * L * f + sx / g * w, y - ny * .02 + ty * L * f + sy / g * w, z - nz * .02 + tz * L * f + sz / g * w];
    add(p(0, 0), nn, c * .9); add(p(.42, W), nn, c); add(p(.42, -W), nn, c); add(p(1, 0), nn, c * 1.12); I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2); }
  return crownShapes[k] = { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), I: new Uint16Array(I) };
}
