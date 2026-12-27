// Raijin: glass, carbon, and lightning. The lamps are bolts, the tail light is one that runs across the whole car.
import { abs, curve, cut, max, min, mix, PI, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, plane, poly, range, REAR, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { Bag, bladeMirror, frame, framed, numberPlate, patch, pipe, rect, ring, roundLamp, seat, slats, wiper, wireMesh, writing } from '../../kit/trim.js';
import { forkWheel } from '../../kit/wheels.js';
import { archF, archR, roofY, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- windows ----------
const SCREEN = slope(24.6, 0.692, 0.970);
const screen = edges([[[-0.555, 0.410], [-0.350, 0.178], [0, 0.036], [0.350, 0.178], [0.555, 0.410]], [[0.555, 0.410], [0.505, 0.600], [0.400, 0.790]], [[0.400, 0.790], [0, 0.772], [-0.400, 0.790]], [[-0.400, 0.790], [-0.505, 0.600], [-0.555, 0.410]]], [0.05, 0.05, 0.05, 0.05]);
const sideGlass = edges([[[0.405, 0.748], [0, 0.760], [-0.460, 0.806]], [[-0.460, 0.806], [-0.585, 0.868], [-0.450, 0.936]], [[-0.450, 0.936], [-0.2, 0.984], [0.010, 0.970]], [[0.010, 0.970], [0.210, 0.880], [0.405, 0.748]]], [0.02, 0.02, 0.05, 0.02]);
const windows = (x, y, z) => min(z > 0.1 && z < 1.05 && y > 0.66 ? screen(...SCREEN.to(x, y, z)) : 1, x > 0.3 && y > 0.72 && z < 0.45 && z > -0.62 ? sideGlass(z, y) : 1);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.024 + 0.045 * step5(0.84, 0.72, y), 0.125 - y, z - 0.98, -0.55 - z);
const mouth = edges([[[0.330, 0.178], [0.60, 0.176], [0.800, 0.190]], [[0.800, 0.190], [0.870, 0.300], [0.845, 0.395]], [[0.845, 0.395], [0.66, 0.330], [0.440, 0.292]], [[0.440, 0.292], [0.330, 0.178]]], [0.03, 0.03, 0.03, 0.02]), keel = poly([[-0.265, 0.150, 0.015], [0.265, 0.150, 0.015], [0.200, 0.204, 0.02], [-0.200, 0.204, 0.02]], 0.014);
const duct = edges([[[0.095, 1.620], [0.230, 1.610], [0.350, 1.520]], [[0.350, 1.520], [0.450, 1.300], [0.470, 1.080]], [[0.470, 1.080], [0.300, 1.115], [0.120, 1.230]], [[0.120, 1.230], [0.095, 1.620]]], [0.06, 0.03, 0.05, 0.04]), ductDeep = z => 0.125 * step5(1.06, 1.60, z);
const LV = plane([0.745, 0.600, 1.808], [0.476, 0.70, 0.535], [0, 1, -1.3]), bolt = poly([[0.004, 0.205, 0.010], [0.088, 0.205, 0.010], [0.036, 0.048, 0.004], [0.086, 0.048, 0.008], [-0.092, -0.212, 0.004], [-0.026, -0.022, 0.004], [-0.076, -0.022, 0.008]], 0.010), inBolt = (x, y, z) => (z > 1.5 && x > 0.5 && y > 0.4 ? bolt(...LV.to(x, y, z)) : 1);
const lung = edges([[[-0.520, 0.285], [-0.630, 0.470], [-0.700, 0.690]], [[-0.700, 0.690], [-0.868, 0.722]], [[-0.868, 0.722], [-0.885, 0.50], [-0.865, 0.275]], [[-0.865, 0.275], [-0.520, 0.285]]], [0.05, 0.03, 0.03, 0.03]), lungDeep = z => 0.175 * step5(-0.48, -0.82, z);
const vent = edges([[[0.905, 0.300], [0.925, 0.480], [0.850, 0.660]], [[0.850, 0.660], [0.720, 0.640]], [[0.720, 0.640], [0.790, 0.470], [0.780, 0.300]], [[0.780, 0.300], [0.905, 0.300]]], [0.02, 0.02, 0.02, 0.02]);
const scale = (x, z) => { const u = z + 1.330 + 0.62 * (x - 0.34), k = min(2, max(-2, Math.round(u / 0.105))); return max(abs(u - k * 0.105) - 0.030, abs(x - 0.355) - 0.115 + 0.010 * abs(k)) * 0.85; };
const tailBox = edges([[[-0.850, 0.530], [0, 0.500], [0.850, 0.530]], [[0.850, 0.530], [0.905, 0.735]], [[0.905, 0.735], [0, 0.752], [-0.905, 0.735]], [[-0.905, 0.735], [-0.850, 0.530]]], [0.05, 0.04, 0.04, 0.05]);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.08 && z < 1.1 && z > -0.7) f = cut(f, cavity(x, y, z, s), 0.005);
  if (y > 0.65) f = cut(f, max(windows(x, y, z), -s - 0.060), 0.003);
  if (x > 0.35) f = cut(f, min(well(archF, 0.56, x, y, z, s), well(archR, 0.54, x, y, z, s)), 0.008);
  if (z > 1.55 && y < 0.45) f = cut(f, max(min(mouth(x, y), keel(x, y)), -s - 0.34, 1.62 - z), 0.012);
  if (z > 1.0 && z < 1.7 && y > 0.4 && x < 0.55) f = cut(f, max(duct(x, z), -s - ductDeep(z)), 0.010);
  if (z > 1.5 && x > 0.5 && y > 0.4) f = cut(f, max(inBolt(x, y, z), -s - 0.075), 0.002);
  if (x > 0.6 && z < -0.5 && z > -1.05) f = cut(f, max(lung(z, y), -s - lungDeep(z)), 0.012);
  if (x > 0.7 && z > 0.68 && z < 0.97) f = cut(f, max(vent(z, y), -s - 0.055), 0.005);
  if (z < -1.0 && z > -1.7 && y > 0.6 && x > 0.2 && x < 0.52) f = cut(f, max(scale(x, z), -s - 0.050), 0.005);
  if (z < -1.9 && y > 0.45) f = cut(f, max(tailBox(x, y), -s - 0.070), 0.006);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[0.560, 0.705], [0.640, 0.52], [0.560, 0.196]], [[0.560, 0.196], [-0.360, 0.196]], [[-0.360, 0.196], [-0.480, 0.46], [-0.560, 0.74], [-0.640, 0.872], [-0.500, 0.972]], [[-0.500, 0.972], [-0.22, 1.028], [0.045, 1.012]], [[0.045, 1.012], [0.260, 0.890], [0.440, 0.755], [0.560, 0.705]]], [0.05, 0.06, 0.05, 0.05, 0.04]);
const free = (x, y, z) => (x > 0.62 ? step5(0.012, 0.015, lung(z, y)) : 1), lines = [
  { kind: 'gap', width: 1.0, g: (x, y, z) => (x > 0.3 && z < 0.72 && z > -0.72 && y > 0.17 ? door(z, y) : FAR), mask: free },
  { kind: 'gap', width: 1.0, g: (x, y, z) => (z < -0.55 && z > -0.95 && y > 0.6 ? z + 0.760 - 0.16 * x * x : FAR), mask: (x, y, z) => free(x, y, z) * step5(0.0, 0.004, x > 0.3 ? door(z, y) : 1) },
  { kind: 'gap', width: 1.0, g: (x, y, z) => (z > 0.8 && z < 1.75 && y > 0.4 ? z - 1.030 - 0.22 * x * x : FAR), mask: (x, y, z) => step5(0.52, 0.53, y) * step5(0.010, 0.014, duct(x, z)) },
];
// Below this line everything is bare carbon.
const water = curve([[2.3, 0.152], [1.6, 0.158], [0.8, 0.186], [-0.6, 0.190], [-0.95, 0.205], [-1.6, 0.262], [-2.0, 0.400], [-2.5, 0.478]], 0.06), carbon = (x, y, z) => min(y - water(z), max(0.052 + 0.045 * step5(0.2, -0.8, z) > x && y > 0.8 && z < 0.4 ? x - 0.052 - 0.045 * step5(0.2, -0.8, z) : 1, 0.8 - y));

// ---------- parts ----------
function glazing() { const b = new Bag(); framed(b, 'blackPlastic', skin, SIDE, sideGlass, 0.015, 0.0022, { lift: -0.0008 }); return b.done(); }
function screens() { const b = new Bag(); framed(b, 'blackPlastic', skin, SCREEN, screen, 0.016, 0.0024, { lift: -0.0008 }); wiper(b, skin, SCREEN, [0.0, 0.010], [0.150, 0.250], [-0.02, 0.120], [0.310, 0.360]); return b.done(); }
function lamps() {
  const b = new Bag(), on = (u, v, h) => { const q = seat(skin, LV, u, v); return { p: off(q.p, q.n, h), n: q.n }; }, P = bolt.pts, n = P.length, line = P.map(([u, v], i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let x = u - (c[1] - a[1]) / l * 0.0105, y = v + (c[0] - a[0]) / l * 0.0105; if (bolt(x, y) > 0) { x = u + (c[1] - a[1]) / l * 0.0105; y = v - (c[0] - a[0]) / l * 0.0105; } return on(x, y, -0.0065); });
  framed(b, 'blackPlastic', skin, LV, bolt, 0.0075, 0.0026, { lift: -0.0010, every: 1 }); b.sweep('glow', line, rect(0.0058, 0.0050, 0.0016, 2), { closed: true }); for (const [u, v, r] of [[0.020, 0.130, 0.0205], [-0.002, 0.006, 0.0225]]) { const q = on(u, v, -0.034); roundLamp(b, frame(q.p, [0.10, 0.10, 1]), r, { ring: 0.0030, dome: 0.006, deep: 0.022, eye: true, back: 0.02, ringMat: 'steel' }); } return b.done();
}
function front() { // splitter, vanes in the intakes, winglets at the corners
  const b = new Bag(), Z = x => (drop(skin, [min(abs(x), 0.93) * Math.sign(x || 1), 0.200, 2.8], [0, 0, -1])?.p[2] ?? 1.75); b.sweep('carbon', range(-0.965, 0.965, 60).map(x => ({ p: [x, 0.106 + 0.030 * step5(0.84, 0.965, abs(x)), Z(x) - 0.045], n: [0, 1, 0] })), [[-0.115, 0.004], [-0.108, 0.009], [0.05, 0.012], [0.16, 0.010], [0.16, -0.012], [-0.100, -0.007]]); b.sweep('paint2', range(-0.945, 0.945, 60).map(x => ({ p: [x, 0.1165 + 0.030 * step5(0.84, 0.965, abs(x)), Z(x) + 0.057], n: [0, 1, 0] })), [[-0.0045, -0.001], [-0.0035, 0.0012], [0.0035, 0.0012], [0.0045, -0.001]], { open: true });
  for (const s of [-1, 1]) {
    for (const [y0, y1] of [[0.222, 0.246], [0.262, 0.306]]) b.sweep('carbon', range(0, 1, 16).map(t => { const x = mix(0.36, 0.875, t), y = mix(y0, y1, t ** 1.6), q = drop(skin, [x, y, 2.8], [0, 0, -1]); return mouth(x, y) < 0.012 ? { p: [s * x, y, q.p[2] - 0.055], n: unit([0, 1, 0.12]) } : null; }).filter(Boolean), rect(0.080, 0.0050, 0.002, 1));
    for (const [y, z0, l] of [[0.440, 1.855, 0.150], [0.335, 1.905, 0.125]]) { const at = (u, v, h) => { const z = z0 - u * l, q = drop(skin, [1.6 * s, y + 0.075 * u, z], [-s, 0, 0]); return [q.p[0] + s * (v * (0.082 - 0.03 * u) - 0.012), y + 0.075 * u + 0.030 * v * v + h, z - 0.040 * v]; }; b.slab('carbon', poly([[0, 0, 0.0], [1, 0, 0.0], [1, 1, 0.12], [0.30, 1, 0.20]], 0.08), at, -0.002, 0.0025, 0.0008, { back: true }); }
  }
  b.mark('chrome', 0.030, writing(skin, TOP, 0, 1.960, [0, 0, 1]), 0.0022); return b.done();
}
function ducts() { const b = new Bag(); for (let k = 0; k < 3; k++) { const x = 0.185 + k * 0.095, zs = range(1.10, 1.62, 60).filter(z => duct(x, z) < 0.004); if (zs.length > 3) b.sweep('carbon', range(zs[0], zs.at(-1), 8).map(z => { const q = drop(skin, [x, 1.4, z], [0, -1, 0]); return { p: [x, q.p[1] - 0.030, z], n: [0, 1, 0] }; }), rect(0.0045, 0.052, 0.0015, 1)); } return b.done(); }
function sides() { // sill blade, fins in the openings
  const b = new Bag(), X = z => drop(skin, [1.5, 0.170, z], [-1, 0, 0])?.p[0] ?? 0.8; b.sweep('carbon', range(0.90, -0.930, 50).map(z => ({ p: [X(z) - 0.020 + 0.045 * step5(0.92, 0.4, z), 0.104, z], n: [0, 1, 0] })), [[-0.115, 0.012], [-0.05, 0.014], [0.050, 0.010], [0.058, 0.004], [0.050, -0.006], [-0.115, -0.006]].map(([a, h]) => [-a, h]).reverse()); b.slab('carbon', poly([[-0.62, 0.105, 0], [-0.905, 0.105, 0.01], [-0.925, 0.262, 0.02], [-0.840, 0.262, 0.04]], 0.02), (u, v, h) => [X(-0.80) + 0.066 + 0.16 * max(v - 0.105, 0) ** 1.3 + h, v, u], -0.003, 0.003, 0.001, { back: true });
  for (let k = 0; k < 4; k++) { const y = 0.360 + k * 0.095, zs = range(-0.50, -0.90, 60).filter(z => lung(z, y) < 0.002); slats(b, 'carbon', [range(zs[0], zs.at(-1), 6).map(z => { const q = seat(skin, SIDE, z, y); return off(q.p, q.n, -0.030); })], 0.052, 0.0045, 0); } for (let k = 0; k < 5; k++) { const y = 0.345 + k * 0.062, zs = range(0.70, 0.95, 40).filter(z => vent(z, y) < 0.003); if (zs.length > 2) slats(b, 'carbon', [[zs[0], zs.at(-1)].map(z => { const q = seat(skin, SIDE, z, y); return off(q.p, q.n, -0.018); })], 0.042, 0.0040, -25); } return b.done();
}
function mirrors() { const b = new Bag(); bladeMirror(b, seat(skin, SIDE, 0.480, 0.742), [0.945, 0.872, 0.430], { a: 0.088, h: 0.036, d: 0.085, mat: 'carbon', armMat: 'carbon', arm: [0.034, 0.008] }); return b.done(); }
/** Wing on two swan necks, shark fin, diffuser. */
function aero() {
  const b = new Bag(), foil = [[-0.175, 0.004], [-0.165, 0.017], [-0.110, 0.025], [-0.020, 0.023], [0.080, 0.018], [0.160, 0.026], [0.168, 0.024], [0.165, 0.012], [0.080, -0.002], [-0.020, -0.010], [-0.110, -0.011], [-0.165, -0.006]], Y = x => 1.072 + 0.022 * (1 - (x / 0.88) ** 2), Zw = x => -2.215 + 0.05 * (x / 0.88) ** 2;
  b.sweep('carbon', range(-0.880, 0.880, 40).map(x => ({ p: [x, Y(x), Zw(x)], n: unit([0, 1, 0.10]) })), foil); b.sweep('paint2', range(-0.872, 0.872, 40).map(x => ({ p: [x, Y(x) + 0.0095, Zw(x) - 0.1665], n: unit([0, 0.3, -1]) })), rect(0.0050, 0.0030, 0.001, 1));
  const plate = poly([[-2.010, 1.060, 0.03], [-2.060, 0.985, 0.04], [-2.360, 0.960, 0.04], [-2.415, 1.050, 0.03], [-2.385, 1.128, 0.03], [-2.080, 1.110, 0.04]], 0.014); for (const s of [-1, 1]) b.slab('paint', plate, (u, v, h) => [s * (0.880 + h), v, u], -0.004, 0.005, 0.0018, { back: true });
  for (const s of [-1, 1]) b.sweep('carbon', [[-1.860, 0.800], [-1.905, 0.930], [-1.965, 1.060], [-2.045, 1.128], [-2.140, 1.128], [-2.190, 1.095]].map(([z, y]) => ({ p: [s * 0.400, y, z], n: [1, 0, 0] })), rect(0.085, 0.014, 0.006, 3), { scale: t => [1.15 - 0.45 * t, 1] });
  const crown = z => roofY(z) - 0.004, fin = poly([[-0.560, crown(-0.560), 0], [-0.80, crown(-0.80), 0], [-1.20, crown(-1.20), 0], [-1.60, crown(-1.60), 0], [-1.95, 0.795, 0], [-2.160, 0.775, 0.02], [-2.110, 0.940, 0.05], [-1.800, 0.990, 0.10], [-1.100, 1.050, 0.14]], 0.03); b.slab('carbon', fin, (u, v, h) => [h, v, u], -0.0045, 0.0045, 0.0015, { back: true });
  for (const x of [-0.620, -0.440, -0.260, 0.260, 0.440, 0.620]) b.slab('carbon', poly([[-1.700, 0.112, 0.01], [-2.220, 0.150, 0.03], [-2.320, 0.235, 0.05], [-2.330, 0.440, 0.04], [-2.050, 0.350, 0.06]], 0.02), (u, v, h) => [x + h + (x > 0 ? 1 : -1) * 0.06 * max(0, -1.7 - u), v, u], -0.0035, 0.0035, 0.0012, { back: true }); return b.done();
}
function tail() {
  const b = new Bag(), at = (x, y, d) => { const q = drop(skin, [x, max(0.52, min(0.745, y)), -2.8], [0, 0, 1]); return [x, y, q.p[2] - d]; }; wireMesh(b, 'mesh', tailBox, (u, v, h) => at(u, v, -0.045 - h), [0, 0, -1], { pitch: 0.024, r: 0.0017, slant: 60, sides: 4 });
  for (const s of [-1, 1]) { // the bolt of light
    const K = [[0.120, 0.684], [0.505, 0.684], [0.455, 0.636], [0.715, 0.668], [0.668, 0.618], [0.895, 0.722]], pts = []; K.slice(1).forEach((q, i) => { const p = K[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.02); for (let k = i ? 1 : 0; k <= n; k++) pts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); b.sweep('blackPlastic', pts.map(([x, y]) => ({ p: at(s * x, y, -0.010), n: [0, 0, -1] })), rect(0.026, 0.022, 0.004, 1)); b.sweep('lightRed', pts.map(([x, y]) => ({ p: at(s * x, y, 0.002), n: [0, 0, -1] })), rect(0.0130, 0.0070, 0.0025, 2), { scale: t => 1 - 0.35 * t });
    b.sweep('amber', range(0.765, 0.880, 8).map(x => ({ p: at(s * x, 0.585 + 0.25 * (x - 0.765), -0.004), n: [0, 0, -1] })), rect(0.010, 0.0070, 0.0025, 2));
  }
  for (const x of [-0.060, 0.060]) pipe(b, frame([x, 0.606, at(0, 0.606, 0)[2] - 0.012], [0, 0.04, -1]), 0.0480, { long: 0.16, flare: 0.001, mat: 'steel' }); b.sweep('carbon', range(0, 1, 44).slice(0, -1).map(t => { const a = t * 2 * PI; return { p: at(0.060 * Math.sign(Math.cos(a)) * min(1, abs(Math.cos(a)) * 1.6) + 0.066 * Math.cos(a), 0.606 + 0.066 * Math.sin(a), 0.000), n: [0, 0, -1] }; }), ring(0.0075, 8), { closed: true });
  b.text('paint2', 'RAIJIN', 0.030, writing(skin, REAR, 0, 0.792), { track: 0.95, weight: 0.13, slant: 0.18, relief: 0.0028 }); const p = seat(skin, REAR, 0, 0.415); numberPlate(b, frame([0, 0.392, p.p[2] - 0.062], [0, 0.06, -1]), '88-08', '300'); return b.done();
}
const paint = (x, y, z) => -skin(x, y, z) - 0.0115;

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.06, -2.55, 1.10, 1.18, 2.35], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, limit: half((x, y, z) => (abs(carbon(x, y, z)) < 0.02 ? 0.014 : 0.09)), slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.14, 0.10, y)), lines,
    zones: [['carbon', half((x, y, z) => max(paint(x, y, z), carbon(x, y, z)))], ['paint', half(paint)], ['carbon', half((x, y, z) => max(duct(x, z) - 0.02, 1.05 - z, z - 1.65, 0.4 - y))], ['carbon', half((x, y, z) => max(lung(z, y) - 0.02, -skin(x, y, z) - 0.115, 0.55 - x, abs(z + 0.75) - 0.3))], ['alcantara', half((x, y, z) => max(0.115 - y, z - 1.02, -0.60 - z, 0.55 - y + 3 * step5(0.45, 0.65, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0046), box: [-0.064, 0.66, -0.66, 0.80, 1.16, 1.05], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  patch('bolts', skin, 0.0012, [0.50, 0.40, 1.50, 0.98, 0.80, 2.10], [['lens', (x, y, z) => inBolt(x, y, z) - 0.0015]], { minCell: 0.002 }),
  { name: 'glazing', mesh: glazing, mirror: true }, { name: 'screens', mesh: screens }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'front', mesh: front }, { name: 'ducts', mesh: ducts, mirror: true }, { name: 'sides', mesh: sides, mirror: true }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'aero', mesh: aero }, { name: 'tail', mesh: tail }, ...forkWheel(S),
];
