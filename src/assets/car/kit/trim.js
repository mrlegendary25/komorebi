// Jewellery: lamps, beads, mirrors, wipers, handles, number plates, marks. Everything sits on a skin or in a frame and is written into a Bag (solids.js).
import { abs, cos, hypot, max, min, PI, sin, sqrt } from './math.js';
import { Bag, bead, frame, rect, ring, TAU } from './solids.js';
import { add, cross, dot, drop, lay, mix3, plane, range, sample, sub, trace, unit } from './shape.js';

export const thin = (list, n) => list.filter((_, i) => i % n === 0);
/** Every point of a path moved by d along its normal and by s sideways (to the left of the way as seen from outside). */
export const shifted = (path, d, s = 0, closed = false) => path.map((q, i) => { const n = path.length, t = unit(sub(path[closed ? (i + 1) % n : min(n - 1, i + 1)].p, path[closed ? (i + n - 1) % n : max(0, i - 1)].p)); return { p: add(add(q.p, q.n, d), cross(q.n, t), s), n: q.n }; });
/** Bead along a closed outline (region) on the skin: window frames, seals. every: keeps one point in so many. */
export function framed(bag, mat, skin, view, outline, w = 0.012, h = 0.005, { lift = 0, every = 2, side = 0, profile = null } = {}) { const path = shifted(thin(trace(skin, view, outline.pts), every), lift, side, true); return bag.sweep(mat, path, profile || bead(w, h), { closed: true, open: !profile }); }
/** Bead along an open line of drawing points. taper: share of the length over which the ends run out. */
export function strip(bag, mat, skin, view, pts, n, w, h, { lift = 0, taper = 0, profile = null } = {}) { const path = shifted(lay(skin, view, pts, n), lift); return bag.sweep(mat, path, profile || bead(w, h), { open: !profile, scale: taper ? t => max(0.04, sqrt(min(1, min(t, 1 - t) / taper))) : null }); }

/**
 * Round lamp in a frame (origin in the middle of the glass, z out of the car). r: radius of the glass.
 * style: { ring: width of the metal ring, dome: how far the glass bulges, deep, glass: 'lens' | 'amber' | 'lightRedOff', bulb: material of the light, ringMat }
 */
export function roundLamp(bag, F, r, { ring: w = 0.010, dome = 0.016, deep = 0.055, glass = 'lens', bulb = 'lightWhite', ringMat = 'chrome', bulbR = 0.24, ribs = false, eye = false, cross: tape = false, back = 0.03 } = {}) {
  bag.lathe(ringMat, F, [[-back, r + w], [-0.004, r + w], [0.002, r + w * 0.86], [0.005, r + w * 0.5], [0.003, r + w * 0.12], [-0.002, r * 0.985]], 48);
  if (deep > 0.02) { // bowl, light and a small shield in front of it
    bag.lathe('chrome', F, [...range(0, 1, 7).map(t => [-0.004 - deep * sin(t * PI / 2) , r * 0.985 * cos(t * PI / 2 * 0.94)])], 40);
    if (eye) { bag.lathe('blackPlastic', F, [[-deep * 0.7, r * 0.62], [-0.010, r * 0.60], [-0.008, r * 0.55], [-0.012, r * 0.52]], 36); bag.lathe(bulb, F, range(0, 1, 5).map(t => [-0.012 + 0.012 * sin(t * PI / 2), r * 0.52 * cos(t * PI / 2)]), 30); }
    else { bag.lathe(bulb, F, range(0, 1, 5).map(t => [-deep * 0.62 + r * bulbR * sin(t * PI / 2), r * bulbR * cos(t * PI / 2) + 0.0004]), 24); bag.lathe('chrome', F, [[-deep * 0.8, r * bulbR * 1.5], [-deep * 0.55, r * bulbR * 1.45], [-deep * 0.52, r * bulbR * 1.05]], 28); }
  }
  const bow = q => dome * (1 - q * q), rows = range(0, 1, ribs ? 14 : 6);
  bag.lathe(glass, F, rows.map((q, i) => [bow(1 - q) + (ribs && i > 1 && i < 14 ? (i % 2 ? 0.0012 : 0) : 0), max(r * 0.985 * (1 - q), 0.0003)]), 44);
  if (tape) for (const a of [PI / 4, -PI / 4]) bag.sweep('blackPlastic', range(-1, 1, 14).map(t => { const q = abs(t) * 0.98; return { p: F.at(cos(a) * t * r * 0.98, sin(a) * t * r * 0.98, bow(q) + 0.0006), n: F.z }; }), rect(0.013, 0.0008, 0.0003, 1));
  return bag;
}
/** Rectangular lamp: a chrome funnel that narrows onto a square light. F: frame in the middle of its opening. */
export function boxLamp(bag, F, w, h, { deep = 0.036, light = 0.55, bulb = 'lightWhite', r = 0.010, mat = 'chrome' } = {}) {
  const at = (k, d, z) => rect(w * k, h * k, r * k, 3).map(([u, v]) => ({ p: F.at(u, v, d), n: F.dir(-u / w * 2, -v / h * 2, z) }));
  bag.sheet(mat, [at(1, 0, 0.3), at(light, -deep, 0.6)], { closeV: true }); bag.sheet(bulb, [at(light, -deep, 9), at(light * 0.5, -deep + 0.003, 9), at(0.02, -deep + 0.004, 9)], { closeV: true }); return bag;
}
/** Lamp behind a cover that follows the skin: nothing sticks out. region: outline in view; cut the same region out of the body, floor it with `floorMat`. */
export const seat = (skin, view, u, v, back = 0) => { const d = drop(skin, view.from(u, v), view.dir); return { p: add(d.p, d.n, -back), n: d.n }; };

/** Thin sheet that follows the skin exactly, `deep` metres below (or above, negative): lenses, covers, second colours. zones: [[material, field], ...], where a field is negative the sheet stays. */
export const patch = (name, skin, deep, box, zones, o = {}) => { const f = (x, y, z) => skin(abs(x), y, z) + (typeof deep === 'function' ? deep(abs(x), y, z) : deep); return { name, f, box, mirror: true, center: box[0] < 0, maxCell: 0.016, minCell: 0.004, tol: 2e-4, simplify: 2.6e-4, maxEdge: 0.05, zones: [...zones.map(([m, g]) => [m, (x, y, z) => g(abs(x), y, z)]), [null, null]], ...o }; };
/** Classic mirror: a flat oval shell on a thin stem. foot: { p, n } on the door or wing, o: centre of the shell. r: half width, flat: height / width, long: depth of the shell. */
export function bulletMirror(bag, foot, o, { r = 0.066, long = 0.080, mat = 'chrome', back = [-0.18, 0.05, -1], stem = 0.0055, flat = 0.68, stemMat = mat } = {}) {
  const F = frame(o, unit(back).map(v => -v)), q = t => sqrt(max(0, 1 - t ** 2.4)), at0 = F.at.bind(F); F.at = (a, b, c) => at0(a, b * flat, c); F.dir = ((d) => (a, b, c) => d(a * flat, b, c))(F.dir.bind(F));
  bag.lathe(mat, F, [[-0.004, r * 0.90], [-0.004, r * 0.985], [0.002, r], ...range(0.08, 1, 9).map(t => [t * long, max(r * q(t), 0.0004)])], 32); bag.lathe('mirrorGlass', F, [[-0.0022, r * 0.93], [-0.0022, 0.0004]].reverse().map(([a, b]) => [a, b]).reverse(), 28);
  const end = F.at(0, -r * 0.88, long * 0.32), mid = add(mix3(foot.p, end, 0.55), foot.n, 0.018), path = sample([add(foot.p, foot.n, -0.004), add(foot.p, foot.n, 0.022), mid, end], 12);
  bag.tube(stemMat, path, stem, { sides: 10, up: [0, 0, 1] }); const G = frame(foot.p, foot.n); bag.lathe(stemMat, G, [[-0.004, stem * 3.0], [0.001, stem * 3.0], [0.004, stem * 2.2], [0.010, stem * 1.1]], 20); return bag;
}
/** Modern mirror: a flattened drop on a blade. */
export function bladeMirror(bag, foot, o, { a = 0.098, h = 0.040, d = 0.085, mat = 'paint', armMat = 'blackPlastic', arm = [0.030, 0.010], inward = 0.2 } = {}) {
  const back = unit([-inward, 0.02, -1]), wide = unit(cross([0, 1, 0], back)), high = cross(back, wide), at = (x, y, k, t) => add(add(add(o, wide, x * k * a), high, y * k * h * (1 + 0.12 * x)), back, -t), N = 36, rim = i => { const w = i / N * TAU, c = cos(w), s = sin(w), e = 2 / 2.8; return [Math.sign(c) * abs(c) ** e, Math.sign(s) * abs(s) ** e]; }, inside = add(o, back, -d * 0.35);
  const shell = [[0.95, 0.004], [0.975, 0.0004], [0.995, 0.0008], [1, 0.005], ...range(0.08, 1, 9).map(q => [max(cos(q * PI / 2), 0.002) ** 0.8, 0.005 + d * sin(q * PI / 2)])];
  bag.surf(mat, (u, v) => { const i = v * (shell.length - 1), j = min(shell.length - 2, Math.floor(i)), f = i - j, [k, t] = [0, 1].map(m => shell[j][m] + (shell[j + 1][m] - shell[j][m]) * f), r = rim(u * N); return at(r[0], r[1], k, t); }, N, shell.length - 1, inside, { closeU: true, eps: 1e-4 });
  bag.sheet('mirrorGlass', [0.955, 0.5, 0.002].map(k => range(0, 1, N).map(u => { const r = rim(u * N); return { p: at(r[0], r[1], k, 0.0062), n: back }; })));
  const end = add(add(o, wide, a * 0.62), back, -d * 0.35), p0 = add(foot.p, foot.n, -0.006), path = sample([p0, add(foot.p, foot.n, 0.02), add(mix3(foot.p, end, 0.6), [0, 1, 0], 0.008), end], 12); bag.sweep(armMat, path.map(p => ({ p, n: [0, 1, 0] })), ring(1, 12), { scale: () => [arm[0] / 2, arm[1] / 2], side: () => [0, 0, 1] }); return bag;
}
/** Wiper lying on the windscreen: arm from the pivot to the middle of the blade. pts are drawing points in view. */
export function wiper(bag, skin, view, pivot, mid, a, b) {
  const on = (q, h) => { const s = seat(skin, view, ...q); return { p: add(s.p, s.n, h), n: s.n }; }, P = seat(skin, view, ...pivot); bag.lathe('blackPlastic', frame(P.p, P.n), [[-0.002, 0.011], [0.008, 0.010], [0.012, 0.007], [0.013, 0.0004]], 16);
  bag.sweep('blackPlastic', range(0, 1, 10).map(t => on([pivot[0] + (mid[0] - pivot[0]) * t, pivot[1] + (mid[1] - pivot[1]) * t], 0.011 + 0.010 * sin(t * PI))), rect(0.0075, 0.0045, 0.0015, 1), { scale: t => 1 - 0.35 * t });
  bag.sweep('blackPlastic', range(0, 1, 16).map(t => on([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0.0058)), [[-0.0045, 0.004], [-0.003, 0.0085], [0.003, 0.0085], [0.0045, 0.004], [0.001, 0.001], [0.0006, -0.0055], [-0.0006, -0.0055], [-0.001, 0.001]]); return bag;
}
/** Chrome pull handle on the door: a slim bow with a round button. */
export function pullHandle(bag, skin, u, v, w = 0.135, { mat = 'chrome', view = null, high = 0.024 } = {}) {
  const SIDE = view, at = (t, h) => { const s = seat(skin, SIDE, u + (t - 0.5) * w, v); return { p: add(s.p, s.n, h), n: s.n }; }; bag.sweep(mat, range(0, 1, 18).map(t => at(t, high * min(1, sin(t * PI) * 1.9) ** 0.7 - 0.001)), ring(1, 10), { scale: t => { const e = 1 - 0.25 * sin(t * PI); return [0.0085 * (0.8 + 0.4 * sin(t * PI)), 0.0050 * e]; } });
  for (const t of [0, 1]) { const s = at(t, 0); bag.lathe(mat, frame(s.p, s.n), [[-0.001, 0.0135], [0.0015, 0.0135], [0.004, 0.0105], [0.007, 0.0075]], 20); } return bag;
}
/** Number plate in a frame (z towards the reader, y up), with a thin black holder. */
export function numberPlate(bag, F, digits, small = '710', { w = 0.264, h = 0.132, holder = true } = {}) {
  const at = (x, y, d = 0) => ({ p: F.at(x, y, d), n: F.z }), box = (W, H, r) => rect(W, H, r, 4);
  if (holder) bag.slab('blackPlastic', box(w + 0.012, h + 0.012, 0.010), (u, v, k) => F.at(u, v, k), -0.018, -0.0012, 0.001, { back: true }); bag.slab('plate', box(w, h, 0.008), (u, v, k) => F.at(u, v, k), -0.003, 0.0008, 0.0006);
  bag.sweep('plate', range(0, 1, 44).slice(0, -1).map((t, i, all) => { const o = box(w - 0.016, h - 0.016, 0.006), k = t * o.length, j = Math.floor(k), f = k - j, a = o[j], b = o[(j + 1) % o.length]; return { p: F.at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.0008), n: F.z }; }), bead(0.0028, 0.0012, 3), { closed: true, open: true });
  bag.text('blackPlastic', digits, h * 0.413, (x, y) => at(x, y - h * 0.144, 0.0008), { track: 0.26, weight: 0.155, relief: 0.0009 }); bag.text('blackPlastic', small, h * 0.16, (x, y) => at(x, y + h * 0.28, 0.0008), { track: 0.35, weight: 0.16, relief: 0.0009 }); return bag;
}
/** Frame for a number plate that lies against the tail at height y, square to the metal behind it. */
export function plateFrame(skin, y, lift = 0.010, x = 0, h = 0.062) { const a = drop(skin, [x, y + h, -2.9], [0, 0, 1]).p, b = drop(skin, [x, y - h, -2.9], [0, 0, 1]).p, m = drop(skin, [x, y, -2.9], [0, 0, 1]).p, up = unit(sub(a, b)), out = unit([0, up[2], -up[1]]), n = out[2] > 0 ? out.map(v => -v) : out, mid = mix3(a, b, 0.5); return frame(add(mid, n, lift + max(0, dot(sub(m, mid), n))), n); }
/** The reader's view of a place on the skin, for marks and names: x to his right. up: rough direction of up. */
export function writing(skin, view, u, v, up = [0, 1, 0]) { const c = seat(skin, view, u, v), out = view.dir.map(q => -q), y = unit(add(up, out, -dot(up, out))), x = cross(y, out); return (a, b) => { const p = add(add(add(c.p, x, a), y, b), out, 0.25), d = drop(skin, p, view.dir); return d || { p: add(add(c.p, x, a), y, b), n: c.n }; }; }
/** Exhaust tip: tube along the axis of F (z backwards out of the car), rolled edge, sooty bore. squash: height / width */
export function pipe(bag, F, r, { long = 0.14, wall = 0.004, mat = 'chrome', flare = 0, squash = 1 } = {}) {
  const G = { ...F, at: (a, b, c) => F.at(a, b * squash, c), dir: (a, b, c) => F.dir(a * squash, b, c) }; bag.lathe(mat, G, [[-long, r - flare], [-0.02, r - flare * 0.3], [-0.004, r], [-0.0008, r - wall * 0.2], [0, r - wall * 0.5], [-0.0008, r - wall * 0.85], [-0.006, r - wall], [-0.028, r - wall - 0.0005]], 36); bag.lathe('gap', G, [[-0.028, r - wall - 0.0005], [-long * 0.9, r - wall - 0.001], [-long * 0.9, 0.0005]], 28); return bag;
}
/** Slats across an opening: list of lines [[x, y, z] ...] with a profile that leans by `tilt` degrees. */
export function slats(bag, mat, lines, w, t, tilt = 0, up = [0, 1, 0]) { const a = tilt * PI / 180, P = rect(w, t, t * 0.45, 1).map(([u, v]) => [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)]); for (const l of lines) bag.sweep(mat, l.map(p => ({ p, n: up })), P); return bag; }
/** Woven wire mesh in a plane, trimmed by a region: two families of thin rods. at(u, v) -> point, n: its normal. */
export function wireMesh(bag, mat, outline, at, n, { pitch = 0.014, r = 0.0011, slant = 45, sides = 4, flat = 1 } = {}) {
  const [u0, v0, u1, v1] = outline.box, c = [(u0 + u1) / 2, (v0 + v1) / 2], L = hypot(u1 - u0, v1 - v0) / 2 + pitch;
  for (const s of [1, -1]) { const a = s * slant * PI / 180, d = [cos(a), sin(a)], e = [-d[1], d[0]]; for (let k = -Math.ceil(L / pitch); k <= Math.ceil(L / pitch); k++) { let run = []; const flush = () => { if (run.length > 1) bag.sweep(mat, run, ring(r, sides), { caps: false, scale: flat === 1 ? null : () => [1, flat] }); run = []; }; const M = 40; for (let i = 0; i <= M; i++) { const t = -L + 2 * L * i / M, u = c[0] + e[0] * k * pitch + d[0] * t, v = c[1] + e[1] * k * pitch + d[1] * t; if (outline(u, v) < 0.004) run.push({ p: at(u, v, s * r * 0.8), n }); else flush(); } flush(); } } return bag;
}
export { Bag, bead, frame, lay, rect, ring };
/** Path around a corner of the car at height y(t): rays fall from a circle around the axis (x0, z0) onto the skin. Angle 0 looks forward, 90 to the side, 180 back (degrees). */
export function around(skin, z0, y, a0, a1, n, { x0 = 0, lift = 0, reach = 2.2 } = {}) { const h = typeof y === 'function' ? y : () => y; return range(0, 1, n).map(t => { const a = (a0 + (a1 - a0) * t) * PI / 180, s = sin(a), c = cos(a), d = drop(skin, [x0 + s * reach, h(t), z0 + c * reach], [-s, 0, -c]); return d && { p: add(d.p, d.n, lift), n: d.n }; }).filter(Boolean); }
/** Lines on the skin for a recess with light in it, as wide on every slope as they are drawn: distance to the closest line minus its half width there. lines: [{ path: [{ p, n }, ...], w: way 0..1 -> half width }] */
export function grooves(lines) {
  const L = lines.map(({ path, w }) => { const P = path.map(q => q.p), N = P.length - 1, lo = [0, 1, 2].map(k => min(...P.map(p => p[k])) - 0.05), hi = [0, 1, 2].map(k => max(...P.map(p => p[k])) + 0.05); return { lo, hi, S: P.slice(0, -1).flatMap((p, i) => { const d = sub(P[i + 1], p), a = w(i / N), b = w((i + 1) / N); return max(a, b) > 1.5e-3 ? [[...p, ...d, dot(d, d) || 1e-12, a, b - a]] : []; }) }; });
  return (x, y, z) => { let best = 0.05; for (const { lo, hi, S } of L) { if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1] || z < lo[2] || z > hi[2]) continue; for (const s of S) { const a = x - s[0], b = y - s[1], c = z - s[2], t = max(0, min(1, (a * s[3] + b * s[4] + c * s[5]) / s[6])), d = hypot(a - s[3] * t, b - s[4] * t, c - s[5] * t) - s[7] - s[8] * t; if (d < best) best = d; } } return best; };
}
