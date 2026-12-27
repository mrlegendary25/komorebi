// Kitsune: the skin. A small upright hatch, and bolted onto it four boxes full of wheel.
import { curve, max, smax, smin, sqrt, step5 } from '../../kit/math.js';
import { lip, poly } from '../../kit/shape.js';

const W = curve([[2.0, 0.690], [1.86, 0.742], [1.65, 0.778], [1.3, 0.798], [0.8, 0.806], [0, 0.810], [-1.0, 0.810], [-1.5, 0.800], [-1.8, 0.780], [-2.1, 0.745]], 0.08), fold = 0.640;
export const lidY = curve([[2.1, 0.640], [1.9, 0.672], [1.7, 0.704], [1.4, 0.742], [1.1, 0.774], [0.8, 0.802], [0.4, 0.830], [-0.4, 0.850], [-1.2, 0.864], [-1.8, 0.868], [-2.1, 0.866]], 0.05), floorY = curve([[2.1, 0.200], [1.6, 0.185], [0, 0.180], [-1.5, 0.200], [-1.8, 0.260], [-2.1, 0.320]], 0.08);
const noseX = x => 1.850 - 0.075 * x * x - 0.55 * x ** 6, noseIn = curve([[0.10, 0.10], [0.19, 0.020], [0.23, 0], [0.42, 0], [0.470, 0.004], [0.500, 0.030], [0.54, 0.042], [0.66, 0.066], [0.80, 0.13]], 0.009), tailX = x => -1.965 + 0.06 * x * x + 0.42 * x ** 6, tailIn = curve([[0.15, 0.16], [0.25, 0.070], [0.33, 0.012], [0.38, 0], [0.500, 0], [0.530, 0.012], [0.555, 0.085], [0.60, 0.104], [0.85, 0.120], [1.0, 0.14]], 0.010);
const lower = (x, y, z) => {
  const w = W(z), d = fold - y, lo = (x - w + 0.095 * d + 0.18 * max(d, 0) ** 2) * 0.99, up = (x - w - 0.215 * d + 0.25 * max(-d, 0) ** 2) * 0.975, top = (y - lidY(z) + 0.045 * x * x) * 0.985; let f = smax(smax(lo, up, 0.012), top, 0.040);
  if (z > 0) f = smax(f, (z - noseX(x) + noseIn(y)) * 0.95, 0.034); else f = smax(f, (tailX(x) + tailIn(y) - z) * 0.95, 0.030); return smax(f, floorY(z) - y, 0.03);
};
export const roofY = curve([[1.2, 0.505], [0.95, 0.690], [0.80, 0.800], [0.55, 0.984], [0.30, 1.162], [0.14, 1.264], [0.0, 1.302], [-0.3, 1.326], [-0.7, 1.322], [-1.05, 1.300], [-1.24, 1.264], [-1.38, 1.180], [-1.55, 1.030], [-1.74, 0.862], [-1.9, 0.72]], 0.035);
const side = curve([[0.9, 0.735], [0.4, 0.752], [-0.3, 0.756], [-1.0, 0.742], [-1.5, 0.715], [-1.9, 0.69]], 0.1);
const cabin = (x, y, z) => { const e = 1e-3, s = (roofY(z + e) - roofY(z - e)) / (2 * e), top = (y - roofY(z + (z > -0.6 ? 0.16 * step5(-0.4, 0.3, z) : -0.10 * step5(-0.8, -1.3, z)) * x * x) + 0.075 * x * x) / sqrt(1 + s * s), a = (x - side(z) + 0.375 * max(y - 0.80, -0.05) + 0.10 * max(y - 0.80, 0) ** 2) * 0.935; return max(smax(top, a, 0.050), 0.60 - y, z - 0.98, -1.80 - z); };
const ring = pts => { const g = poly(pts, 0.012); return (y, z) => g(z, y); };
export const archF = ring([[0.822, 0.02, 0.01], [0.840, 0.420, 0.17], [0.975, 0.655, 0.13], [1.105, 0.686, 0.18], [1.325, 0.686, 0.13], [1.455, 0.640, 0.18], [1.588, 0.400, 0.17], [1.600, 0.02, 0.01]]), archR = ring([[-0.826, 0.02, 0.01], [-0.840, 0.420, 0.17], [-0.965, 0.655, 0.13], [-1.095, 0.686, 0.18], [-1.330, 0.686, 0.13], [-1.460, 0.640, 0.18], [-1.592, 0.400, 0.17], [-1.604, 0.02, 0.01]]);
// The boxes around the wheels: a flat face with a long bevel in front and behind and a steep one on top. Each is a few straight cuts.
const cutLine = ([z0, y0], [z1, y1]) => { const l = Math.hypot(z1 - z0, y1 - y0), a = -(y1 - y0) / l, b = (z1 - z0) / l; return (y, z) => (z - z0) * a + (y - y0) * b; };
const box = (pts, top) => { const c = pts.slice(1).map((p, i) => cutLine(pts[i], p)); return (y, z) => { let a = -1; c.forEach((g, i) => { a = smax(a, g(y, z) * (i === top ? 2.1 : 0.80), 0.022); }); return a; }; };
const boxF = box([[0.700, 0.02], [0.742, 0.480], [0.880, 0.716], [1.530, 0.700], [1.690, 0.470], [1.720, 0.02]], 2), boxR = box([[-1.800, 0.02], [-1.770, 0.560], [-1.560, 0.768], [-0.850, 0.752], [-0.700, 0.500], [-0.665, 0.02]], 2);
const flare = (x, y, z, a, w) => smax((x - w + 0.055 * max(0.60 - y, 0) + 0.09 * max(y - 0.60, 0) + smax(a, 0, 0.012)) * 0.70, y - lidY(z) + 0.045 * x * x - 0.002 + 0.05 * step5(0.72, 0.50, x), 0.020);
export function skin(x, y, z) {
  let f = lower(x, y, z); if (y > 0.55 && z < 1) f = smin(f, cabin(x, y, z), 0.028);
  if (x > 0.45 && y < 0.95) {
    if (z > 0) f = smin(f, smax(smax(flare(x, y, z, boxF(y, z), 0.926), (z - noseX(x) + noseIn(y)) * 0.95, 0.03), 0.195 - y, 0.02), 0.016); else f = smin(f, smax(smax(flare(x, y, z, boxR(y, z), 0.936), (tailX(x) + tailIn(y) - z) * 0.95, 0.03), 0.200 - y, 0.02), 0.016);
    const a = archF(y, z), b = archR(y, z), h = step5(0.66, 0.84, x); f -= h * 0.008 * (lip(a, 0, 0.018, 0.004) + lip(b, 0, 0.018, 0.004));
  }
  return f;
}
