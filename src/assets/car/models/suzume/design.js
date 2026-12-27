// Suzume: cockpit, screen, chrome and small things on the skin.
import { abs, cut, max, min, PI, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, FRONT, loop, range, REAR, SIDE, TOP, unit } from '../../kit/shape.js';
import { around, Bag, bulletMirror, frame, framed, lay, numberPlate, pipe, plateFrame, pullHandle, rect, ring, roundLamp, seat, strip, writing } from '../../kit/trim.js';
import { ribWheel } from '../../kit/wheels.js';
import { archF, archR, LAMP, skin } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- openings ----------
const cockpit = edges([[[-0.520, 0.170], [0, 0.235], [0.520, 0.170]], [[0.520, 0.170], [0.566, -0.05], [0.572, -0.30], [0.552, -0.560]], [[0.552, -0.560], [0, -0.660], [-0.552, -0.560]], [[-0.552, -0.560], [-0.572, -0.30], [-0.566, -0.05], [-0.520, 0.170]]], [0.07, 0.15, 0.15, 0.07]);
const cavity = (x, y, z, s) => max(s + 0.020, 0.150 - y, z - 0.52, -0.76 - z);
const mouth = loop([[0, 0.318], [0.15, 0.322], [0.262, 0.342], [0.312, 0.388], [0.268, 0.432], [0.15, 0.450], [0, 0.454], [-0.15, 0.450], [-0.268, 0.432], [-0.312, 0.388], [-0.262, 0.342], [-0.15, 0.322]], 130);
const bucket = (x, y, z) => { const [o, a] = [LAMP.o, LAMP.a], p = x - o[0], q = y - o[1], r = z - o[2], t = p * a[0] + q * a[1] + r * a[2]; return max(Math.hypot(p - a[0] * t, q - a[1] * t, r - a[2] * t) - LAMP.r - 0.005, -0.09 - t); };
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.1 && z < 0.6 && z > -0.85) f = cut(f, min(cavity(x, y, z, s), max(cockpit(x, z), 0.45 - y)), 0.007);
  if (x > 0.35) f = cut(f, min(well(archF, 0.44, x, y, z, s), well(archR, 0.44, x, y, z, s)), 0.008);
  if (z > 1.3 && x > 0.35) f = cut(f, bucket(x, y, z), 0.003);
  if (z > 1.35 && y < 0.55) f = cut(f, max(mouth(x, y), -s - 0.28, 1.40 - z), 0.013);
  return f;
};

// ---------- shut lines ----------
const door = edges([[[0.300, 0.76], [0.335, 0.60], [0.335, 0.40], [0.295, 0.262]], [[0.295, 0.262], [-0.05, 0.250], [-0.395, 0.262]], [[-0.395, 0.262], [-0.445, 0.40], [-0.452, 0.60], [-0.430, 0.78]], [[-0.430, 0.78], [0.300, 0.76]]], [0.065, 0.065, 0, 0]);
const bonnet = edges([[[-0.445, 0.395], [-0.435, 0.75], [-0.375, 1.15], [-0.325, 1.44]], [[-0.325, 1.44], [0, 1.545], [0.325, 1.44]], [[0.325, 1.44], [0.375, 1.15], [0.435, 0.75], [0.445, 0.395]], [[0.445, 0.395], [0, 0.450], [-0.445, 0.395]]], [0.09, 0.09, 0.045, 0.045]);
const boot = edges([[[-0.400, -0.905], [0, -0.945], [0.400, -0.905]], [[0.400, -0.905], [0.420, -1.20], [0.385, -1.56]], [[0.385, -1.56], [0, -1.665], [-0.385, -1.56]], [[-0.385, -1.56], [-0.420, -1.20], [-0.400, -0.905]]], [0.06, 0.09, 0.09, 0.06]);
const lines = [
  { kind: 'gap', width: 0.8, g: (x, y, z) => (x > 0.5 && z < 0.42 && z > -0.55 ? door(z, y) : FAR) },
  { kind: 'gap', width: 0.8, g: (x, y, z) => (z > 0.3 && y > 0.5 ? bonnet(x, z) : FAR) },
  { kind: 'gap', width: 0.8, g: (x, y, z) => (z < -0.8 && y > 0.5 ? boot(x, z) : FAR) },
];

// ---------- windscreen: a low bent pane in a chrome frame ----------
const foot = x => 0.352 - 0.62 * x * x, cowl = (x, z) => drop(skin, [x, 1.4, z], [0, -1, 0]).p[1];
const RAKE = 0.215, pane = (u, v) => { const x = 0.545 * u * (1 - 0.085 * v), z = foot(0.545 * u), y0 = cowl(0.545 * u, z) - 0.006, y1 = 0.990 - 0.045 * u * u; return [x, y0 + (y1 - y0) * v, z - RAKE * v * (y1 - y0) / 0.30 - 0.010 * Math.sin(v * PI)]; };
function windscreen() {
  const b = new Bag(), N = 40, back = p => [p[0], p[1] - 0.3, p[2] - 1.5]; b.surf('glass', (u, v) => pane(2 * u - 1, 0.01 + 0.98 * v), 26, 8, back); b.surf('glass', (u, v) => { const p = pane(2 * u - 1, 0.01 + 0.98 * v); return [p[0], p[1] - 0.0026, p[2] - 0.0032]; }, 26, 8, p => [p[0], p[1] + 0.3, p[2] + 1.5]);
  const nrm = (u, v) => { const e = 1e-3, a = pane(u + e, v), c = pane(u - e, v), d = pane(u, v + e), f = pane(u, v - e), p = [0, 1, 2].map(k => a[k] - c[k]), q = [0, 1, 2].map(k => d[k] - f[k]), n = unit([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]); return n[2] < 0 ? n.map(c => -c) : n; };
  const path = []; for (let i = 0; i <= 10; i++) path.push([-1, i / 10 * 0.93]); for (let i = 1; i < 6; i++) { const a = i / 6 * PI / 2; path.push([-1 + 0.06 * (1 - Math.cos(a)), 0.93 + 0.07 * Math.sin(a)]); } for (let i = 0; i <= N; i++) path.push([-0.94 + 1.88 * i / N, 1]); for (let i = 5; i > 0; i--) { const a = i / 6 * PI / 2; path.push([1 - 0.06 * (1 - Math.cos(a)), 0.93 + 0.07 * Math.sin(a)]); } for (let i = 10; i >= 0; i--) path.push([1, i / 10 * 0.93]);
  b.sweep('chrome', path.map(([u, v]) => ({ p: pane(u, v), n: nrm(max(-0.99, min(0.99, u)), max(0.01, min(0.99, v))) })), rect(0.0115, 0.0150, 0.0040, 2));
  b.sweep('chrome', range(-1, 1, N).map(u => ({ p: off(pane(u, 0.012), [0, 0, 1], 0.001), n: [0, 0.75, 0.66] })), [[-0.012, -0.004], [-0.009, 0.005], [0, 0.008], [0.009, 0.005], [0.012, -0.004]]);
  for (const s of [1, -1]) { const p = pane(s, 0); b.sweep('chrome', [[0, -0.030], [0, -0.004], [-0.012, 0.030], [-0.030, 0.075]].map(([dz, dy]) => ({ p: [p[0] + s * 0.004, p[1] + dy, p[2] + dz - RAKE * max(dy, 0) * 0.6], n: [s, 0, 0] })), rect(0.034, 0.010, 0.004, 2), { scale: t => [1 - 0.55 * t, 1] }); } // feet of the frame
  const m = pane(0, 0.90); b.tube('chrome', [m, off(m, [0, -0.012, -0.05], 1)], 0.0035, { sides: 8 }); const F = frame(off(m, [0, -0.018, -0.055], 1), [0, 0.02, -1]); F.at = (a, c, d) => [0, 1, 2].map(k => F.o[k] + F.x[k] * a * 2.3 + F.y[k] * c + F.z[k] * d); b.lathe('mirrorGlass', F, [[0.0030, 0.026], [0.0030, 0.0004]], 32); b.lathe('chrome', F, [[-0.012, 0.0004], [-0.010, 0.017], [-0.003, 0.027], [0.0030, 0.0285], [0.0036, 0.027], [0.0030, 0.026]], 32);
  // Two short wipers.
  const on = (u, v, h) => { const p = pane(u, v), n = nrm(u, v); return { p: off(p, n, h), n }; }; for (const [u0, u1, a0, a1] of [[0.10, 0.36, 0.13, 0.62], [-0.52, -0.24, -0.50, 0.02]]) { const P = on(u0, 0.0, 0.006); b.lathe('chrome', frame(off(P.p, [0, 0, 1], 0.020), [0, 0.8, 0.6]), [[-0.02, 0.0085], [0.006, 0.0080], [0.010, 0.0005]], 16); b.sweep('chrome', range(0, 1, 8).map(t => on(u0 + (u1 - u0) * t, 0.02 + 0.30 * t, 0.010 + 0.005 * Math.sin(t * PI))), rect(0.005, 0.003, 0.001, 1)); b.sweep('blackPlastic', range(0, 1, 14).map(t => on(a0 + (a1 - a0) * t, 0.24 + 0.13 * t, 0.0055)), [[-0.003, 0.003], [-0.002, 0.0065], [0.002, 0.0065], [0.003, 0.003], [0.0005, -0.004], [-0.0005, -0.004]]); }
  return b.done();
}
// ---------- cockpit edge, folded hood ----------
function leather() {
  const b = new Bag(); framed(b, 'leatherRed', skin, TOP, cockpit, 0.030, 0.012, { lift: -0.0015, side: -0.004 });
  const U = [[0.600, -0.345], [0.602, -0.50], [0.545, -0.665], [0.36, -0.762], [0, -0.800], [-0.36, -0.762], [-0.545, -0.665], [-0.602, -0.50], [-0.600, -0.345]], path = lay(skin, TOP, U, 90), H = t => { const e = min(1, min(t, 1 - t) / 0.17); return Math.sqrt(max(0.0004, 1 - (1 - e) ** 2)); };
  b.sweep('leatherRed', path, [[-0.080, -0.002], [-0.072, 0.013], [-0.048, 0.034], [-0.012, 0.045], [0.026, 0.042], [0.058, 0.026], [0.076, 0.010], [0.082, -0.002]], { open: true, scale: t => [0.45 + 0.55 * H(t), 0.10 + 0.90 * H(t)] });
  const inside = path.map((q, i) => ({ q, t: i / 90 })).filter((_, i) => i > 6 && i < 84); b.sweep('thread', inside.map(({ q, t }) => ({ p: off(q.p, q.n, 0.0462 * (0.10 + 0.90 * H(t))), n: q.n })), rect(0.0022, 0.0016, 0.0005, 1));
  for (let k = 0; k < 15; k++) { const i = 8 + Math.round(k * 74 / 14), q = path[i], t = unit([path[i + 1].p[0] - path[i - 1].p[0], path[i + 1].p[1] - path[i - 1].p[1], path[i + 1].p[2] - path[i - 1].p[2]]), a = [q.n[1] * t[2] - q.n[2] * t[1], q.n[2] * t[0] - q.n[0] * t[2], q.n[0] * t[1] - q.n[1] * t[0]], h = H(i / 90), w = 0.45 + 0.55 * h, p = off(off(q.p, a, 0.072 * w), q.n, 0.013 * (0.1 + 0.9 * h)); b.lathe('chrome', frame(p, unit([q.n[0] + a[0], q.n[1] + a[1], q.n[2] + a[2]])), [[-0.001, 0.0055], [0.0015, 0.0052], [0.0030, 0.0030], [0.0034, 0.0004]], 14); }
  return b.done();
}
function lamps() {
  const b = new Bag(); roundLamp(b, frame(LAMP.o, LAMP.a), LAMP.r, { ring: 0.0145, dome: 0.020, deep: 0.055, bulbR: 0.22, back: 0.008 });
  const q = seat(skin, FRONT, 0.500, 0.436); roundLamp(b, frame(off(q.p, q.n, 0.003), unit([q.n[0] * 0.55, q.n[1] * 0.4, q.n[2]])), 0.0265, { ring: 0.006, dome: 0.012, deep: 0, glass: 'amber' }); return b.done();
}
function face() { // six slim bars in an oval, the mark in the middle
  const b = new Bag(); framed(b, 'chrome', skin, FRONT, mouth, 0.015, 0.009, { lift: -0.004, side: 0.003 }); const Z = x => 1.668 - 0.25 * x * x;
  for (let k = 0; k < 8; k++) { const y = 0.331 + k * 0.0163, xs = range(-0.32, 0.32, 60).filter(x => mouth(x, y) < 0.004); if (xs.length > 2) b.sweep('chrome', xs.map(x => ({ p: [x, y, Z(x)], n: [0, 0, 1] })), [[-0.0032, -0.007], [-0.0028, 0.002], [0, 0.005], [0.0028, 0.002], [0.0032, -0.007]]); }
  for (const x of [-0.17, 0, 0.17]) { const ys = range(0.31, 0.46, 20).filter(y => mouth(x, y) < 0.004); b.sweep('chrome', [ys[0], ys.at(-1)].map(y => ({ p: [x, y, Z(x) - 0.006], n: [0, 0, 1] })), rect(0.005, 0.008, 0.001, 1)); }
  const F = frame([0, 0.387, Z(0) + 0.012], [0, 0.03, 1]); b.lathe('chrome', F, [[-0.016, 0.033], [0, 0.033], [0.003, 0.031], [0.003, 0.0275, 1], [0.001, 0.027]], 40); b.lathe('enamel', F, [[0.001, 0.0272], [0.0030, 0.015], [0.0036, 0.0004]], 36); b.mark('emblem', 0.019, (x, y) => ({ p: F.at(x, y, 0.0032), n: F.z }), 0.0016); return b.done();
}
const BLADE = [[-0.0235, 0.001], [-0.0185, 0.012], [0, 0.0175], [0.0185, 0.012], [0.0235, 0.001], [0.010, -0.003], [-0.010, -0.003]], ENDS = q => { const e = min(1, min(q, 1 - q) / 0.10), r = Math.sqrt(1 - (1 - e) ** 2); return [max(0.05, r), max(0.15, r)]; };
function chrome() {
  const b = new Bag(); b.sweep('chrome', around(skin, 1.02, 0.352, 21, 67, 34, { lift: 0.020 }), BLADE, { scale: ENDS }); b.sweep('chrome', around(skin, -1.04, 0.420, 161, 110, 38, { lift: 0.020 }), BLADE, { scale: ENDS });
  strip(b, 'chrome', skin, SIDE, [[0.66, 0.212], [0, 0.200], [-0.66, 0.212]], 40, 0.011, 0.006, { taper: 0.05 });
  // Fine moulding on the flank: rises from behind the front wheel and runs out over the rear one.
  strip(b, 'chrome', skin, SIDE, [[0.62, 0.548], [0.2, 0.553], [-0.3, 0.566], [-0.66, 0.590]], 60, 0.0085, 0.0045, { taper: 0.10 });
  pullHandle(b, skin, -0.355, 0.640, 0.100, { view: SIDE, high: 0.020 }); const l = seat(skin, SIDE, -0.275, 0.638); b.lathe('chrome', frame(l.p, l.n), [[-0.001, 0.0070], [0.003, 0.0070, 1], [0.0035, 0.0035], [0.002, 0.0004]], 16);
  for (const [z, w] of [[-0.915, 0.028]]) { const q = drop(skin, [0.27, 1.3, z], [0, -1, 0]); b.sweep('chrome', range(-0.030, 0.045, 8).map(t => { const p = drop(skin, [0.27, 1.3, z - t], [0, -1, 0]); return { p: off(p.p, p.n, 0.004), n: p.n }; }), rect(w * 0.6, 0.007, 0.003, 2), { scale: t => [1 - 0.35 * t, 1] }); void q; } // boot hinges
  return b.done();
}
function tail() {
  const b = new Bag(); for (const [x, y, r, glass] of [[0.468, 0.556, 0.040, 'lightRed'], [0.482, 0.466, 0.0265, 'amber']]) { const q = seat(skin, REAR, x, y), F = frame(off(q.p, q.n, 0.004), unit([q.n[0] * 0.75, q.n[1] * 0.35, q.n[2]])); b.lathe('chrome', F, [[-0.035, r + 0.0085], [0.004, r + 0.0085], [0.010, r + 0.006], [0.0115, r + 0.002], [0.009, r * 0.985]], 40); b.lathe(glass, F, range(0, 1, 12).map((t, i) => [0.009 + 0.017 * (1 - (1 - t) ** 2) ** 0.8 + (i % 2 && i < 12 ? 0.0011 : 0), max(r * 0.985 * (1 - t), 0.0004)]), 40); }
  return b.done();
}
function rear() {
  const b = new Bag(); numberPlate(b, plateFrame(skin, 0.395, 0.012), '05-22', '510', { w: 0.24, h: 0.12 });
  const q = seat(skin, REAR, 0, 0.500), F = frame(off(q.p, q.n, 0.002), q.n); b.sweep('chrome', range(-0.075, 0.075, 14).map(x => ({ p: F.at(x, 0, 0.012 * Math.sqrt(max(0, 1 - (x / 0.078) ** 4))), n: F.z })), [[-0.013, -0.016], [-0.012, 0.004], [0, 0.011], [0.012, 0.004], [0.013, -0.016]]); // handle and plate lamp in one
  b.text('chrome', 'SUZUME', 0.021, writing(skin, REAR, 0, 0.588), { track: 0.75, weight: 0.12, slant: 0.22, relief: 0.0030 });
  return b.done();
}
function filler() { const b = new Bag(), q = seat(skin, TOP, 0.535, -1.12), F = frame(q.p, q.n); b.lathe('chrome', F, [[-0.004, 0.041], [0.003, 0.041], [0.010, 0.037], [0.013, 0.030], [0.013, 0.016], [0.0155, 0.012], [0.0155, 0.0004]], 40, { wave: t => 1 }); for (const s of [1, -1]) b.sweep('chrome', range(0, 1, 6).map(t => ({ p: F.at(s * (0.026 + 0.020 * t), 0, 0.010 - 0.004 * t), n: F.z })), rect(0.012, 0.007, 0.002, 1), { scale: t => 1 - 0.4 * t }); return b.done(); }
function mirrors() { const b = new Bag(), f = seat(skin, TOP, 0.603, 0.315); bulletMirror(b, f, [0.655, 0.800, 0.300], { r: 0.046, long: 0.078, flat: 0.94, stem: 0.0046 }); return b.done(); }
function exhaust() { const b = new Bag(); pipe(b, frame([0.345, 0.232, -1.735], [0.05, -0.06, -1]), 0.0205, { long: 0.40, flare: 0.002 }); return b.done(); }

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.08, -1.95, 0.85, 0.95, 1.9], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.17, 0.12, y)), lines,
    zones: [['paint', half((x, y, z) => -skin(x, y, z) - 0.0115)], ['alcantara', half((x, y, z) => max(0.13 - y, z - 0.56, -0.80 - z))], ['dark', null]] },
  { name: 'windscreen', mesh: windscreen }, { name: 'leather', mesh: leather }, { name: 'lamps', mesh: lamps, mirror: true }, { name: 'face', mesh: face }, { name: 'chrome', mesh: chrome, mirror: true }, { name: 'tail', mesh: tail, mirror: true }, { name: 'rear', mesh: rear },
  { name: 'filler', mesh: filler }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'exhaust', mesh: exhaust }, ...ribWheel(S),
];
