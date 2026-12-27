// Suzaku: the skin. One red wing glides over a black body. In front its edge is a bird with spread wings, over every wheel it swells into a shoulder, behind it opens like a fan.
import { abs, curve, exp, hypot, max, min, mix, smaxE, step5 } from '../../kit/math.js';
import { arch } from '../../kit/body.js';
import { brush, edges } from '../../kit/shape.js';
import { SPEC as S } from './spec.js';

/** Superellipse section with true distance; b is the half height above or below the widest place. The box around it keeps a flat one from seeming close when it is far away. */
export const round = (x, y, a, b, n) => { const p = abs(x) / a, q = abs(y) / b, P = p ** (n - 1), Q = q ** (n - 1), k = (P * p + Q * q) ** (1 / n); if (k < 0.05) return -0.9 * min(a, b); const g = k ** (1 - n); return max((k - 1) / hypot(P / a * g, Q / b * g), abs(x) - a, abs(y) - b); };
/** Volume along z from side and plan curves: mid(z) height of the widest place, half width a(z) around x0(z), exponent n above and m below. */
const val = v => (typeof v === 'function' ? v : () => v), pod = ({ top, mid, low, x0 = () => 0, a, n = 2.2, m = 2.4 }) => Object.assign((x, y, z) => { const c = mid(z), u = step5(-0.04, 0.04, y - c); return round(x - x0(z), y - c, max(a(z), 0.012), max(mix(c - low(z), top(z) - c, u), 0.012), mix(val(m)(z), val(n)(z), u)); }, { out: z => x0(z) + max(a(z), 0) });
const join = (a, b, k) => -smaxE(-a, -b, k);
// ---------- the wing: a flat back, two shoulders in front, two behind ----------
export const top = curve([[2.75, 0.430], [2.6, 0.462], [2.4, 0.505], [2.1, 0.572], [1.7, 0.652], [1.3, 0.715], [0.9, 0.762], [0.5, 0.790], [0, 0.804], [-0.6, 0.808], [-1.2, 0.804], [-1.7, 0.792], [-2.2, 0.768], [-2.6, 0.740], [-3.0, 0.712], [-3.4, 0.690]], 0.12);
const back = pod({ top, n: 2.7, m: 3, mid: curve([[2.75, 0.415], [2.0, 0.462], [1.0, 0.520], [0, 0.540], [-1.0, 0.560], [-2.0, 0.625], [-2.6, 0.662], [-3.4, 0.662]], 0.15), low: () => 0.250,
  a: curve([[2.75, 0.560], [2.3, 0.700], [2.0, 0.780], [1.5, 0.830], [1.0, 0.820], [0.4, 0.790], [-0.2, 0.795], [-0.8, 0.830], [-1.4, 0.850], [-2.0, 0.825], [-2.6, 0.760], [-3.4, 0.640]], 0.12) });
const front = pod({ m: 3.4, x0: curve([[2.6, 0.600], [2.2, 0.690], [1.9, 0.745], [1.53, 0.785], [1.0, 0.785], [0.4, 0.755], [-0.5, 0.730]], 0.12), a: curve([[2.6, 0.030], [2.42, 0.080], [2.25, 0.140], [2.05, 0.200], [1.85, 0.236], [1.53, 0.254], [1.1, 0.232], [0.7, 0.180], [0.3, 0.125], [-0.1, 0.075], [-0.5, 0.025]], 0.06),
  top: curve([[2.6, 0.460], [2.4, 0.525], [2.2, 0.618], [2.0, 0.718], [1.8, 0.802], [1.6, 0.860], [1.4, 0.878], [1.2, 0.864], [0.9, 0.810], [0.5, 0.728], [0.1, 0.672], [-0.5, 0.620]], 0.08), mid: curve([[2.6, 0.435], [2.0, 0.465], [1.5, 0.490], [0.5, 0.540], [-0.5, 0.580]], 0.12), low: () => 0.080 });
const rear = pod({ m: 3.4, x0: curve([[0.9, 0.740], [0, 0.765], [-0.6, 0.780], [-1.53, 0.780], [-2.2, 0.730], [-2.8, 0.655], [-3.4, 0.580]], 0.12), a: curve([[0.9, 0.015], [0.5, 0.050], [0.1, 0.100], [-0.4, 0.170], [-0.9, 0.236], [-1.53, 0.272], [-2.0, 0.260], [-2.5, 0.215], [-2.9, 0.165], [-3.4, 0.100]], 0.08),
  top: curve([[0.9, 0.570], [0.5, 0.632], [0.1, 0.705], [-0.4, 0.800], [-0.9, 0.890], [-1.3, 0.936], [-1.6, 0.944], [-2.0, 0.916], [-2.4, 0.862], [-2.8, 0.802], [-3.4, 0.730]], 0.1), mid: curve([[0.9, 0.530], [-0.5, 0.560], [-1.5, 0.600], [-2.2, 0.660], [-2.7, 0.700], [-3.4, 0.700]], 0.15), low: () => 0.080 });
/** The front edge seen from above: a beak, then the leading edges of two wings that sweep back. */
const bow = curve([[-0.4, 2.330], [-0.2, 2.425], [-0.08, 2.520], [0, 2.575], [0.08, 2.520], [0.2, 2.425], [0.4, 2.330], [0.6, 2.270], [0.75, 2.215], [0.88, 2.125], [0.98, 2.010], [1.06, 1.860]], 0.030, 0.01);
/** Lower edge of the wing seen from the front: a gliding bird. */
export const lip = curve([[-0.35, 0.470], [-0.12, 0.415], [0, 0.392], [0.12, 0.415], [0.35, 0.470], [0.55, 0.492], [0.72, 0.480], [0.86, 0.430], [0.97, 0.355], [1.06, 0.280]], 0.045, 0.01);
const beak = (x, z) => 0.020 * exp(-abs(x) / 0.055) * step5(0.5, 1.6, z); // a crest runs from the beak up the bonnet
// ---------- glass ----------
export const roof = curve([[1.20, 0.340], [1.00, 0.520], [0.80, 0.672], [0.60, 0.780], [0.40, 0.868], [0.10, 0.976], [-0.20, 1.056], [-0.50, 1.102], [-0.80, 1.120], [-1.10, 1.110], [-1.40, 1.074], [-1.80, 0.996], [-2.20, 0.902], [-2.60, 0.806], [-3.0, 0.720], [-3.4, 0.650]], 0.09);
export const wide = curve([[1.20, 0.080], [1.00, 0.200], [0.80, 0.325], [0.60, 0.440], [0.30, 0.560], [-0.10, 0.640], [-0.50, 0.672], [-0.80, 0.666], [-1.10, 0.625], [-1.50, 0.530], [-1.90, 0.405], [-2.30, 0.265], [-2.70, 0.140], [-3.1, 0.050], [-3.4, 0.030]], 0.1);
const bubble = pod({ top: roof, mid: curve([[1.20, 0.260], [0.90, 0.520], [0.60, 0.680], [0.40, 0.700], [-3.4, 0.700]], 0.08), low: curve([[1.2, 0.200], [0.8, 0.420], [0.4, 0.450], [-1.2, 0.450], [-1.8, 0.600], [-2.4, 0.660], [-3.4, 0.660]], 0.1), a: wide, n: 2.15, m: 2.15 });
export const drop = (x, y, z) => max(bubble(x, y, z), z - 1.150);
/** The tail is a fan of nine feathers around a point below the driver: rays between them, seen from above, and every feather bulges a little, so that each catches the light for itself. */
export const HUB = -0.600, RAYS = [0.115, 0.335, 0.548, 0.745].map(x => Math.atan2(x, 2.2)), FEATHERS = [-RAYS[0], ...RAYS, 0.400];
/** Which feather, and where across it: -1 inner edge, 1 outer edge. */
const across = (x, z) => { const a = Math.atan2(x, HUB - z); let k = 0; while (k < FEATHERS.length - 2 && a > FEATHERS[k + 1]) k++; return [k, max(-1, min(1, 2 * (a - FEATHERS[k]) / (FEATHERS[k + 1] - FEATHERS[k]) - 1))]; }, ruffle = (x, z) => { if (z > -2.1) return 0; const [k, s] = across(x, z), last = k === FEATHERS.length - 2; return (last ? 0.0045 : 0.0080) * step5(1.55, 2.10, hypot(x, HUB - z)) * (1 - s * s) ** (last ? 2 : 1); }; // the last one fades into the flank
/** Red volume before anything is cut out of it. */
export const shoulders = (x, y, z) => smaxE(join(join(back(x, y - beak(x, z), z), front(x, y, z), 0.110), rear(x, y, z), 0.130), (z - bow(x)) * 0.8, 0.016);
export const whole = (x, y, z) => join(shoulders(x, y - ruffle(x, z), z), drop(x, y, z), 0.045);
export const outer = z => max(front.out(z), rear.out(z), back.out(z)) + 0.010;
// ---------- what is cut out of it ----------
/** Lower edge of the red: one line that rises from the front wheel to the last feather. */
const line = curve([[2.2, 0.330], [1.7, 0.250], [1.2, 0.165], [0.8, 0.205], [0.4, 0.258], [0, 0.312], [-0.5, 0.378], [-1.0, 0.436], [-1.5, 0.505], [-2.0, 0.592], [-2.3, 0.654], [-2.6, 0.714], [-2.8, 0.748], [-3.1, 0.790]], 0.08);
export const hem = (x, z) => mix(min(line(z), 0.600), line(z), step5(-0.30, -0.12, x - outer(z)));
const mouth = (x, y, z) => max((y - lip(x)) * 0.8, 1.780 + 0.230 * step5(0.560, 0.640, x) - z); // everything below the front edge of the wing
/** Between the wheels the flank stands back, and three long blades reach into the opening from the front shoulder. Drawn from the side: [z, y]. */
const gap = edges([[[1.030, 0.640], [0.55, 0.640], [0.05, 0.662], [-0.45, 0.722], [-0.80, 0.788], [-1.000, 0.838]], [[-1.000, 0.838], [-0.885, 0.700], [-0.800, 0.540], [-0.735, 0.400], [-0.700, 0.300]], [[-0.700, 0.300], [-0.700, 0.050]], [[-0.700, 0.050], [1.010, 0.050]], [[1.010, 0.050], [1.030, 0.640]]], [0.006, 0.02, 0.02, 0.02, 0.03]);
const quill = (r, k = 1) => t => r * (1 - t ** 2.2) ** k + 0.0004;
export const BLADES = [[[1.10, 0.548], [0.70, 0.556], [0.20, 0.578], [-0.30, 0.622], [-0.690, 0.690]], [[1.10, 0.420], [0.70, 0.425], [0.30, 0.446], [-0.10, 0.486], [-0.400, 0.534]], [[1.10, 0.265], [0.80, 0.268], [0.50, 0.290], [0.20, 0.328], [-0.050, 0.375]]];
const blades = [quill(0.062), quill(0.054), quill(0.074)].map((w, k) => brush(BLADES[k], w, 60));
export const quills = (y, z) => min(...blades.map(b => b(z, y))), open = (y, z) => (z > 1.12 || z < -1.09 ? 0.05 : max(gap(z, y), -quills(y, z)));
export const recess = (x, y, z) => max(open(y, z), outer(z) - 0.030 - 0.115 * step5(1.02, 0.70, z) - 0.045 * step5(0.1, -0.6, z) - x); // it sinks in from the front and ends at a sharp lip before the rear wheel
/** Behind a wall at the rear wheels the wing is only a shell. */
export const thick = curve([[-1.95, 0.120], [-2.10, 0.090], [-2.25, 0.066], [-2.45, 0.049], [-2.75, 0.040], [-3.0, 0.036]], 0.04);
/** Every feather is longest near its inner edge and sweeps forward to the next one, the middle one runs to a point. */
export const end = (x, z) => { const [k, s] = across(x, z), t = k ? step5(-1.02, -0.72, s) * (1 - max(0, (s + 0.72) / 1.72) ** 1.8) : 1 - abs(s) ** 1.7; return -2.770 + 0.24 * x * x - 0.110 * t - z; };
export const wing = (x, y, z) => { const w = whole(x, y, z); let f = w; if (z < 1.2 && z > -1.1) f = smaxE(f, -recess(x, y, z), 0.004); if (z < -1.9) f = smaxE(f, -max(w + thick(z), z + 1.990), 0.004); f = smaxE(f, (hem(x, z) - y) * 0.95, 0.010); if (z > 1.6) f = smaxE(f, -mouth(x, y, z), 0.008); return z < -2.4 ? smaxE(f, end(x, z) * 0.85, 0.008) : f; };
// ---------- the black body below ----------
const keel = pod({ top: curve([[1.0, 0.560], [-1.6, 0.560], [-2.1, 0.585], [-2.7, 0.580]], 0.1), mid: curve([[1.0, 0.330], [-1.4, 0.330], [-2.0, 0.410], [-2.5, 0.470], [-2.8, 0.480]], 0.1), low: curve([[2.1, 0.150], [1.8, 0.105], [-1.5, 0.100], [-1.9, 0.165], [-2.3, 0.290], [-2.6, 0.380]], 0.06),
  a: curve([[2.1, 0.500], [1.9, 0.560], [1.2, 0.680], [0.9, 0.780], [0.3, 0.790], [-0.6, 0.810], [-1.0, 0.800], [-1.3, 0.660], [-1.7, 0.590], [-2.1, 0.540], [-2.45, 0.470], [-2.8, 0.370]], 0.06), n: curve([[-1.4, 5], [-2.3, 2.7]], 0.15), m: curve([[-1.4, 4], [-2.3, 2.5]], 0.15) });
export const stern = y => -2.470 + 0.30 * (y - 0.47); // its end looks up a little
export const under = (x, y, z) => smaxE(smaxE(keel(x, y, z), z - 1.900, 0.03), stern(y) - z, 0.016);
export const skin = (x, y, z) => min(wing(x, y, z), under(x, y, z));
export const archF = arch(S.zFront, S.wheelRadiusFront, S.archRadiusFront), archR = arch(S.zRear, S.wheelRadiusRear, S.archRadiusRear);
