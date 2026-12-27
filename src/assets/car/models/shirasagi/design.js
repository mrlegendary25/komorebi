// Shirasagi: openings, glass, chrome and details on the skin.
import { abs, cut, max, min, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, FRONT, loop, plane, range, REAR, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { around, Bag, bulletMirror, frame, framed, numberPlate, patch, pipe, plateFrame, pullHandle, rect, roundLamp, seat, strip, wiper, writing } from '../../kit/trim.js';
import { wireWheel } from '../../kit/wheels.js';
import { archF, archR, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1;
// ---------- windows ----------
const SCREEN = slope(33, 0.818, 0.160), BACK = slope(18, 1.158, -1.00, false);
const sideGlass = edges([[[-0.10, 0.866], [-0.45, 0.862], [-0.80, 0.876]], [[-0.80, 0.876], [-0.835, 0.985], [-0.800, 1.094]], [[-0.800, 1.094], [-0.62, 1.128], [-0.48, 1.122]], [[-0.48, 1.122], [-0.33, 1.050], [-0.10, 0.866]]], [0.02, 0.025, 0.05, 0.03]);
const quarter = edges([[[-0.880, 0.880], [-1.02, 0.905], [-1.170, 0.945]], [[-1.170, 0.945], [-1.05, 1.025], [-0.868, 1.088]], [[-0.868, 1.088], [-0.900, 0.985], [-0.880, 0.880]]], [0.02, 0.025, 0.02]);
const screen = edges([[[-0.520, 0.040], [0, -0.004], [0.520, 0.040]], [[0.520, 0.040], [0.505, 0.26], [0.445, 0.545]], [[0.445, 0.545], [0, 0.590], [-0.445, 0.545]], [[-0.445, 0.545], [-0.505, 0.26], [-0.520, 0.040]]], [0.05, 0.07, 0.07, 0.05]);
const back = edges([[[-0.420, 0.010], [0, 0.030], [0.420, 0.010]], [[0.420, 0.010], [0.418, -0.35], [0.345, -0.700]], [[0.345, -0.700], [0, -0.745], [-0.345, -0.700]], [[-0.345, -0.700], [-0.418, -0.35], [-0.420, 0.010]]], [0.09, 0.10, 0.10, 0.09]);
const windows = (x, y, z) => min(x > 0.3 && y > 0.8 && z < 0.1 && z > -1.25 ? min(sideGlass(z, y), quarter(z, y)) : 1, z > -0.55 && z < 0.4 && y > 0.78 ? screen(...SCREEN.to(x, y, z)) : 1, z < -0.85 && y > 0.8 ? back(...BACK.to(x, y, z)) : 1);

// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.026 + 0.05 * step5(0.90, 0.78, y), 0.17 - y, z - 0.36, -1.20 - z);
const mouth = loop([[0, 0.332], [0.20, 0.340], [0.345, 0.372], [0.395, 0.425], [0.345, 0.478], [0.20, 0.508], [0, 0.516], [-0.20, 0.508], [-0.345, 0.478], [-0.395, 0.425], [-0.345, 0.372], [-0.20, 0.340]], 150);
// Lamp under a clear cover: outline drawn square onto the wing front.
const LV = plane([0.565, 0.60, 1.985], [0.30, 0.58, 0.76], [-0.05, 1, -0.6]), cover = loop([[0.000, -0.108], [0.066, -0.080], [0.092, -0.010], [0.084, 0.070], [0.052, 0.150], [0.004, 0.196], [-0.044, 0.160], [-0.080, 0.080], [-0.092, 0.000], [-0.068, -0.076]], 90), inCover = (x, y, z) => (z > 1.55 && x > 0.35 && y > 0.42 ? cover(...LV.to(x, y, z)) : 1);
const LAMP = { o: [0.538, 0.562, 1.826], a: unit([0.02, 0.10, 1]), r: 0.066 };
// Gills behind the front wheel, leaning back like feathers.
const gill = (y, z) => { const u = z - 0.655 + 0.30 * (y - 0.50), k = Math.round(u / 0.066), c = min(1, max(-1, k)); return max(abs(u - c * 0.066) - 0.0165, abs(y - 0.505 - 0.010 * c) - 0.082 + 0.008 * c) * 0.9; };
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.1 && z < 0.5 && z > -1.35) f = cut(f, cavity(x, y, z, s), 0.006);
  if (y > 0.78) f = cut(f, max(windows(x, y, z), -s - 0.065), 0.005);
  if (x > 0.4) f = cut(f, min(well(archF, 0.50, x, y, z, s), well(archR, 0.50, x, y, z, s)), 0.009);
  if (z > 1.55 && y < 0.6) f = cut(f, max(mouth(x, y), -s - 0.34, 1.62 - z), 0.014);
  if (z > 1.6 && x > 0.35 && y > 0.4) f = cut(f, max(inCover(x, y, z), -s - 0.17), 0.003);
  if (x > 0.6 && z > 0.45 && z < 0.9 && y > 0.38 && y < 0.62) f = cut(f, max(gill(y, z), -s - 0.055), 0.006);
  return f;
};

// ---------- shut lines ----------
const door = edges([[[0.045, 0.822], [0.085, 0.66], [0.085, 0.42], [0.040, 0.290]], [[0.040, 0.290], [-0.40, 0.280], [-0.790, 0.292]], [[-0.790, 0.292], [-0.838, 0.44], [-0.848, 0.66], [-0.820, 0.846]], [[-0.820, 0.846], [-0.40, 0.832], [0.045, 0.822]]], [0.07, 0.07, 0.004, 0.004]);
const bonnet = edges([[[-0.500, 0.205], [-0.505, 0.60], [-0.480, 1.05], [-0.425, 1.45], [-0.375, 1.82]], [[-0.375, 1.82], [0, 1.905], [0.375, 1.82]], [[0.375, 1.82], [0.425, 1.45], [0.480, 1.05], [0.505, 0.60], [0.500, 0.205]], [[0.500, 0.205], [0, 0.245], [-0.500, 0.205]]], [0.06, 0.06, 0.05, 0.05]);
const lines = [
  { kind: 'gap', width: 0.85, g: (x, y, z) => (x > 0.5 && y < 0.87 && z < 0.15 && z > -0.9 ? door(z, y) : FAR) },
  { kind: 'gap', width: 0.85, g: (x, y, z) => (z > 0.18 && y > 0.55 ? bonnet(x, z) : FAR) },
];
const zoneLining = (x, y, z) => max(0.16 - y, z - 0.40, -1.24 - z, 0.60 - y + 3 * step5(0.5, 0.7, y));

// ---------- parts ----------
function trims() {
  const b = new Bag(); for (const w of [sideGlass, quarter]) framed(b, 'chrome', skin, SIDE, w, 0.013, 0.0055, { lift: -0.0008 });
  strip(b, 'chrome', skin, SIDE, [[0.06, 0.262], [-0.40, 0.250], [-0.86, 0.262]], 40, 0.010, 0.006, { taper: 0.05 }); // sill
  framed(b, 'chrome', skin, LV, cover, 0.0125, 0.006, { lift: -0.0006, every: 1 });
  pullHandle(b, skin, -0.735, 0.768, 0.115, { view: SIDE }); const l = seat(skin, SIDE, -0.640, 0.765); b.lathe('chrome', frame(l.p, l.n), [[-0.001, 0.0080], [0.003, 0.0080, 1], [0.0035, 0.004], [0.002, 0.0004]], 18);
  // Quarter bumpers: slim chrome blades that wrap around the corners, with an upright horn each.
  const blade = [[-0.027, 0.001], [-0.021, 0.013], [0, 0.0195], [0.021, 0.013], [0.027, 0.001], [0.010, -0.003], [-0.010, -0.003]], ends = q => { const e = min(1, min(q, 1 - q) / 0.10); return [max(0.05, Math.sqrt(1 - (1 - e) ** 2)), max(0.15, Math.sqrt(1 - (1 - e) ** 2))]; };
  b.sweep('chrome', around(skin, 1.20, 0.412, 27, 71, 34, { lift: 0.020 }), blade, { scale: ends }); b.sweep('chrome', around(skin, -1.25, 0.520, 163, 110, 44, { lift: 0.020 }), blade, { scale: ends });
  return b.done();
}
function screens() {
  const b = new Bag(); for (const [V, w] of [[SCREEN, screen], [BACK, back]]) { framed(b, 'blackPlastic', skin, V, w, 0.024, 0.0022, { lift: -0.001 }); framed(b, 'chrome', skin, V, w, 0.010, 0.0060, { lift: 0 }); }
  wiper(b, skin, SCREEN, [0.09, -0.030], [0.25, 0.135], [0.04, 0.095], [0.42, 0.165]); wiper(b, skin, SCREEN, [-0.37, -0.018], [-0.19, 0.140], [-0.40, 0.090], [-0.02, 0.172]); return b.done();
}
function lamps() {
  const b = new Bag(); roundLamp(b, frame(LAMP.o, LAMP.a), LAMP.r, { ring: 0.008, dome: 0.016, deep: 0.050, back: 0.05, bulbR: 0.24 });
  // Small round side lamps under the bumper line.
  const q = seat(skin, FRONT, 0.505, 0.475); roundLamp(b, frame(add3(q.p, q.n, 0.004), [q.n[0] * 0.6, q.n[1], q.n[2]]), 0.026, { ring: 0.006, dome: 0.010, deep: 0, glass: 'amber' }); return b.done();
}
const add3 = (p, n, s) => p.map((v, i) => v + n[i] * s);
function face() { // mouth: chrome lip, fine egg-crate, a slim bar with the mark
  const b = new Bag(); framed(b, 'chrome', skin, FRONT, mouth, 0.014, 0.0085, { lift: -0.004, side: 0.004 });
  const Z = (x, y) => 2.045 - 0.30 * x * x; for (let k = -26; k <= 26; k++) { const x = k * 0.0145, ys = range(0.325, 0.525, 20).filter(y => mouth(x, y) < 0.006); if (ys.length > 1) b.sweep('chrome', [ys[0], ys[ys.length - 1]].map(y => ({ p: [x, y, Z(x)], n: [0, 0, 1] })), rect(0.0016, 0.012, 0.0005, 1)); }
  for (let k = 0; k < 11; k++) { const y = 0.343 + k * 0.0162, xs = range(-0.40, 0.40, 50).filter(x => mouth(x, y) < 0.006); if (xs.length > 1) b.sweep('chrome', xs.map(x => ({ p: [x, y, Z(x) - 0.002], n: [0, 0, 1] })), rect(0.0016, 0.012, 0.0005, 1)); }
  b.sweep('chrome', range(-0.385, 0.385, 30).map(x => ({ p: [x, 0.425, Z(x) + 0.030], n: [0, 0, 1] })), [[-0.0065, 0], [0, 0.0065], [0.0065, 0], [0, -0.004]]);
  const F = frame([0, 0.425, Z(0) + 0.040], [0, 0.05, 1]); b.lathe('chrome', F, [[-0.012, 0.036], [0, 0.036], [0.003, 0.034], [0.003, 0.030, 1], [0.001, 0.0295]], 40); b.lathe('enamel', F, [[0.001, 0.0298], [0.0030, 0.016], [0.0036, 0.0004]], 36); b.mark('emblem', 0.021, (x, y) => ({ p: F.at(x, y, 0.0032), n: F.z }), 0.0016); return b.done();
}
// Two rows of pressed louvres on the bonnet, open towards the windscreen.
function louvres() {
  const b = new Bag(), on = (x, z, h) => { const q = drop(skin, [x, 1.4, z], [0, -1, 0]); return [q.p[0], q.p[1] + h, q.p[2]]; };
  for (let k = 0; k < 13; k++) {
    const z0 = 1.165 - k * 0.049, c = 0.330 - 0.0022 * k, W = 0.060, D = 0.034, H = 0.0095, e = u => Math.sqrt(max(0, 1 - abs(2 * u - 1) ** 5)), back = u => D * (0.62 + 0.38 * e(u));
    b.surf('paint', (u, v) => on(c + W * (2 * u - 1), z0 - back(u) * v, H * e(u) * step5(0, 1, v) - 0.0006), 14, 7, [c, 0.3, z0]);
    b.surf('gap', (u, v) => on(c + W * 0.98 * (2 * u - 1), z0 - back(u) + 0.0008, (H * e(u) - 0.0014) * v - 0.0004), 14, 1, [c, 0.7, z0 + 0.3]);
  }
  return b.done();
}
function tail() {
  const b = new Bag(); for (const [x, y, r, glass] of [[0.385, 0.700, 0.045, 'lightRed'], [0.505, 0.692, 0.038, 'amber']]) { const q = seat(skin, REAR, x, y), F = frame(add3(q.p, q.n, 0.002), [q.n[0] * 0.8, q.n[1] * 0.4, q.n[2]]); b.lathe('chrome', F, [[-0.03, r + 0.009], [0.004, r + 0.009], [0.011, r + 0.006], [0.012, r + 0.002], [0.009, r * 0.985]], 40); b.lathe(glass, F, range(0, 1, 12).map((t, i) => [0.009 + 0.016 * (1 - (1 - t) ** 2) ** 0.8 + (i % 2 && i < 12 ? 0.0012 : 0), max(r * 0.985 * (1 - t), 0.0004)]), 40); }
  return b.done();
}
function plateLamp() { const b = new Bag(), q = seat(skin, REAR, 0, 0.625); numberPlate(b, plateFrame(skin, 0.520), '09-64', '500'); b.sweep('chrome', range(-0.085, 0.085, 8).map(x => ({ p: [x, 0.622, q.p[2] - 0.014], n: [0, 0, -1] })), rect(0.018, 0.030, 0.007, 2)); return b.done(); }
function names() { const b = new Bag(); b.text('chrome', 'SHIRASAGI', 0.022, writing(skin, REAR, 0, 0.760), { track: 0.75, weight: 0.12, slant: 0.2, relief: 0.0030 }); return b.done(); }
function filler() { const b = new Bag(), q = seat(skin, { ...TOP, from: (u, v) => [u, 1.75, v] }, -0.625, -1.62), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.004, 0.052], [0.004, 0.052], [0.010, 0.046], [0.012, 0.030], [0.0135, 0.012], [0.0135, 0.0004]], 40); b.sweep('chrome', range(-1, 1, 8).map(t => ({ p: F.at(t * 0.040, 0, 0.0135 + 0.007 * (1 - t * t)), n: F.z })), rect(0.012, 0.005, 0.002, 1)); return b.done(); }
function mirrors() { const b = new Bag(), foot = seat(skin, TOP, 0.640, 0.42); bulletMirror(b, foot, [0.705, 0.905, 0.405], { r: 0.052, long: 0.095, flat: 0.92 }); return b.done(); }
function exhaust() { const b = new Bag(); for (const x of [0.335, 0.420]) pipe(b, frame([x, 0.300, -2.195], [0, -0.05, -1]), 0.0265, { long: 0.45, flare: 0.002 }); return b.done(); }

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.08, -2.35, 1.0, 1.28, 2.3], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.17, 0.14, y)), lines,
    zones: [['paint', half((x, y, z) => -skin(x, y, z) - 0.0115)], ['paint', half((x, y, z) => max(inCover(x, y, z) - 0.03, 1.55 - z))], ['alcantara', half(zoneLining)], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0048), box: [-0.064, 0.78, -1.9, 0.76, 1.25, 0.32], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.09, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  patch('covers', skin, 0.0015, [0.36, 0.42, 1.70, 0.78, 0.78, 2.16], [['lens', (x, y, z) => inCover(x, y, z) - 0.003]]),
  { name: 'trims', mesh: trims, mirror: true }, { name: 'screens', mesh: screens }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'face', mesh: face }, { name: 'louvres', mesh: louvres, mirror: true }, { name: 'tail', mesh: tail, mirror: true }, { name: 'platelamp', mesh: plateLamp }, { name: 'names', mesh: names },
  { name: 'filler', mesh: filler }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'exhaust', mesh: exhaust, mirror: true }, ...wireWheel(S),
];
