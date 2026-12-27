// Yaiba: glass, ducts, slats and lamps on the folded skin.
import { abs, cut, max, min, mix, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, FRONT, poly, range, REAR, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { Bag, bladeMirror, boxLamp, frame, framed, numberPlate, patch, pipe, plateFrame, rect, seat, slats, strip, wiper, writing } from '../../kit/trim.js';
import { dialWheel } from '../../kit/wheels.js';
import { archF, archR, roofY, skin, troughW } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- windows ----------
const SCREEN = slope(21.8, 0.700, 0.900);
const screen = edges([[[-0.615, 0.090], [0, 0.012], [0.615, 0.090]], [[0.615, 0.090], [0.455, 0.835]], [[0.455, 0.835], [0, 0.862], [-0.455, 0.835]], [[-0.455, 0.835], [-0.615, 0.090]]], [0.04, 0.05, 0.05, 0.04]);
const sideGlass = edges([[[0.525, 0.772], [0.1, 0.780], [-0.470, 0.794]], [[-0.470, 0.794], [-0.505, 0.895], [-0.480, 0.988]], [[-0.480, 0.988], [-0.2, 1.000], [-0.015, 0.986]], [[-0.015, 0.986], [0.25, 0.882], [0.525, 0.772]]], [0.02, 0.03, 0.05, 0.02]);
const windows = (x, y, z) => min(z > 0 && z < 1 && y > 0.66 ? screen(...SCREEN.to(x, y, z)) : 1, x > 0.4 && y > 0.73 && z < 0.75 && z > -0.55 ? sideGlass(z, y) : 1);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.026 + 0.05 * step5(0.86, 0.74, y), 0.16 - y, z - 0.93, mix(-0.80, -0.56, step5(0.44, 0.60, x)) - z);
const deckY = z => 0.800 - 0.03 * step5(-0.9, -1.9, z), trough = (x, y, z) => max(x - troughW(z), deckY(z) - y, z + 0.845, -1.985 - z);
const gill = poly([[-0.605, 0.806, 0.012], [-0.640, 0.984, 0.012], [-0.900, 0.958, 0.02], [-1.075, 0.842, 0.012]], 0.012);
const naca = edges([[[0.060, 0.480], [-0.14, 0.492], [-0.32, 0.528], [-0.505, 0.566]], [[-0.505, 0.566], [-0.455, 0.372]], [[-0.455, 0.372], [-0.30, 0.408], [-0.13, 0.456], [0.060, 0.480]]], [0.006, 0.006, 0.004]), nacaDeep = z => 0.105 * step5(0.10, -0.62, z);
const lampBox = poly([[0.405, 0.268, 0.012], [0.700, 0.274, 0.02], [0.722, 0.352, 0.012], [0.405, 0.352, 0.012]], 0.012), scoop = poly([[0, 0.228, 0], [0.345, 0.232, 0.02], [0.345, 0.312, 0.02], [0, 0.312, 0], [-0.345, 0.312, 0.02], [-0.345, 0.232, 0.02]], 0.014);
const tailBox = poly([[-0.735, 0.520, 0.02], [0.735, 0.520, 0.02], [0.800, 0.722, 0.02], [-0.800, 0.722, 0.02]], 0.014);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.1 && z < 1 && z > -0.9) f = cut(f, cavity(x, y, z, s), 0.005);
  if (y > 0.7) f = cut(f, max(windows(x, y, z), -s - 0.065), 0.003);
  if (z < -0.8 && y > 0.7 && x < 0.5) f = cut(f, trough(x, y, z), 0.010);
  if (x > 0.45 && y > 0.75 && z < -0.55) f = cut(f, max(gill(z, y), -s - 0.060), 0.004);
  if (x > 0.7 && z < 0.12 && z > -0.55) f = cut(f, max(naca(z, y), -s - nacaDeep(z)), 0.0035);
  if (x > 0.35) f = cut(f, min(well(archF, 0.52, x, y, z, s), well(archR, 0.52, x, y, z, s)), 0.006);
  if (z > 1.6 && y < 0.4) f = cut(f, max(min(lampBox(x, y), scoop(x, y)), -s - 0.075), 0.004);
  if (z < -1.7 && y > 0.45) f = cut(f, max(tailBox(x, y), -s - 0.034), 0.005);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[0.735, 0.758], [0.800, 0.56], [0.700, 0.222]], [[0.700, 0.222], [-0.330, 0.216]], [[-0.330, 0.216], [-0.520, 0.46], [-0.575, 0.786]], [[-0.575, 0.786], [0.1, 0.762], [0.735, 0.758]]], [0.05, 0.05, 0.01, 0.02]);
const lid = poly([[-0.590, 1.030, 0.03], [0.590, 1.030, 0.03], [0.545, 1.415, 0.03], [-0.545, 1.415, 0.03]], 0.02), eye = poly([[0.330, 1.505, 0.015], [0.690, 1.505, 0.02], [0.640, 1.760, 0.02], [0.330, 1.760, 0.015]], 0.015);
const hatch = edges([[[0.455, -0.70], [0.440, -1.40], [0.420, -1.945]], [[0.420, -1.945], [-0.420, -1.945]], [[-0.420, -1.945], [-0.440, -1.40], [-0.455, -0.70]], [[-0.455, -0.70], [0.455, -0.70]]], [0.02, 0.02, 0.02, 0.02]);
const lines = [
  { kind: 'gap', width: 0.9, g: (x, y, z) => (x > 0.6 && z < 0.9 && z > -0.7 && y < 0.80 ? door(z, y) : FAR) },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z > 0.95 && y > 0.45 ? lid(x, z) : FAR) }, { kind: 'gap', width: 0.9, g: (x, y, z) => (z > 1.3 && y > 0.40 ? eye(x, z) : FAR) },
  { kind: 'gap', width: 0.9, g: (x, y, z) => (z < -0.65 && y > 0.7 ? hatch(x, z) : FAR), mask: (x, y, z) => step5(-1.93, -1.92, z) },
];

// ---------- parts ----------
function frames() { const b = new Bag(); framed(b, 'blackPlastic', skin, SIDE, sideGlass, 0.017, 0.0028, { lift: -0.0008 }); strip(b, 'blackPlastic', skin, SIDE, [[0.265, 0.868], [-0.10, 0.876], [-0.500, 0.886]], 30, 0.013, 0.0028, { lift: -0.003 }); return b.done(); }
function front() {
  const b = new Bag(); framed(b, 'blackPlastic', skin, SCREEN, screen, 0.020, 0.0030, { lift: -0.0008 }); wiper(b, skin, SCREEN, [0.02, -0.035], [0.20, 0.120], [-0.20, 0.050], [0.52, 0.150]);
  for (let k = 0; k < 4; k++) { const y = 0.243 + k * 0.019, l = range(-0.345, 0.345, 14).filter(x => scoop(x, y) < 0.002).map(x => { const q = drop(skin, [x, y, 2.8], [0, 0, -1]); return off(q.p, q.n, -0.022); }); slats(b, 'blackPlastic', [l], 0.030, 0.0035, 18); }
  b.mark('emblem', 0.0300, writing(skin, TOP, 0, 1.905, [0, 0, 1]), 0.0020); return b.done();
}
function lamps() { // two square eyes and an amber corner behind one pane
  const b = new Bag(); for (const x of [0.462, 0.560]) { const q = drop(skin, [x, 0.312, 2.8], [0, 0, -1]), F = frame(off(q.p, q.n, -0.020), [0, -0.05, 1]); boxLamp(b, F, 0.088, 0.068); }
  framed(b, 'blackPlastic', skin, FRONT, lampBox, 0.009, 0.0028, { lift: -0.001, every: 1 }); return b.done();
}
function gills() { // slats in the opening behind the door
  const b = new Bag(); for (let k = 0; k < 6; k++) { const y = 0.832 + k * 0.0265, zs = range(-0.58, -1.12, 60).filter(z => gill(z, y) < 0.004), l = [zs[0], zs[Math.floor(zs.length / 2)], zs.at(-1)].map(z => { const q = seat(skin, SIDE, z, y); return off(q.p, q.n, -0.018); }); slats(b, 'paint2', [l], 0.040, 0.0045, -32); } return b.done();
}
function blinds() { // eight blades over the engine
  const b = new Bag(); for (let k = 0; k < 9; k++) { const z = -0.915 - k * 0.112, y = roofY(z) - 0.030 - 0.012 * step5(-0.9, -1.8, z), w = troughW(z) + 0.004, l = range(-w, w, 10).map(x => [x, y - 0.050 * x * x, z]); b.sweep('paint2', l.map(p => ({ p, n: unit([0, 1, 0.12]) })), [[-0.043, -0.012, 1], [-0.045, -0.006, 1], [0, 0.0045], [0.036, 0.0070], [0.041, 0.0040], [0.036, 0.0010], [0, -0.0035]]); }
  for (const s of [-1, 1]) b.sweep('blackPlastic', range(-0.90, -1.83, 12).map(z => ({ p: [s * 0.22, roofY(z) - 0.047 - 0.012 * step5(-0.9, -1.8, z), z], n: [0, 1, 0] })), rect(0.016, 0.012, 0.002, 1));
  b.surf('glass', (u, v) => [mix(-0.395, 0.395, u), mix(0.812, 1.008 - 0.05 * (2 * u - 1) ** 2 * 0.16, v), -0.838], 10, 3, [0, 0.9, 0]); return b.done();
}
function tail() {
  const b = new Bag(), back = (x, y, d) => { const q = drop(skin, [x, y, -2.8], [0, 0, 1]); return off(q.p, q.n, d); }, y0 = 0.556, y1 = 0.688, cell = (m, a, c, u, v) => b.slab(m, rect(c - a - 0.006, v - u - 0.006, 0.006, 3).map(([p, q]) => [p + (a + c) / 2, q + (u + v) / 2]), (x, y, h) => back(x, y, -0.034 + h), 0, 0.020, 0.004);
  const ribs = (m, a, c) => { for (let k = 0; k < 7; k++) { const y = y0 + 0.012 + k * (y1 - y0 - 0.024) / 6; b.sweep(m, range(a + 0.008, c - 0.008, 6).map(x => ({ p: back(x, y, -0.0142), n: unit([0, 0.25, -1]) })), [[-0.0055, 0], [0, 0.0038], [0.0055, 0]], { open: true }); } };
  for (const [m, a, c] of [['lightRed', 0.360, 0.500], ['lightRedOff', 0.500, 0.605], ['amber', 0.605, 0.715]]) { cell(m, a, c, y0, y1); ribs(m, a, c); }
  framed(b, 'blackPlastic', skin, REAR, tailBox, 0.010, 0.004, { lift: -0.001 }); return b.done();
}
function rear() { const b = new Bag(); numberPlate(b, plateFrame(skin, 0.622, -0.016), '07-73', '330'); b.text('chrome', 'YAIBA', 0.024, writing(skin, REAR, 0.560, 0.772), { track: 0.6, weight: 0.13, slant: 0.24, relief: 0.0026 }); for (const x of [-0.205, -0.115, 0.115, 0.205]) pipe(b, frame([x, 0.300, -1.985], [0, -0.03, -1]), 0.0330, { long: 0.26, flare: 0.002 }); return b.done(); }
function mirrors() { const b = new Bag(); bladeMirror(b, seat(skin, SIDE, 0.560, 0.752), [0.925, 0.862, 0.500], { a: 0.078, h: 0.046, d: 0.070, mat: 'paint', arm: [0.034, 0.010] }); return b.done(); }
function handle() { const b = new Bag(), q = seat(skin, SIDE, -0.44, 0.728); b.lathe('blackPlastic', frame(q.p, q.n), [[-0.004, 0.0165], [0.002, 0.0165], [0.003, 0.0145], [0.001, 0.0135]], 24); b.lathe('chrome', frame(q.p, q.n), [[0.001, 0.0125], [0.0022, 0.0115], [0.0024, 0.0004]], 20); return b.done(); }
const paint = (x, y, z) => -skin(x, y, z) - 0.0115;

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.08, -2.2, 1.02, 1.15, 2.2], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.17, 0.12, y)), lines,
    zones: [['paint2', half((x, y, z) => max(paint(x, y, z), y - 0.196))], ['paint', half(paint)], ['paint', half((x, y, z) => max(naca(z, y) - 0.02, -skin(x, y, z) - 0.055, 0.7 - x, abs(z + 0.25) - 0.4))], ['paint', half((x, y, z) => max(trough(x, y, z) - 0.012, 0.862 - y, z + 0.86))], ['alcantara', half((x, y, z) => max(0.15 - y, z - 0.97, -0.83 - z, 0.56 - y + 3 * step5(0.5, 0.7, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0048), box: [-0.064, 0.66, -0.60, 0.88, 1.12, 1.05], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.09, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  patch('lens', skin, 0.0030, [0.36, 0.24, 1.70, 0.76, 0.38, 2.12], [[null, (x, y) => abs(x - 0.622) - 0.002], ['lens', (x, y) => max(lampBox(x, y) - 0.002, x - 0.622)], ['amber', (x, y) => lampBox(x, y) - 0.002]]),
  { name: 'frames', mesh: frames, mirror: true }, { name: 'front', mesh: front }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'gills', mesh: gills, mirror: true }, { name: 'blinds', mesh: blinds }, { name: 'tail', mesh: tail, mirror: true }, { name: 'rear', mesh: rear }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'handle', mesh: handle, mirror: true },
  ...dialWheel(S),
];
