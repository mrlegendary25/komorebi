// Shizuku: the skin. Five drops of water: the body, and one over every wheel. The outline of a wing is the outline of a falling drop, blunt in front and drawn out behind.
import { abs, curve, hypot, max, min, smax, smaxE, smin, sqrt, step5 } from '../../kit/math.js';
import { tunnel } from '../../kit/body.js';
import { poly } from '../../kit/shape.js';

// Square of the half thickness of a drop along its length u = 0..1, thickest (1) at 0.3. Squared, because then the round front end is a smooth function too.
export const drop2 = u => { if (u < 0) return 8.8 * u; if (u > 1) return -2 * (u - 1); const n = 10 * (0.2969 * sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4); return n * n; };
/** One wing: starts at z0, length c; x and y of its axis, half width A, height B above the axis; sides fall straight below the axis and tuck in at the bottom. */
const wing = o => (x, y, z) => {
  const yc = o.y(z), low = max(yc - y, 0), u = (o.z0 - o.sweep * low ** 1.6 - z) / o.c, p = x - o.x(z) + o.tuck * low * low, q = max(y - yc, 0) * o.A / o.B, r2 = p * p + q * q, s2 = o.A * o.A * drop2(u); return 0.72 * (r2 - s2) / sqrt(r2 + abs(s2) + 0.06 * o.A * o.A);
};
export const FRONT_WING = { z0: 2.175, c: 2.74, A: 0.206, B: 0.405, sweep: 1.1, tuck: 0.55, x: curve([[2.2, 0.625], [1.6, 0.664], [1.2, 0.672], [0.6, 0.662], [-0.6, 0.640]], 0.15), y: curve([[2.2, 0.430], [1.7, 0.465], [1.3, 0.485], [0.8, 0.465], [0.3, 0.420], [-0.2, 0.375], [-0.6, 0.350]], 0.12) };
export const REAR_WING = { z0: -0.450, c: 2.08, A: 0.208, B: 0.425, sweep: 0.2, tuck: 0.45, x: curve([[-0.4, 0.655], [-1.1, 0.668], [-1.5, 0.648], [-1.8, 0.575], [-2.1, 0.440], [-2.4, 0.300], [-2.6, 0.20]], 0.12), y: curve([[-0.4, 0.420], [-1.0, 0.465], [-1.5, 0.470], [-2.0, 0.445], [-2.6, 0.410]], 0.12) };
export const wingF = wing(FRONT_WING), wingR = wing(REAR_WING);
// Fuselage: half width, crown line, section.
export const beam = curve([[2.3, 0.060], [2.1, 0.150], [1.9, 0.212], [1.6, 0.282], [1.2, 0.372], [0.8, 0.462], [0.4, 0.552], [0.1, 0.612], [-0.3, 0.650], [-0.7, 0.640], [-1.1, 0.572], [-1.5, 0.448], [-1.9, 0.290], [-2.2, 0.160], [-2.5, 0.03]], 0.10);
export const topY = curve([[2.3, 0.790], [2.05, 0.880], [1.8, 0.915], [1.4, 0.955], [1.0, 0.984], [0.6, 1.006], [0.38, 1.018], [0.26, 1.075], [0.10, 1.205], [-0.05, 1.300], [-0.2, 1.358], [-0.4, 1.392], [-0.65, 1.392], [-0.95, 1.340], [-1.3, 1.212], [-1.7, 1.000], [-2.05, 0.775], [-2.3, 0.600], [-2.5, 0.45]], 0.05);
const waist = curve([[2.3, 0.62], [1.4, 0.66], [0.4, 0.72], [-0.4, 0.76], [-1.2, 0.66], [-2.0, 0.52], [-2.5, 0.42]], 0.15), roundness = curve([[2.3, 2.0], [1.4, 2.15], [0.4, 2.3], [-0.4, 2.35], [-1.2, 2.1], [-2.5, 2.0]], 0.15), floorY = curve([[2.3, 0.33], [1.7, 0.27], [0, 0.235], [-1.6, 0.26], [-2.0, 0.30], [-2.5, 0.40]], 0.12);
const fuselage = (x, y, z) => {
  const B = beam(z), T = topY(z), c = waist(z), e = 1e-3, st = (topY(z + e) - topY(z - e)) / (2 * e), H = max(T - c, 0.02), n = roundness(z), up = max(y - c, 0) / H, k = ((x / max(B, 0.02)) ** n + up ** n) ** (1 / n);
  const shield = 1 - 0.50 * step5(0.66, 0.34, y) * step5(1.5, 1.95, z), g = y > c ? (k - 1) * min(B, H) * 1.15 / sqrt(1 + st * st * up * up * 0.7) : x - B * shield - 0.10 * step5(0.60, 0.30, y) * step5(1.5, 0.6, z) * step5(-1.4, -0.8, z); return smax(smax(g, floorY(z) - y, 0.05), max(z - (2.150 - 0.90 * (sqrt(x * x + 9e-4) - 0.03) - 0.26 * max(y - 0.36, 0) - 0.5 * max(0.36 - y, 0)), -2.46 - z), 0.045);
};
export const LAMP = { o: [0.452, 0.612, 1.890], a: [0.03, 0.03, 0.999], r: 0.0880 };
{ const l = hypot(...LAMP.a); LAMP.a = LAMP.a.map(v => v / l); }
const tube = tunnel(LAMP.o, LAMP.a, t => (LAMP.r + 0.013) * sqrt(max(0.02, 1 - (max(-t - 0.05, 0) / 0.95) ** 1.8)));
export const archF = (() => { const g = poly([[0.940, 0.02, 0.01], [0.930, 0.380, 0.20], [1.060, 0.625, 0.20], [1.325, 0.690, 0.30], [1.590, 0.625, 0.20], [1.722, 0.380, 0.20], [1.712, 0.02, 0.01]], 0.012); return (y, z) => g(z, y); })();
export const spat = poly([[-0.965, 0.300, 0.04], [-0.960, 0.420, 0.22], [-1.120, 0.690, 0.20], [-1.325, 0.735, 0.25], [-1.545, 0.680, 0.20], [-1.735, 0.420, 0.22], [-1.745, 0.300, 0.04]], 0.012);
export function skin(x, y, z) {
  let f = fuselage(x, y, z);
  if (z > -0.8) f = smin(f, smax(wingF(x, y, z), 0.225 + 0.10 * step5(1.7, 2.15, z) - y, 0.035), 0.095);
  if (z < 0.2) f = smin(f, smax(wingR(x, y, z), 0.235 + 0.09 * step5(-1.6, -2.3, z) - y, 0.035), 0.100);
  if (z < 1.3 && z > -1.3 && y < 0.6) f = smin(f, smaxE(smaxE(x - 0.735, y - 0.355, 0.05), max(0.235 - y, abs(z) - 1.1), 0.03), 0.07); // running board
  if (z > 1.0) { const [d, t] = tube(x, y, z); f = smin(f, smax(max(d, -0.90 - t), t + 0.004, 0.010), 0.085); }
  return f;
}
