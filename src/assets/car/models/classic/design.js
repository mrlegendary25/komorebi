// Cabin of the old cars: painted dashboard with round instruments, wooden wheel, low pleated seats, chrome where a hand reaches. In the driver's space of fittings/, so every car can scale it to its size.
import { abs, cos, curve, exp, hypot, max, min, mix, PI, sin, smax, smaxE, smin, step5 } from '../../kit/math.js';
import { add, dot, poly, range, sample, sub, unit } from '../../kit/shape.js';
import { Bag, bead, frame, rect, ring, TAU } from '../../kit/solids.js';
import { DIALS } from './dials.js';

const DX = 0.37, FLOOR = 0.155, up = [0, 1, 0], FAR = 1;
// ---------- seats: one shell of leather, the middle sewn into pipes ----------
const TOP = 0.800, backZ = curve([[0.15, -0.520], [0.34, -0.553], [0.50, -0.578], [0.66, -0.612], [0.80, -0.648], [0.92, -0.680]], 0.03), backW = curve([[0.15, 0.205], [0.34, 0.226], [0.50, 0.238], [0.66, 0.236], [0.80, 0.222]], 0.03), cushY = curve([[-0.62, 0.238], [-0.50, 0.232], [-0.36, 0.241], [-0.20, 0.262], [-0.08, 0.272], [0, 0.262]], 0.02);
const PIPE = 0.0385, pipes = x => 0.0062 * (abs(sin(PI * x / PIPE)) ** 0.62 - 0.5), panel = poly([[-0.1540, 0.335, 0.03], [0.1540, 0.335, 0.03], [0.1540, 0.715, 0.055], [-0.1540, 0.715, 0.055]], 0.012), cushion = poly([[-0.1540, -0.480, 0.03], [0.1540, -0.480, 0.03], [0.1540, -0.085, 0.05], [-0.1540, -0.085, 0.05]], 0.012);
const backFront = (x, y, sewn = 1) => backZ(y) + 0.044 * step5(0.115, 0.215, abs(x)) + (sewn && abs(x) < 0.16 && y > 0.32 && y < 0.73 ? pipes(x) * step5(0.002, -0.010, panel(x, y)) : 0), cushTop = (x, z, sewn = 1) => cushY(z) + 0.030 * step5(0.115, 0.215, abs(x)) * step5(0.0, -0.12, z) + (sewn && abs(x) < 0.16 && z > -0.5 && z < -0.07 ? pipes(x) * step5(0.002, -0.010, cushion(x, z)) : 0);
const seat = (xx, y, z) => {
  const x = abs(xx - DX); let f = 1;
  if (z < -0.40) { const s = (z - backFront(x, y)) * 0.96, t = mix(0.105, 0.062, step5(0.35, 0.80, y)); f = smaxE(smax(smax(x - backW(y), y - TOP, 0.17), 0.175 - y, 0.03), max(s, -s - t), 0.042); }
  if (y < 0.42) { const s = y - cushTop(x, z); f = smin(f, smaxE(smax(x - 0.232, abs(z + 0.300) - 0.272, 0.10), max(s, -s - 0.075), 0.040), 0.018); }
  return f;
};
function piping() { // a fine cord around the sewn panels and along the edge of the backrest
  const b = new Bag(), cord = (pts, n) => b.sweep('thread', pts.map((p, i) => ({ p, n: n(i) })), ring(0.0030, 7), { closed: true });
  cord(panel.pts.filter((_, i) => i % 2 === 0).map(([x, y]) => [DX + x, y, backFront(x, y, 0) + 0.0015]), () => [0, 0.2, 1]); cord(cushion.pts.filter((_, i) => i % 2 === 0).map(([x, z]) => [DX + x, cushTop(x, z, 0) + 0.0015, z]), () => up);
  for (const s of [-1, 1]) { b.lathe('chrome', frame([DX + s * 0.238, 0.262, -0.545], [s, 0, 0]), [[-0.02, 0.030], [0.004, 0.030], [0.009, 0.026], [0.011, 0.012], [0.0112, 0.0004]], 26); b.sweep('steel', [[DX + s * 0.17, FLOOR + 0.016, -0.52], [DX + s * 0.17, FLOOR + 0.016, -0.08]].map(p => ({ p, n: up })), rect(0.034, 0.032, 0.004, 1)); }
  return b.done();
}

// ---------- dashboard: a painted beam that swells over the two large dials ----------
const topY = (x, z) => 0.748 + 0.022 * exp(-(((x - DX) / 0.185) ** 4)) - 0.10 * max(0, z - 0.30) * 0.3, faceZ = (x, y) => 0.236 + 0.45 * max(0, 0.665 - y) ** 1.3 - 0.045 * step5(0.47, 0.70, abs(x)) + 0.03 * (0.74 - y);
const dash = (x, y, z) => smax(smaxE(smaxE(y - topY(x, z), (faceZ(x, y) - z) * 0.97, 0.030), 0.585 + 0.06 * step5(0.26, 0.60, z) - y, 0.030), max(z - 0.56, abs(x) - 0.715 + 0.42 * max(z - 0.28, 0)), 0.004);
const glove = poly([[-0.600, 0.618, 0.016], [-0.215, 0.618, 0.016], [-0.215, 0.712, 0.016], [-0.600, 0.712, 0.016]], 0.02);
const face = (x, y, lift = 0) => { const e = 1e-3, z = faceZ(x, y), n = unit([(faceZ(x + e, y) - faceZ(x - e, y)) / (2 * e), (faceZ(x, y + e) - faceZ(x, y - e)) / (2 * e), -1]); return { p: add([x, y, z], n, lift), n }; };
/** Round instrument: chrome bezel, black face, cream marks. labels run clockwise from -135 to +135 degrees or as told. */
function dial(b, D, r, { labels = [], ticks = 0, sub: small = 4, name = '', from = -2.25, to = 2.25, size = 0.0085, red = 0 } = {}) {
  const F = frame(D.o, D.axis), at = (a, q, h) => F.at(sin(a) * q, cos(a) * q, h); b.lathe('chrome', F, [[-0.030, r + 0.0060], [0.006, r + 0.0060], [0.0095, r + 0.0040], [0.0095, r + 0.0015], [0.004, r - 0.0010], [-0.002, r - 0.0012]], 48); b.lathe('dark', F, [[-0.0030, r + 0.0005], [-0.0028, 0.0004]], 40);
  const line = (a, q0, q1, w, mat = 'emblem') => b.sweep(mat, [at(a, q0, -0.0022), at(a, q1, -0.0022)].map(p => ({ p, n: F.z })), rect(w, 0.0008, 0.0002, 1)), N = labels.length - 1; for (let k = 0; k <= N * small && ticks; k++) { const a = mix(from, to, k / (N * small)), big = k % small === 0; line(a, r * (big ? 0.80 : 0.87), r * 0.95, big ? 0.0013 : 0.0007, red && k / (N * small) > red ? 'lightRedOff' : 'emblem'); }
  labels.forEach((t, k) => { if (!t) return; const a = mix(from, to, k / N); b.text('emblem', t, size, (x, y) => ({ p: F.at(sin(a) * r * 0.61 + x, cos(a) * r * 0.61 + y, -0.0026), n: F.z }), { weight: 0.15, track: 0.22, relief: 0.0006 }); }); if (name) b.text('emblem', name, size * 0.62, (x, y) => ({ p: F.at(x, y - r * 0.40, -0.0026), n: F.z }), { weight: 0.16, track: 0.3, relief: 0.0005 });
  b.lathe('blackPlastic', F, [[-0.003, 0.0052], [0.0028, 0.0048], [0.0036, 0.0030], [0.0038, 0.0004]], 18); return F;
}
/** Needle standing straight up from its pivot; the game turns it (see dials.js). */
const needle = (D, r) => () => { const b = new Bag(), F = frame(D.o, D.axis); b.sweep('amber', [[-0.20, 1], [0, 1], [0.86, 0.35]].map(([t]) => ({ p: F.at(0, t * r, 0.0008), n: F.z })), rect(0.0026, 0.0009, 0.0003, 1), { scale: t => [1 - 0.6 * t, 1] }); return b.done(); };
function instruments() {
  const b = new Bag(); dial(b, DIALS[0], 0.0530, { labels: ['0', '40', '80', '120', '160', '200', '240', '280'], ticks: 1, name: 'KM/H' }); dial(b, DIALS[1], 0.0530, { labels: '0123456789'.split(''), ticks: 1, small: 2, name: 'X1000', size: 0.0098, red: 0.80 });
  [0.196, 0.118, 0.040].forEach((x, k) => { const f = face(x, 0.690, 0.003), D = { o: f.p, axis: f.n }, F = dial(b, D, 0.0265, { labels: [['C', '', 'H'], ['0', '', '8'], ['E', '', 'F']][k], ticks: 1, small: 4, from: -1.1, to: 1.1, size: 0.0065 }), a = [-0.1, 0.25, 0.7][k]; b.sweep('amber', [0, 0.018].map(q => ({ p: F.at(sin(a) * q, cos(a) * q, 0), n: F.z })), rect(0.0016, 0.0007, 0.0002, 1)); });
  for (const x of [0.200, 0.158, 0.116, 0.074, 0.032]) { const f = face(x, 0.634), F = frame(f.p, f.n); b.lathe('chrome', F, [[-0.004, 0.0088], [0.002, 0.0088], [0.0035, 0.0060], [0.004, 0.0040], [0.013, 0.0036], [0.015, 0.0078], [0.021, 0.0080], [0.0235, 0.0060], [0.0238, 0.0004]], 22); }
  const lock = face(-0.232, 0.665), L = frame(lock.p, lock.n); b.lathe('chrome', L, [[-0.004, 0.0105], [0.004, 0.0105], [0.007, 0.0085], [0.0072, 0.0004]], 22); // glove box
  b.text('chrome', 'KOMOREBI', 0.0145, (x, y) => face(-0.408 - x, 0.668 + y), { track: 0.62, weight: 0.12, slant: 0.24, relief: 0.0026 });
  const crest = range(-0.690, 0.690, 70).map(x => { const y = topY(x, 0.26), z = faceZ(x, y - 0.012); return { p: [x, y - 0.0040, z + 0.0125], n: unit([0, 1, -0.75]) }; }); b.sweep('leatherBlack', crest, [[-0.021, -0.006], [-0.017, 0.006], [-0.006, 0.0125], [0.006, 0.0125], [0.017, 0.006], [0.021, -0.006]]); // padded brow
  const strip = range(-0.690, 0.690, 60).map(x => face(x, 0.602, 0.0005)); b.sweep('chrome', strip, bead(0.0060, 0.0036), { open: true }); return b.done();
}

// ---------- tub: a closed box of carpet and leather ----------
const doorX = (y, z = 0) => 0.655 + 0.030 * step5(0.1, 0.75, y) - 0.30 * max(z - 0.30, 0);
function doors() {
  const b = new Bag(), out = p => [2, p[1], p[2]]; b.surf('alcantara', (u, v) => { const z = mix(-0.775, 0.70, u); return [doorX(mix(FLOOR - 0.01, 0.40, v), z) + 0.004, mix(FLOOR - 0.01, 0.40, v), z]; }, 12, 6, out);
  const Z0 = -0.700, Z1 = 0.300, card = (u, v) => { const z = mix(Z0, Z1, u), y = mix(0.335, 0.765, v), e = max(abs(2 * u - 1) ** 1, abs(2 * v - 1)); return [doorX(y) - 0.012 * (1 - e ** 12) + 0.004, y, z]; }; b.surf('leatherRed', card, 40, 20, out); b.surf('alcantara', (u, v) => { const z = mix(-0.775, 0.66, u); return [doorX(mix(0.33, 0.775, v), z) + 0.003, mix(0.33, 0.775, v), z]; }, 12, 6, out);
  b.sweep('leatherRed', range(-0.765, 0.30, 24).map(z => ({ p: [doorX(0.765) + 0.004, 0.765, z], n: up })), ring(0.0165, 14)); const on = (z, y, h) => ({ p: [doorX(y) - 0.008 - h, y, z], n: [-1, 0, 0] });
  b.sweep('chrome', range(-0.690, 0.290, 40).map(z => on(z, 0.655, 0)), bead(0.0065, 0.0040), { open: true }); b.sweep('chrome', range(-0.690, 0.290, 40).map(z => on(z, 0.395, 0)), bead(0.0045, 0.0030), { open: true });
  b.surf('leatherRed', (u, v) => { const z = mix(-0.20, 0.25, u), y = mix(0.400, 0.545 + 0.012 * cos(PI * (2 * u - 1)), v), s = sin(PI * u) ** 0.5; return [doorX(y) - 0.010 - 0.030 * s * sin(PI * 0.5 * min(1, v * 1.4)) ** 0.7, y, z]; }, 26, 10, out); b.sweep('thread', range(0, 1, 26).map(u => { const y = 0.545 + 0.012 * cos(PI * (2 * u - 1)); return { p: [doorX(y) - 0.0095 - 0.030 * sin(PI * u) ** 0.5, y, mix(-0.20, 0.25, u)], n: up }; }), ring(0.0030, 7)); // map pocket
  const crank = (z, y, a, L, knob) => { const c = on(z, y, 0).p, d = [0, sin(a), cos(a)]; b.lathe('chrome', frame(c, [-1, 0, 0]), [[-0.002, 0.019], [0.003, 0.018], [0.010, 0.0105], [0.018, 0.009], [0.021, 0.0004]], 26); b.sweep('chrome', range(0, 1, 6).map(t => ({ p: add([c[0] - 0.017 - 0.006 * t, c[1], c[2]], d, L * t), n: [-1, 0, 0] })), rect(0.012, 0.006, 0.002, 2), { scale: t => 1 - 0.3 * t }); if (knob) b.lathe('blackPlastic', frame(add([c[0] - 0.024, c[1], c[2]], d, L), [-1, 0, 0]), [[0, 0.0085], [0.016, 0.0095], [0.021, 0.0060], [0.0215, 0.0004]], 18); };
  crank(-0.02, 0.600, 2.5, 0.085, 1); crank(0.13, 0.710, 0.05, -0.095, 0); return b.done();
}
function tub() {
  const b = new Bag(), quad = (m, a, c, d, e, away, n = 1) => b.surf(m, (u, v) => { const p = a.map((q, k) => q + (c[k] - q) * u), r = e.map((q, k) => q + (d[k] - q) * u); return p.map((q, k) => q + (r[k] - q) * v); }, n, n, away), X = 0.70;
  quad('alcantara', [-X, FLOOR, -0.775], [X, FLOOR, -0.775], [0.60, FLOOR, 0.74], [-0.60, FLOOR, 0.74], [0, -1, 0]); quad('alcantara', [-0.62, FLOOR, 0.58], [0.62, FLOOR, 0.58], [0.60, 0.42, 0.735], [-0.60, 0.42, 0.735], [0, 0, 1.5]); quad('dark', [-0.60, FLOOR, 0.733], [0.60, FLOOR, 0.733], [0.60, 0.70, 0.733], [-0.60, 0.70, 0.733], [0, 0.4, 2]);
  quad('alcantara', [-X, FLOOR, -0.70], [X, FLOOR, -0.70], [X, 0.755, -0.775], [-X, 0.755, -0.775], [0, 0.4, -3]); b.sweep('leatherRed', range(-0.70, 0.70, 30).map(x => ({ p: [x, 0.752, -0.762], n: up })), ring(0.024, 16));
  // Tunnel, gear lever with its leather boot, handbrake.
  const H = curve([[-0.78, 0.375], [-0.4, 0.350], [0, 0.365], [0.2, 0.430], [0.45, 0.560]], 0.06), W = curve([[-0.78, 0.085], [0, 0.092], [0.45, 0.150]], 0.06); b.surf('alcantara', (u, v) => { const z = mix(-0.77, 0.50, v), a = PI * u, c = cos(a), s = sin(a); return [-Math.sign(c) * abs(c) ** 0.5 * W(z), FLOOR - 0.005 + abs(s) ** 0.45 * (H(z) - FLOOR), z]; }, 26, 24, p => [0, 0.2, p[2]]);
  const g = [0, H(0.02) - 0.004, 0.02]; b.lathe('leatherBlack', frame(g, up), [[-0.004, 0.056], [0.006, 0.055], [0.018, 0.040], [0.026, 0.043], [0.036, 0.029], [0.043, 0.031], [0.054, 0.017], [0.066, 0.009]], 28); b.lathe('chrome', frame(g, up), [[0, 0.062], [0.005, 0.061], [0.006, 0.056]], 32); const L = sample([add(g, up, 0.05), add(g, [0, 1, -0.10], 0.11), [0, g[1] + 0.185, -0.045]], 12); b.tube('chrome', L, 0.0058, { sides: 10, up: [0, 0, 1] });
  b.lathe('wood', frame(add(L.at(-1), [0, 1, -0.3], 0.012), unit([0, 1, -0.3])), range(0, 1, 14).map(t => [-0.0225 * cos(t * PI), max(0.0225 * sin(t * PI), 0.0004)]), 26); b.lathe('emblem', frame(add(L.at(-1), unit([0, 1, -0.3]), 0.0345), unit([0, 1, -0.3])), [[-0.002, 0.0090], [0.0004, 0.0088], [0.0006, 0.0004]], 20);
  b.tube('chrome', sample([[0.035, 0.335, -0.42], [0.036, 0.385, -0.33], [0.036, 0.440, -0.20]], 12), 0.0085, { sides: 12, up: [1, 0, 0] }); b.tube('blackPlastic', [[0.036, 0.415, -0.262], [0.036, 0.452, -0.172]], 0.0125, { sides: 14, up: [1, 0, 0] });
  for (const [x, y] of [[0.262, 0.292], [0.365, 0.300], [0.480, 0.262]]) { const P = frame([x, y, 0.548], unit([0, 0.42, -1])); b.lathe('steel', P, [[-0.006, 0.027], [0.002, 0.027], [0.003, 0.0245]], 26); b.lathe('rubber', P, [[0.002, 0.0250], [0.006, 0.0235], [0.0068, 0.0004]], 26); b.tube('steel', [[x, y, 0.552], [x, y + 0.05, 0.62], [x, y + 0.11, 0.73]], 0.0060, { sides: 8, up: [1, 0, 0] }); }
  for (const s of [-1, 1]) b.slab('rubber', poly([[s * DX - 0.17, 0.10, 0.03], [s * DX + 0.17, 0.10, 0.03], [s * DX + 0.17, 0.50, 0.03], [s * DX - 0.17, 0.50, 0.03]]), (u, v, h) => [u, FLOOR + h, v], 0, 0.006, 0.002);
  return b.done();
}

// ---------- wooden wheel ----------
const AX = [0, sin(0.40), -cos(0.40)], W = frame([0, 0, 0], AX), RIM = 0.176, local = (x, y, z) => [dot([x, y, z], W.x), dot([x, y, z], W.y), dot([x, y, z], W.z)];
const spokes = (x, y, z) => {
  const [a, b, c] = local(x, y, z), r = hypot(a, b), side = abs(a), arm = (l, w) => { let d = smax(abs(w) - 0.0165 + 0.004 * step5(0.03, 0.15, l), max(0.012 - l, l - 0.170), 0.006); [[0.062, 0.0095], [0.094, 0.0080], [0.122, 0.0066]].forEach(([q, k]) => { d = smax(d, k - hypot(l - q, w), 0.002); }); return d; };
  const plan = smin(smin(arm(side, b), arm(-b, a), 0.018), r - 0.034, 0.012); return smax(plan, abs(c + 0.026 * (1 - step5(0.03, 0.155, r))) - 0.0019, 0.0016);
};
function wheel() {
  const b = new Bag(); b.lathe('wood', W, ring(1, 18).map(([a, q]) => [a * 0.0138, RIM + q * 0.0128]), 72, { closed: true }); b.lathe('steel', W, ring(1, 12).map(([a, q]) => [a * 0.0021, RIM + q * 0.0134]), 72, { closed: true });
  for (let k = 0; k < 24; k++) { const t = (k + 0.5) / 24 * TAU; b.lathe('chrome', frame(W.at(cos(t) * RIM, sin(t) * RIM, 0.0128), W.z), [[-0.002, 0.0036], [0.0012, 0.0032], [0.0020, 0.0004]], 10); }
  const H = frame(W.at(0, 0, -0.026), AX); b.lathe('chrome', H, [[-0.012, 0.030], [0.006, 0.0300], [0.013, 0.0275], [0.014, 0.0245], [0.0125, 0.0240]], 36); b.lathe('enamel', H, [[0.0125, 0.0243], [0.0155, 0.014], [0.0165, 0.0004]], 32); b.mark('emblem', 0.0165, (u, v) => ({ p: H.at(u, v, 0.0160), n: H.z }), 0.0014);
  for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6 * TAU; b.lathe('steel', frame(H.at(cos(t) * 0.0385, sin(t) * 0.0385, 0.0015), H.z), [[-0.002, 0.0030], [0.002, 0.0028], [0.0022, 0.0004]], 8); }
  b.lathe('blackPlastic', H, [[-0.30, 0.0235], [-0.05, 0.0235], [-0.03, 0.0285], [-0.010, 0.0300]], 28); for (const s of [-1, 1]) { b.tube('chrome', [H.at(s * 0.02, 0, -0.045), H.at(s * 0.085, 0.004, -0.032), H.at(s * 0.128, 0.006, -0.020)], 0.0030, { sides: 8, up: AX }); b.lathe('blackPlastic', frame(H.at(s * 0.126, 0.006, -0.0205), W.dir(s, 0.03, 0.2)), [[-0.004, 0.0040], [0.004, 0.0062], [0.012, 0.0058], [0.015, 0.0004]], 14); }
  return b.done();
}

export const PARTS = [
  { name: 'seat', f: seat, box: [0.08, 0.13, -0.80, 0.66, 0.84, 0.02], mirror: true, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 5e-4, maxEdge: 0.06, zones: [['leatherRed', null]] }, { name: 'piping', mesh: piping, mirror: true },
  { name: 'dash', f: dash, box: [-0.75, 0.54, 0.14, 0.75, 0.80, 0.68], maxCell: 0.032, minCell: 0.004, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, lines: [{ kind: 'gap', width: 0.9, g: (x, y, z) => (x < -0.1 && z < 0.34 && y < 0.735 ? glove(x, y) : FAR) }], zones: [['paint', null]] },
  { name: 'instruments', mesh: instruments }, { name: 'needle1', mesh: needle(DIALS[0], 0.0530) }, { name: 'needle2', mesh: needle(DIALS[1], 0.0530) }, { name: 'doors', mesh: doors, mirror: true }, { name: 'tub', mesh: tub },
  { name: 'spokes', group: 'steer', f: spokes, box: [-0.19, -0.19, -0.10, 0.19, 0.19, 0.12], maxCell: 0.008, minCell: 0.001, tol: 1.5e-4, simplify: 2.5e-4, maxEdge: 0.05, zones: [['steel', null]] }, { name: 'wheel', group: 'steer', mesh: wheel },
];
