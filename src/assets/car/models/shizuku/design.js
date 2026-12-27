// Shizuku: windows, chrome, fins with rivets, and a pale drop on every wing.
import { abs, cut, max, min, mix, PI, sin, sqrt, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, FRONT, loop, range, region, SIDE, slope, TOP, unit } from '../../kit/shape.js';
import { Bag, bead, frame, framed, lay, numberPlate, pipe, pullHandle, rect, roundLamp, seat, strip, wiper, writing } from '../../kit/trim.js';
import { discWheel } from '../../kit/wheels.js';
import { archF, drop2, FRONT_WING, LAMP, REAR_WING, skin, spat, wingF, wingR } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- windows ----------
const SCREEN = slope(35, 1.030, 0.345), BACK = slope(24, 1.310, -1.05, false);
const pane = edges([[[0.0135, 0.030], [0.0135, 0.372]], [[0.0135, 0.372], [0.170, 0.360], [0.300, 0.318]], [[0.300, 0.318], [0.372, 0.215], [0.392, 0.110]], [[0.392, 0.110], [0.200, 0.052], [0.0135, 0.030]]], [0.010, 0.05, 0.05, 0.010]);
const door1 = loop([[0.010, 1.085], [-0.085, 1.175], [-0.260, 1.232], [-0.440, 1.210], [-0.600, 1.130], [-0.745, 1.045], [-0.560, 1.022], [-0.300, 1.012], [-0.090, 1.022]], 100), quarter = loop([[-0.835, 1.085], [-0.885, 1.145], [-0.985, 1.150], [-1.090, 1.092], [-1.185, 1.022], [-1.040, 1.022], [-0.900, 1.030]], 70);
const rearPane = loop([[0.048, 0.010], [0.130, 0.030], [0.200, -0.020], [0.205, -0.120], [0.140, -0.250], [0.070, -0.330], [0.046, -0.180]], 80);
const windows = (x, y, z) => min(z > -0.1 && z < 0.4 && y > 1 ? pane(...SCREEN.to(x, y, z)) : 1, x > 0.25 && y > 0.95 && z < 0.1 && z > -1.25 ? min(door1(z, y), quarter(z, y)) : 1, z < -0.95 && y > 0.95 ? rearPane(...BACK.to(x, y, z)) : 1);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.024 + 0.04 * step5(1.02, 0.94, y), 0.30 - y, z - 0.52, -1.10 - z, x - 0.625);
const shield = loop([[0, 0.330], [0.052, 0.375], [0.098, 0.470], [0.128, 0.590], [0.134, 0.700], [0.112, 0.800], [0.060, 0.858], [0, 0.874], [-0.060, 0.858], [-0.112, 0.800], [-0.134, 0.700], [-0.128, 0.590], [-0.098, 0.470], [-0.052, 0.375]], 130);
const bucket = (x, y, z) => { const [o, a] = [LAMP.o, LAMP.a], p = x - o[0], q = y - o[1], r = z - o[2], t = p * a[0] + q * a[1] + r * a[2]; return max(Math.hypot(p - a[0] * t, q - a[1] * t, r - a[2] * t) - LAMP.r - 0.004, -0.09 - t); };
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.2 && z < 0.6 && z > -1.2) f = cut(f, cavity(x, y, z, s), 0.006);
  if (y > 0.95) f = cut(f, max(windows(x, y, z), -s - 0.060), 0.004);
  if (x > 0.35 && z > 0.7) f = cut(f, well(archF, 0.52, x, y, z, s), 0.009);
  if (x > 0.4 && z < -0.8) f = cut(f, max(Math.hypot(z - S.zRear, (y - 0.36) * (y < 0.36 ? 0.8 : 1)) - 0.400, abs(x - 0.650) - 0.125, s + 0.030 - 0.2 * step5(0.36, 0.20, y)), 0.006);
  if (z > 1.6) f = cut(f, bucket(x, y, z), 0.003);
  if (z > 1.55 && x < 0.2) f = cut(f, max(shield(x, y), -s - 0.16), 0.006);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[-0.020, 1.235], [0.100, 1.060], [0.130, 0.86], [0.110, 0.68], [0.050, 0.505]], [[0.050, 0.505], [-0.26, 0.452], [-0.540, 0.470]], [[-0.540, 0.470], [-0.745, 0.74], [-0.800, 1.00], [-0.755, 1.225]], [[-0.755, 1.225], [-0.36, 1.300], [-0.020, 1.235]]], [0.10, 0.10, 0.06, 0.06]);
const lines = [
  { kind: 'gap', width: 0.8, g: (x, y, z) => (x > 0.12 && z < 0.25 && z > -0.9 && y > 0.4 ? door(z, y) : FAR), mask: (x, y, z) => step5(0.030, 0.034, min(wingR(x, y, z), wingF(x, y, z) + 0.02)) },
  { kind: 'gap', width: 0.8, g: (x, y, z) => (x > 0.74 && z < -0.85 ? spat(z, y) : FAR), mask: (x, y) => step5(0.262, 0.266, y) },
  { kind: 'gap', width: 0.8, g: (x, y, z) => (z > 0.3 && z < 2 && y > 0.74 && x < 0.6 ? y - (0.800 - 0.050 * step5(0.4, 1.9, z)) : FAR), mask: (x, y, z) => step5(0.030, 0.034, wingF(x, y, z)) * step5(0.415, 0.420, z) * step5(1.402, 1.400, z) },
  { kind: 'gap', width: 0.8, g: (x, y, z) => (z > 0.3 && z < 0.55 && y > 0.7 && x < 0.62 ? z - 0.420 - 0.10 * x * x : FAR), mask: (x, y, z) => step5(0.796, 0.800, y) * step5(0.030, 0.034, wingF(x, y, z)) },
];
// ---------- the pale drops ----------
const dropShape = (w, z0, c, up, down) => region([...range(0, 1, 70).map(t => { const u = t * t * (3 - 2 * t) * 0.6 + t * 0.4; return u; }).map(u => [z0 - c * u, w.y(z0 - c * u) + up * sqrt(max(0, drop2(u)))]), ...range(0, 1, 70).slice(1, -1).reverse().map(t => t * t * (3 - 2 * t) * 0.6 + t * 0.4).map(u => [z0 - c * u, w.y(z0 - c * u) - down * sqrt(max(0, drop2(u)))])]);
const dropF = dropShape(FRONT_WING, 2.030, 2.330, 0.300, 0.190), dropR = dropShape(REAR_WING, -0.610, 1.660, 0.318, 0.185), pale = (x, y, z) => (x > 0.40 ? (z > -0.35 ? max(dropF(z, y), FRONT_WING.x(z) + 0.02 - x) : max(dropR(z, y), REAR_WING.x(z) + 0.01 - x)) : 1);

// ---------- parts ----------
/** Chrome line along an outline, interrupted where the metal is cut away. */
function traceLine(b, w, keep, width, h) { let run = []; const out = [], n = w.pts.length, first = w.pts.findIndex(([u, v]) => !keep(u, v)); for (let k = 0; k <= n; k++) { const [u, v] = w.pts[((first < 0 ? 0 : first) + k) % n]; if (keep(u, v)) { const q = drop(skin, SIDE.from(u, v), SIDE.dir); if (q) run.push(q); } else if (run.length) { out.push(run); run = []; } } if (run.length) out.push(run); for (const r of out) if (r.length > 3) b.sweep('chrome', r, bead(width, h), { open: true, closed: false }); }
function drops() { const b = new Bag(); traceLine(b, dropF, (u, v) => archF(v, u) > 0.012 && v > 0.262, 0.0105, 0.0055); traceLine(b, dropR, (u, v) => v > 0.262, 0.0105, 0.0055); return b.done(); }
/** Riveted fin along a line on the skin: two sheets folded upwards and pinned together. */
function fin(b, path, h) {
  const e = t => sin(min(1, min(t, 1 - t) / 0.10) * PI / 2); b.sweep('paint', path, [[-0.0125, -0.001], [-0.0125, 0.0022], [-0.0035, 0.0034], [-0.0026, h], [0, h + 0.0012], [0.0026, h], [0.0035, 0.0034], [0.0125, 0.0022], [0.0125, -0.001]], { open: true, scale: t => [1, 0.12 + 0.88 * e(t)] });
  let s = 0, next = 0.05; const L = path.slice(1).reduce((a, q, i) => a + Math.hypot(...q.p.map((v, k) => v - path[i].p[k])), 0); for (let i = 1; i < path.length; i++) { const a = path[i - 1], c = path[i], d = Math.hypot(...c.p.map((v, k) => v - a.p[k])); while (s + d > next) { const t = (next - s) / d, p = a.p.map((v, k) => v + (c.p[k] - v) * t), T = unit(c.p.map((v, k) => v - a.p[k])), n = unit(a.n.map((v, k) => v + (c.n[k] - v) * t)), side = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]], g = e(next / L); if (g > 0.85) for (const q of [1, -1]) b.lathe('chrome', frame(off(off(p, n, h * 0.62), side, q * 0.0028), side.map(v => v * q)), [[-0.001, 0.0040], [0.0010, 0.0034], [0.0020, 0.0018], [0.0022, 0.0003]], 10); next += 0.052; } s += d; }
}
function fins() { const b = new Bag(); fin(b, lay(skin, { ...TOP, from: (u, v) => [u, 1.75, v] }, [[0, -0.045], [0, -0.7], [0, -1.4], [0, -2.0], [0, -2.36]], 150), 0.026); return b.done(); }
function wingFins() { const b = new Bag(); for (const [w, z0, z1] of [[FRONT_WING, 2.02, 0.10], [REAR_WING, -0.60, -2.20]]) fin(b, lay(skin, TOP, range(z0, z1, 14).map(z => [w.x(z) + 0.012, z]), 110), 0.015); return b.done(); }
function glazing() { const b = new Bag(); for (const w of [door1, quarter]) framed(b, 'chrome', skin, SIDE, w, 0.0115, 0.0060, { lift: -0.0008, every: 1 }); framed(b, 'chrome', skin, SCREEN, pane, 0.0105, 0.0060, { lift: -0.0004 }); framed(b, 'chrome', skin, BACK, rearPane, 0.0100, 0.0055, { lift: -0.0008, every: 1 }); wiper(b, skin, SCREEN, [0.215, 0.034], [0.150, 0.190], [0.075, 0.115], [0.235, 0.262]); return b.done(); }
function lamps() { const b = new Bag(); roundLamp(b, frame(LAMP.o, LAMP.a), LAMP.r, { ring: 0.0125, dome: 0.024, deep: 0.060, bulbR: 0.24, back: 0.008 }); const q = seat(skin, FRONT, 0.640, 0.560), F = frame(off(q.p, q.n, 0.002), unit([q.n[0] * 0.5, q.n[1] * 0.4, q.n[2]])); roundLamp(b, F, 0.0235, { ring: 0.0055, dome: 0.012, deep: 0, glass: 'amber' }); return b.done(); }
function face() { // waterfall of fine bars that follow the prow, and a drop of crystal on top
  const b = new Bag(); framed(b, 'chrome', skin, FRONT, shield, 0.017, 0.0105, { lift: -0.004, side: 0.002 }); const at = (x, y, d) => { const q = drop(skin, [x, y, 2.75], [0, 0, -1]); return q && [x, y, q.p[2] - d]; };
  for (let k = -9; k <= 9; k++) { const x = k * 0.0142, ys = range(0.325, 0.88, 60).filter(y => shield(x, y) < 0.002); if (ys.length < 4) continue; const pts = range(ys[0], ys.at(-1), 12).map(y => at(x, y, k ? 0.012 : 0.001)).filter(Boolean); b.sweep('chrome', pts.map(p => ({ p, n: unit([Math.sign(k) * 0.5, 0, 1]) })), k ? [[-0.0024, -0.010], [-0.0020, 0.002], [0, 0.0042], [0.0020, 0.002], [0.0024, -0.010]] : [[-0.0080, -0.012], [-0.0065, 0.004], [0, 0.0090], [0.0065, 0.004], [0.0080, -0.012]]); }
  const s = drop(skin, [0, 1.4, 1.985], [0, -1, 0]), up = unit([0, 0.62, -0.60]), M = frame(off(s.p, [0, 1, 0], -0.002), up); b.lathe('chrome', frame(s.p, s.n), [[-0.004, 0.024], [0.003, 0.0235], [0.007, 0.018], [0.010, 0.010]], 28); b.lathe('chrome', M, [[0.0, 0.0085], [0.014, 0.0070], [0.020, 0.0110], [0.024, 0.0115], [0.026, 0.0100]], 24); b.lathe('emblem', M, range(0, 1, 18).map(t => { const u = 1 - t; return [0.024 + 0.105 * t, max(0.0004, 0.0200 * sqrt(max(0, drop2(mix(0.02, 1, t))) * 0.98) * (u > 0 ? 1 : 0))]; }), 28);
  // Slender bumper with two horns.
  const blade = [[-0.0245, 0.000], [-0.0190, 0.011], [0, 0.0160], [0.0190, 0.011], [0.0245, 0.000], [0.012, -0.003], [-0.012, -0.003]], Z = x => 2.255 - 0.29 * x * x, Y = x => 0.322 + 0.030 * (x / 0.8) ** 2; b.sweep('chrome', range(-0.800, 0.800, 60).map(x => ({ p: [x, Y(x), Z(x)], n: unit([0.58 * x, 0, 1]) })), blade, { scale: q => { const e = min(1, min(q, 1 - q) / 0.05), r = sqrt(1 - (1 - e) ** 2); return [max(0.05, r), max(0.15, r)]; } });
  for (const x of [-0.255, 0.255]) { b.sweep('chrome', range(-1, 1, 14).map(t => ({ p: [x, Y(x) + 0.010 + t * 0.070, Z(x) + 0.016 + 0.010 * (1 - t * t)], n: [0, 0, 1] })), rect(0.026, 0.028, 0.011, 3), { scale: q => { const e = 1 - abs(2 * q - 1); return 0.30 + 0.70 * sqrt(1 - (1 - min(1, e * 2)) ** 2); } }); b.tube('steel', [[x, Y(x) - 0.004, Z(x) - 0.004], [x, 0.262, 1.70]], 0.012, { sides: 10, up: [0, 1, 0] }); } return b.done();
}
function strakes() { // three lines of speed on the bonnet
  const b = new Bag(); [[1.240, 0.520, 0.913], [1.080, 0.520, 0.889], [0.920, 0.520, 0.865]].forEach(([a, c, y]) => strip(b, 'chrome', skin, SIDE, [[a, y - 0.006], [(a + c) / 2, y], [c, y + 0.006]], 50, 0.0095, 0.0065, { taper: 0.22 }));
  pullHandle(b, skin, -0.665, 0.905, 0.095, { view: SIDE, high: 0.022 }); return b.done();
}
function spats() { const b = new Bag(), q = seat(skin, SIDE, -1.325, 0.455), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.004, 0.0300], [0.004, 0.0300], [0.010, 0.0265], [0.017, 0.0160], [0.020, 0.0004]], 32); for (const s of [1, -1]) strip(b, 'chrome', skin, SIDE, [[-1.325 - s * 0.035, 0.455], [-1.325 - s * 0.10, 0.455]], 8, 0.013, 0.008, { taper: 0.4 }); return b.done(); }
function tail() {
  const b = new Bag(), q = drop(skin, [0.520, 1.2, -1.955], [0, -1, 0]), F = frame([0.520, q.p[1] + 0.022, -1.990], [0, 0.05, -1]), r = 0.0330; b.lathe('chrome', F, [[-0.150, 0.0006], [-0.140, 0.010], [-0.105, 0.0230], [-0.060, 0.0325], [-0.015, r + 0.0045], [0.004, r + 0.0045], [0.009, r + 0.002], [0.007, r * 0.98]], 32); b.lathe('lightRed', F, range(0, 1, 10).map((t, i) => [0.007 + 0.018 * (1 - (1 - t) ** 2) ** 0.8 + (i % 2 && i < 10 ? 0.0010 : 0), max(r * 0.98 * (1 - t), 0.0004)]), 32); b.sweep('chrome', [q.p, [0.520, q.p[1] + 0.03, -1.94]].map(p => ({ p, n: [0, 0, 1] })), rect(0.012, 0.050, 0.005, 2)); return b.done();
}
function rear() {
  const b = new Bag(), blade = [[-0.0200, 0.000], [-0.0155, 0.009], [0, 0.0135], [0.0155, 0.009], [0.0200, 0.000], [0.010, -0.003], [-0.010, -0.003]]; b.sweep('chrome', range(-0.52, 0.52, 40).map(x => ({ p: [x, 0.330, -2.470 + 0.42 * x * x], n: unit([0.84 * x, 0, -1]) })), blade, { scale: q => { const e = min(1, min(q, 1 - q) / 0.07), r = sqrt(1 - (1 - e) ** 2); return [max(0.05, r), max(0.15, r)]; } });
  for (const x of [-0.17, 0.17]) b.tube('steel', [[x, 0.325, -2.455], [x, 0.320, -2.05]], 0.011, { sides: 10, up: [0, 1, 0] }); numberPlate(b, frame([0, 0.350, -2.492], [0, 0.08, -1]), '19-37', '1', { w: 0.235, h: 0.112 }); pipe(b, frame([-0.330, 0.232, -2.300], [0, -0.05, -1]), 0.0270, { long: 0.50, flare: 0.004, squash: 0.62 }); return b.done();
}
function names() { const b = new Bag(); b.text('chrome', 'SHIZUKU', 0.0200, writing(skin, SIDE, 0.300, 0.905), { track: 0.70, weight: 0.12, slant: 0.24, relief: 0.0030 }); return b.done(); }
const paint = (x, y, z) => -skin(x, y, z) - 0.0115;

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.12, -2.62, 0.96, 1.50, 2.32], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.4e-4, shade: 0.015, maxEdge: 0.09, limit: half((x, y, z) => (abs(pale(x, y, z)) < 0.02 ? 0.016 : 0.09)), slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.27, 0.22, y)), lines,
    zones: [['paint2', half((x, y, z) => max(paint(x, y, z), pale(x, y, z)))], ['paint', half(paint)], ['alcantara', half((x, y, z) => max(0.28 - y, z - 0.56, -1.14 - z, 0.74 - y + 3 * step5(0.6, 0.8, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0046), box: [-0.064, 0.95, -1.50, 0.70, 1.42, 0.42], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.07, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  { name: 'drops', mesh: drops, mirror: true }, { name: 'fins', mesh: fins }, { name: 'wingfins', mesh: wingFins, mirror: true }, { name: 'glazing', mesh: glazing, mirror: true }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'face', mesh: face }, { name: 'strakes', mesh: strakes, mirror: true }, { name: 'spats', mesh: spats, mirror: true }, { name: 'tail', mesh: tail, mirror: true }, { name: 'rear', mesh: rear }, { name: 'names', mesh: names },
  ...discWheel(S),
];
