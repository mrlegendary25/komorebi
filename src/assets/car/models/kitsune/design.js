// Kitsune: glass, lamps, wing and the painting. The white car wears the mask of a shrine fox: red corners of the eyes, a flame on the brow, a rising sun on the doors, and nine tails that sweep over the rear wheels.
import { abs, cut, max, min, mix, PI, sin, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { brush, circle, drop, edges, FRONT, poly, range, REAR, sample, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { Bag, bladeMirror, boxLamp, frame, framed, numberPlate, patch, pipe, plateFrame, rect, ring, seat, slats, strip, wiper, writing } from '../../kit/trim.js';
import { rallyWheel } from '../../kit/wheels.js';
import { archF, archR, roofY, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- windows ----------
const SCREEN = slope(35.7, 0.802, 0.800), BACK = slope(39.8, 1.245, -1.275, false);
const screen = edges([[[-0.615, 0.155], [0, 0.036], [0.615, 0.155]], [[0.615, 0.155], [0.520, 0.725]], [[0.520, 0.725], [0, 0.760], [-0.520, 0.725]], [[-0.520, 0.725], [-0.615, 0.155]]], [0.04, 0.05, 0.05, 0.04]);
const back = edges([[[-0.500, 0.000], [0, 0.020], [0.500, 0.000]], [[0.500, 0.000], [0.560, -0.440]], [[0.560, -0.440], [0, -0.475], [-0.560, -0.440]], [[-0.560, -0.440], [-0.500, 0.000]]], [0.05, 0.05, 0.05, 0.05]);
const front = edges([[[0.500, 0.876], [0.1, 0.884], [-0.420, 0.892]], [[-0.420, 0.892], [-0.405, 1.214]], [[-0.405, 1.214], [-0.15, 1.216], [0.070, 1.184]], [[0.070, 1.184], [0.27, 1.040], [0.500, 0.876]]], [0.02, 0.02, 0.05, 0.02]), quarter = edges([[[-0.500, 0.893], [-0.85, 0.900], [-1.230, 0.910]], [[-1.230, 0.910], [-1.020, 1.176]], [[-1.020, 1.176], [-0.80, 1.202], [-0.485, 1.213]], [[-0.485, 1.213], [-0.500, 0.893]]], [0.03, 0.05, 0.02, 0.02]);
const windows = (x, y, z) => min(z > 0 && z < 0.95 && y > 0.78 ? screen(...SCREEN.to(x, y, z)) : 1, x > 0.4 && y > 0.8 && z < 0.55 && z > -1.3 ? min(front(z, y), quarter(z, y)) : 1, z < -1.1 && y > 0.8 ? back(...BACK.to(x, y, z)) : 1);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.026 + 0.05 * step5(0.98, 0.84, y), 0.23 - y, z - 0.86, -1.62 - z);
const eye = poly([[0.405, 0.528, 0.02], [0.690, 0.558, 0.03], [0.735, 0.642, 0.02], [0.420, 0.612, 0.03]], 0.012), grille = poly([[-0.350, 0.540, 0.02], [0.350, 0.540, 0.02], [0.338, 0.612, 0.02], [-0.338, 0.612, 0.02]], 0.016);
const intake = poly([[-0.400, 0.262, 0.03], [0.400, 0.262, 0.03], [0.440, 0.402, 0.03], [-0.440, 0.402, 0.03]], 0.02), duct = circle(0.605, 0.335, 0.058), gill = poly([[0.762, 0.330, 0.012], [0.845, 0.330, 0.012], [0.862, 0.560, 0.012], [0.800, 0.600, 0.012]], 0.012), scoop = poly([[-0.705, 0.300, 0.012], [-0.782, 0.300, 0.012], [-0.822, 0.655, 0.012], [-0.735, 0.560, 0.012]], 0.012), vent = poly([[0.140, 1.130, 0.02], [0.480, 1.130, 0.02], [0.455, 1.380, 0.02], [0.155, 1.400, 0.02]], 0.016);
const lampR = poly([[0.420, 0.622, 0.015], [0.735, 0.622, 0.02], [0.735, 0.775, 0.02], [0.420, 0.775, 0.015]], 0.012);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.1 && z < 1 && z > -1.7) f = cut(f, cavity(x, y, z, s), 0.005);
  if (y > 0.8) f = cut(f, max(windows(x, y, z), -s - 0.065), 0.003);
  if (x > 0.35) f = cut(f, min(well(archF, 0.54, x, y, z, s), well(archR, 0.54, x, y, z, s)), 0.006);
  if (z > 1.55 && y < 0.7) f = cut(f, max(min(eye(x, y), grille(x, y)), -s - 0.070), 0.004);
  if (z > 1.60 && y < 0.45) f = cut(f, max(min(intake(x, y), duct(x, y)), -s - 0.110), 0.008);
  if (x > 0.7 && z > 0.7 && z < 0.9) f = cut(f, max(gill(z, y), -s - 0.05), 0.004);
  if (x > 0.7 && z < -0.65 && z > -0.9) f = cut(f, max(scoop(z, y), -s - 0.09), 0.006);
  if (z > 1.05 && z < 1.5 && y > 0.6) f = cut(f, max(vent(x, z), -s - 0.045), 0.005);
  if (z < -1.6 && y > 0.55 && x > 0.3) f = cut(f, max(lampR(x, y), -s - 0.024), 0.003);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[0.608, 0.860], [0.640, 0.56], [0.604, 0.256]], [[0.604, 0.256], [-0.375, 0.250]], [[-0.375, 0.250], [-0.455, 0.50], [-0.458, 0.878]], [[-0.458, 0.878], [0.1, 0.868], [0.608, 0.860]]], [0.05, 0.05, 0.01, 0.01]);
const bonnet = edges([[[-0.640, 0.790], [-0.640, 1.25], [-0.610, 1.640]], [[-0.610, 1.640], [0, 1.700], [0.610, 1.640]], [[0.610, 1.640], [0.640, 1.25], [0.640, 0.790]], [[0.640, 0.790], [0, 0.862], [-0.640, 0.790]]], [0.05, 0.05, 0.04, 0.04]), hatch = poly([[-0.655, 0.590, 0.03], [0.655, 0.590, 0.03], [0.655, 0.852, 0.01], [-0.655, 0.852, 0.01]], 0.02);
const lines = [
  { kind: 'gap', width: 0.9, g: (x, y, z) => (x > 0.6 && z < 0.75 && z > -0.55 && y < 0.90 ? door(z, y) : FAR) }, { kind: 'gap', width: 0.9, g: (x, y, z) => (z > 0.74 && y > 0.6 ? bonnet(x, z) : FAR) }, { kind: 'gap', width: 0.9, g: (x, y, z) => (z < -1.6 && y > 0.5 && y < 0.875 ? hatch(x, y) : FAR) },
];
// ---------- the painting ----------
const flame = (a, b) => t => max(a * step5(0, b, t) * (1 - t) ** 0.75, 0.011), tails = range(0, 8, 8).map(k => { const a = k / 8, e = [mix(-2.12, -0.80, a ** 0.85), mix(0.40, 1.13, a ** 0.55)], m = [mix(-1.15, -0.62, a), mix(0.300, 0.735, a ** 0.9)], c = [mix(-1.75, -0.78, a ** 0.95), mix(0.335, 1.06, a ** 0.66)]; return brush([[-0.10 - 0.02 * k, 0.232], [mix(-0.55, -0.40, a), mix(0.245, 0.40, a)], m, c, e], flame(0.080, 0.42), 44); });
const sun = circle(0.130, 0.560, 0.165, 90), brow = [brush([[0, 1.680], [0, 1.40], [0, 0.940]], flame(0.100, 0.35)), brush([[0.062, 1.640], [0.098, 1.46], [0.080, 1.24], [0.118, 1.00]], flame(0.044, 0.35))];
const corner = brush([[0.345, 0.500], [0.520, 0.512], [0.700, 0.540], [0.800, 0.640], [0.880, 0.760]], t => 0.050 * step5(0, 0.25, t) * (1 - t) ** 0.6);
const root = edges([[[0.60, 0.236], [0.05, 0.237], [-0.22, 0.262], [-0.42, 0.350], [-0.560, 0.520]], [[-0.560, 0.520], [-0.720, 0.420]], [[-0.720, 0.420], [-0.720, 0.12]], [[-0.720, 0.12], [0.60, 0.12]]], [0.01, 0.02, 0, 0]);
const side = (z, y) => { let d = min(sun(z, y), root(z, y)); if (z < 0) for (const t of tails) d = min(d, t(z, y)); return d; };
const red = (x, y, z) => { let d = 1; if (x > 0.52 && z < 0.62) d = side(z, y); if (z > 0.85 && y > 0.6) d = min(d, brow[0](x, z), brow[1](x, z)); if (z > 1.45) d = min(d, corner(x, y)); return d; };

// ---------- parts ----------
function glazing() { const b = new Bag(); for (const w of [front, quarter]) framed(b, 'blackPlastic', skin, SIDE, w, 0.017, 0.0028, { lift: -0.0008 }); strip(b, 'blackPlastic', skin, SIDE, [[-0.452, 0.886], [-0.445, 1.05], [-0.438, 1.215]], 16, 0.058, 0.0022, { lift: -0.0010 }); return b.done(); }
function screens() { const b = new Bag(); framed(b, 'blackPlastic', skin, SCREEN, screen, 0.021, 0.0030, { lift: -0.0008 }); framed(b, 'blackPlastic', skin, BACK, back, 0.020, 0.0030, { lift: -0.0008 }); wiper(b, skin, SCREEN, [0.12, -0.028], [0.30, 0.150], [0.04, 0.110], [0.545, 0.185]); wiper(b, skin, SCREEN, [-0.42, -0.010], [-0.24, 0.160], [-0.50, 0.110], [-0.02, 0.180]); wiper(b, skin, BACK, [0, -0.505], [-0.18, -0.400], [-0.36, -0.420], [0.05, -0.395]); return b.done(); }
function lamps() {
  const b = new Bag(); for (const [x, y] of [[0.485, 0.572], [0.612, 0.590]]) { const q = drop(skin, [x, y, 2.5], [0, 0, -1]); boxLamp(b, frame(off(q.p, q.n, -0.018), [0.05, 0.02, 1]), 0.112, 0.074, { deep: 0.040, light: 0.50 }); }
  framed(b, 'blackPlastic', skin, FRONT, eye, 0.011, 0.0035, { lift: -0.001, every: 1 });
  const d = seat(skin, FRONT, 0.605, 0.335), F = frame(off(d.p, [0, 0, 1], -0.018), [0.03, 0, 1]); b.lathe('blackPlastic', F, [[-0.05, 0.060], [0.004, 0.060], [0.008, 0.056], [0.004, 0.051]], 36); b.lathe('chrome', F, range(0, 1, 6).map(t => [0.002 - 0.040 * sin(t * PI / 2), 0.052 * Math.cos(t * PI / 2 * 0.94)]), 32); b.lathe('lightWhite', F, range(0, 1, 5).map(t => [-0.026 + 0.012 * sin(t * PI / 2), 0.013 * Math.cos(t * PI / 2) + 0.0003]), 20); b.lathe('lens', F, range(0, 1, 6).map(t => [0.004 + 0.010 * (1 - (1 - t) ** 2), max(0.052 * (1 - t), 0.0003)]), 32); return b.done();
}
function face() {
  const b = new Bag(), Z = (x, y, d) => { const q = drop(skin, [x, y, 2.5], [0, 0, -1]); return off(q.p, q.n, d); }; for (let k = 0; k < 5; k++) { const y = 0.550 + k * 0.0128, l = range(-0.350, 0.350, 16).filter(x => grille(x, y) < 0.002).map(x => Z(x, y, -0.020)); slats(b, 'blackPlastic', [l], 0.030, 0.0030, 12); }
  for (let k = 0; k < 6; k++) { const y = 0.278 + k * 0.022, l = range(-0.445, 0.445, 16).filter(x => intake(x, y) < 0.002).map(x => Z(x, y, -0.050)); slats(b, 'blackPlastic', [l], 0.026, 0.0030, 20); }
  framed(b, 'blackPlastic', skin, FRONT, grille, 0.010, 0.0035, { lift: -0.001 }); const c = Z(0, 0.576, -0.002), F = frame(c, [0, 0.1, 1]); b.lathe('chrome', F, [[-0.02, 0.0345], [0.003, 0.0345], [0.006, 0.0325], [0.006, 0.0290, 1], [0.004, 0.0285]], 40); b.lathe('paint2', F, [[0.004, 0.0288], [0.0058, 0.016], [0.0064, 0.0004]], 36); b.mark('emblem', 0.0205, (x, y) => ({ p: F.at(x, y, 0.0060), n: F.z }), 0.0016);
  // Black splitter under the bumper, a red hook to be pulled out of the snow by.
  b.sweep('blackPlastic', range(-0.80, 0.80, 40).map(x => { const q = drop(skin, [x, 0.245, 2.6], [0, 0, -1]) || { p: [x, 0.245, 1.4] }; return { p: [x, 0.196, q.p[2] - 0.055], n: [0, 1, 0] }; }), [[-0.085, 0.004], [-0.070, 0.010], [0.10, 0.012], [0.10, -0.010], [-0.060, -0.008]]); b.sweep('paint2', range(0, 1, 16).slice(0, -1).map(t => ({ p: [-0.300 + 0.019 * Math.cos(t * 2 * PI), 0.222 + 0.026 * sin(t * 2 * PI), Z(-0.3, 0.262, 0)[2] + 0.012], n: [0, 0, 1] })), ring(0.0055, 8), { closed: true });
  return b.done();
}
function vents() { const b = new Bag(); for (let k = 0; k < 7; k++) { const z = 1.150 + k * 0.036, l = range(0.13, 0.49, 24).filter(x => vent(x, z) < 0.002).map(x => { const q = drop(skin, [x, 1.4, z], [0, -1, 0]); return off(q.p, q.n, -0.010); }); slats(b, 'blackPlastic', [l], 0.030, 0.0032, 26); } for (const [x, z] of [[0.44, 1.585]]) { const q = seat(skin, TOP, x, z), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.002, 0.0200], [0.0025, 0.0195], [0.0040, 0.0150], [0.0040, 0.0060], [0.014, 0.0052], [0.016, 0.0004]], 24); b.tube('steel', range(0, 1, 10).map(t => F.at(0.016 * Math.cos(t * 5), 0.016 * sin(t * 5), 0.010)), 0.0013, { sides: 5, up: F.z }); } return b.done(); }
function fins() { const b = new Bag(); for (let k = 0; k < 5; k++) { const y = 0.352 + k * 0.048, zs = range(0.74, 0.88, 30).filter(z => gill(z, y) < 0.002); if (zs.length > 2) slats(b, 'blackPlastic', [[zs[0], zs.at(-1)].map(z => { const q = seat(skin, SIDE, z, y); return off(q.p, q.n, -0.012); })], 0.034, 0.0035, -30); } for (let k = 0; k < 4; k++) { const y = 0.350 + k * 0.066, zs = range(-0.69, -0.84, 30).filter(z => scoop(z, y) < 0.002); if (zs.length > 2) slats(b, 'blackPlastic', [[zs[0], zs.at(-1)].map(z => { const q = seat(skin, SIDE, z, y); return off(q.p, q.n, -0.022); })], 0.036, 0.0035, 0); } return b.done(); }
function mirrors() { const b = new Bag(); bladeMirror(b, seat(skin, SIDE, 0.480, 0.868), [0.905, 0.945, 0.440], { a: 0.088, h: 0.056, d: 0.070, mat: 'paint', arm: [0.040, 0.012] }); return b.done(); }
function handle() { const b = new Bag(), q = seat(skin, SIDE, -0.345, 0.790), F = frame(q.p, q.n); b.slab('blackPlastic', rect(0.105, 0.030, 0.008, 4), (u, v, h) => F.at(u, v, h), -0.004, 0.006, 0.002); return b.done(); }
/** The rear wing: a red blade between two plates that stand on the shoulders of the car, a second one low over the lid. */
function wing() {
  const b = new Bag(), foil = [[-0.170, 0.000], [-0.160, 0.016], [-0.110, 0.027], [-0.030, 0.029], [0.070, 0.022], [0.150, 0.026], [0.160, 0.048], [0.166, 0.048], [0.165, 0.012], [0.070, 0.002], [-0.030, -0.008], [-0.120, -0.010]], plate = poly([[-1.490, 0.800, 0.01], [-1.975, 0.800, 0.03], [-2.075, 1.040, 0.03], [-2.060, 1.262, 0.03], [-1.690, 1.240, 0.05], [-1.610, 1.040, 0.10]], 0.02);
  b.sweep('paint2', range(-0.700, 0.700, 24).map(x => ({ p: [x, 1.188 + 0.016 * (1 - (x / 0.7) ** 2), -1.880], n: unit([0, 1, 0.12]) })), foil); b.sweep('paint2', range(-0.700, 0.700, 24).map(x => ({ p: [x, 0.940, -1.900], n: unit([0, 1, 0.30]) })), foil, { scale: () => [0.55, 0.7] });
  for (const s of [-1, 1]) { b.slab('paint', plate, (u, v, h) => [s * (0.700 + h - 0.02 * (v - 0.8)), v, u], -0.008, 0.009, 0.003, { back: true }); b.text('paint2', '9', 0.150, (x, y) => ({ p: [s * (0.709 - 0.02 * (y + 0.25)), 1.050 + y, -1.845 - s * x], n: [s, 0, 0] }), { weight: 0.17, relief: 0.0007 }); } return b.done();
}
function roof() { // scoop for the crew, aerial
  const b = new Bag(), y = (x, z) => roofY(z) - 0.075 * x * x, H = (u, v) => { const x = (u - 0.5) * 0.36, z = 0.030 - 0.400 * v, e = (1 - abs(2 * u - 1) ** 5) ** 0.6; return [x * (1 - 0.25 * v), y(x, z) + 0.066 * e * (1 - step5(0.35, 1, v)) - 0.002, z]; }; b.surf('blackPlastic', H, 28, 16, [0, 1.2, -0.2]); b.surf('gap', (u, v) => { const a = H(u, 0.03); return [a[0], mix(y(a[0], a[2]) - 0.001, a[1] - 0.003, v), a[2]]; }, 28, 1, [0, 1.35, -0.4]);
  const q = drop(skin, [0.18, 1.6, -0.95], [0, -1, 0]); b.lathe('blackPlastic', frame(q.p, q.n), [[-0.002, 0.017], [0.006, 0.015], [0.014, 0.0075], [0.020, 0.0004]], 18); b.tube('blackPlastic', sample([q.p, off(q.p, [0, 0.20, -0.10], 1), off(q.p, [0, 0.40, -0.27], 1)], 14), t => 0.0030 - 0.0018 * t, { sides: 6, up: [1, 0, 0] }); return b.done();
}
function tail() {
  const b = new Bag(), at = (x, y, d) => { const q = drop(skin, [x, y, -2.6], [0, 0, 1]); return off(q.p, q.n, d); }, cell = (m, a, c, u, v) => b.slab(m, rect(c - a - 0.006, v - u - 0.006, 0.006, 3).map(([p, q]) => [p + (a + c) / 2, q + (u + v) / 2]), (x, y, h) => at(x, y, -0.024 + h), 0, 0.021, 0.004), ribs = (m, a, c, u, v) => { for (let y = u + 0.012; y < v - 0.008; y += 0.0125) b.sweep(m, range(a + 0.008, c - 0.008, 6).map(x => ({ p: at(x, y, -0.0034), n: [0, 0.1, -1] })), [[-0.0045, 0], [0, 0.0032], [0.0045, 0]], { open: true }); };
  for (const [m, a, c, u, v] of [['lightRed', 0.425, 0.580, 0.627, 0.770], ['amber', 0.580, 0.730, 0.700, 0.770], ['lightRedOff', 0.580, 0.730, 0.627, 0.700]]) { cell(m, a, c, u, v); ribs(m, a, c, u, v); } framed(b, 'blackPlastic', skin, REAR, lampR, 0.011, 0.0035, { lift: -0.001, every: 1 }); return b.done();
}
function rear() {
  const b = new Bag(); numberPlate(b, plateFrame(skin, 0.690, 0.004), '09-86', '590'); b.text('blackPlastic', 'KITSUNE', 0.028, writing(skin, REAR, 0, 0.810), { track: 0.62, weight: 0.17, slant: 0.18, relief: 0.0022 }); pipe(b, frame([-0.430, 0.292, -1.965], [0, -0.04, -1]), 0.0420, { long: 0.24, flare: 0.002, mat: 'steel' });
  b.sweep('blackPlastic', range(-0.66, 0.66, 30).map(x => { const q = drop(skin, [x, 0.420, -2.6], [0, 0, 1]); return { p: q.p, n: q.n }; }), [[-0.030, -0.002], [-0.026, 0.007], [0.026, 0.007], [0.030, -0.002]], { open: true }); b.sweep('paint2', range(0, 1, 16).slice(0, -1).map(t => ({ p: [0.420 + 0.019 * Math.cos(t * 2 * PI), 0.300 + 0.026 * sin(t * 2 * PI), -1.965], n: [0, 0, -1] })), ring(0.0055, 8), { closed: true }); return b.done();
}
function numbers() { const b = new Bag(); for (const s of [1, -1]) { const V = { ...SIDE, from: (u, v) => [1.35 * s, v, u], dir: [-s, 0, 0] }; b.text('paint', '9', 0.205, writing(skin, V, 0.130, 0.560), { weight: 0.165, relief: 0.0020 }); } return b.done(); }
function flaps() { const b = new Bag(); for (const [z, y1] of [[0.795, 0.330], [-1.640, 0.340]]) b.slab('paint2', rect(0.250, y1 - 0.075, 0.012, 3), (u, v, h) => [0.785 + u, 0.075 + (y1 - 0.075) / 2 + v, z + h - 0.05 * (0.5 - v / (y1 - 0.075))], 0, 0.005, 0.0015, { back: true }); return b.done(); }
function cage() { // tubes around the crew, seen through the glass
  const b = new Bag(), t = pts => b.tube('rim', pts.length > 2 ? sample(pts, 20) : pts, 0.0190, { sides: 12, up: [0, 0, 1] }); for (const s of [1, -1]) { t([[s * 0.655, 0.27, -0.640], [s * 0.650, 0.80, -0.640], [s * 0.560, 1.175, -0.630]]); t([[s * 0.545, 1.205, -0.60], [s * 0.535, 1.222, -0.20], [s * 0.520, 1.180, 0.090], [s * 0.610, 0.86, 0.560], [s * 0.640, 0.60, 0.650]]); t([[s * 0.560, 1.185, -0.66], [s * 0.580, 0.78, -1.30]]); } t([[-0.560, 1.190, -0.632], [0, 1.215, -0.632], [0.560, 1.190, -0.632]]); t([[-0.640, 0.45, -0.655], [0.555, 1.170, -0.655]]); t([[0.640, 0.45, -0.660], [-0.555, 1.170, -0.660]]); return b.done();
}

const paint = (x, y, z) => -skin(x, y, z) - 0.0115;
export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.08, -2.12, 1.02, 1.42, 2.0], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, detail: half((x, y, z) => (abs(red(x, y, z)) < 0.016 ? 0.005 : 1)), limit: half((x, y, z) => { const d = abs(red(x, y, z)); return d < 0.010 ? 0.0075 : d < 0.03 ? 0.013 : 0.09; }), slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.21, 0.16, y)), lines,
    zones: [['paint2', half((x, y, z) => max(paint(x, y, z), red(x, y, z)))], ['paint', half(paint)], ['alcantara', half((x, y, z) => max(0.22 - y, z - 0.90, -1.66 - z, 0.62 - y + 3 * step5(0.5, 0.7, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0048), box: [-0.064, 0.78, -1.86, 0.88, 1.40, 0.95], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.09, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  patch('lens', skin, 0.0025, [0.36, 0.48, 1.55, 0.80, 0.68, 1.95], [['lens', (x, y) => eye(x, y) - 0.002]]),
  { name: 'glazing', mesh: glazing, mirror: true }, { name: 'screens', mesh: screens }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'face', mesh: face }, { name: 'vents', mesh: vents, mirror: true }, { name: 'fins', mesh: fins, mirror: true }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'handle', mesh: handle, mirror: true },
  { name: 'wing', mesh: wing }, { name: 'roof', mesh: roof }, { name: 'tail', mesh: tail, mirror: true }, { name: 'rear', mesh: rear }, { name: 'numbers', mesh: numbers }, { name: 'flaps', mesh: flaps, mirror: true }, { name: 'cage', mesh: cage }, ...rallyWheel(S),
];
