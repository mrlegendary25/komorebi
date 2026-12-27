// Compact storage of baked cars. Triangles are walked in order: a corner is either new or one of the last ones, and a new corner is stored as its difference to the
// known corners of its triangle. All numbers are small then, and deflate (tools/bake-cars.mjs) squeezes them to about a fifth of plain arrays.
const STEP = 1 / 13000, FINE = 8191; // metres per unit, steps of a normal component

const oct = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / s, b = y / s; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; return [Math.round(a * FINE), Math.round(b * FINE)]; };

/** meshes: [{ name, material, mirror, wedge, group, pos, nor, idx }]. mirror: only the left half is stored. wedge: only half a spoke of so many is stored (axle along x). */
export function encode(meshes) {
  const head = [], streams = [];
  for (const m of meshes) {
    const n = m.pos.length / 3, seen = new Int32Array(n).fill(-1), I = [], P = [], N = [], plain = (s, z) => { while (z > 127) { s.push(z & 127 | 128); z = Math.floor(z / 128); } s.push(z); }, put = (s, d) => plain(s, d < 0 ? -d * 2 - 1 : d * 2);
    const Q = i => [0, 1, 2].map(k => Math.round(m.pos[i * 3 + k] / STEP)), O = i => oct(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]), got = [], gotN = []; let next = 0, last = [0, 0, 0], lastN = [0, 0];
    for (let t = 0; t < m.idx.length; t += 3) {
      const K = []; for (let e = 0; e < 3; e++) if (seen[m.idx[t + e]] >= 0) K.push(seen[m.idx[t + e]]);
      for (let e = 0; e < 3; e++) {
        const i = m.idx[t + e]; if (seen[i] >= 0) { plain(I, next - seen[i]); continue; } plain(I, 0); // 0: a new corner, else how many corners ago it was new
        const mean = (A, d, none) => (K.length ? Array.from({ length: d }, (_, k) => Math.round(K.reduce((s, j) => s + A[j][k], 0) / K.length)) : none), a = mean(got, 3, last), b = mean(gotN, 2, lastN), q = Q(i), o = O(i);
        for (let k = 0; k < 3; k++) put(P, q[k] - a[k]); for (let k = 0; k < 2; k++) put(N, o[k] - b[k]); got.push(q); gotN.push(o); last = q; lastN = o; seen[i] = next++; K.push(next - 1);
      }
    }
    head.push({ name: m.name, material: m.material, mirror: m.mirror ? 1 : 0, wedge: m.wedge, group: m.group, n: next, t: m.idx.length, b: [I.length, P.length, N.length] }); streams.push(I, P, N);
  }
  const h = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + h.length + streams.reduce((s, a) => s + a.length, 0)); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); let o = 4 + h.length; for (const s of streams) { out.set(s, o); o += s.length; } return out;
}
/** Half a spoke, mirrored and turned around the axle. */
function around(w, P, N, I) {
  const n = P.length / 3, t = I.length, position = new Float32Array(P.length * 2 * w), normal = new Float32Array(P.length * 2 * w), index = new Uint32Array(t * 2 * w);
  for (let k = 0; k < 2 * w; k++) {
    const a = (k >> 1) * 2 * Math.PI / w, c = Math.cos(a), s = Math.sin(a), m = k & 1 ? -1 : 1, o = n * k; for (let i = 0; i < n; i++) for (const [A, B] of [[P, position], [N, normal]]) { const y = A[i * 3 + 1], z = A[i * 3 + 2] * m, q = (o + i) * 3; B[q] = A[i * 3]; B[q + 1] = y * c - z * s; B[q + 2] = y * s + z * c; }
    for (let i = 0; i < t; i += 3) { const q = t * k + i; index[q] = I[i] + o; index[q + 1] = I[i + (m > 0 ? 1 : 2)] + o; index[q + 2] = I[i + (m > 0 ? 2 : 1)] + o; }
  }
  return { position, normal, index };
}
/** -> [{ name, material, group, position, normal, index }], right-hand sides and whole wheels already made. */
export function decode(bin) {
  const len = new DataView(bin.buffer, bin.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bin.subarray(4, 4 + len))); let at = 4 + len;
  return head.map(({ name, material, mirror, wedge, group, n, t, b }) => {
    let i = at, p = i + b[0], q = p + b[1]; at = q + b[2]; const G = new Int32Array(n * 3), H = new Int32Array(n * 2), k = mirror ? 2 : 1, position = new Float32Array(n * 3 * k), normal = new Float32Array(n * 3 * k), index = new Uint32Array(t * k), K = [0, 0, 0]; let next = 0, z = 0, s = 0, c = 0;
    const plain = w => { z = 0; s = 1; do { c = bin[w++]; z += (c & 127) * s; s *= 128; } while (c > 127); return w; }, half = v => (v & 1 ? -(v + 1) / 2 : v / 2);
    for (let f = 0; f < t; f += 3) {
      let m = 0; const e = [0, 0, 0]; for (let j = 0; j < 3; j++) { i = plain(i); e[j] = z; if (z) K[m++] = -1; } m = 0; const base = next; for (let j = 0; j < 3; j++) if (e[j]) { /* distances count from the corner that was new last at this place of the walk */ let news = 0; for (let l = 0; l < j; l++) if (!e[l]) news++; K[m++] = base + news - e[j]; }
      for (let j = 0; j < 3; j++) {
        if (e[j]) { let news = 0; for (let l = 0; l < j; l++) if (!e[l]) news++; index[f + j] = base + news - e[j]; continue; }
        const g = next * 3, h = next * 2; for (let a = 0; a < 3; a++) { let r = 0; if (m) { for (let l = 0; l < m; l++) r += G[K[l] * 3 + a]; r = Math.round(r / m); } else if (next) r = G[g - 3 + a]; p = plain(p); G[g + a] = r + half(z); }
        for (let a = 0; a < 2; a++) { let r = 0; if (m) { for (let l = 0; l < m; l++) r += H[K[l] * 2 + a]; r = Math.round(r / m); } else if (next) r = H[h - 2 + a]; q = plain(q); H[h + a] = r + half(z); }
        index[f + j] = next; K[m++] = next++;
      }
    }
    for (let v = 0; v < n; v++) {
      const a = v * 3; position[a] = G[a] * STEP; position[a + 1] = G[a + 1] * STEP; position[a + 2] = G[a + 2] * STEP;
      let x = H[v * 2] / FINE, y = H[v * 2 + 1] / FINE; const w = 1 - Math.abs(x) - Math.abs(y); if (w < 0) { const u = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(u)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, w); normal[a] = x / l; normal[a + 1] = y / l; normal[a + 2] = w / l;
      if (mirror) { const d = a + n * 3; position[d] = -position[a]; position[d + 1] = position[a + 1]; position[d + 2] = position[a + 2]; normal[d] = -normal[a]; normal[d + 1] = normal[a + 1]; normal[d + 2] = normal[a + 2]; }
    }
    if (mirror) for (let f = 0; f < t; f += 3) { index[t + f] = index[f] + n; index[t + f + 1] = index[f + 2] + n; index[t + f + 2] = index[f + 1] + n; }
    return { name, material, group, ...(wedge ? around(wedge, position, normal, index) : { position, normal, index }) };
  });
}
