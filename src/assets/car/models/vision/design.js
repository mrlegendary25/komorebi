// Cabin of the show cars: two petals to sit in, a dashboard like a blade that floats in front of them, a yoke instead of a wheel, lines of light. Walls and floor belong to the car around it.
// In the driver's space of fittings/, so every car can scale it to its size. The driver wears a helmet in the colour of the car.
import { abs, cos, curve, ellipsoid, exp, hypot, max, min, mix, PI, sin, smax, smin, step5 } from '../../kit/math.js';
import { add, oval, range, sub, through, unit } from '../../kit/shape.js';
import { Bag, bead, frame, rect, ring } from '../../kit/solids.js';
import { DIALS } from '../classic/dials.js';

const DX = 0.37, up = [0, 1, 0], FACE = 0.0632; // radius of the instruments
// ---------- seats: one shell from the headrest to the knees ----------
const SPINE = through([[0.915, -0.704], [0.860, -0.692], [0.800, -0.664], [0.700, -0.630], [0.600, -0.602], [0.500, -0.581], [0.400, -0.562], [0.320, -0.543], [0.262, -0.500], [0.237, -0.430], [0.234, -0.350], [0.246, -0.250], [0.262, -0.150], [0.267, -0.070], [0.252, 0.000], [0.215, 0.050]]), LONG = SPINE.length3;
const halfW = curve([[-0.05, 0.088], [0.02, 0.092], [0.06, 0.098], [0.10, 0.104], [0.15, 0.165], [0.20, 0.222], [0.30, 0.232], [0.40, 0.212], [0.48, 0.214], [0.56, 0.228], [0.70, 0.234], [0.85, 0.218], [0.95, 0.190], [1.05, 0.150]], 0.016, 0.005), curl = curve([[0, 0.030], [0.08, 0.026], [0.14, 0.030], [0.22, 0.070], [0.35, 0.088], [0.50, 0.100], [0.65, 0.080], [0.80, 0.050], [0.92, 0.024], [1, 0.014]], 0.03, 0.005);
const round = v => Math.sqrt(max(0, 1 - max(0, 1 - v / 0.055) ** 2)) * Math.sqrt(max(0, 1 - max(0, (v - 0.930) / 0.070) ** 2)), RIB = 0.062;
const seat = (t, v, back = false) => {
  const [y, z] = SPINE(v), a = SPINE(max(0, v - 2e-3)), b = SPINE(min(1, v + 2e-3)), l = hypot(b[0] - a[0], b[1] - a[1]), n = [0, (b[1] - a[1]) / l, -(b[0] - a[0]) / l], u = abs(t), w = halfW(v) * round(v);
  const sewn = step5(0.66, 0.56, u) * step5(0.16, 0.20, v) * step5(0.93, 0.89, v), pipe = 0.0052 * (abs(sin(PI * v * LONG / RIB)) ** 0.55 - 0.6) * sewn; return add([DX + t * w * (1 - 0.07 * u ** 3), y, z], n, curl(v) * u ** 2.4 * round(v) + (back ? -0.006 - 0.026 * (1 - u ** 3) * round(v) : pipe));
};
function seats() {
  const b = new Bag(); b.surf('leatherRed', (u, v) => seat(2 * u - 1, v), 16, 150, p => add(p, [0, 0.7, 0.7], -1)); b.surf('paint', (u, v) => seat(2 * u - 1, v, true), 14, 60, p => add(p, [0, 0.7, 0.7]));
  const rim = v => t => { const p = seat(t, v), q = seat(t, v, true); return { p: p.map((c, i) => (c + q[i]) / 2), n: unit(sub(p, q)) }; }, edge = [...range(0.004, 0.996, 80).map(v => rim(v)(1)), ...range(0.996, 0.004, 80).map(v => rim(v)(-1))]; b.sweep('caliper', edge, ring(0.0052, 8), { closed: true });
  b.sweep('blackPlastic', [-0.42, -0.02].map(z => ({ p: [DX, 0.178, z], n: up })), rect(0.110, 0.060, 0.010, 2)); return b.done();
}
// ---------- dashboard ----------
const blade = (t, k, d) => { const u = abs(t), c = 0.170 * (1 - 0.45 * u ** 3), x = 0.640 * t, z = 0.425 - 0.330 * u ** 2.8, lean = 0.55 * u ** 2 * Math.sign(t); return [x + (k - 0.5) * c * lean, 0.764 - 0.038 * u ** 2 + d - 0.010 * (k - 0.5) ** 2 * 4, z + (0.5 - k) * c]; };
const thick = k => 0.0120 * sin(PI * min(1, max(0, k)) ** 0.8) ** 0.7;
function dash() {
  const b = new Bag(); b.surf('alcantara', (u, k) => blade(2 * u - 1, k, thick(k)), 60, 10, p => add(p, up, -1)); b.surf('leatherRed', (u, k) => blade(2 * u - 1, k, -thick(k)), 60, 10, p => add(p, up)); b.sweep('chrome', range(-1, 1, 60).map(t => ({ p: blade(t, 0.985, 0), n: [0, 0.4, -1] })), ring(0.0042, 8)); b.sweep('glow', range(-0.97, 0.97, 60).map(t => ({ p: blade(t, 0.985, -0.0062), n: [0, 0, -1] })), ring(0.0022, 6));
  for (const [i, D] of DIALS.entries()) { // two discs of black glass, scale and figures are light
    const F = frame(D.o, D.axis), r = FACE, at = (a, q, h = 0.0014) => F.at(sin(a) * q, cos(a) * q, h), dot = (x, y) => ({ p: F.at(x, y, 0.0012), n: F.z });
    b.lathe('blackPlastic', F, [[-0.020, 0.0004], [-0.018, 0.022], [-0.008, 0.054], [-0.001, r + 0.0010], [0.0020, r + 0.0006], [0.0026, r - 0.0010]], 64); b.lathe('gap', F, [[0.0010, r], [0.0010, 0.0004]], 64); b.lathe('caliper', F, [[0.0024, r + 0.0004], [0.0036, r - 0.0006], [0.0024, r - 0.0020]], 96);
    const marks = i ? ['0', '20', '40', '60', '80', '100'] : ['0', '100', '200', '300', '400', '500', '600'], N = (marks.length - 1) * 10; for (let k = 0; k <= N; k++) { const a = mix(D.from, D.to, k / N), big = k % 10 === 0, half = k % 5 === 0; b.sweep('glow', [at(a, r * (big ? 0.80 : half ? 0.85 : 0.88)), at(a, r * 0.93)].map(p => ({ p, n: F.z })), rect(big ? 0.0013 : 0.0006, 0.0005, 0.0002, 1)); }
    marks.forEach((s, k) => { const a = mix(D.from, D.to, k / (marks.length - 1)); b.text('glow', s, 0.0086, (x, y) => dot(sin(a) * r * 0.615 + x, cos(a) * r * 0.615 + y), { weight: 0.14, track: 0.2, relief: 0.0004 }); }); b.text('glow', i ? 'POWER' : 'KM/H', 0.0058, (x, y) => dot(x, y - r * 0.56), { weight: 0.13, track: 0.3, relief: 0.0004 });
    b.lathe('caliper', F, [[0.001, 0.0066], [0.0046, 0.0060], [0.0058, 0.0032], [0.0060, 0.0004]], 24); b.tube('chrome', [F.at(0, 0, -0.018), F.at(0, 0.024, -0.045), blade(D.o[0] / 0.640, 0.75, -0.004)], 0.0050, { sides: 8, up: [1, 0, 0] });
  } return b.done();
}
const needle = D => () => { const b = new Bag(), F = frame(D.o, D.axis); b.sweep('lightWhite', [-0.18, 0, 0.92].map(t => ({ p: F.at(0, t * FACE, 0.0036), n: F.z })), rect(0.0020, 0.0008, 0.0003, 1), { scale: t => [1 - 0.6 * t, 1] }); return b.done(); };
/** A fin in the colour of the car runs through the middle of the cabin, with a line of light on its back. */
function spine() {
  const b = new Bag(), H = curve([[-0.74, 0.600], [-0.60, 0.470], [-0.42, 0.395], [-0.20, 0.375], [0.02, 0.410], [0.18, 0.520], [0.32, 0.690], [0.42, 0.760]], 0.05), path = range(-0.72, 0.345, 56).map(z => { const s = H.d(z), l = hypot(1, s); return { p: [0, H(z), z], n: [0, 1 / l, -s / l] }; });
  b.sweep('paint', path, [[-0.070, -0.330], [-0.050, -0.100], [-0.0340, -0.0200], [-0.0180, -0.0020], [0, 0], [0.0180, -0.0020], [0.0340, -0.0200], [0.050, -0.100], [0.070, -0.330]], { open: true, scale: t => [mix(1.35, 0.75, t), 1] }); b.sweep('glow', path, bead(0.0050, 0.0026, 4), { open: true });
  const g = [0.0, H(-0.12) + 0.004, -0.12]; b.lathe('chrome', frame(g, up), [[-0.006, 0.0300], [0.004, 0.0290], [0.010, 0.0235], [0.011, 0.0215]], 40); b.lathe('screen', frame(g, up), [[0.0104, 0.0218], [0.0125, 0.0120], [0.0130, 0.0004]], 32); return b.done(); // the one button
}
// ---------- yoke ----------
const AX = [0, sin(0.40), -cos(0.40)], W = frame([0, 0, 0], AX), RIM = 0.176;
function yoke() {
  const b = new Bag(), from = -0.66, to = 0.78, on = (s, a, h = 0) => W.at(s * cos(a) * RIM, sin(a) * RIM, h);
  for (const s of [-1, 1]) { b.sweep('leatherBlack', range(from, to, 26).map(a => ({ p: on(s, a), n: W.z })), ring(1, 14), { scale: t => { const k = 0.0128 + 0.0034 * sin(PI * t) ** 0.7; return [k, k * 1.12]; } }); for (const [a, r] of [[from, 0.0140], [to, 0.0140]]) b.lathe('caliper', frame(on(s, a), unit(sub(on(s, a + 0.02), on(s, a - 0.02)))), [[-0.006, r - 0.002], [-0.004, r + 0.0008], [0.004, r + 0.0008], [0.006, r - 0.002], [0.006, 0.0004]], 20); }
  b.sweep('chrome', range(-1, 1, 40).map(t => ({ p: W.at(t * RIM * 0.985, -0.030 * (1 - t * t) + 0.006, -0.008 * (1 - t * t)), n: W.z })), rect(0.0300, 0.0090, 0.0040, 3), { scale: t => [0.75 + 0.45 * abs(2 * t - 1) ** 2, 1] });
  const H = frame(W.at(0, -0.024, 0.0005), AX); b.lathe('blackPlastic', H, [[-0.30, 0.0200], [-0.05, 0.0210], [-0.022, 0.0330], [-0.004, 0.0370], [0.004, 0.0362], [0.0062, 0.0335], [0.0062, 0.0004]], 40); b.lathe('glow', H, [[0.0058, 0.0318], [0.0072, 0.0308], [0.0058, 0.0298]], 56); b.mark('emblem', 0.0155, (u, v) => ({ p: H.at(u, v, 0.0062), n: H.z }), 0.0012);
  return b.done();
}
// ---------- helmet ----------
const TURN = 0.14, inHead = f => (x, y, z) => { const a = x - DX, b = z + 0.520; return f(a * cos(TURN) - b * sin(TURN), y - 0.955, a * sin(TURN) + b * cos(TURN)); };
const shell = inHead((x, y, z) => smax(smin(ellipsoid(x, y - 0.020, z + 0.020, 0.1230, 0.1370, 0.1480), ellipsoid(x, y + 0.066, z - 0.050, 0.0900, 0.0600, 0.0980), 0.075), -(y + 0.108 + 0.16 * z), 0.022)), visor = inHead((x, y, z) => oval(0.135 * Math.atan2(x, z + 0.02), y - 0.006 - 0.10 * abs(x) * 0.3, 0.172, 0.0480, 3));
const neck = () => { const b = new Bag(); b.lathe('leatherBlack', frame([DX, 0.800, -0.568], up), [[0, 0.0660], [0.030, 0.0640], [0.075, 0.0590]], 32); return b.done(); };

export const PARTS = [
  { name: 'seat', mesh: seats, mirror: true }, { name: 'dash', mesh: dash }, { name: 'needle1', mesh: needle(DIALS[0]) }, { name: 'needle2', mesh: needle(DIALS[1]) }, { name: 'spine', mesh: spine }, { name: 'yoke', group: 'steer', mesh: yoke }, { name: 'head-neck', mesh: neck },
  { name: 'head-helmet', f: shell, box: [DX - 0.16, 0.81, -0.72, DX + 0.16, 1.14, -0.32], maxCell: 0.016, minCell: 0.004, tol: 2e-4, simplify: 3e-4, maxEdge: 0.04, lines: [{ kind: 'gap', width: 1.0, g: visor }], zones: [['caliper', visor], ['paint2', inHead((x, y, z) => max(abs(x) - 0.0160 - 0.10 * max(0, -z), 0.055 - y))], ['paint', null]] },
];
