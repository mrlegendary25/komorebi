// Wheel designs. Wheel space: axle along x, x grows out of the car, origin in the middle of the tyre. A design is drawn for one half of a spoke and repeated around the axle:
// f(x, r, a) with r = distance from the axle, a = angle from the middle of the closest spoke (always positive). Tyres and brakes are made by fittings/wheel.js.
import { abs, cos, curve, hypot, max, min, mix, PI, sin, smax, smin, step5 } from './math.js';
import { Bag, frame, TAU } from './solids.js';
import { cross, range, sub, unit } from './shape.js';

/** Field of one design in wheel coordinates: folds the angle into half a sector of n. */
const fold = (n, f) => (x, y, z) => { const r = hypot(y, z), s = TAU / n, t = Math.atan2(z, y); return f(x, r, abs(t - Math.round(t / s) * s)); };
/** Part for one axle. n: spokes. The bake keeps the wedge 0..pi/n and the game turns it into the whole wheel. */
function wedge(name, group, n, R, W, f, zones, o = {}) { const F = fold(n, f), h = PI / n; return { name: `${group}.${name}`, group, wedge: n, f: F, box: [-W / 2 - 0.012, -0.012, -0.012, W / 2 + 0.012, R + 0.012, R * sin(min(h, PI / 2)) + 0.014], maxCell: 0.008, minCell: 0.001, tol: 1.5e-4, simplify: 2.6e-4, maxEdge: 0.05, zones: zones.map(([m, z]) => [m, z && fold(n, z)]), ...o }; }
const both = (S, make) => ['front', 'rear'].flatMap(g => make(g, g === 'front' ? S.rimRadiusFront : S.rimRadiusRear, g === 'front' ? S.tyreWidthFront : S.tyreWidthRear));
/** Barrel with rolled lip: wall 7 mm, the inside narrows towards the middle. lipW: flat outer edge. */
const barrel = (R, W, { lip = 0.010, step = 0.012, drop = 0.018 } = {}) => (x, r) => { const o = W / 2, inner = R - lip * step5(o - 0.030, o - 0.004, x) - 0.006 - step * step5(o - 0.02, o - 0.07, x) - drop * step5(o - 0.06, o - 0.14, x) + 0.02 * step5(-o + 0.05, -o + 0.01, x) + 0.004; return smax(smax(r - R + 0.0005, inner - r, 0.003), abs(x) - o + 0.010, 0.004); };
/** Bolts on a circle, as swept parts. */
function bolts(b, x, r, n, size, mat = 'steel', turn = 0) { for (let k = 0; k < n; k++) { const t = (k + turn) * TAU / n, F = frame([x, r * cos(t), r * sin(t)], [1, 0, 0]); b.lathe(mat, F, [[-0.006, size], [0.003, size], [0.006, size * 0.8], [0.0065, size * 0.55, 1], [0.003, size * 0.5], [0.003, 0.0003]], 6); } }
function cap(b, x, r, { mark = 0.62, ringMat = 'chrome', field = 'enamel', dome = 0.003 } = {}) { const F = frame([x, 0, 0], [1, 0, 0]); b.lathe(ringMat, F, [[-0.012, r], [0, r], [0.0016, r * 0.96], [0.0016, r * 0.86, 1], [0, r * 0.84]], 32); b.lathe(field, F, range(0, 1, 4).map(t => [dome * sin(t * PI / 2), max(r * 0.85 * cos(t * PI / 2), 0.0003)]), 28); if (mark) b.mark('emblem', r * mark, (u, v) => ({ p: [x + dome * 0.75, v, -u], n: [1, 0, 0] }), 0.0014); }

/** Tsubame: five forged petals with polished faces over a dark ground, round tips just short of the rim. */
export function petalWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.214, wall = barrel(R, W), w = curve([[0.03, 0.0185], [0.05, 0.0205], [0.075, 0.0270], [0.10, 0.0375], [0.125, 0.0490], [0.150, 0.0560], [0.168, 0.0535], [0.181, 0.0400], [0.190, 0.0150], [0.196, -0.012], [0.21, -0.04]], 0.006, 0.004), deep = g === 'rear' ? 0.064 : 0.046;
    const face = r => o - deep + 0.016 * step5(0.05, 0.19, r / k) - 0.010 * step5(0.05, 0.02, r / k), petal = (r, a) => (a * r - w(r / k) * k) * 0.86;
    const f = (x, r, a) => {
      const p = petal(r, a), crownX = face(r) - 0.0045 * step5(-0.016, 0, p) + 0.0022 * step5(0.004, 0.02, -p), leaf = smax(smax(p, x - crownX, 0.0045), face(r) - 0.026 - x, 0.004), plate = smax(smax(abs(x - face(r) + 0.024) - 0.006, r - R + 0.012, 0.004), -(smax(0.150 * k - r, smax(r - 0.1905 * k, -(p - 0.010), 0.008), 0.010)), 0.004);
      return smin(smin(leaf, plate, 0.005), smin(wall(x, r), smax(abs(r - 0.036 * k) - 0.004, abs(x - face(0.03) - 0.001) - 0.006, 0.003), 0.004), 0.004);
    };
    return [wedge('rim', g, 5, R, W, f, [['rim', (x, r, a) => min(max(R - 0.019 - r, o - 0.040 - x), max(petal(r, a) - 0.0002, face(r) - 0.010 - x))], ['rimDark', null]]), { name: `${g}.nuts`, group: g, mesh: () => { const b = new Bag(); bolts(b, face(0.06) - 0.004, 0.0575 * k, 5, 0.0092); cap(b, face(0.02) + 0.006, 0.030 * k); return b.done(); } }];
  });
}

/** Shirasagi: laced wire wheel, chrome rim, a hub with two flanges and a knock-off nut with three ears. */
export function wireWheel(S, { spokes = 24 } = {}) {
  return both(S, (g, R, W) => {
    const o = W / 2, wall = barrel(R, W, { lip: 0.014, step: 0.016, drop: 0.020 }), hubX = o - 0.018, inX = hubX - 0.078;
    return [wedge('rim', g, 12, R, W, (x, r) => wall(x, r), [['chrome', null]], { minCell: 0.002, simplify: 2e-4 }), { name: `${g}.wires`, group: g, mesh: () => {
      const b = new Bag(), F = frame([0, 0, 0], [1, 0, 0]), at = (x, r, t) => [x, r * cos(t), r * sin(t)]; b.lathe('chrome', F, [[inX - 0.03, 0.040], [inX - 0.006, 0.041], [inX, 0.047], [inX + 0.006, 0.041], [hubX - 0.012, 0.030], [hubX - 0.003, 0.034], [hubX + 0.003, 0.034], [hubX + 0.006, 0.028], [hubX + 0.012, 0.0265]], 40);
      const wire = (p, q) => b.tube('chrome', [p, q], 0.00175, { sides: 5, caps: false, up: [1, 0, 0] }), rim = (x, t) => { const r = R - 0.034; b.lathe('chrome', frame(at(x, r + 0.002, t), [0, cos(t), sin(t)]), [[-0.007, 0.0026], [0.004, 0.0030]], 6); return at(x, r, t); };
      for (let k = 0; k < spokes; k++) { const t = (k + 0.5) * TAU / spokes, d = (k & 1 ? 1 : -1) * 0.40; wire(at(hubX, 0.0325, t + d * 0.9), rim(o - 0.040, t)); } // outer row, short crossing
      for (let k = 0; k < spokes * 2; k++) { const t = (k + 0.25) * TAU / (2 * spokes), d = (k & 1 ? 1 : -1) * 0.62; wire(at(inX + (k & 2 ? 0.002 : -0.002), 0.045, t + d), rim(o - 0.062 - (k & 1) * 0.012, t)); }
      const G = frame([hubX + 0.010, 0, 0], [1, 0, 0]); b.lathe('chrome', G, [[-0.004, 0.0290], [0.004, 0.0300], [0.012, 0.0275], [0.020, 0.0200], [0.0235, 0.0130], [0.0240, 0.0004]], 36); b.mark('enamel', 0.0095, (u, v) => ({ p: [hubX + 0.0338, v, -u], n: [1, 0, 0] }), 0.0012);
      for (let k = 0; k < 3; k++) { const t = k * TAU / 3 + 0.4, e = [0, cos(t), sin(t)], s = [0, -sin(t), cos(t)]; b.sweep('chrome', range(0, 1, 9).map(q => ({ p: [hubX + 0.018 - 0.006 * q * q, e[1] * (0.018 + 0.044 * q) + s[1] * 0.006 * q * q, e[2] * (0.018 + 0.044 * q) + s[2] * 0.006 * q * q], n: [1, 0, 0] })), [[-0.0085, 0], [-0.006, 0.0045], [0.006, 0.0045], [0.0085, 0], [0.006, -0.0045], [-0.006, -0.0045]], { scale: q => [1 - 0.25 * q - 0.7 * max(0, q - 0.8) * 5 * 0.6, 1 - 0.35 * q] }); }
      return b.done();
    } }];
  });
}

/** Suzume: cast wheel with eight ribbed spokes and four nuts, light and honest. */
export function ribWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.19, wall = barrel(R, W, { lip: 0.009, step: 0.010, drop: 0.014 }), w = curve([[0.03, 0.022], [0.052, 0.0165], [0.08, 0.0128], [0.115, 0.0125], [0.140, 0.0155], [0.160, 0.024], [0.172, 0.040]], 0.006, 0.004), face = r => o - 0.036 + 0.014 * step5(0.05, 0.165, r / k);
    const spoke = (r, a) => (a * r - w(r / k) * k) * 0.95, f = (x, r, a) => {
      const p = spoke(r, a), t = abs(a * r) / (w(r / k) * k), crown = face(r) - 0.0075 * smax(t - 0.28, 0, 0.12) - 0.004 * step5(0.75, 1, t); // a flat ridge with sloping shoulders
      const leaf = smax(smax(p, x - crown, 0.003), smax(face(r) - 0.030 - x, r - R + 0.006, 0.003), 0.003), hub = smax(smax(r - 0.050 * k, x - face(0.05) - 0.002, 0.004), face(0.05) - 0.034 - x, 0.004);
      return smin(smin(leaf, hub, 0.006), smin(wall(x, r), smax(abs(r - R + 0.016) - 0.005, abs(x - o + 0.030) - 0.012, 0.004), 0.004), 0.006);
    };
    return [wedge('rim', g, 8, R, W, f, [['chrome', (x, r) => max(R - 0.0125 - r, o - 0.024 - x)], ['rim', null]]), { name: `${g}.nuts`, group: g, mesh: () => { const b = new Bag(); bolts(b, face(0.05), 0.0365 * k, 4, 0.0082, 'chrome', 0.5); cap(b, face(0.05) + 0.007, 0.0215 * k); return b.done(); } }];
  });
}

/** Yaiba: a dished disc with five round holes like the dial of a telephone, deep polished lip behind it. */
export function dialWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.205, wall = barrel(R, W, { lip: 0.013, step: 0.008, drop: 0.012 }), deep = g === 'rear' ? 0.098 : 0.050, face = r => o - deep + 0.012 * step5(0.17, 0.05, r / k), H = 0.112 * k, h = 0.0375 * k;
    const f = (x, r, a) => {
      const d = hypot(r * cos(a) - H, r * sin(a)), sheet = smax(smax(abs(x - face(r) + 0.007) - 0.007, r - R + 0.016, 0.003), h - d, 0.004), collar = smax(abs(d - h - 0.0035) - 0.0040, abs(x - face(r) - 0.001) - 0.0055, 0.0045), hub = smax(smax(r - 0.052 * k, x - face(0.03) - 0.009, 0.007), face(0.03) - 0.03 - x, 0.004);
      return smin(smin(smin(sheet, collar, 0.004), hub, 0.008), smin(wall(x, r), smax(abs(r - R + 0.019) - 0.006, abs(x - face(R) + 0.006) - 0.010, 0.004), 0.004), 0.006);
    };
    return [wedge('rim', g, 5, R, W, f, [['chrome', (x, r) => max(R - 0.0235 - r, face(R) + 0.006 - x)], ['rim', null]]), { name: `${g}.nuts`, group: g, mesh: () => { const b = new Bag(); bolts(b, face(0.03) + 0.007, 0.0385 * k, 5, 0.0078, 'steel', 0.5); cap(b, face(0.03) + 0.015, 0.0235 * k, { field: 'blackPlastic', ringMat: 'rim' }); return b.done(); } }];
  });
}

/** Kitsune: twelve straight spokes from a small deep hub to the very edge of the rim, as light as a rally allows. */
export function rallyWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.214, wall = barrel(R, W, { lip: 0.009, step: 0.010, drop: 0.016 }), face = r => o - 0.050 + 0.040 * step5(0.045, 0.185, r / k), w = curve([[0.03, 0.013], [0.06, 0.0108], [0.12, 0.0098], [0.17, 0.0118], [0.20, 0.018], [0.215, 0.03]], 0.008, 0.004);
    const f = (x, r, a) => {
      const s = smax(smax((a * r - w(r / k) * k) * 0.97, x - face(r) + 0.16 * abs(a * r), 0.004), smax(face(r) - 0.026 - x, r - R + 0.004, 0.003), 0.003), hub = smax(smax(r - 0.056 * k, x - face(0.05) - 0.001, 0.005), face(0.05) - 0.040 - x, 0.004), well = smax(r - 0.024 * k, face(0.05) - 0.010 - x, 0.003);
      return smin(smax(smin(s, hub, 0.010), -well, 0.003), wall(x, r), 0.007);
    };
    return [wedge('rim', g, 12, R, W, f, [['rim', null]]), { name: `${g}.nuts`, group: g, mesh: () => { const b = new Bag(); bolts(b, face(0.05), 0.0400 * k, 5, 0.0085, 'steel'); b.lathe('paint2', frame([face(0.05) - 0.012, 0, 0], [1, 0, 0]), [[-0.004, 0.0225 * k], [0.004, 0.0225 * k], [0.007, 0.0200 * k], [0.0075, 0.0004]], 28); return b.done(); } }];
  });
}

/** Shizuku: a smooth disc over the whole wheel, painted between two polished rings, with a drop-shaped hub cap. */
export function discWheel(S) {
  return both(S, (g, R, W) => [{ name: `${g}.disc`, group: g, mesh: () => {
    const b = new Bag(), F = frame([0, 0, 0], [1, 0, 0]), o = W / 2, k = R / 0.24; b.lathe('chrome', F, [[-o + 0.012, R], [o - 0.016, R], [o - 0.008, R - 0.003], [o - 0.006, R - 0.010], [o - 0.010, R - 0.020], [o - 0.022, R - 0.028], [o - 0.026, R - 0.040], [o - 0.024, R - 0.046], [o - 0.028, R - 0.049]], 72);
    b.lathe('paint2', F, [[o - 0.0275, R - 0.0485], [o - 0.022, R - 0.070], [o - 0.012, 0.130 * k], [o - 0.004, 0.100 * k], [o - 0.003, 0.088 * k]], 72); for (const [r, x] of [[0.158, 0.0165], [0.136, 0.0105], [0.114, 0.0055]]) b.lathe('chrome', F, [[o - x - 0.003, r * k + 0.0030], [o - x + 0.0022, r * k + 0.0022], [o - x + 0.0022, r * k - 0.0022], [o - x - 0.003, r * k - 0.0030]], 64);
    b.lathe('chrome', F, [[o - 0.006, 0.0900 * k], [o + 0.004, 0.0870 * k], [o + 0.010, 0.0740 * k], [o + 0.010, 0.0600 * k], [o + 0.014, 0.0500 * k], [o + 0.026, 0.0380 * k], [o + 0.034, 0.0240 * k], [o + 0.0365, 0.0110 * k], [o + 0.037, 0.0004]], 48);
    b.lathe('enamel', F, [[o + 0.0368, 0.0150], [o + 0.0382, 0.009], [o + 0.0386, 0.0004]], 28); b.mark('emblem', 0.0105, (u, v) => ({ p: [o + 0.0382, v, -u], n: [1, 0, 0] }), 0.0012); return b.done();
  } }]);
}

/** Arashi: five broad spokes cast in magnesium, hollow between their ribs, held by one big nut with three ears. */
export function starWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.2, wall = barrel(R, W, { lip: 0.011, step: 0.012, drop: 0.016 }), deep = g === 'rear' ? 0.082 : 0.056, face = r => o - deep + 0.026 * step5(0.05, 0.175, r / k), w = curve([[0.03, 0.026], [0.055, 0.0215], [0.085, 0.0190], [0.115, 0.0200], [0.140, 0.0270], [0.160, 0.0430], [0.172, 0.0650], [0.185, 0.10]], 0.007, 0.004);
    const f = (x, r, a) => {
      const v = a * r, s = w(r / k) * k, edge = (v - s) * 0.92, crown = face(r) - 0.0085 * step5(0.86, 0.30, v / s) * step5(0.050, 0.075, r / k) * step5(0.182, 0.155, r / k); // the middle of a spoke lies lower than its two ribs
      const spoke = smax(smax(edge, x - crown, 0.0045), smax(face(r) - 0.034 - x, r - R + 0.004, 0.003), 0.003), hub = smax(smax(r - 0.050 * k, x - face(0.03) - 0.006, 0.006), face(0.03) - 0.040 - x, 0.004);
      return smin(smin(spoke, hub, 0.010), wall(x, r), 0.008);
    };
    return [wedge('rim', g, 5, R, W, f, [['chrome', (x, r) => max(R - 0.0135 - r, o - 0.026 - x)], ['rim', null]]), { name: `${g}.nut`, group: g, mesh: () => {
      const b = new Bag(), X = face(0.03) + 0.004, F = frame([X, 0, 0], [1, 0, 0]); b.lathe('chrome', F, [[-0.004, 0.0350], [0.004, 0.0355], [0.012, 0.0320], [0.020, 0.0255], [0.028, 0.0235], [0.031, 0.0190], [0.0315, 0.0004]], 40); for (let k = 0; k < 3; k++) { const t = k * TAU / 3 + 0.5, e = [0, cos(t), sin(t)], s = [0, -sin(t), cos(t)]; b.sweep('chrome', range(0, 1, 10).map(q => ({ p: [X + 0.018 - 0.004 * q * q, e[1] * (0.020 + 0.046 * q) + s[1] * 0.007 * q * q, e[2] * (0.020 + 0.046 * q) + s[2] * 0.007 * q * q], n: [1, 0, 0] })), [[-0.0100, 0], [-0.007, 0.0060], [0.007, 0.0060], [0.0100, 0], [0.007, -0.0060], [-0.007, -0.0060]], { scale: q => [1 - 0.2 * q - 2.6 * max(0, q - 0.82), 1 - 0.3 * q] }); }
      b.mark('enamel', 0.0125, (u, v) => ({ p: [X + 0.0310, v, -u], n: [1, 0, 0] }), 0.0012); return b.done();
    } }];
  });
}

/** Raijin: seven spokes that split into fourteen, hollow towards the hub, with a single coloured nut. */
export function forkWheel(S, { n = 7, nut = 'paint2' } = {}) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.262, wall = barrel(R, W, { lip: 0.008, step: 0.010, drop: 0.018 }), deep = g === 'rear' ? 0.078 : 0.050, face = r => o - 0.006 - deep * (1 - step5(0.03, 0.262, r / k)) ** 1.6, half = PI / n / 2, c = r => r * half * step5(0.070, 0.225, r / k) * 0.98, w = r => (0.0125 - 0.0052 * step5(0.05, 0.16, r / k) + 0.010 * step5(0.235, 0.268, r / k)) * k;
    const f = (x, r, a) => {
      const v = r * a, d = abs(v - c(r)), arm = smax(smax((d - w(r)) * 0.94, (x - face(r) + 0.42 * d) * 0.92, 0.0022), smax(face(r) - 0.030 - x, r - R + 0.003, 0.003), 0.003), hub = smax(smax(r - 0.052 * k, x - face(0.05 * k) - 0.002, 0.005), face(0.05 * k) - 0.045 - x, 0.004);
      return smin(smin(arm, hub, 0.012), wall(x, r), 0.006);
    };
    return [wedge('rim', g, n, R, W, f, [['rim', null]]), { name: `${g}.nut`, group: g, mesh: () => { const b = new Bag(), X = face(0.05 * k), F = frame([X, 0, 0], [1, 0, 0]); b.lathe(nut, F, [[-0.004, 0.0380], [0.004, 0.0380], [0.010, 0.0350], [0.022, 0.0325], [0.026, 0.0290], [0.026, 0.0190, 1], [0.014, 0.0180], [0.014, 0.0004]], 6); b.lathe('steel', F, [[0.004, 0.0420], [0.006, 0.0415], [0.007, 0.0380]], 40); b.mark('emblem', 0.0120, (u, v) => ({ p: [X + 0.0140, v, -u], n: [1, 0, 0] }), 0.0012); return b.done(); } }];
  });
}

/** Hotaru: an almost closed disc with ten narrow slots, made to slip through the air. A thin ring glows around the hub. */
export function aeroWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.265, wall = barrel(R, W, { lip: 0.007, step: 0.012, drop: 0.020 }), face = r => o - 0.010 - 0.020 * (1 - step5(0.02, 0.20, r / k)) - 0.006 * step5(0.225, 0.258, r / k), w = r => (0.0060 + 0.0170 * step5(0.120, 0.235, r / k)) * k;
    const f = (x, r, a) => {
      const v = abs(a * r), slot = smax(v - w(r), smax(0.128 * k - r, r - 0.243 * k, 0.004), 0.012 * k), ridge = 0.0045 * Math.exp(-(((v - w(r) - 0.004) / 0.006) ** 2)) * step5(0.115, 0.150, r / k) * step5(0.256, 0.236, r / k);
      const sheet = smax(smax(smax(x - face(r) - ridge, face(r) - 0.013 - x, 0.003), r - R + 0.004, 0.003), -slot, 0.0035); return smin(sheet, wall(x, r), 0.006);
    };
    return [wedge('rim', g, 10, R, W, f, [['rim', (x, r) => max(face(r) - 0.009 - x, r - R + 0.0005)], ['rimDark', null]]), { name: `${g}.ring`, group: g, mesh: () => {
      const b = new Bag(), F = frame([0, 0, 0], [1, 0, 0]), X = r => face(r * k) + 0.0006; b.lathe('glow', F, [[X(0.101) - 0.002, 0.1030 * k], [X(0.101) + 0.0020, 0.1022 * k], [X(0.099) + 0.0020, 0.0998 * k], [X(0.099) - 0.002, 0.0990 * k]], 72); b.lathe('blackPlastic', F, [[X(0.05) - 0.006, 0.0420 * k], [X(0.05) + 0.004, 0.0410 * k], [X(0.05) + 0.0065, 0.0360 * k], [X(0.05) + 0.0070, 0.0004]], 40); b.mark('glow', 0.0200 * k, (u, v) => ({ p: [X(0.05) + 0.0068, v, -u], n: [1, 0, 0] }), 0.0012);
      for (let i = 0; i < 5; i++) { const t = (i + 0.5) * TAU / 5; b.lathe('steel', frame([X(0.062) - 0.002, 0.0620 * k * cos(t), 0.0620 * k * sin(t)], [1, 0, 0]), [[-0.004, 0.0080], [0.003, 0.0080], [0.005, 0.0065], [0.005, 0.0042, 1], [0.001, 0.0040], [0.001, 0.0003]], 6); } return b.done();
    } }];
  });
}

/** Kaguya: a closed disc with one crescent cut out of it. Every wheel is a moon of its own, and at speed the four turn into rings. */
export function moonWheel(S) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.31, wall = barrel(R, W, { lip: 0.006, step: 0.012, drop: 0.022 }), face = r => o - 0.014 - 0.016 * step5(0.30, 0.04, r / k), OUT = 0.252 * k, IN = 0.215 * k, SHIFT = 0.092 * k;
    const moon = (r, a) => { const y = r * cos(a), z = r * sin(a); return smax(r - OUT, IN - hypot(y + SHIFT, z), 0.006 * k); }; // big circle without a smaller one beside its centre
    const f = (x, r, a) => {
      const m = moon(r, a), wave = 0.0011 * cos((r / k - 0.05) / 0.0165 * TAU / 2) ** 2 * step5(0.055, 0.075, r / k) * step5(0.292, 0.275, r / k), lip = 0.0042 * Math.exp(-(((m - 0.007) / 0.0055) ** 2)); // raked rings like in a garden of sand
      const sheet = smax(smax(smax(x - face(r) - wave - lip, face(r) - 0.012 - x, 0.003), r - R + 0.004, 0.003), -m, 0.003); return smin(sheet, wall(x, r), 0.006);
    };
    return [wedge('rim', g, 1, R, W, f, [['rim', (x, r) => max(face(r) - 0.009 - x, r - R + 0.0005)], ['rimDark', null]], { box: [-W / 2 - 0.012, -R - 0.012, -0.012, W / 2 + 0.012, R + 0.012, R + 0.012] }), { name: `${g}.crescent`, group: g, mesh: () => {
      const b = new Bag(), end = 0.96 * Math.acos((SHIFT * SHIFT + IN * IN - OUT * OUT) / (2 * SHIFT * IN)), path = range(-end, end, 80);
      b.sweep('glow', path.map(a => ({ p: [face(0.18 * k) - 0.0070, -SHIFT + (IN + 0.0030) * cos(a), (IN + 0.0030) * sin(a)], n: [1, 0, 0] })), [[-0.0022, -0.005], [-0.0020, 0.0014], [0, 0.0024], [0.0020, 0.0014], [0.0022, -0.005]], { open: true });
      const F = frame([0, 0, 0], [1, 0, 0]), X = r => face(r * k) + 0.0006; b.lathe('chrome', F, [[X(0.05) - 0.006, 0.0400 * k], [X(0.05) + 0.0040, 0.0392 * k], [X(0.05) + 0.0052, 0.0370 * k], [X(0.05) + 0.0040, 0.0345 * k]], 48); b.lathe('blackPlastic', F, [[X(0.05) + 0.0040, 0.0346 * k], [X(0.05) + 0.0052, 0.018 * k], [X(0.05) + 0.0056, 0.0004]], 40); b.mark('glow', 0.0180 * k, (u, v) => ({ p: [X(0.05) + 0.0054, v, -u], n: [1, 0, 0] }), 0.0010);
      for (let i = -4; i <= 4; i++) { const a = i * 0.215; b.sweep('rimDark', range(0.105, 0.262, 6).map(r => ({ p: [o - 0.052, r * k * cos(a), r * k * sin(a)], n: [0, -sin(a), cos(a)] })), [[-0.016, -0.002], [-0.016, 0.002], [0.016, 0.002], [0.016, -0.002]].reverse(), { side: () => [1, 0, 0] }); } return b.done(); // vanes behind the opening
    } }];
  });
}

/** Suzaku: sixteen feathers, one for every cylinder. Eight bright ones over eight black ones, swept like the wing of a bird that brakes in the air. */
export function featherWheel(S, { n = 8 } = {}) {
  return both(S, (g, R, W) => {
    const o = W / 2, k = R / 0.33, wall = barrel(R, W, { lip: 0.007, step: 0.010, drop: 0.026 }), face = r => o - 0.010 - 0.052 * (1 - step5(0.03, 0.300, r / k)) ** 1.3;
    const blade = (b, mat, turn, deep, wide) => {
      const at = (t, s, d = 0) => { const r = mix(0.050, 0.316, t) * k, a = turn + 0.66 * t ** 1.3, w = wide * k * (0.0035 + 0.0315 * max(0, sin(PI * t ** 0.72)) ** 0.95); return [face(r) - deep - 0.0034 * abs(s) + 0.0075 * s * sin(PI * t) + d, r * cos(a) - s * w * sin(a + 0.55 * t), r * sin(a) + s * w * cos(a + 0.55 * t)]; }; // a quill along the middle, one side higher than the other
      const row = (s, d, side) => range(0, 1, 26).map(t => { const p = at(t, s, d), e = 1e-3, T = sub(at(min(1, t + e), s, d), at(max(0, t - e), s, d)), Q = sub(at(t, min(1, max(-1, s + side * e + e)), d), at(t, min(1, max(-1, s + side * e - e)), d)), n = unit(cross(T, Q)); return { p, n: n[0] < 0 ? n.map(v => -v) : n }; });
      for (const q of [-1, 1]) b.sheet(mat, [row(q * 0.002, 0, q), row(q * 0.5, 0, q), row(q, 0, -q)]); b.sheet('rimDark', [-1, 0, 1].map(s => row(s, -0.007, 0).map(v => ({ p: v.p, n: [-1, 0, 0] })))); // both flanks, then the back
      for (const q of [-1, 1]) b.sheet(mat, [0, -0.007].map(d => range(0, 1, 26).map(t => { const p = at(t, q, d), i = at(t, 0, d); return { p, n: unit(sub(p, i)) }; })));
    };
    return [wedge('rim', g, 12, R, W, (x, r) => wall(x, r), [['rim', (x, r) => max(R - 0.010 - r, o - 0.030 - x)], ['rimDark', null]], { minCell: 0.002 }), { name: `${g}.feathers`, group: g, mesh: () => {
      const b = new Bag(); for (let i = 0; i < n; i++) { blade(b, 'rim', i * TAU / n, 0, 1); blade(b, 'blackPlastic', (i + 0.5) * TAU / n, 0.030, 0.92); }
      const X = face(0.050 * k), F = frame([X, 0, 0], [1, 0, 0]); b.lathe('rimDark', F, [[-0.060, 0.0700 * k], [-0.012, 0.0640 * k], [-0.004, 0.0560 * k], [0.000, 0.0500 * k]], 40); b.lathe('rim', F, [[-0.006, 0.0520 * k], [0.006, 0.0505 * k], [0.013, 0.0440 * k], [0.017, 0.0330 * k], [0.018, 0.0290 * k]], 40); b.lathe('glow', F, [[0.0170, 0.0292 * k], [0.0188, 0.0282 * k], [0.0170, 0.0270 * k]], 40); b.lathe('blackPlastic', F, [[0.0172, 0.0272 * k], [0.0182, 0.0140 * k], [0.0186, 0.0004]], 32); b.mark('rim', 0.0160 * k, (u, v) => ({ p: [X + 0.0184, v, -u], n: [1, 0, 0] }), 0.0012); return b.done();
    } }];
  });
}
