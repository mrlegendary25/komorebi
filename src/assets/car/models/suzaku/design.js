// Suzaku: vermilion over black, old gold where a bird has bones, and light in every cut.
import { abs, cos, curve, cut, hypot, max, min, mix, PI, sin, sqrt, step5 } from '../../kit/math.js';
import { add, brush, cross, dot, drop as fall, FRONT, lay, normalAt, poly, range, REAR, sample, SIDE, sub, TOP, unit } from '../../kit/shape.js';
import { Bag, bead, frame, framed, grooves, patch, pipe, rect, ring, writing } from '../../kit/trim.js';
import { featherWheel } from '../../kit/wheels.js';
import { archF, archR, BLADES, drop, end, FEATHERS, HUB, quills, RAYS, roof, shoulders, skin, stern, thick, top, under, whole, wing } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), den = (a, x0, x, y, z, s) => max(a(y, z), x0 - x, s + 0.024 - 0.3 * step5(0.88, 0.97, x)), up = [0, 1, 0];
const root = (f, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((f(m) > 0) === (f(a) > 0)) a = m; else b = m; } return (a + b) / 2; }, mirrored = list => list.map(({ p, n }) => ({ p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }));
// ---------- strokes of light ----------
const taper = (w, k = 0.8) => t => max(0.0030, w * max(0, sin(PI * t ** k)) ** 0.8);
const LASHES = [[[[0.300, 0.500], [0.500, 0.528], [0.700, 0.518], [0.860, 0.472], [0.960, 0.415]], 0.0125], [[[0.455, 0.572], [0.620, 0.592], [0.780, 0.580], [0.905, 0.540]], 0.0098], [[[0.565, 0.640], [0.690, 0.655], [0.805, 0.645], [0.895, 0.612]], 0.0076]].map(([pts, w]) => ({ path: lay(wing, FRONT, pts, 60), w: taper(w) }));
const polar = (a, r) => [Math.sin(a) * r, HUB - Math.cos(a) * r], FAN = RAYS.slice(1).map((a, k) => ({ path: lay(wing, TOP, [polar(a, k ? 1.50 : 1.62), polar(a, 2.135)], 50), w: t => mix(0.0030, 0.0090, step5(0, 0.9, t)) }));
/** A line of light along the edge of every feather. The middle one is shared by both sides. */
const EDGE = FEATHERS.slice(0, -1).map((a0, k) => ({ path: range(k ? -0.76 : 0, 0.90, 36).map(s => { const a = mix(a0, FEATHERS[k + 1], (s + 1) / 2), r = root(r => { const [x, z] = polar(a, r); return end(x, z); }, 1.9, 2.6), [x, z] = polar(a, r), d = fall(whole, [x, 1.5, z], [0, -1, 0]); return { p: add(d.p, d.n, -thick(z) / 2), n: normalAt((x, y, z) => end(x, z), [x, 0, z]) }; }), w: t => 0.0070 * sqrt(max(0.05, 1 - (k ? 2 * t - 1 : t) ** 6)) }));
const lashes = grooves(LASHES), fan = grooves([...FAN, ...EDGE]);
// ---------- glass: the teardrop, and a window over the engine ----------
const RIDE = 0.030, glass = (x, y, z) => (y > 0.68 && z < 0.8 && z > -2.75 ? RIDE - shoulders(x, y, z) : 1), window = brush([[0, 2.000], [0, 1.350], [0, 0.735]], t => 0.350 * max(0, sin(PI * t ** 0.92)) ** 0.72, 80);
/** Where the glass meets the metal: from the foot of the windscreen along one side to the tail. */
const rideOn = (x, z) => root(y => drop(x, y, z), 0.7, 1.3), Z0 = root(z => shoulders(0, roof(z), z) - RIDE, -0.2, 0.75), Z1 = root(z => shoulders(0, roof(z), z) - RIDE, -2.0, -2.9);
const seam = (d = 0, n = 110) => range(0, 1, n).map(t => { const z = mix(Z0, Z1, t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), g = x => { const y = rideOn(x, z); return shoulders(x, y, z) - RIDE - d; }; let hi = 0.02; while (hi < 0.72 && g(hi) > 0) hi += 0.01; const x = g(0) <= 0 ? 0 : root(g, max(0, hi - 0.01), hi), p = [x, rideOn(x, z), z]; return { p, n: normalAt(drop, p) }; });
/** Eye in the black tail, the pipes look out of it. */
const eye = brush([[-0.352, 0.462], [-0.18, 0.474], [0, 0.478], [0.18, 0.474], [0.352, 0.462]], t => 0.168 * max(0, sin(PI * t)) ** 0.62, 90);
// ---------- the body ----------
const body = (x, y, z) => {
  const s = skin(x, y, z), d = drop(x, y, z); let f = s;
  if (z < 0.9) { if (z > -2.0) f = cut(f, max(d + 0.030, 0.125 - y, z - 0.55, -1.45 - z), 0.005); f = cut(f, max(glass(x, y, z), -d - (z < -1.95 ? min(0.1, thick(z) - 0.014) : 0.1), d - 0.05), 0.003); } // under the last glass a floor remains
  if (z > 0.7 && x < 0.25 && y > 0.4) f = cut(f, max(window(x, z), -whole(x, y, z) - 0.150), 0.003);
  if (z < -2.3 && y < 0.6) f = cut(f, max(eye(x, y), z + 2.350), 0.003);
  return cut(f, min(den(archF, 0.640, x, y, z, s), den(archR, 0.620, x, y, z, s)), 0.008);
};
const edge = (y, z) => (z < 0.97 && z > -0.80 ? step5(0.006, 0.002, abs(quills(y, z))) * step5(0.97, 0.88, z) * step5(-0.80, -0.74, z) : 0); // the blades on the flank are red on every side
const near = (x, y, z) => -skin(x, y, z) - 0.0115, red = (x, y, z) => max(near(x, y, z), abs(whole(x, y, z)) - 0.0045 - 0.050 * edge(y, z), wing(x, y, z) - 0.003);

// ---------- light ----------
const white = half((x, y, z) => (z > 1.7 ? lashes(x, y, z) : 1)), ember = half((x, y, z) => (z < -1.9 ? fan(x, y, z) : 1)), lines = [{ kind: 'recess', depth: 0.0090, floor: 'lightWhite', cover: { material: 'lens', depth: 0.0016 }, g: white }, { kind: 'recess', depth: 0.0070, floor: 'lightRed', g: ember }], light = (x, y, z) => min(white(x, y, z), ember(x, y, z));
function embers() { // a thread of light under every blade, deep in the opening
  const b = new Bag(); BLADES.forEach((pts, k) => { const w = [0.031, 0.027, 0.037][k], line = lay(wing, SIDE, pts.map(([z, y], i) => [z - 0.10 + 0.03 * i / pts.length, y - w * (1 - (i / (pts.length - 1)) ** 2.2) - 0.016]), 60).filter(q => q.p[0] < 0.86); b.sweep('glow', line, bead(0.0070, 0.0032), { open: true, scale: t => [max(0.1, sin(PI * t) ** 0.5), 1] }); }); return b.done();
}
// ---------- gold ----------
function spine() { // over the glass, from the windscreen to the last feather
  const b = new Bag(), path = range(Z0 + 0.050, -2.790, 90).map(z => ({ p: [0, max(roof(z), top(z)) - 0.004, z], n: up })); b.sweep('caliper', path, [[-0.0085, -0.006], [-0.0060, 0.0050], [-0.0016, 0.0125], [0.0016, 0.0125], [0.0060, 0.0050], [0.0085, -0.006]], { scale: t => [mix(1.0, 0.75, t), 0.65 + 1.1 * step5(0.30, 0.78, t) * step5(1.0, 0.88, t)] });
  const line = [...seam(-0.006), ...mirrored(seam(-0.006).slice(1, -1).reverse())]; b.sweep('caliper', line.map(q => ({ p: add(q.p, q.n, -0.001), n: q.n })), bead(0.0070, 0.0034), { open: true, closed: true }); framed(b, 'caliper', whole, TOP, window, 0.0075, 0.0034, { every: 1 });
  const rim = seam(); for (let i = 0; i < 9; i++) { const z = -1.200 - 0.155 * i, w = rim.find(q => q.p[2] < z - 0.18).p[0] - 0.030; for (const s of [-1, 1]) b.sweep('caliper', lay(drop, TOP, [[0.004, z], [w * 0.55, z - 0.065], [w, z - 0.180]], 22).map(q => ({ p: add([s * q.p[0], q.p[1], q.p[2]], [s * q.n[0], q.n[1], q.n[2]], -0.020), n: [s * q.n[0], q.n[1], q.n[2]] })), ring(0.0042, 6), { scale: t => 1 - 0.65 * t }); } // ribs below the glass
  return b.done();
}
function engine() { // sixteen trumpets, eight on every side of the crank
  const b = new Bag(); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const z = 1.752 - i * 0.1225, F = frame([s * 0.0700, top(z) - 0.030, z], unit([s * 0.20, 1, 0.09])); b.lathe('caliper', F, [[-0.105, 0.0190], [-0.055, 0.0205], [-0.024, 0.0255], [-0.008, 0.0325], [-0.0015, 0.0365], [0.0010, 0.0372], [0.0016, 0.0358], [-0.004, 0.0320], [-0.018, 0.0250], [-0.045, 0.0190], [-0.090, 0.0175]], 28); b.lathe('dark', F, [[-0.088, 0.0180], [-0.088, 0.0004]], 16);
  }
  const rod = range(1.880, 0.800, 24).map(z => ({ p: [0, top(z) - 0.070, z], n: up })); b.sweep('chrome', rod, ring(0.0155, 14)); for (const s of [-1, 1]) b.sweep('glow', range(1.840, 0.830, 40).map(z => ({ p: [s * (min(0.150, abs(root(x => window(x, z), 0, 0.25))) - 0.018), top(z) - 0.120, z], n: up })), ring(0.0035, 6)); return b.done();
}
// ---------- below ----------
const blade = [[-0.5, 0.05], [-0.45, 0.42], [-0.2, 0.55], [0.2, 0.40], [0.5, 0.04], [0.5, 0], [0.2, -0.20], [-0.2, -0.28], [-0.45, -0.15]];
/** Path of a blade: its chord lies along `chord`, square to the way. */
const bladed = (pts, chord) => pts.map((p, i) => { const t = unit(sub(pts[min(pts.length - 1, i + 1)], pts[max(0, i - 1)])), a = unit(add(chord, t, -dot(chord, t))), n = cross(a, t); return { p, a, n: n[1] < 0 ? n.map(v => -v) : n }; });
function front() { // the lower beak: a slim wing that hangs from the tips of the upper one, and dark slats in the mouth
  const b = new Bag(), path = bladed(range(-1, 1, 80).map(t => [0.925 * t, 0.116 + 0.226 * abs(t) ** 3, 2.350 - 0.315 * abs(t) ** 1.8]), [0, 0, -1]), chord = t => 0.180 * (1 - 0.66 * abs(2 * t - 1) ** 2.4); b.sweep('carbon', path, blade, { side: (t, q) => q.a, scale: t => [chord(t), 0.020] }); b.sweep('caliper', path.map((q, i) => ({ p: add(q.p, q.a, -chord(i / 80) / 2), n: q.n })), ring(0.0030, 6));
  for (const s of [-1, 1]) { b.sweep('carbon', range(0, 1, 12).map(t => ({ p: [s * (0.330 + 0.03 * t), mix(0.122, 0.450, t), 2.262 - 0.10 * t - 0.03 * sin(PI * t)], n: [s, 0, 0] })), rect(0.105, 0.0060, 0.0028, 2), { side: () => [0, 0, 1] }); for (const [y, r] of [[0.200, 0.47], [0.262, 0.50], [0.324, 0.52]]) b.sweep('rimDark', range(0.03, r, 14).map(x => ({ p: [s * x, y + 0.10 * x * x, 1.935 - 0.10 * x * x], n: up })), rect(0.050, 0.0060, 0.0026, 1), { side: () => [0, 0, -1] }); } return b.done();
}
const PIPES = [[0.077, 0.0500], [0.219, 0.0400]];
function rear() { // golden pipes in the eye, a wing with keels below it
  const b = new Bag(); framed(b, 'caliper', under, REAR, eye, 0.0095, 0.0045, { every: 1 });
  for (const s of [-1, 1]) for (const [x, r] of PIPES) { const y = 0.476 - 0.05 * x * x * 4, F = frame([s * x, y, stern(y) - 0.012], unit([0, 0.10, -1])); pipe(b, F, r, { long: 0.13, wall: 0.0045, mat: 'caliper' }); b.lathe('glow', F, [[-0.085, r * 0.80], [-0.0835, r * 0.77], [-0.085, r * 0.74]], 32); }
  b.text('glow', 'SUZAKU', 0.0210, writing(under, REAR, 0, 0.364), { track: 1.30, weight: 0.13, relief: 0.0014 });
  const plate = (u, v) => { const x = mix(-1, 1, u) * mix(0.500, 0.800, step5(0.18, 0.55, v)); return [x, 0.150 + 0.070 * v ** 2.2, mix(-1.780, -2.500 + 0.12 * (2 * u - 1) ** 2, v)]; }; for (const s of [1, -1]) b.surf('rimDark', (u, v) => { const p = plate(u, v); return [p[0], p[1] + s * 0.005 * (1 - (2 * v - 1) ** 8), p[2]]; }, 40, 12, p => [p[0], p[1] - s, p[2]]); b.sweep('caliper', range(0, 1, 40).map(u => ({ p: plate(u, 0.997), n: up })), ring(0.0030, 6));
  for (const s of [-1, 1]) b.slab('carbon', poly([[-2.190, 0.158, 0.01], [-2.330, 0.180, 0.01], [-2.170, 0.330, 0.01], [-2.000, 0.260, 0.01]], 0.02), (u, v, k) => [s * (0.330 - 0.25 * (v - 0.15) + k), v, u], -0.0050, 0.0050, 0.0012, { back: true }); return b.done();
}
function sill() { const b = new Bag(), out = unit([1, -0.40, 0]), path = range(1.040, -1.040, 60).map(z => ({ p: [0.838 - 0.016 * z * z, 0.152, z], n: unit([0.40, 1, 0]) })); b.sweep('rimDark', path, blade, { side: () => out, scale: () => [0.215, 0.022] }); b.sweep('caliper', path.map(q => ({ p: add(q.p, out, 0.1075), n: q.n })), ring(0.0028, 6)); return b.done(); }
function mirrors() { // a small wing on the shoulder, the camera in its tip
  const b = new Bag(), foot = fall(whole, [0.790, 1.4, 0.500], [0, -1, 0]).p, path = bladed(sample([add(foot, [-0.030, -0.030, 0.012]), add(foot, [0.030, 0.022, -0.010]), add(foot, [0.110, 0.052, -0.060]), add(foot, [0.215, 0.050, -0.150])], 30), [0, 0, -1]), wide = t => mix(0.086, 0.018, t ** 0.9);
  b.sweep('paint', path, blade, { side: (t, q) => q.a, scale: t => [wide(t), mix(0.0135, 0.0060, t)] }); b.sweep('caliper', path.map((q, i) => ({ p: add(q.p, q.a, -wide(i / 30) / 2), n: q.n })), ring(0.0021, 6)); b.lathe('glow', frame(add(path[30].p, [0, 0, -0.008]), [0.1, 0, -1]), [[0.000, 0.0042], [0.0020, 0.0036], [0.0028, 0.0004]], 14); return b.done();
}

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.05, -3.0, 1.12, 1.18, 2.64], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, lines, detail: (x, y, z, c) => (light(x, y, z) < 0.004 + c ? 0.002 : 1), limit: half((x, y, z) => (light(x, y, z) < 0.005 ? 0.0040 : z < -2.4 && end(x, z) > -0.02 ? 0.012 : 0.09)), slack: half((x, y, z) => (whole(x, y, z) > -0.001 ? 0.6 : drop(x, y, z) < 0 && y > 0.55 ? 3 : 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)))), zones: [['paint', half(red)], ['paint2', half(near)], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => drop(x, y, z) + 0.0046), box: [-0.064, 0.60, -2.9, 0.72, 1.18, 0.9], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, zones: [['blackPlastic', half((x, y, z) => max(glass(x, y, z) - 0.006, shoulders(x, y, z) - RIDE - 0.024))], ['glass', half((x, y, z) => glass(x, y, z) - 0.006)], [null, null]] },
  patch('window', whole, 0.0030, [-0.032, 0.52, 0.68, 0.22, 0.86, 2.06], [['glass', (x, y, z) => max(window(x, z) - 0.002, 0.45 - y)]]),
  { name: 'embers', mesh: embers, mirror: true }, { name: 'spine', mesh: spine }, { name: 'engine', mesh: engine }, { name: 'front', mesh: front }, { name: 'rear', mesh: rear }, { name: 'sill', mesh: sill, mirror: true }, { name: 'mirrors', mesh: mirrors, mirror: true }, ...featherWheel(S),
];
