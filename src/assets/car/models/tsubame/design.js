// Tsubame: openings, glass and details on the skin.
import { abs, cut, hypot, max, min, step5, sin, PI } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, every, poly, range, REAR, SIDE, slope, TOP, FRONT } from '../../kit/shape.js';
import { Bag, bulletMirror, frame, framed, numberPlate, patch, pipe, pullHandle, ring, roundLamp, seat, slats, strip, wiper, writing } from '../../kit/trim.js';
import { petalWheel } from '../../kit/wheels.js';
import { archF, archR, LAMP, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), at = f => (x, y, z) => f(x, y, z);

// ---------- windows: drawn in the side view and square onto the panes ----------
const SCREEN = slope(33, 0.86, 0.655), BACK = slope(23, 1.215, -0.80, false);
const sideGlass = edges([[[0.385, 0.905], [0.10, 0.897], [-0.30, 0.900], [-0.70, 0.916], [-0.985, 0.948]], [[-0.985, 0.948], [-1.03, 0.985], [-0.985, 1.032]], [[-0.985, 1.032], [-0.80, 1.110], [-0.55, 1.170], [-0.30, 1.196], [-0.10, 1.188]], [[-0.10, 1.188], [0.05, 1.128], [0.385, 0.905]]], [0.02, 0.01, 0.05, 0.035]);
const screen = edges([[[-0.560, 0.030], [0, -0.012], [0.560, 0.030]], [[0.560, 0.030], [0.540, 0.30], [0.468, 0.642]], [[0.468, 0.642], [0, 0.678], [-0.468, 0.642]], [[-0.468, 0.642], [-0.540, 0.30], [-0.560, 0.030]]], [0.06, 0.075, 0.075, 0.06]);
const back = edges([[[-0.465, 0.015], [0, 0.040], [0.465, 0.015]], [[0.465, 0.015], [0.470, -0.25], [0.405, -0.545]], [[0.405, -0.545], [0, -0.590], [-0.405, -0.545]], [[-0.405, -0.545], [-0.470, -0.25], [-0.465, 0.015]]], [0.08, 0.09, 0.09, 0.08]);
const windows = (x, y, z) => min(x > 0.35 && y > 0.8 && z < 0.5 && z > -1.1 ? sideGlass(z, y) : 1, z > -0.05 && y > 0.8 ? screen(...SCREEN.to(x, y, z)) : 1, z < -0.7 && y > 0.8 ? back(...BACK.to(x, y, z)) : 1);

// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.028 + 0.055 * step5(0.93, 0.80, y), 0.17 - y, z - 0.80, -1.12 - z);
const bucket = (x, y, z) => { const [o, a] = [LAMP.o, LAMP.a], p = x - o[0], q = y - o[1], r = z - o[2], t = p * a[0] + q * a[1] + r * a[2]; return max(hypot(p - a[0] * t, q - a[1] * t, r - a[2] * t) - LAMP.r - 0.006, -0.09 - t); };
const fog = poly([[0.36, 0.268, 0.02], [0.60, 0.268, 0.02], [0.60, 0.322, 0.02], [0.36, 0.322, 0.02]]), GRILLE = [-1.42, -1.80];
export const deckGrille = edges([[[-0.30, -1.395], [0, -1.385], [0.30, -1.395]], [[0.30, -1.395], [0.29, -1.72]], [[0.29, -1.72], [0, -1.735], [-0.29, -1.72]], [[-0.29, -1.72], [-0.30, -1.395]]], [0.03, 0.03, 0.03, 0.03]);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.1 && z < 0.9 && z > -1.2) f = cut(f, cavity(x, y, z, s), 0.006);
  if (y > 0.8) f = cut(f, max(windows(x, y, z), -s - 0.07), 0.005);
  if (x > 0.4) f = cut(f, min(well(archF, 0.52, x, y, z, s), well(archR, 0.50, x, y, z, s)), 0.010);
  if (z > 1.6 && x > 0.45) f = cut(f, bucket(x, y, z), 0.003);
  if (z > 1.7 && y < 0.4) f = cut(f, max(fog(x, y), -s - 0.10), 0.006);
  if (z < -1.3 && y > 0.7) f = cut(f, max(deckGrille(x, z), -s - 0.045), 0.005);
  return f;
};

// ---------- shut lines ----------
const FAR = 1, doorLine = edges([[[0.470, 0.875], [0.487, 0.66], [0.478, 0.40], [0.440, 0.285]], [[0.440, 0.285], [-0.10, 0.274], [-0.545, 0.285]], [[-0.545, 0.285], [-0.585, 0.42], [-0.592, 0.66], [-0.560, 0.875]], [[-0.560, 0.875], [0, 0.873], [0.470, 0.875]]], [0.07, 0.07, 0.004, 0.004]);
const bonnet = edges([[[-0.555, 0.640], [-0.553, 0.95], [-0.500, 1.36], [-0.445, 1.70], [-0.420, 1.945]], [[-0.420, 1.945], [0, 1.985], [0.420, 1.945]], [[0.420, 1.945], [0.445, 1.70], [0.500, 1.36], [0.553, 0.95], [0.555, 0.640]], [[0.555, 0.640], [0, 0.735], [-0.555, 0.640]]], [0.05, 0.05, 0.04, 0.04]);
const lid = edges([[[-0.375, -1.345], [0, -1.33], [0.375, -1.345]], [[0.375, -1.345], [0.440, -1.62], [0.545, -1.90], [0.60, -2.2]], [[0.60, -2.2], [-0.60, -2.2]], [[-0.60, -2.2], [-0.545, -1.90], [-0.440, -1.62], [-0.375, -1.345]]], [0.05, 0, 0, 0.05]);
const lines = [
  { kind: 'gap', width: 0.9, g: (x, y, z) => (x > 0.5 && y < 0.91 && z < 0.6 && z > -0.7 ? doorLine(z, y) : FAR) },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z > 0.55 && y > 0.52 ? bonnet(x, z) : FAR) },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z < -1.25 && y > 0.60 && z > -2.02 ? lid(x, z) : FAR), mask: (x, y, z) => step5(-2.00, -1.985, z) },
  { kind: 'recess', depth: 0.012, floor: 'dark', g: (x, y, z) => (z < -1.6 && y > 0.5 && y < 0.72 ? tailBand(x, y) : FAR) },
];
// Light band across the tail, round the corners, slightly higher in the middle.
const bandY = x => 0.592 + 0.010 * step5(0.7, 0, x), tailBand = (x, y) => max(abs(y - bandY(x)) - 0.030, x - 0.80);

// ---------- parts ----------
const paintZone = (x, y, z) => -skin(x, y, z) - 0.0115, lining = (x, y, z) => max(-(-skin(x, y, z) - 0.0115), 0.16 - y, z - 0.84, -1.16 - z);
const F_LAMP = frame(LAMP.o, LAMP.a), SILL = 0.215;
function chrome() {
  const b = new Bag();
  framed(b, 'blackPlastic', skin, SIDE, sideGlass, 0.017, 0.0030, { lift: -0.0010 }); strip(b, 'chrome', skin, SIDE, [[0.41, 0.893], [0.10, 0.884], [-0.30, 0.887], [-0.70, 0.903], [-0.99, 0.932]], 60, 0.010, 0.005, { lift: -0.0004, taper: 0.03 });
  for (const s of [1, -1]) { const pts = [[-0.275, 0.898], [-0.315, 1.05], [-0.345, 1.200]].map(([u, v]) => [u + s * 0.0, v]); if (s > 0) strip(b, 'blackPlastic', skin, SIDE, pts, 16, 0.028, 0.0035, { lift: -0.004 }); }
  return b.done();
}
function screens() { const b = new Bag(); framed(b, 'blackPlastic', skin, SCREEN, screen, 0.020, 0.0036, { lift: -0.001 }); framed(b, 'blackPlastic', skin, BACK, back, 0.020, 0.0036, { lift: -0.001 }); wiper(b, skin, SCREEN, [0.10, -0.035], [0.26, 0.145], [0.03, 0.100], [0.455, 0.175]); wiper(b, skin, SCREEN, [-0.40, -0.022], [-0.20, 0.150], [-0.44, 0.095], [-0.02, 0.185]); return b.done(); }
function lamps() {
  const b = new Bag(); roundLamp(b, F_LAMP, LAMP.r, { ring: 0.0165, dome: 0.020, deep: 0.062, bulbR: 0.20, back: 0.010 });
  framed(b, 'chrome', skin, FRONT, signal, 0.0085, 0.0055, { every: 1 });
  // Fog lamps set into the lower openings, with a wire mesh around them.
  const c = seat(skin, FRONT, 0.485, 0.296, 0.030), G = frame(c.p, [0.05, 0, 1]); roundLamp(b, G, 0.0235, { ring: 0.004, dome: 0.004, deep: 0.02, bulbR: 0.4 });
  return b.done();
}
function vents() { // engine grille: chrome slats over a black tray
  const b = new Bag(), y = (x, z) => drop(skin, [x, 1.6, z], [0, -1, 0]); for (let k = 0; k < 13; k++) { const z = -1.412 - k * 0.0252, l = range(-0.284, 0.284, 14).map(x => { const q = y(x, z); return [x, q.p[1] - 0.007, z]; }); slats(b, 'chrome', [l], 0.0115, 0.0030, -28, [0, 0.93, -0.36]); }
  return b.done();
}
function fogMesh() { const b = new Bag(), z = (x, y) => (drop(skin, [x, y, 2.6], [0, 0, -1])?.p[2] ?? 1.95) - 0.045; for (let k = 0; k < 9; k++) { const x = 0.372 + k * 0.027; b.tube('mesh', [[x, 0.268, z(x, 0.268)], [x, 0.322, z(x, 0.322)]], 0.0013, { sides: 5 }); } for (let k = 0; k < 3; k++) { const v = 0.281 + k * 0.0145; b.tube('mesh', range(0.362, 0.60, 6).map(x => [x, v, z(x, v)]), 0.0013, { sides: 5 }); } return b.done(); }
const signal = poly([[0.47, 0.396, 0.020], [0.72, 0.390, 0.020], [0.72, 0.440, 0.020], [0.47, 0.440, 0.020]], 0.012), RIBS = (x, y) => 0.0015 * Math.cos((y - bandY(x)) * 2 * PI / 0.0128) + 0.0040;
function plates() { const b = new Bag(), q = seat(skin, REAR, 0, 0.452), F = frame([0, 0.440, q.p[2] - 0.010], [0, 0.06, -1]); numberPlate(b, F, '11-86', '330'); return b.done(); }
function names() {
  const b = new Bag(), w = writing(skin, REAR, 0, 0.690); b.text('chrome', 'TSUBAME', 0.030, w, { track: 0.62, weight: 0.13, slant: 0.16, relief: 0.0030 });
  b.mark('emblem', 0.026, writing(skin, TOP, 0, 1.840, [0, 0, 1]), 0.0022); return b.done();
}
// Name along the sills in the second colour, between two fine lines, as on the racing cars of its time.
function stripes() {
  const b = new Bag(), side = s => { const V = { ...SIDE, from: (u, v) => [1.35 * s, v, u], dir: [-s, 0, 0] }; return V; };
  for (const s of [1, -1]) {
    const V = side(s), on = (u, v, h) => { const q = drop(skin, V.from(u, v), V.dir); return q.p.map((c, k) => c + q.n[k] * h); }, bar = (z0, z1, y0, y1) => b.slab('paint2', poly([[z0, y0, 0], [z1, y0, 0], [z1, y1, 0], [z0, y1, 0]], 0.03), (u, v, h) => on(u, v, h), -0.0004, 0.0005, 0.0002);
    bar(-0.735, 0.745, 0.200, 0.207); const gap = [0.16, 0.70], put = (a, c) => bar(a, c, 0.226, 0.258); put(-0.735, gap[0] - 0.02);
    const w = writing(skin, V, (gap[0] + gap[1]) / 2 + 0.005, 0.242); b.text('paint2', 'TSUBAME', 0.032, w, { track: 0.42, weight: 0.24, slant: 0.18, relief: 0.0006 });
  }
  return b.done();
}
function furniture() {
  const b = new Bag(); pullHandle(b, skin, -0.485, 0.790, 0.125, { view: SIDE }); const l = seat(skin, SIDE, -0.392, 0.788); b.lathe('chrome', frame(l.p, l.n), [[-0.001, 0.0085], [0.003, 0.0085, 1], [0.0035, 0.004], [0.002, 0.0004]], 18);
  const foot = seat(skin, SIDE, 0.395, 0.868); bulletMirror(b, foot, [0.885, 0.965, 0.372], { r: 0.074, long: 0.085, mat: 'paint', stemMat: 'chrome', flat: 0.66 });
  // Rubber strips on the bumpers.
  for (const [V, y, x1, z] of [[FRONT, 0.418, 0.44, 1], [REAR, 0.505, 0.66, -1]]) strip(b, 'blackPlastic', skin, V, range(0, x1, 8).map(x => [x, y + (z > 0 ? 0 : 0)]), 40, 0.020, 0.010, { lift: -0.001 });
  return b.done();
}
function filler() { const b = new Bag(), q = seat(skin, TOP, 0, 1.17), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.004, 0.060], [0.003, 0.060], [0.006, 0.056], [0.006, 0.047, 1], [0.0035, 0.046, 1], [0.0050, 0.030], [0.0075, 0.012], [0.0078, 0.0004]], 44); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.3, c = F.at(Math.cos(a) * 0.0515, Math.sin(a) * 0.0515, 0.006); b.lathe('steel', frame(c, F.z), [[-0.001, 0.0030], [0.0012, 0.0028], [0.0014, 0.0004]], 8); } return b.done(); }
function exhaust() { const b = new Bag(); for (const x of [0.052]) pipe(b, frame([x, 0.262, -2.055], [0, -0.04, -1]), 0.034, { long: 0.20, flare: 0.004 }); return b.done(); }
const small = { maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 5e-4 };

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.08, -2.25, 1.02, 1.35, 2.2], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.17, 0.14, y)), lines,
    zones: [['paint', half(paintZone)], ['alcantara', half((x, y, z) => max(0.16 - y, z - 0.84, -1.16 - z, 0.60 - y + 3 * step5(0.5, 0.7, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0048), box: [-0.064, 0.80, -1.6, 0.80, 1.35, 0.80], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.09, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  { name: 'chrome', mesh: chrome, mirror: true }, { name: 'screens', mesh: screens }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'vents', mesh: vents }, { name: 'fogmesh', mesh: fogMesh, mirror: true }, 
  patch('signal', skin, (x, y, z) => -0.0035 * step5(0, 0.006, -signal(x, y)), [0.44, 0.36, 1.70, 0.80, 0.47, 2.10], [['amber', (x, y, z) => signal(x, y)]]),
  patch('tail', skin, RIBS, [-0.064, 0.54, -2.15, 0.90, 0.64, -1.55], [[null, (x, y) => abs(x - 0.5235) - 0.0022], [null, (x, y) => abs(x - 0.6105) - 0.0022], [null, (x, y) => 0.0255 - abs(y - bandY(x))], ['lightRed', x => x - 0.5235], ['amber', x => x - 0.6105], ['lightRedOff', x => x - 0.795]], { minCell: 0.002, tol: 0.8e-4, simplify: 0.9e-4 }),
  { name: 'plate', mesh: plates }, { name: 'names', mesh: names }, { name: 'stripes', mesh: stripes }, { name: 'furniture', mesh: furniture, mirror: true }, { name: 'filler', mesh: filler }, { name: 'exhaust', mesh: exhaust, mirror: true },
  ...petalWheel(S),
];
