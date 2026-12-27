// Kaguya: moonlight on lacquer. Two crescents light the way, the full moon stands in the tail and turns red when she brakes.
import { abs, cos, curve, cut, hypot, max, min, mix, PI, sin, sqrt, step5 } from '../../kit/math.js';
import { add, drop, normalAt, range, sample, TOP, unit } from '../../kit/shape.js';
import { Bag, bead, frame, grooves, rect, ring, writing } from '../../kit/trim.js';
import { moonWheel } from '../../kit/wheels.js';
import { archF, archR, crescent, crestY, hull, outX, raft, raftY, skin, top, under } from './skin.js';
import { SPEC as S } from './spec.js';

const half = f => (x, y, z) => f(abs(x), y, z), TAU = 2 * PI, MOON = [0, 0.560, -2.600], disc = (x, y) => hypot(x, y - MOON[1]);
// ---------- the glass: one piece from the bonnet to the tail ----------
const sill = curve([[1.7, 0.70], [1.3, 0.640], [1.0, 0.642], [0.5, 0.655], [0, 0.668], [-0.5, 0.690], [-0.9, 0.735], [-1.2, 0.800], [-1.5, 0.880], [-1.8, 0.98]], 0.06), glass = (x, y, z) => (y > 0.5 && z < 1.75 && z > -1.8 ? max((sill(z) - y) * 0.9, hull(x, y, z) - 0.02) : 1);
const root = (f, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((f(m) > 0) === (f(a) > 0)) a = m; else b = m; } return (a + b) / 2; }, Z0 = root(z => top(z) - sill(z), 1.1, 1.7), Z1 = root(z => top(z) - sill(z), -1.1, -1.8);
const edge = (low, n = 90) => range(0, 1, n).map(t => { const z = mix(Z0, Z1, (1 - cos(PI * t)) / 2), y = min(sill(z), top(z)) - low, x = hull(0, y, z) < 0 ? root(x => hull(x, y, z), 0, 1) : 0, p = [x, y, z], e = 1e-4, n = unit([hull(x + e, y, z) - hull(abs(x - e), y, z), hull(x, y + e, z) - hull(x, y - e, z), hull(x, y, z + e) - hull(x, y, z - e)]); return { p, n }; });
// ---------- openings ----------
const cavity = (x, y, z, d) => max(d + 0.022 + 0.040 * step5(0.86, 0.74, y), 0.125 - y, z - 1.42, -1.42 - z), throat = (x, y, z) => max(disc(x, y) - 0.2140 + 0.04 * step5(-2.4, -1.9, z), z + 1.930);
// The lamp is the crest itself: a groove from the inside of the tip along the sharpest line of the car, up and over the front wheel. As wide as the sickle of a young moon, a thread at both ends.
const onto = p => { for (let i = 0; i < 6; i++) p = add(p, normalAt(crescent, p), -crescent(...p)); return { p, n: normalAt(crescent, p) }; }, RAW = sample([[0.470, 0.404, 2.340], [0.600, 0.412, 2.380], [0.715, 0.430, 2.350], [0.815, 0.472, 2.268], [0.898, 0.565, 2.105], [0.956, 0.672, 1.920], [0.996, 0.758, 1.730], [1.016, 0.812, 1.540], [1.024, 0.830, 1.380]], 96).map(onto);
const LINE = RAW.map((q, i) => ({ p: q.p, n: unit(range(-5, 5, 10).reduce((a, k) => add(a, RAW[max(0, min(RAW.length - 1, i + k))].n), [0, 0, 0])) })), open = t => max(0.0030, 0.0190 * max(0, sin(PI * t ** 0.72)) ** 0.9 - 0.0020);
const slit = grooves([{ path: LINE, w: open }]);
const den = (a, x0, x, y, z, s) => max(a(y, z), x0 - x, s + 0.024 - 0.3 * step5(0.900, 0.985, x)); // keeps clear of the crest, only the flank is cut open
const body = (x, y, z) => {
  const s = skin(x, y, z), d = hull(x, y, z), c = crescent(x, y, z); let f = s;
  if (d < 0.1) { f = cut(f, cavity(x, y, z, d), 0.005); f = cut(f, max(glass(x, y, z), -d - 0.10), 0.003); if (z < -1.8) f = cut(f, throat(x, y, z), 0.006); }
  if (x > 0.35) f = cut(f, min(den(archF, 0.640, x, y, z, s), den(archR, 0.620, x, y, z, s)), 0.008);
  return f;
};
// ---------- colours: silver above, night below ----------
const cape = curve([[2.7, 0.300], [2.4, 0.332], [2.0, 0.385], [1.6, 0.440], [1.0, 0.532], [0.4, 0.590], [-0.2, 0.610], [-0.8, 0.600], [-1.3, 0.550], [-1.7, 0.450], [-2.0, 0.330], [-2.3, 0.190], [-2.7, 0.05]], 0.08), jowl = curve([[2.5, 0.372], [2.2, 0.352], [2.0, 0.334], [1.85, 0.322], [1.6, 0.300]], 0.05);
const shade = (y, z) => (z > 1.65 ? jowl(z) - y : z < -1.90 ? (under(z) + 0.010 - y) / hypot(1, under.d(z)) : -1); // the tips and tails are dark from below, that makes blades of them
const silver = (x, y, z) => min(max(crescent(x, y, z) - 0.004, shade(y, z)), max(hull(x, y, z) - 0.004, cape(z) - y)), paint = (x, y, z) => -skin(x, y, z) - 0.0115;
const lit = half((x, y, z) => (z > 1.2 ? slit(x, y, z) : 1));
const lines = [{ kind: 'gap', width: 0.8, g: (x, y, z) => (z < 1.9 && z > -1.9 && y > 0.45 && hull(x, y, z) < 0.01 ? (sill(z) - 0.034 - y) * 0.9 : 1) }, { kind: 'recess', depth: 0.0080, floor: 'lightWhite', cover: { material: 'lens', depth: 0.0014 }, g: lit }]; // the whole roof lifts in one piece; the lamp

// ---------- light ----------
function moon() { // the ring, and red light inside of it
  const b = new Bag(), F = frame(MOON, [0, 0, -1]); b.lathe('chrome', F, [[-0.030, 0.2140], [0.0030, 0.2165], [0.0060, 0.2200], [0.0060, 0.2235], [0.0010, 0.2260]], 96); b.lathe('chrome', F, [[0.0010, 0.2500], [0.0062, 0.2525], [0.0062, 0.2560], [0.0030, 0.2595], [-0.010, 0.2625]], 96);
  b.lathe('glow', F, [[-0.002, 0.2262], [0.0042, 0.2310], [0.0060, 0.2380], [0.0042, 0.2450], [-0.002, 0.2498]], 120); b.lathe('lightRed', F, [[-0.0310, 0.2142], [-0.0290, 0.2085], [-0.0330, 0.2045], [-0.0420, 0.2040]], 96); return b.done();
}
function jet() { // blades and cone of the turbine deep in the throat
  const b = new Bag(), z = -2.300, F = frame([0, MOON[1], z], [0, 0, -1]); b.lathe('chrome', F, [[-0.10, 0.0780], [0, 0.0760], [0.06, 0.0640], [0.12, 0.0440], [0.165, 0.0200], [0.180, 0.0004]], 40); b.lathe('glow', F, [[0.0000, 0.0790], [0.0040, 0.0785], [0.0050, 0.0760]], 48);
  for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, u = [cos(a), sin(a)], w = [-sin(a), cos(a)]; b.sweep('steel', range(0, 1, 7).map(t => { const r = mix(0.070, 0.205, t), s = 0.050 * t * t; return { p: [u[0] * r + w[0] * s, MOON[1] + u[1] * r + w[1] * s, z + 0.012 * t], n: unit([w[0], w[1], -0.75]) }; }), rect(0.052, 0.0040, 0.0016, 1), { scale: t => [1 - 0.25 * t, 1 - 0.5 * t] }); }
  b.lathe('dark', F, [[-0.050, 0.2100], [-0.050, 0.0004]], 40); return b.done();
}
function tips() { // red crescents along the tails
  const b = new Bag(), path = range(-1.985, -2.745, 50).map(z => { const s = under.d(z), l = hypot(1, s); return { p: [outX(z) - 0.030 - 0.02 * step5(-2.4, -2.75, z), under(z) + 0.0005, z], n: [0, -1 / l, s / l] }; }); b.sweep('blackPlastic', path, bead(0.020, 0.0022), { open: true, scale: t => [max(0.05, sin(PI * t) ** 0.5), 1] }); b.sweep('lightRed', path, bead(0.0125, 0.0052), { open: true, scale: t => [max(0.05, sin(PI * t) ** 0.6), 1] }); return b.done();
}
// ---------- below: struts, raft, wings ----------
const wing = [[-0.075, 0.002], [-0.068, 0.0095], [-0.035, 0.0120], [0.020, 0.0085], [0.072, 0.0015], [0.075, 0], [0.020, -0.0045], [-0.040, -0.0060], [-0.070, -0.0035]];
function struts() {
  const b = new Bag(); for (const [z, y0, y1] of [[0.300, 0.330, 0.500], [-0.400, 0.340, 0.505]]) { const a = drop(hull, [1.2, y0, z], [-1, 0, 0]).p, c = drop((x, y, z) => crescent(x, y, z), [0.70, y1, z], [1, 0, 0])?.p || [0.90, y1, z]; b.sweep('chrome', range(-0.04, 1.04, 8).map(t => ({ p: [mix(a[0], c[0], t), mix(y0, y1, t) + 0.030 * sin(PI * t), z - 0.05 * t], n: [0, 1, 0] })), wing, { scale: t => 1 - 0.25 * sin(PI * t) }); }
  const line = range(0.930, -0.800, 50).map(z => { const q = drop(raft, [1.3, 0.103, z], [-1, 0, 0]); return { p: [q.p[0] - 0.002, 0.1035, z], n: [1, 0, 0] }; }); b.sweep('glow', line, bead(0.0070, 0.0030), { open: true }); return b.done();
}
const bow = (x, z, c, k) => { const R = (c * c + k * k) / (2 * k); return z - R + sqrt(R * R - x * x); }; // arc through (0, z) and (c, z - k)
function front() { // a third crescent lies under the nose, two slim blades hold it
  const b = new Bag(), C = 0.930, lead = x => bow(x, 2.350, C, 0.500), trail = x => bow(x, 2.185, C, 0.335), at = (x, k, d) => [x, 0.119 + 0.010 * (x / C) ** 2 + d, mix(lead(x), trail(x), k)], thick = k => 0.0085 * sin(PI * k ** 0.6) ** 0.8;
  for (const s of [1, -1]) b.surf('carbon', (u, v) => { const x = mix(-0.999, 0.999, u) * C; return at(x, v, s * thick(v) * (1 - (x / C) ** 6)); }, 64, 10, p => [p[0], p[1] - s, p[2]]); b.sweep('chrome', range(-0.985, 0.985, 72).map(t => ({ p: at(t * C, 0.0, 0.0008), n: [0, 1, 0] })), ring(0.0030, 6), { scale: t => max(0.25, sin(PI * t) ** 0.4) });
  for (const s of [-1, 1]) b.sweep('carbon', range(0, 1, 14).map(t => ({ p: [s * (0.200 - 0.045 * t), mix(0.120, 0.300, t), 2.265 - 0.13 * t - 0.05 * sin(PI * t)], n: [s, 0.2, 0] })), rect(0.080, 0.0075, 0.0034, 2), { side: () => [0, 0, 1], scale: t => [1 - 0.25 * sin(PI * t), 1] });
  b.mark('glow', 0.0270, writing(hull, TOP, 0, 2.260, [0, 0, 1]), 0.0014); return b.done();
}
function rear() { // keels below the rising end of the raft
  const b = new Bag(); for (const x of [0.150, 0.400, 0.640]) for (const s of [-1, 1]) { const low = range(-1.60, -2.34, 16).map(z => { const t = (-1.60 - z) / 0.74; return [z, mix(0.090, raftY(z) - 0.012, t ** 3) - 0.022 * sin(PI * t ** 0.8)]; }), high = range(-2.34, -1.60, 14).map(z => [z, raftY(z) - 0.008]); b.slab('carbon', [...low, ...high], (u, v, h) => [s * (x + h), v, u], -0.0035, 0.0035, 0.0012, { back: true }); }
  b.text('blackPlastic', 'KAGUYA', 0.0260, writing(hull, TOP, 0, -2.300, [0, 0, 1]), { track: 1.15, weight: 0.11, relief: 0.0012 }); return b.done();
}
function engine() { // the turbine lies under the glass like a watch: spinner, fan, a polished barrel with golden rings
  const b = new Bag(), y = MOON[1] + 0.010, F = frame([0, y, -0.700], [0, 0, -1]), R = 0.178; b.lathe('chrome', F, [[0.060, R - 0.022], [0.016, R - 0.014], [0.000, R], [0.010, R + 0.012], [0.050, R + 0.018], [0.200, R + 0.022], [0.460, R + 0.010], [0.720, R - 0.012]], 72); b.lathe('dark', F, [[0.060, R - 0.022], [0.180, R - 0.030], [0.180, 0.0004]], 48);
  for (const [z, w] of [[0.110, 0.0100], [0.250, 0.0140], [0.390, 0.0140], [0.530, 0.0100]]) { const r = R + 0.0215 - 0.030 * max(0, z - 0.2) ** 1.2; b.lathe('caliper', F, [[z - w, r - 0.002], [z - w * 0.6, r + 0.0060], [z + w * 0.6, r + 0.0060], [z + w, r - 0.002]], 72); } b.lathe('glow', F, [[0.176, R + 0.0195], [0.179, R + 0.0238], [0.185, R + 0.0238], [0.188, R + 0.0195]], 72);
  b.lathe('caliper', F, range(0, 1, 12).map(t => [-0.050 + 0.150 * t, 0.0560 * sin(PI / 2 * t ** 0.62) + 0.0003]), 36);
  for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, u = [cos(a), sin(a)], w = [-sin(a), cos(a)]; b.sweep('steel', range(0, 1, 6).map(t => { const r = mix(0.048, R - 0.018, t), q = 0.030 * t * t; return { p: [u[0] * r + w[0] * q, y + u[1] * r + w[1] * q, -0.770 - 0.010 * t], n: unit([w[0], w[1], 0.80]) }; }), rect(0.040, 0.0030, 0.0012, 1), { scale: t => [1 - 0.2 * t, 1 - 0.5 * t] }); } return b.done();
}
const halo = () => { const wall = (x, y, z) => hull(x, y, z) + 0.046, half = range(0.03, 0.97, 80).map(t => { const z = mix(Z0, Z1, (1 - cos(PI * t)) / 2), y = min(sill(z), top(z)) - 0.016; return wall(0, y, z) < 0 ? [root(x => wall(x, y, z), 0, 1), y, z] : null; }).filter(Boolean); return [...half, ...half.reverse().map(([x, y, z]) => [-x, y, z])].map(p => ({ p, n: [0, 1, 0] })); }; // a thread of light runs around the whole cabin
function trim() { const b = new Bag(), e = edge(0).map(q => ({ p: add(q.p, q.n, -0.0006), n: q.n })), loop = [...e, ...e.slice(1, -1).reverse().map(({ p, n }) => ({ p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }))]; b.sweep('blackPlastic', loop, bead(0.0170, 0.0024), { open: true, closed: true }); const low = edge(0.0115).map(q => ({ p: add(q.p, q.n, -0.0004), n: q.n })), l2 = [...low, ...low.slice(1, -1).reverse().map(({ p, n }) => ({ p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }))]; b.sweep('chrome', l2, bead(0.0050, 0.0032), { open: true, closed: true }); b.sweep('glow', halo(), ring(0.0034, 6), { closed: true }); return b.done(); }
function needle() { // the silver of the tail runs over the glass as one long hairpin and gives the drop its outline
  const b = new Bag(), end = Z1 - 0.300; b.sweep('paint', range(Z0 - 0.012, end, 120).map(z => ({ p: [0, top(z) - 0.0015, z], n: normalAt(hull, [0, top(z), z]) })), ring(1, 14), { side: () => [1, 0, 0], scale: t => [0.0022 + 0.0320 * t ** 4, mix(mix(0.0044, 0.0075, step5(0.2, 0.6, t)), 0.0010, step5(0.86, 1, t))] }); return b.done();
}
function mirrors() { // no mirrors: a slim blade grows out of each crest and carries a camera in its tip
  const b = new Bag(), z = 0.740, path = sample([[outX(z) - 0.040, crestY(z) - 0.012, z], [outX(z) - 0.022, crestY(z) + 0.030, z - 0.030], [outX(z) + 0.012, crestY(z) + 0.066, z - 0.085], [outX(z) + 0.062, crestY(z) + 0.082, z - 0.160]], 22).map(p => ({ p, n: [0.55, 0.83, 0] })); b.sweep('paint', path, wing.map(([a, c]) => [a * 0.62, c * 0.72]), { side: () => [0, 0, -1], scale: t => [mix(1.15, 0.42, t ** 0.8), mix(1.2, 0.75, t)] });
  const e = path[path.length - 1].p; b.lathe('glow', frame(add(e, [0, 0.001, -0.004]), [0.1, 0, -1]), [[0.008, 0.0062], [0.0110, 0.0052], [0.0118, 0.0004]], 16); return b.done();
}

export const PARTS = [
  { name: 'body', f: half(body), box: [-0.064, 0.05, -2.86, 1.10, 1.12, 2.56], mirror: true, center: true, slab: 4, maxCell: 0.016, minCell: 0.002, tol: 3e-4, simplify: 3.2e-4, shade: 0.015, maxEdge: 0.09, detail: (x, y, z, c) => (lit(x, y, z) < 0.004 + c ? 0.002 : 1), limit: (x, y, z) => (lit(x, y, z) < 0.005 ? 0.0040 : 0.09), slack: half((x, y, z) => (y > 0.3 && min(crescent(x, y, z), hull(x, y, z)) > -0.001 ? 0.6 : 1 + 14 * step5(0.02, 0.05, -skin(x, y, z)) + 6 * step5(0.14, 0.10, y))), lines,
    zones: [['paint', half((x, y, z) => max(paint(x, y, z), silver(x, y, z)))], ['rimDark', half((x, y, z) => max(raft(x, y, z) - 0.006, y - 0.35))], ['paint2', half(paint)], ['blackPlastic', half((x, y, z) => max(throat(x, y, z) - 0.02, z + 1.85))], ['alcantara', half((x, y, z) => max(0.118 - y, z - 1.43, -1.43 - z, hull(x, y, z)))], ['dark', null]] },
  { name: 'glass', f: half((x, y, z) => hull(x, y, z) + 0.0046), box: [-0.064, 0.60, -1.80, 0.72, 1.12, 1.80], mirror: true, center: true, maxCell: 0.032, minCell: 0.008, tol: 3e-4, simplify: 4e-4, maxEdge: 0.08, zones: [['blackPlastic', half((x, y, z) => max(glass(x, y, z) - 0.006, y - sill(z) - 0.030))], ['glass', half((x, y, z) => glass(x, y, z) - 0.006)], [null, null]] }, // a black band hides the ledge the glass lies on
  { name: 'moon', mesh: moon }, { name: 'jet', mesh: jet }, { name: 'tips', mesh: tips, mirror: true }, { name: 'struts', mesh: struts, mirror: true }, { name: 'front', mesh: front }, { name: 'rear', mesh: rear }, { name: 'engine', mesh: engine }, { name: 'trim', mesh: trim }, { name: 'needle', mesh: needle }, { name: 'mirrors', mesh: mirrors, mirror: true }, ...moonWheel(S),
];
