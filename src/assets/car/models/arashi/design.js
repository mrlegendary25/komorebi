// Arashi: glass, trumpets, lamps and numbers on the skin.
import { abs, cut, max, min, PI, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { circle, drop, edges, FRONT, loop, plane, poly, range, REAR, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { Bag, bulletMirror, frame, framed, patch, pipe, rect, roundLamp, seat, wiper, wireMesh, writing } from '../../kit/trim.js';
import { starWheel } from '../../kit/wheels.js';
import { archF, archR, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- windows ----------
const SCREEN = slope(25.8, 0.640, 0.800);
const screen = edges([[[-0.545, 0.370], [-0.350, 0.150], [0, 0.036], [0.350, 0.150], [0.545, 0.370]], [[0.545, 0.370], [0.500, 0.520], [0.415, 0.655]], [[0.415, 0.655], [0, 0.625], [-0.415, 0.655]], [[-0.415, 0.655], [-0.500, 0.520], [-0.545, 0.370]]], [0.05, 0.05, 0.05, 0.05]);
const sideGlass = edges([[[0.265, 0.700], [-0.15, 0.706], [-0.515, 0.742]], [[-0.515, 0.742], [-0.585, 0.800], [-0.500, 0.858]], [[-0.500, 0.858], [-0.22, 0.900], [-0.030, 0.884]], [[-0.030, 0.884], [0.120, 0.800], [0.265, 0.700]]], [0.02, 0.02, 0.05, 0.025]);
const windows = (x, y, z) => min(z > 0 && z < 0.9 && y > 0.6 ? screen(...SCREEN.to(x, y, z)) : 1, x > 0.3 && y > 0.66 && z < 0.3 && z > -0.62 ? sideGlass(z, y) : 1);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.024 + 0.045 * step5(0.78, 0.66, y), 0.125 - y, z - 0.88, -0.56 - z);
const mouth = loop([[0, 0.172], [0.20, 0.176], [0.335, 0.196], [0.378, 0.232], [0.335, 0.270], [0.19, 0.290], [0, 0.294], [-0.19, 0.290], [-0.335, 0.270], [-0.378, 0.232], [-0.335, 0.196], [-0.20, 0.176]], 130);
const LV = plane([0.600, 0.480, 1.700], [0.30, 0.72, 0.60], [-0.04, 0.6, -0.75]), cover = loop([[0.000, -0.150], [0.070, -0.112], [0.103, -0.025], [0.096, 0.075], [0.060, 0.150], [0.004, 0.182], [-0.055, 0.150], [-0.094, 0.070], [-0.104, -0.025], [-0.072, -0.112]], 90), inCover = (x, y, z) => (z > 1.35 && x > 0.35 && y > 0.32 ? cover(...LV.to(x, y, z)) : 1);
const LAMPS = [{ o: [0.638, 0.472, 1.560], a: unit([0.03, 0.06, 1]), r: 0.0560 }, { o: [0.538, 0.418, 1.680], a: unit([0.02, 0.06, 1]), r: 0.0500 }];
const outlet = edges([[[0.055, 1.500], [0.200, 1.480], [0.330, 1.420]], [[0.330, 1.420], [0.375, 1.235]], [[0.375, 1.235], [0.220, 1.275], [0.055, 1.290]], [[0.055, 1.290], [0.055, 1.500]]], [0.03, 0.02, 0.02, 0.02]);
const engine = edges([[[-0.225, -0.700], [0, -0.685], [0.225, -0.700]], [[0.225, -0.700], [0.205, -1.350]], [[0.205, -1.350], [0, -1.365], [-0.205, -1.350]], [[-0.205, -1.350], [-0.225, -0.700]]], [0.06, 0.06, 0.06, 0.06]);
const gulp = edges([[[-0.400, 0.548], [-0.53, 0.592], [-0.66, 0.622], [-0.790, 0.640]], [[-0.790, 0.640], [-0.765, 0.462]], [[-0.765, 0.462], [-0.64, 0.492], [-0.52, 0.522], [-0.400, 0.548]]], [0.02, 0.02, 0.006]), gulpDeep = z => 0.115 * step5(-0.36, -0.86, z);
const slot = (x, z) => { const u = z + 1.655, k = min(3, max(-3, Math.round(u / 0.052))); return max(abs(u - k * 0.052) - 0.0085, abs(x) - 0.235 + 0.012 * abs(k)); }, tailBox = poly([[-0.660, 0.345, 0.05], [0.660, 0.345, 0.05], [0.700, 0.660, 0.05], [-0.700, 0.660, 0.05]], 0.016);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.08 && z < 1 && z > -0.7) f = cut(f, cavity(x, y, z, s), 0.005);
  if (y > 0.6) f = cut(f, max(windows(x, y, z), -s - 0.060), 0.004);
  if (x > 0.35) f = cut(f, min(well(archF, 0.50, x, y, z, s), well(archR, 0.46, x, y, z, s)), 0.009);
  if (z > 1.5 && y < 0.36) f = cut(f, max(mouth(x, y), -s - 0.30, 1.58 - z), 0.012);
  if (z > 1.3 && x > 0.35 && y > 0.3) f = cut(f, max(inCover(x, y, z), -s - 0.19), 0.003);
  if (z > 1.15 && z < 1.6 && y > 0.4 && x < 0.45) f = cut(f, max(outlet(x, z), -s - 0.060), 0.007);
  if (z < -0.6 && z > -1.45 && y > 0.5 && x < 0.3) f = cut(f, max(engine(x, z), -s - 0.215), 0.006);
  if (x > 0.65 && z < -0.33 && z > -0.85) f = cut(f, max(gulp(z, y), -s - gulpDeep(z)), 0.006);
  if (z < -1.4 && y > 0.55 && x < 0.3) f = cut(f, max(slot(x, z), -s - 0.040), 0.004);
  if (z < -1.8) f = cut(f, max(tailBox(x, y), -s - 0.055), 0.006);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[0.400, 0.600], [0.440, 0.42], [0.385, 0.150]], [[0.385, 0.150], [-0.280, 0.146]], [[-0.280, 0.146], [-0.420, 0.34], [-0.505, 0.60], [-0.625, 0.780], [-0.560, 0.878]], [[-0.560, 0.878], [-0.25, 0.930], [-0.010, 0.916]], [[-0.010, 0.916], [0.170, 0.800], [0.310, 0.690], [0.400, 0.600]]], [0.06, 0.06, 0.05, 0.05, 0.02]);
const free = (x, y, z) => (x > 0.62 ? step5(0.010, 0.013, gulp(z, y)) : 1), lines = [
  { kind: 'gap', width: 0.9, g: (x, y, z) => (x > 0.3 && z < 0.55 && z > -0.72 ? door(z, y) : FAR), mask: free },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z < 1.13 && z > 0.6 && y > 0.12 ? z - 0.905 + 0.10 * x * x : FAR), mask: (x, y) => step5(0.128, 0.130, y) },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z < -0.55 && z > -0.75 ? z + 0.640 - 0.06 * x * x : FAR), mask: (x, y, z) => step5(0.0, 0.004, x > 0.3 ? door(z, y) : 1) * step5(0.128, 0.130, y) * free(x, y, z) },
];
// ---------- roundels ----------
const disc = circle(-0.045, 0.400, 0.158, 90), noseDisc = circle(0, 1.690, 0.128, 90), white = (x, y, z) => min(x > 0.6 && abs(z) < 0.3 ? disc(z, y) : 1, z > 1.5 && y > 0.3 ? noseDisc(x, z) : 1);

// ---------- parts ----------
function glazing() { const b = new Bag(); framed(b, 'blackPlastic', skin, SIDE, sideGlass, 0.016, 0.0028, { lift: -0.0008 }); framed(b, 'chrome', skin, LV, cover, 0.0085, 0.0040, { lift: -0.0006, every: 1 }); for (const a of [0, 1, 2, 3, 4, 5]) { const t = a / 6 * 2 * PI + 0.3, c = [Math.sin(t) * 0.100, Math.cos(t) * 0.158 + 0.014], q = seat(skin, LV, ...c); b.lathe('steel', frame(q.p, q.n), [[-0.001, 0.0036], [0.0032, 0.0034], [0.0040, 0.0020], [0.0041, 0.0003]], 10); } return b.done(); }
function screens() { const b = new Bag(); framed(b, 'blackPlastic', skin, SCREEN, screen, 0.018, 0.0030, { lift: -0.0008 }); wiper(b, skin, SCREEN, [0.06, 0.004], [0.150, 0.230], [0.020, 0.115], [0.255, 0.330]); framed(b, 'steel', skin, TOP, engine, 0.013, 0.0030, { lift: -0.0006 }); for (const [x, z] of [[-0.224, -0.80], [0.224, -0.80], [-0.214, -1.05], [0.214, -1.05], [-0.206, -1.28], [0.206, -1.28]]) { const q = seat(skin, TOP, x, z); b.lathe('steel', frame(off(q.p, q.n, 0.002), q.n), [[-0.001, 0.0042], [0.0025, 0.0040], [0.0034, 0.0022], [0.0035, 0.0003]], 10); } return b.done(); }
function lamps() { const b = new Bag(); LAMPS.forEach((L, i) => roundLamp(b, frame(L.o, L.a), L.r, { ring: 0.0065, dome: 0.014, deep: 0.042, back: 0.045, bulbR: 0.25, glass: i ? 'lens' : 'lens' })); const q = seat(skin, SIDE, 1.735, 0.300), F = frame(off(q.p, q.n, 0.001), q.n); roundLamp(b, F, 0.0190, { ring: 0.0045, dome: 0.009, deep: 0, glass: 'amber' }); return b.done(); }
function face() {
  const b = new Bag(), Z = (x, y) => 1.945 - 0.20 * x * x; wireMesh(b, 'mesh', mouth, (u, v, h) => [u, v, Z(u, v) + h], [0, 0, 1], { pitch: 0.0165, r: 0.0012, sides: 4 }); framed(b, 'chrome', skin, FRONT, mouth, 0.009, 0.0045, { lift: -0.0015, side: 0.001 });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const x = 0.105 + k * 0.052, zs = range(1.20, 1.52, 60).filter(z => outlet(x, z) < 0.003); if (zs.length > 3) b.sweep('paint', [zs[0], (zs[0] + zs.at(-1)) / 2, zs.at(-1)].map(z => { const q = drop(skin, [x, 1.4, z], [0, -1, 0]); return { p: [s * x, q.p[1] - 0.020, z], n: [0, 1, 0] }; }), rect(0.0035, 0.034, 0.0012, 1)); }
  for (const [x, z] of [[-0.42, 1.10], [0.42, 1.10], [-0.30, 1.735], [0.30, 1.735]]) { const q = seat(skin, TOP, x, z), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.002, 0.0135], [0.0022, 0.0130], [0.0035, 0.0100], [0.0035, 0.0045], [0.010, 0.0040], [0.0115, 0.0004]], 20); } return b.done();
}
function trumpets() { // two rows of six, mouths just below the clear cover
  const b = new Bag(); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) {
    const z = -0.785 - k * 0.0985, x = 0.092, top = drop(skin, [x, 1.4, z], [0, -1, 0]).p[1] - 0.030, F = frame([s * x, top, z], unit([s * 0.10, 1, 0.02])), L = min(0.165, top - 0.615); b.lathe('chrome', F, [[-L, 0.0185], [-0.080, 0.0195], [-0.045, 0.0225], [-0.022, 0.0280], [-0.008, 0.0355], [-0.0015, 0.0385], [0, 0.0372], [-0.0025, 0.0345], [-0.012, 0.0285], [-0.028, 0.0215], [-0.050, 0.0180], [-0.10, 0.0170]], 34); b.lathe('gap', F, [[-0.095, 0.0171], [-0.100, 0.0004]], 20);
    b.tube('steel', [F.at(s * 0.020, 0, -0.095), [s * 0.158, top - 0.105, z]], 0.0042, { sides: 8, up: [0, 0, 1] });
  } const y = z => drop(skin, [0.158, 1.4, z], [0, -1, 0]).p[1] - 0.128; b.tube('steel', range(-0.75, -1.32, 10).map(z => [s * 0.160, y(z), z]), 0.0085, { sides: 12, up: [0, 1, 0] }); b.sweep('caliper', range(-0.735, -1.335, 16).map(z => ({ p: [s * 0.178, y(z) - 0.050, z], n: unit([s * 0.5, 1, 0]) })), rect(0.085, 0.034, 0.012, 3)); for (let k = 0; k < 7; k++) b.lathe('steel', frame([s * 0.186, y(-0.77 - k * 0.088) - 0.031, -0.77 - k * 0.088], unit([s * 0.5, 1, 0])), [[-0.002, 0.0062], [0.004, 0.0060], [0.0045, 0.0004]], 8); }
  return b.done();
}
function numbers() {
  const b = new Bag(); for (const s of [1, -1]) { const V = { ...SIDE, from: (u, v) => [1.35 * s, v, u], dir: [-s, 0, 0] }; b.text('blackPlastic', '12', 0.150, writing(skin, V, -0.045, 0.400), { weight: 0.18, track: 0.24, relief: 0.0020 }); } b.text('blackPlastic', '12', 0.122, writing(skin, TOP, 0, 1.690, [0, 0, -1]), { weight: 0.18, track: 0.24, relief: 0.0020 }); return b.done();
}
function furniture() {
  const b = new Bag(), f = seat(skin, TOP, 0.660, 0.880); bulletMirror(b, f, [0.735, 0.800, 0.860], { r: 0.043, long: 0.074, flat: 0.92, stem: 0.0050, mat: 'paint', stemMat: 'chrome' }); const q = seat(skin, SIDE, -0.330, 0.600), F = frame(q.p, q.n); b.slab('blackPlastic', rect(0.070, 0.020, 0.009, 4), (u, v, h) => F.at(u, v, h), -0.004, 0.003, 0.0012); return b.done();
}
function filler() { const b = new Bag(), q = seat(skin, TOP, 0.560, -0.700), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.004, 0.050], [0.004, 0.050], [0.009, 0.046], [0.020, 0.043], [0.024, 0.038], [0.025, 0.020], [0.026, 0.0004]], 40); for (const s of [1, -1]) b.sweep('chrome', range(0, 1, 6).map(t => ({ p: F.at(s * (0.022 + 0.034 * t), 0, 0.028 - 0.012 * t), n: F.z })), rect(0.015, 0.006, 0.002, 1), { scale: t => 1 - 0.35 * t }); return b.done(); }
function tail() {
  const b = new Bag(); for (const [x, y, r, glass] of [[0.585, 0.560, 0.0420, 'lightRed'], [0.485, 0.560, 0.0360, 'amber']]) { const q = drop(skin, [x, y, -2.6], [0, 0, 1]), F = frame([x, y, q.p[2] + 0.028], [0.06, 0.05, -1]); b.lathe('chrome', F, [[-0.040, r + 0.007], [0.010, r + 0.007], [0.015, r + 0.004], [0.013, r * 0.98]], 36); b.lathe(glass, F, range(0, 1, 12).map((t, i) => [0.013 + 0.016 * (1 - (1 - t) ** 2) ** 0.8 + (i % 2 && i < 12 ? 0.0011 : 0), max(r * 0.98 * (1 - t), 0.0004)]), 36); } return b.done();
}
function rear() {
  const b = new Bag(), Z = (x, y) => (drop(skin, [x, min(0.655, max(0.35, y)), -2.6], [0, 0, 1])?.p[2] ?? -2.0) + 0.022; wireMesh(b, 'mesh', tailBox, (u, v, h) => [u, v, Z(u, v) - h], [0, 0, -1], { pitch: 0.021, r: 0.0015, sides: 4 }); framed(b, 'steel', skin, REAR, tailBox, 0.009, 0.0030, { lift: -0.001 });
  b.text('chrome', 'ARASHI', 0.026, writing(skin, REAR, 0, 0.700), { track: 0.72, weight: 0.13, slant: 0.22, relief: 0.0026 }); for (const [x, y] of [[-0.215, 0.292], [-0.115, 0.292], [0.115, 0.292], [0.215, 0.292]]) pipe(b, frame([x, y, -2.185], [0, 0.10, -1]), 0.0380, { long: 0.42, flare: 0.010, mat: 'steel' }); return b.done();
}
const paint = (x, y, z) => -skin(x, y, z) - 0.0115;

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.06, -2.2, 1.02, 1.09, 2.2], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, limit: half((x, y, z) => (abs(white(x, y, z)) < 0.018 ? 0.014 : 0.09)), slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.14, 0.10, y)), lines,
    zones: [['paint2', half((x, y, z) => max(paint(x, y, z), white(x, y, z)))], ['paint', half(paint)], ['paint', half((x, y, z) => max(gulp(z, y) - 0.02, -skin(x, y, z) - 0.070, 0.65 - x, abs(z + 0.6) - 0.3))], ['paint', half((x, y, z) => max(inCover(x, y, z) - 0.03, 1.30 - z))], ['alcantara', half((x, y, z) => max(0.115 - y, z - 0.92, -0.60 - z, 0.50 - y + 3 * step5(0.4, 0.6, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0046), box: [-0.064, 0.60, -0.66, 0.76, 1.05, 0.88], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  patch('covers', skin, 0.0015, [0.36, 0.30, 1.40, 0.82, 0.66, 1.95], [['lens', (x, y, z) => inCover(x, y, z) - 0.003]]), patch('bonnet', skin, 0.0012, [-0.064, 0.72, -1.42, 0.28, 0.98, -0.62], [['lens', (x, y, z) => engine(x, z) - 0.004]]),
  { name: 'glazing', mesh: glazing, mirror: true }, { name: 'screens', mesh: screens }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'face', mesh: face }, { name: 'trumpets', mesh: trumpets }, { name: 'numbers', mesh: numbers }, { name: 'furniture', mesh: furniture, mirror: true }, { name: 'filler', mesh: filler }, { name: 'tail', mesh: tail, mirror: true }, { name: 'rear', mesh: rear }, ...starWheel(S),
];
