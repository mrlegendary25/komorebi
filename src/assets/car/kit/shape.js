// Drawing on implicit bodies: outlines in a view, the views themselves, and curves dropped from a view onto a skin.
// A skin is a field f(x, y, z), negative inside, x = distance from the centre plane, z forward, y up, metres.
import { abs, clamp, hypot, max, min, sqrt, PI } from './math.js';
import { gradient } from './mesher.js';

export const unit = v => { const l = hypot(...v) || 1; return v.map(c => c / l); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---------- curves through points ----------
/** Natural (or closed) cubic spline through points of any dimension, by chord length. -> t 0..1 to point */
export function through(pts, closed = false) {
  const P = closed ? [...pts, pts[0]] : pts, n = P.length, D = P[0].length, T = [0];
  for (let i = 1; i < n; i++) T.push(T[i - 1] + max(1e-9, hypot(...P[i].map((v, k) => v - P[i - 1][k]))));
  const M = Array.from({ length: D }, (_, k) => second(T, P.map(p => p[k]), closed)), L = T[n - 1];
  const f = t => {
    let s = t * L; if (closed) s = ((s % L) + L) % L; let i = 0, j = n - 2; while (i < j) { const m = (i + j + 1) >> 1; if (s >= T[m]) i = m; else j = m - 1; }
    const h = T[i + 1] - T[i], a = (T[i + 1] - s) / h, b = 1 - a;
    return Array.from({ length: D }, (_, k) => a * P[i][k] + b * P[i + 1][k] + ((a * a * a - a) * M[k][i] + (b * b * b - b) * M[k][i + 1]) * h * h / 6);
  };
  f.length3 = L; return f;
}
function second(x, y, closed) { // second derivatives of the spline
  const n = x.length, m = new Float64Array(n); if (n < 3) return m;
  if (!closed) { const c = new Float64Array(n), d = new Float64Array(n); for (let i = 1; i < n - 1; i++) { const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], w = 2 * (h0 + h1) - h0 * c[i - 1]; c[i] = h1 / w; d[i] = (6 * ((y[i + 1] - y[i]) / h1 - (y[i] - y[i - 1]) / h0) - h0 * d[i - 1]) / w; } for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1]; return m; }
  const N = n - 1, r = new Float64Array(N), h = i => x[i + 1] - x[i], s = i => (y[i + 1] - y[i]) / h(i); // closed: a few rounds of relaxation are exact enough for the handful of points we draw
  for (let k = 0; k < 400; k++) for (let i = 0; i < N; i++) { const p = (i + N - 1) % N, q = (i + 1) % N, h0 = h(p), h1 = h(i); r[i] = (6 * (s(i) - s(p)) - h0 * r[p] - h1 * r[q]) / (2 * (h0 + h1)); }
  for (let i = 0; i < N; i++) m[i] = r[i]; m[N] = m[0]; return m;
}
export const sample = (pts, n, closed = false) => { const f = through(pts, closed); return Array.from({ length: closed ? n : n + 1 }, (_, i) => f(i / n)); };

// ---------- outlines ----------
/** Closed outline from edges. Every edge is a list of points (two = straight, more = a smooth curve) and starts where the last one ended. radii[i] rounds the corner at the END of edge i. */
export function edges(list, radii = [], step = 0.008) {
  const E = list.map((pts, i) => { const next = list[(i + 1) % list.length][0], last = pts[pts.length - 1], full = hypot(last[0] - next[0], last[1] - next[1]) > 1e-6 ? [...pts, next] : pts, f = through(full), n = max(1, Math.ceil(f.length3 / step)); return full.length === 2 ? range(0, 1, n).map(t => f(t)) : range(0, 1, n).map(t => f(t)); });
  const len = P => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return s; };
  const at = (P, s, q) => { let i = 1; while (i < P.length - 1 && s[i] < q) i++; const t = clamp((q - s[i - 1]) / (s[i] - s[i - 1] || 1), 0, 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const S = E.map(len), out = [], cut = i => { const r = radii[i] || 0, a = S[i][S[i].length - 1], b = S[(i + 1) % E.length].at(-1); return min(r, a * 0.49, b * 0.49); };
  E.forEach((P, i) => {
    const s = S[i], L = s[s.length - 1], c0 = cut((i + E.length - 1) % E.length), c1 = cut(i); if (c0 > 0) out.push(at(P, s, c0));
    P.forEach((p, k) => { if (s[k] > c0 + 1e-6 && s[k] < L - c1 - 1e-6 || (k === 0 && !c0)) out.push(p); });
    if (c1 > 0) { const a = at(P, s, L - c1), q = P[P.length - 1], n = E[(i + 1) % E.length], b = at(n, S[(i + 1) % E.length], c1), N = 8; for (let k = 0; k < N; k++) { const t = k / N, u = 1 - t; /* a cubic whose handles reach 0.55 of the way is close to an arc */ const h = 0.56, A = [a[0] + (q[0] - a[0]) * h, a[1] + (q[1] - a[1]) * h], B = [b[0] + (q[0] - b[0]) * h, b[1] + (q[1] - b[1]) * h]; out.push([0, 1].map(d => u * u * u * a[d] + 3 * u * u * t * A[d] + 3 * u * t * t * B[d] + t * t * t * b[d])); } }
  });
  return region(out);
}
/** Closed smooth outline through points. */
export const loop = (pts, n = 120) => region(sample(pts, n, true));
/** Polygon with rounded corners: [[u, v, radius], ...] */
export const poly = (pts, step = 0.02) => edges(pts.map(p => [[p[0], p[1]]]), pts.map((_, i) => pts[(i + 1) % pts.length][2] || 0), step);
/** Stroke of a brush: a line of points with a width that depends on the way 0..1. */
export function brush(pts, w, n = 40) { const f = through(pts), P = range(0, 1, n).map(t => { const a = f(max(0, t - 1e-3)), b = f(min(1, t + 1e-3)), l = hypot(b[0] - a[0], b[1] - a[1]), h = max(w(t), 2e-4) / 2, p = f(t); return [p, [-(b[1] - a[1]) / l * h, (b[0] - a[0]) / l * h]]; }); return region([...P.map(([p, q]) => [p[0] + q[0], p[1] + q[1]]), ...P.reverse().map(([p, q]) => [p[0] - q[0], p[1] - q[1]])]); }
export const circle = (cu, cv, r, n = 64) => region(Array.from({ length: n }, (_, i) => [cu + r * Math.cos(i / n * 2 * PI), cv + r * Math.sin(i / n * 2 * PI)]));

/** Signed distance to a closed polyline, negative inside. A coarse grid remembers which pieces can be the closest, so a query looks at a handful of them. */
export function region(P) {
  const n = P.length; let area = 0, u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9; P.forEach((p, i) => { const q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; u0 = min(u0, p[0]); u1 = max(u1, p[0]); v0 = min(v0, p[1]); v1 = max(v1, p[1]); });
  const S = P.map((p, i) => { const q = P[(i + 1) % n], a = q[0] - p[0], b = q[1] - p[1], l = hypot(a, b) || 1e-9, s = area > 0 ? 1 : -1; return [p[0], p[1], a, b, l * l, b / l * s, -a / l * s]; }), corner = S.map((s, i) => { const r = S[(i + n - 1) % n], a = s[5] + r[5], b = s[6] + r[6], l = hypot(a, b) || 1; return [a / l, b / l]; }); // outward normals
  const M = 0.09, G = 40, w = (u1 - u0 + 2 * M) / G, h = (v1 - v0 + 2 * M) / G, cells = new Array(G * G), near = (s, u, v) => { const t = clamp(((u - s[0]) * s[2] + (v - s[1]) * s[3]) / s[4], 0, 1); return hypot(u - s[0] - s[2] * t, v - s[1] - s[3] * t); }, diag = hypot(w, h);
  const cell = (i, j) => { const k = j * G + i; if (cells[k]) return cells[k]; const u = u0 - M + (i + 0.5) * w, v = v0 - M + (j + 0.5) * h, d = S.map(s => near(s, u, v)), best = min(...d) + diag; return cells[k] = d.flatMap((x, q) => (x <= best ? [q] : [])); };
  const g = (u, v) => {
    const du = max(u0 - u, u - u1, 0), dv = max(v0 - v, v - v1, 0); if (du > M * 0.98 || dv > M * 0.98) return hypot(du, dv);
    let best = 1e9, sign = 1; for (const q of cell(min(G - 1, ((u - u0 + M) / w) | 0), min(G - 1, ((v - v0 + M) / h) | 0))) {
      const s = S[q], a = u - s[0], b = v - s[1], t = (a * s[2] + b * s[3]) / s[4], c = t < 0 ? 0 : t > 1 ? 1 : t, x = a - s[2] * c, y = b - s[3] * c, d = x * x + y * y;
      if (d < best) { best = d; const m = t <= 0 ? corner[q] : t >= 1 ? corner[(q + 1) % n] : [s[5], s[6]]; sign = x * m[0] + y * m[1] < 0 ? -1 : 1; }
    }
    return sign * sqrt(best);
  };
  return Object.assign(g, { pts: P, box: [u0, v0, u1, v1], centre: [(u0 + u1) / 2, (v0 + v1) / 2] });
}

// ---------- views ----------
// to: space to drawing, from: a point outside the car above a place in the drawing, dir: the way the pencil falls.
export const SIDE = { to: (x, y, z) => [z, y], from: (u, v) => [1.35, v, u], dir: [-1, 0, 0] };
export const TOP = { to: (x, y, z) => [x, z], from: (u, v) => [u, 1.75, v], dir: [0, -1, 0] };
export const FRONT = { to: (x, y, z) => [x, y], from: (u, v) => [u, v, 2.75], dir: [0, 0, -1] };
export const REAR = { to: (x, y, z) => [x, y], from: (u, v) => [u, v, -2.75], dir: [0, 0, 1] };
/** Looking square onto a sloping pane: angle in degrees from the horizontal, 90 = upright. front: windscreen, else rear window. v runs up the slope from the point y0, z0. */
export function slope(angle, y0, z0, front = true) {
  const a = angle * PI / 180, s = Math.sin(a), c = Math.cos(a), f = front ? 1 : -1, up = [0, s, -c * f], out = [0, c, s * f];
  return { to: (x, y, z) => [x, (y - y0) * up[1] + (z - z0) * up[2]], from: (u, v) => [u, y0 + up[1] * v + out[1] * 0.9, z0 + up[2] * v + out[2] * 0.9], dir: out.map(q => -q), up, out };
}
/** Any plane: o = origin, out = towards the eye, up = v axis. */
export function plane(o, out, up) { out = unit(out); up = unit(add(up, out, -dot(up, out))); const right = cross(up, out); return { to: (x, y, z) => { const d = [x - o[0], y - o[1], z - o[2]]; return [dot(d, right), dot(d, up)]; }, from: (u, v) => add(add(add(o, right, u), up, v), out, 0.6), dir: out.map(q => -q), up, out, right, o }; }

/** Falls from p along dir onto the skin. -> { p, n } or null. Works on both sides of the car. */
export function drop(skin, p, dir, reach = 3.2) {
  const f = t => skin(abs(p[0] + dir[0] * t), p[1] + dir[1] * t, p[2] + dir[2] * t); let t = 0, v = f(0), last = 0; if (v < 0) return null;
  while (t < reach) { last = t; t += max(0.002, min(0.03, v * 0.6)); v = f(t); if (v < 0) break; } if (v >= 0) return null;
  let a = last, b = t; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
  const q = [0, 1, 2].map(k => p[k] + dir[k] * b); return { p: q, n: normalAt(skin, q) };
}
export const normalAt = (skin, q) => unit(gradient((x, y, z) => skin(abs(x), y, z), ...q, 1e-4));
/** The points of an outline on the skin. */
export const trace = (skin, view, pts) => pts.map(([u, v]) => drop(skin, view.from(u, v), view.dir)).filter(Boolean);
/** Line from an open or closed list of drawing points, evenly spaced on the skin. */
export function lay(skin, view, pts, n, closed = false) {
  const raw = trace(skin, view, sample(pts, n * 2, closed)); if (closed) raw.push(raw[0]); const s = [0]; for (let i = 1; i < raw.length; i++) s.push(s[i - 1] + hypot(...sub(raw[i].p, raw[i - 1].p)));
  const L = s[s.length - 1], out = []; let k = 1; for (let i = 0; i <= n; i++) { const q = L * i / n; while (k < raw.length - 1 && s[k] < q) k++; const t = clamp((q - s[k - 1]) / (s[k] - s[k - 1] || 1), 0, 1), p = mix3(raw[k - 1].p, raw[k].p, t); out.push({ p, n: unit(mix3(raw[k - 1].n, raw[k].n, t)) }); } if (closed) out.pop(); return out;
}

// ---------- building blocks for bodies ----------
/** Raised lip around a wheel opening: height h, width w, r = distance from the axle, R = radius of the opening. */
export const lip = (r, R, w = 0.034, off = 0.012) => { const t = (r - R - off) / w; return Math.exp(-t * t); };
/** Superellipse section: 0 on the surface, about a distance close to it. */
export const oval = (x, y, a, b, n = 2) => { const p = abs(x / a), q = abs(y / b), k = (p ** n + q ** n) ** (1 / n); return (k - 1) * min(a, b); };
/** Distance to an axis-aligned box with rounded edges. */
export const box3 = (x, y, z, a, b, c, r) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; };
/** Row of slats: distance to the middle of the closest one, spaced d apart. */
export const every = (v, d) => abs(v - Math.round(v / d) * d);
