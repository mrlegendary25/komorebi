// Hotaru: glass, light and air. Everything that shines is one thin line, and the tail carries the lantern of the insect.
import { abs, curve, cut, max, min, mix, step5 } from '../../kit/math.js';
import { well } from '../../kit/body.js';
import { drop, edges, FRONT, poly, range, REAR, SIDE, unit } from '../../kit/shape.js';
import { Bag, bead, bladeMirror, frame, numberPlate, rect, seat, slats, writing } from '../../kit/trim.js';
import { aeroWheel } from '../../kit/wheels.js';
import { archF, archR, body as lower, cabin, skin, tunnel } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), FAR = 1, off = (p, n, s) => p.map((v, i) => v + n[i] * s);
// ---------- the bubble: glass wherever the cabin rises clear of the body ----------
const bubble = (x, y, z) => (z < 1.3 && y > 0.62 ? max(cabin(x, y, z) - lower(x, y, z) + 0.030, z - 1.090 + 0.16 * x * x, -2.13 - z) : 1), windows = (x, y, z) => max(bubble(x, y, z) + 0.016, -1.080 - z);
// ---------- openings ----------
const cavity = (x, y, z, s) => max(s + 0.020 + 0.050 * step5(0.86, 0.74, y), 0.130 - y, z - 0.96, mix(-0.64, -0.34, step5(0.52, 0.66, x)) - z, x - 0.80);
const mouth = edges([[[0, 0.178], [0.30, 0.180], [0.520, 0.192]], [[0.520, 0.192], [0.470, 0.268]], [[0.470, 0.268], [0.25, 0.262], [0, 0.260], [-0.25, 0.262], [-0.470, 0.268]], [[-0.470, 0.268], [-0.520, 0.192]], [[-0.520, 0.192], [-0.30, 0.180], [0, 0.178]]], [0.03, 0.03, 0.03, 0.03, 0]), gill = edges([[[0.640, 0.200], [0.760, 0.205]], [[0.760, 0.205], [0.860, 0.390]], [[0.860, 0.390], [0.790, 0.392]], [[0.790, 0.392], [0.690, 0.300], [0.640, 0.200]]], [0.02, 0.015, 0.02, 0.02]);
// The line of light: over the whole nose and round the corners.
const lineY = x => 0.447 + 0.018 * step5(0.45, 0.92, x), lineF = (x, y) => max(abs(y - lineY(x)) - 0.0125 - 0.006 * step5(0.50, 0.60, x), x - 0.905);
const tailSlot = (x, y) => max(abs(y - 0.6100) - 0.0150, x - 0.365);
const body = (x, y, z) => {
  const s = skin(x, y, z); let f = s;
  if (y > 0.09 && z < 1.05 && z > -0.7) f = cut(f, cavity(x, y, z, s), 0.005);
  if (y > 0.64) f = cut(f, max(windows(x, y, z), -s - 0.055), 0.003);
  if (z < -0.2) f = cut(f, tunnel(x, y, z), 0.016);
  if (x > 0.35) f = cut(f, min(well(archF, 0.56, x, y, z, s), well(archR, 0.660, x, y, z, s)), 0.008);
  if (z > 1.55 && y < 0.55) f = cut(f, max(min(mouth(x, y), gill(x, y)), -s - 0.20), 0.010);
  if (z > 1.55 && y > 0.40 && y < 0.51) f = cut(f, max(lineF(x, y), -s - 0.022), 0.003);
  if (z < -2 && x < 0.5) f = cut(f, max(tailSlot(x, y), -s - 0.022), 0.003);
  return f;
};
// ---------- shut lines ----------
const door = edges([[[0.640, 0.900], [0.720, 0.60], [0.620, 0.205]], [[0.620, 0.205], [-0.180, 0.205]], [[-0.180, 0.205], [-0.215, 0.52], [-0.330, 0.900]], [[-0.330, 0.900], [0.640, 0.900]]], [0.06, 0.06, 0, 0]);
const lines = [
  { kind: 'gap', width: 1.0, g: (x, y, z) => (x > 0.55 && z < 0.85 && z > -0.45 && y > 0.17 && y < 0.88 ? door(z, y) : FAR), mask: (x, y, z) => step5(0.012, 0.016, tunnel(x, y, z)) },
  { kind: 'gap', width: 1.0, g: (x, y, z) => (z > 1.0 && z < 2.1 && y > 0.5 ? max(abs(x) - 0.655 + 0.05 * (z - 1.2), z - 1.900 + 0.20 * x * x) : FAR), mask: (x, y, z) => step5(1.100, 1.104, z) },
  { kind: 'gap', width: 1.0, g: (x, y, z) => (z < -1.95 && y > 0.7 ? z + 2.235 - 0.10 * x * x : FAR), mask: x => step5(0.780, 0.776, x) },
];
// Two tones: the lower edge all around is black, so the body seems to float.
const water = curve([[2.4, 0.300], [2.1, 0.292], [1.75, 0.240], [1.3, 0.200], [0.7, 0.196], [-0.6, 0.196], [-1.0, 0.215], [-1.7, 0.300], [-2.1, 0.420], [-2.6, 0.500]], 0.08), black = (x, y, z) => min(y - water(z), bubble(x, y, z));

// ---------- parts ----------
const nose = (x, y, d = 0) => { const q = drop(skin, [x, y, 2.9], [0, 0, -1]); return { p: off(q.p, q.n, d), n: q.n }; }, back = (x, y, d = 0) => { const q = drop(skin, [x, y, -2.9], [0, 0, 1]); return { p: off(q.p, q.n, d), n: q.n }; };
function light() {
  const b = new Bag(), inner = range(-0.560, 0.560, 70).map(x => nose(x, lineY(abs(x)), -0.012)), cord = [[-0.0030, -0.004], [-0.0028, 0.0020], [0, 0.0034], [0.0028, 0.0020], [0.0030, -0.004]]; b.sweep('glow', inner, cord, { open: true });
  for (const s of [-1, 1]) { b.sweep('lightWhite', range(0.585, 0.892, 24).map(x => nose(s * x, lineY(x), -0.010)), [[-0.0085, -0.006], [-0.0075, 0.0030], [0, 0.0048], [0.0075, 0.0030], [0.0085, -0.006]], { open: true, scale: t => [0.55 + 0.45 * Math.sin((s > 0 ? t : 1 - t) * Math.PI * 0.62 + 0.55), 1] }); b.sweep('amber', range(0.600, 0.885, 20).map(x => nose(s * x, lineY(x) - 0.0125, -0.013)), rect(0.0030, 0.0040, 0.001, 1)); }
  b.mark('glow', 0.0330, writing(skin, FRONT, 0, 0.392), 0.0020); return b.done();
}
function sills() { const b = new Bag(), path = range(0.820, -0.760, 60).map(z => { const q = drop(skin, [1.5, 0.176, z], [-1, 0, 0]); return { p: off(q.p, q.n, 0.0006), n: q.n }; }); b.sweep('glow', path, bead(0.0052, 0.0026), { open: true }); b.sweep('paint2', range(0.88, -0.93, 50).map(z => { const q = drop(skin, [1.5, 0.150, z], [-1, 0, 0]); return { p: [q.p[0] - 0.012, 0.112, z], n: [0, 1, 0] }; }), [[-0.050, 0.004], [-0.042, 0.010], [0.06, 0.012], [0.06, -0.008], [-0.040, -0.005]].map(([a, c]) => [a, c])); return b.done(); }
function lantern() { // rings of light around the mouths of the tunnels, a thread of light between them
  const b = new Bag(), rim = (z, k, d) => range(0, 1, 90).slice(0, -1).map(t => { const a = t * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = 0.4; const X = 0.565, Y = 0.610; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (tunnel(X + c * m, Y + s * m, z) < k) lo = m; else hi = m; } return [X + c * lo, Y + s * lo]; }).map(([x, y]) => (d === null ? { p: [x, y, z], n: unit([0.565 - x, 0.610 - y, -0.4]) } : back(x, y, d)));
  b.sweep('lightRed', rim(-2.42, 0.0135, -0.0010), rect(0.0095, 0.0085, 0.003, 2), { closed: true }); b.sweep('blackPlastic', rim(-2.42, 0.0230, -0.0010), rect(0.0095, 0.0050, 0.002, 1), { closed: true }); for (const [z, k] of [[-2.22, -0.004], [-2.02, -0.004], [-1.82, -0.004]]) b.sweep('glow', rim(z, k, null), rect(0.0058, 0.0050, 0.0015, 1), { closed: true });
  return b.done();
}
function tail() {
  const b = new Bag(); b.sweep('lightRed', range(-0.372, 0.372, 40).map(x => back(x, 0.610, -0.012)), [[-0.0055, -0.004], [-0.0050, 0.0024], [0, 0.0040], [0.0050, 0.0024], [0.0055, -0.004]], { open: true }); b.mark('glow', 0.0380, writing(skin, REAR, 0, 0.700), 0.0022); b.text('emblem', 'HOTARU', 0.0230, writing(skin, REAR, 0, 0.548), { track: 1.10, weight: 0.12, relief: 0.0022 });
  for (const s of [-1, 1]) b.sweep('amber', range(0.755, 0.880, 10).map(x => back(s * x, 0.640 + 0.10 * (x - 0.755), -0.0005)), bead(0.0085, 0.0035), { open: true });
  const q = seat(skin, REAR, 0, 0.440); numberPlate(b, frame([0, 0.436, q.p[2] - 0.022], [0, 0.20, -1]), '06-20', '358'); for (const x of [-0.54, -0.33, 0.33, 0.54]) b.slab('blackPlastic', poly([[-1.780, 0.132, 0.01], [-2.220, 0.182, 0.03], [-2.315, 0.262, 0.05], [-2.330, 0.420, 0.03], [-2.080, 0.340, 0.06]], 0.02), (u, v, h) => [x + h + Math.sign(x) * 0.05 * max(0, -1.78 - u), v, u], -0.0040, 0.0040, 0.0014, { back: true });
  b.sweep('paint2', range(-0.700, 0.700, 50).map(x => { const d = drop(skin, [x, 1.6, -2.385 + 0.075 * x * x], [0, -1, 0]); return { p: off(d.p, d.n, 0.001), n: d.n }; }), [[-0.055, -0.002], [-0.040, 0.004], [0.030, 0.017], [0.052, 0.026], [0.057, 0.024], [0.050, 0.006], [0.040, -0.002]].map(([a, c]) => [a, c]), { scale: t => { const e = min(1, min(t, 1 - t) / 0.12); return [1, 0.15 + 0.85 * Math.sqrt(1 - (1 - e) ** 2)]; } }); return b.done();
}
function face() { const b = new Bag(); for (let k = 0; k < 4; k++) { const y = 0.196 + k * 0.0195, l = range(-0.52, 0.52, 24).filter(x => mouth(x, y) < 0.003).map(x => nose(x, y, -0.030).p); slats(b, 'blackPlastic', [l], 0.034, 0.0032, 8); } b.sweep('paint2', range(-0.930, 0.930, 60).map(x => { const z = drop(skin, [x, 0.170, 2.9], [0, 0, -1])?.p[2] ?? 1.7; return { p: [x, 0.124 + 0.022 * step5(0.78, 0.93, abs(x)), z - 0.030], n: [0, 1, 0] }; }), [[-0.075, 0.003], [-0.068, 0.008], [0.10, 0.012], [0.10, -0.010], [-0.062, -0.006]]); return b.done(); }
function gills() { const b = new Bag(); for (let k = 0; k < 2; k++) b.sweep('blackPlastic', range(0, 1, 10).map(t => nose(mix(0.672, 0.812, t) + k * 0.040, mix(0.205, 0.390, t), -0.030)), rect(0.0040, 0.040, 0.0015, 1)); return b.done(); }
function glazing() { // hoops over the glass, louvres behind
  const b = new Bag(), arc = (z, a) => { const c = Math.cos(a), s = Math.sin(a), q = drop(skin, [c * 1.7, 0.72 + s * 1.7, z + 0.10 * c * c], [-c, -s, 0]); return q; }; b.sweep('blackPlastic', range(0.12, Math.PI / 2, 34).map(a => arc(-0.400, a)), bead(0.052, 0.0022), { open: true }); b.sweep('blackPlastic', range(0.20, Math.PI / 2, 30).map(a => arc(-1.090, a)), bead(0.030, 0.0018), { open: true });
  for (let k = 0; k < 6; k++) { const z = -1.240 - k * 0.115, w = 0.30 - 0.030 * k; b.sweep('gap', range(0, w, 14).map(x => { const q = drop(skin, [x, 1.6, z + 0.10 * x * x], [0, -1, 0]); return { p: off(q.p, q.n, 0.0002), n: q.n }; }), bead(0.0200, 0.0008), { open: true }); b.sweep('paint2', range(0, w + 0.006, 14).map(x => { const q = drop(skin, [x, 1.6, z + 0.012 + 0.10 * x * x], [0, -1, 0]); return { p: off(q.p, q.n, 0.0006), n: q.n }; }), [[-0.022, -0.001], [-0.012, 0.0030], [0.010, 0.0085], [0.013, 0.0080], [0.010, 0.0040], [-0.010, -0.001]]); }
  return b.done();
}
function mirrors() { const b = new Bag(); bladeMirror(b, seat(skin, SIDE, 0.660, 0.752), [0.990, 0.846, 0.600], { a: 0.056, h: 0.021, d: 0.085, mat: 'paint2', armMat: 'paint2', arm: [0.050, 0.008], inward: 0.1 }); b.slab('paint2', rect(0.120, 0.020, 0.009, 4), (u, v, h) => { const d = seat(skin, SIDE, -0.135 - u, 0.655 + v - 0.03 * u); return off(d.p, d.n, h); }, -0.002, 0.0012, 0.0006); return b.done(); }
function port() { const b = new Bag(), q = seat(skin, SIDE, 1.020, 0.560), F = frame(q.p, q.n); b.lathe('glow', F, [[-0.003, 0.0370], [0.0012, 0.0365], [0.0012, 0.0345], [-0.003, 0.0340]], 44); b.mark('glow', 0.0150, (u, v) => ({ p: F.at(u, v, 0.0004), n: F.z }), 0.0008); return b.done(); }
const paint = (x, y, z) => -skin(x, y, z) - 0.0115;

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.06, -2.62, 1.10, 1.22, 2.40], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, limit: half((x, y, z) => (abs(black(x, y, z)) < 0.02 ? 0.016 : 0.09)), slack: half((x, y, z) => 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.14, 0.10, y)), lines,
    zones: [['paint2', half((x, y, z) => max(paint(x, y, z), black(x, y, z)))], ['paint', half(paint)], ['paint', half((x, y, z) => max(tunnel(x, y, z) - 0.02, -skin(x, y, z) - 0.050, z + 0.25))], ['paint2', half((x, y, z) => max(tunnel(x, y, z) - 0.02, z + 0.3))], ['alcantara', half((x, y, z) => max(0.118 - y, z - 1.00, -0.66 - z, 0.58 - y + 3 * step5(0.48, 0.68, y)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => skin(x, y, z) + 0.0046), box: [-0.064, 0.64, -1.20, 0.86, 1.20, 1.16], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, zones: [['glass', half((x, y, z) => windows(x, y, z) - 0.006)], [null, null]] },
  { name: 'light', mesh: light }, { name: 'sills', mesh: sills, mirror: true }, { name: 'lantern', mesh: lantern, mirror: true }, { name: 'tail', mesh: tail }, { name: 'face', mesh: face }, { name: 'gills', mesh: gills, mirror: true }, { name: 'glazing', mesh: glazing, mirror: true }, { name: 'mirrors', mesh: mirrors, mirror: true }, { name: 'port', mesh: port }, ...aeroWheel(S),
];
