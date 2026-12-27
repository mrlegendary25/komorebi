// Parts that are easier to turn, sweep or cut out than to carve from a field: rings, tubes, beads, blades, plates, letters.
// A Bag collects them by material. Every triangle is wound to agree with its normals, so nobody has to think about handedness.
import * as THREE from 'three';
import { abs, cos, sin, hypot, max, min, PI, clamp } from './math.js';
import { add, cross, dot, sub, unit } from './shape.js';
import { lettering, textWidth } from '../fittings/geo.js';
import { emblem } from '../fittings/emblem.js';

const TAU = 2 * PI;
/** Frame from an origin and an axis. x and y span the plane across the axis, y leans towards up. */
export function frame(o, axis, up = [0, 1, 0]) { const z = unit(axis); let y = add(up, z, -dot(up, z)); if (hypot(...y) < 1e-3) y = add([0, 0, 1], z, -z[2]); y = unit(y); return { o, x: cross(y, z), y, z, at(a, b, c = 0) { return [0, 1, 2].map(k => o[k] + this.x[k] * a + y[k] * b + z[k] * c); }, dir(a, b, c = 0) { return unit([0, 1, 2].map(k => this.x[k] * a + y[k] * b + z[k] * c)); } }; }
/** Profile corners: [a, b] smooth, [a, b, 1] sharp. Returns points with one normal per side. The outside lies to the left of the way. */
function corners(P, closed) {
  const n = P.length, seg = i => { const p = P[i], q = P[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }, out = [];
  for (let i = 0; i < n; i++) { const before = closed || i > 0 ? seg((i + n - 1) % n) : null, after = closed || i < n - 1 ? seg(i) : null, m = before && after ? unit([before[0] + after[0], before[1] + after[1]]) : before || after; out.push({ a: P[i][0], b: P[i][1], in: P[i][2] && before ? before : m, out: P[i][2] && after ? after : m, sharp: !!P[i][2] }); }
  return out;
}
export const ring = (r, n = 10) => Array.from({ length: n }, (_, i) => [r * cos(i / n * TAU), -r * sin(i / n * TAU)]);
/** Rounded rectangle, w along a, h along b. */
export const rect = (w, h, r = min(w, h) * 0.25, n = 2) => { const out = []; for (const [sx, sy, a0] of [[1, 1, 90], [1, -1, 0], [-1, -1, -90], [-1, 1, -180]]) for (let k = 0; k <= n; k++) { const a = (a0 - 90 * k / n) * PI / 180; out.push([sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)]); } return out; };
/** Flat bead that sits on a surface: w wide, h high, open below. */
export const bead = (w, h, n = 5) => [[-w / 2, -0.0015], ...Array.from({ length: n + 1 }, (_, k) => { const a = PI - k / n * PI; return [w / 2 * Math.sign(cos(a)) * abs(cos(a)) ** 0.7, h * abs(sin(a)) ** 0.7]; }), [w / 2, -0.0015]];

export class Bag {
  constructor() { this.m = {}; }
  part(mat) { return this.m[mat] ??= { pos: [], nor: [], idx: [] }; }
  vertex(mat, p, n) { const q = this.part(mat); q.pos.push(p[0], p[1], p[2]); q.nor.push(n[0], n[1], n[2]); return q.pos.length / 3 - 1; }
  tri(mat, a, b, c) {
    const { pos: P, nor: N, idx } = this.part(mat), A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-20) return; if (x * (N[A] + N[B] + N[C]) + y * (N[A + 1] + N[B + 1] + N[C + 1]) + z * (N[A + 2] + N[B + 2] + N[C + 2]) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  }
  quad(mat, a, b, c, d) { this.tri(mat, a, b, c); this.tri(mat, a, c, d); }
  /** Grid of points with normals: rows of { p, n }. */
  sheet(mat, rows, { closeU = false, closeV = false } = {}) {
    const id = rows.map(r => r.map(q => this.vertex(mat, q.p, q.n))), R = rows.length, C = rows[0].length;
    for (let i = 0; i < (closeU ? R : R - 1); i++) for (let j = 0; j < (closeV ? C : C - 1); j++) { const a = id[i], b = id[(i + 1) % R], k = (j + 1) % C; this.quad(mat, a[j], b[j], b[k], a[k]); }
    return this;
  }
  /** Surface over fn(u, v) with derived normals that look away from `inside` (a point or a function of the point). */
  surf(mat, fn, nu, nv, inside, { closeU = false, closeV = false, eps = 1e-3 } = {}) {
    const at = (u, v) => { const c = (x, on) => (on ? x : clamp(x, 0, 1)), p = fn(u, v), n0 = (a, b) => cross(sub(fn(c(a + eps, closeU), b), fn(c(a - eps, closeU), b)), sub(fn(a, c(b + eps, closeV)), fn(a, c(b - eps, closeV)))); let n = n0(u, v); if (hypot(...n) < 1e-12) n = n0(u + (0.5 - u) * 0.02, v + (0.5 - v) * 0.02); n = unit(n); const o = typeof inside === 'function' ? inside(p) : inside; return { p, n: dot(n, sub(p, o)) < 0 ? n.map(q => -q) : n }; };
    return this.sheet(mat, Array.from({ length: closeU ? nu : nu + 1 }, (_, i) => Array.from({ length: closeV ? nv : nv + 1 }, (_, j) => at(i / nu, j / nv))), { closeU, closeV });
  }
  /** Turned part. F: frame, its z is the axis. profile: [along, radius, sharp?], outside to the left of the way (so an outer wall runs along the axis, a bore against it). wave(angle) scales the radius. */
  lathe(mat, F, profile, steps = 40, { closed = false, from = 0, to = TAU, wave = null } = {}) {
    const C = corners(profile, closed), full = abs(to - from - TAU) < 1e-6, n = full ? steps : steps + 1, col = (c, nrm) => Array.from({ length: n }, (_, k) => { const t = from + (to - from) * k / steps, r = c.b * (wave ? wave(t) : 1); return this.vertex(mat, F.at(r * cos(t), r * sin(t), c.a), F.dir(nrm[1] * cos(t), nrm[1] * sin(t), nrm[0])); });
    const m = C.length; let prev = null; const first = col(C[0], C[0].out); prev = first;
    for (let i = 1; i < (closed ? m + 1 : m); i++) { const c = C[i % m], here = i === m && !c.sharp ? first : col(c, c.in); for (let k = 0; k < steps; k++) { const l = (k + 1) % n; this.quad(mat, prev[k], here[k], here[l], prev[l]); } prev = c.sharp ? col(c, c.out) : here; }
    return this;
  }
  /** Sweeps a profile along points { p, n }: a runs sideways, b along n. profile corners like corners(). scale(t) -> k or [ka, kb]. */
  sweep(mat, path, profile, { closed = false, open = false, caps = !closed, scale = null, side = null } = {}) {
    const N = path.length, C = corners(profile, !open), rows = [];
    for (let i = 0; i < (closed ? N + 1 : N); i++) {
      const q = path[i % N], t = unit(sub(path[closed ? (i + 1) % N : min(N - 1, i + 1)].p, path[closed ? (i + N - 1) % N : max(0, i - 1)].p)), up = unit(add(q.n, t, -dot(q.n, t))), a = side ? unit(side(i / (N - 1), q)) : cross(up, t), k = scale ? scale(i / (closed ? N : N - 1)) : 1, ka = Array.isArray(k) ? k[0] : k, kb = Array.isArray(k) ? k[1] : k;
      rows.push({ t, pts: C.map(c => { const p = add(add(q.p, a, c.a * ka), up, c.b * kb), nn = m => unit(add(add([0, 0, 0], a, m[0] * kb || 1e-9), up, m[1] * ka)); return { p, i: nn(c.in), o: nn(c.out), sharp: c.sharp }; }) });
    }
    const m = C.length, ids = rows.map(r => r.pts.map(q => { const o = this.vertex(mat, q.p, q.o); return [q.sharp ? this.vertex(mat, q.p, q.i) : o, o]; }));
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (open ? m - 1 : m); j++) { const k = (j + 1) % m; this.quad(mat, ids[i][j][1], ids[i + 1][j][1], ids[i + 1][k][0], ids[i][k][0]); }
    if (caps && !closed && !open) for (const [r, s] of [[rows[0], -1], [rows[rows.length - 1], 1]]) { const c = r.pts.reduce((a, q) => add(a, q.p, 1 / m), [0, 0, 0]), n = r.t.map(v => v * s), o = this.vertex(mat, c, n), e = r.pts.map(q => this.vertex(mat, q.p, n)); for (let j = 0; j < m; j++) this.tri(mat, o, e[j], e[(j + 1) % m]); }
    return this;
  }
  tube(mat, pts, r, { sides = 8, closed = false, up = [0, 1, 0], ...o } = {}) { return this.sweep(mat, pts.map(p => ({ p, n: up })), ring(typeof r === 'function' ? 1 : r, sides), { closed, scale: typeof r === 'function' ? r : null, ...o }); }
  /** Plate cut out of a drawing: outline (region or points), place(u, v, h) -> point. From h0 (below) to h1 (top) with a small bevel. holes: more outlines. */
  slab(mat, outline, place, h0, h1, bevel = 0.0006, { back = false, sideMat = mat } = {}) {
    const P = (outline.pts || outline).map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(P)) P.reverse(); const n = P.length, T = THREE.ShapeUtils.triangulateShape(P, []);
    const nor = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], x = b.x - a.x, y = b.y - a.y, l = hypot(x, y) || 1; return [y / l, -x / l]; }), at = (i, inset, h) => place(P[i].x - nor[i][0] * inset, P[i].y - nor[i][1] * inset, h);
    const up = i => unit(sub(place(P[i].x, P[i].y, h1), place(P[i].x, P[i].y, h1 - 1e-3))), top = P.map((_, i) => this.vertex(mat, at(i, bevel, h1), up(i))); for (const t of T) this.tri(mat, top[t[0]], top[t[1]], top[t[2]]);
    if (back) { const low = P.map((_, i) => this.vertex(mat, at(i, 0, h0), up(i).map(v => -v))); for (const t of T) this.tri(mat, low[t[0]], low[t[1]], low[t[2]]); }
    const out = i => unit(sub(place(P[i].x + nor[i][0] * 1e-3, P[i].y + nor[i][1] * 1e-3, h1), place(P[i].x, P[i].y, h1))), e = P.map((_, i) => { const o = out(i), m = unit(add(o, up(i))); return [this.vertex(sideMat, at(i, bevel, h1), m), this.vertex(sideMat, at(i, 0, h1 - bevel), unit(add(o, up(i), 0.4))), this.vertex(sideMat, at(i, 0, h0), o)]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(sideMat, e[i][0], e[j][0], e[j][1], e[i][1]); this.quad(sideMat, e[i][1], e[j][1], e[j][2], e[i][2]); }
    return this;
  }
  /** A mesh of the older toolkit ({ p, n, i }). */
  take(mat, m) { const q = this.part(mat), o = q.pos.length / 3; for (const v of m.p) q.pos.push(v); for (const v of m.n) q.nor.push(v); for (let k = 0; k < m.i.length; k += 3) this.tri(mat, m.i[k] + o, m.i[k + 1] + o, m.i[k + 2] + o); return this; }
  /** Raised letters. at(x, y) -> { p, n }, x to the right for the reader, centred. */
  text(mat, str, h, at, { track = 0.34, weight = 0.17, slant = 0, relief = 0.0014, split = 0.3 } = {}) { const w = textWidth(str, track) * h; return this.take(mat, lettering(str, (u, v, k) => { const f = at(u * h - w / 2, (v - 0.5) * h); return add(f.p, f.n, k * relief - (1 - k) * 0.0008); }, { track, weight, slant, split })); }
  /** The leaf mark, size = radius. */
  mark(mat, size, at, relief = 0.0025) { return this.take(mat, emblem((u, v, k) => { const f = at(u * size, v * size); return add(f.p, f.n, k * relief - (1 - k) * 0.001); })); }
  done() { return Object.fromEntries(Object.entries(this.m).map(([k, q]) => [k, { pos: Float64Array.from(q.pos), nor: Float64Array.from(q.nor), idx: Uint32Array.from(q.idx) }])); }
}
export { TAU };
