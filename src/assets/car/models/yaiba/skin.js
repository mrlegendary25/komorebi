// Yaiba: the skin. Folded, not blown: a few almost flat sheets that meet in fine edges. One line runs from the nose over the windscreen to the roof, one fold from the nose to the tail.
import { curve, max, mix, smax, smin, sqrt, step5 } from '../../kit/math.js';
import { lip, poly } from '../../kit/shape.js';

const W = curve([[2.15, 0.640], [2.02, 0.735], [1.85, 0.800], [1.6, 0.856], [1.3, 0.895], [1.0, 0.915], [0.6, 0.922], [0, 0.924], [-0.5, 0.932], [-0.9, 0.944], [-1.3, 0.946], [-1.7, 0.932], [-2.1, 0.900]], 0.09), fold = curve([[2.15, 0.390], [1.95, 0.440], [1.7, 0.528], [1.45, 0.605], [1.225, 0.646], [1.0, 0.660], [0.5, 0.668], [-0.2, 0.678], [-0.8, 0.700], [-1.225, 0.722], [-1.7, 0.735], [-2.2, 0.738]], 0.08);
// Height of the lower body on the centre line and the rise of the wings beside it.
const lidY = curve([[2.2, 0.352], [2.0, 0.408], [1.7, 0.488], [1.4, 0.560], [1.1, 0.627], [0.85, 0.682], [0.6, 0.715], [0.2, 0.730], [-0.4, 0.745], [-1.0, 0.775], [-1.6, 0.790], [-2.2, 0.790]], 0.05), wing = curve([[2.2, 0], [1.98, 0.006], [1.8, 0.044], [1.6, 0.086], [1.4, 0.112], [1.225, 0.116], [1.05, 0.088], [0.85, 0.040], [0.65, 0.016], [0.4, 0.012], [0, 0.014], [-0.4, 0.022], [-0.8, 0.044], [-1.225, 0.062], [-1.7, 0.056], [-2.2, 0.044]], 0.07);
const floorY = curve([[2.2, 0.225], [1.9, 0.185], [1.5, 0.150], [0, 0.138], [-1.4, 0.160], [-1.8, 0.230], [-2.2, 0.330]], 0.1), noseZ = x => 2.078 - 0.075 * x * x - 0.55 * x ** 6, tailZ = x => -2.075 + 0.045 * x * x + 0.10 * x ** 6;
const lower = (x, y, z) => {
  const w = W(z), c = fold(z), d = c - y, lo = (x - w + 0.235 * d + 0.32 * max(d, 0) ** 2) * 0.965, up = (x - w + 0.86 * (y - c) + 0.35 * max(y - c, 0) ** 2) * 0.755, top = (y - lidY(z) + 0.030 * x * x - wing(z) * step5(0.34, 0.76, x)) * 0.965;
  let f = smax(smax(lo, up, 0.014), top, 0.026);
  if (z > 0) f = smax(f, (z - noseZ(x) + 0.62 * max(0.372 - y, 0) + 0.25 * max(y - 0.372, 0)) * 0.86, 0.030);
  return smax(f, floorY(z) - y, 0.03);
};
// Cabin and engine lid in one piece: screen, roof, and the long shoulders that run down to the tail.
export const roofY = curve([[1.4, 0.525], [1.1, 0.628], [0.9, 0.700], [0.6, 0.823], [0.3, 0.945], [0.08, 1.028], [-0.05, 1.056], [-0.25, 1.070], [-0.5, 1.064], [-0.8, 1.030], [-1.2, 0.965], [-1.6, 0.905], [-2.0, 0.852], [-2.2, 0.825]], 0.035);
const side = curve([[1.3, 0.690], [0.9, 0.740], [0.5, 0.788], [0, 0.808], [-0.5, 0.812], [-1.0, 0.800], [-1.5, 0.775], [-2.2, 0.735]], 0.1), lean = curve([[1.3, 0.72], [0, 0.74], [-0.6, 0.76], [-1.2, 0.95], [-2.2, 1.35]], 0.1);
const cabin = (x, y, z) => { const e = 1e-3, s = (roofY(z + e) - roofY(z - e)) / (2 * e), top = (y - roofY(z + 0.10 * x * x) + 0.055 * x * x) / sqrt(1 + s * s), l = lean(z), a = (x - side(z) + l * max(y - 0.700, -0.05) + 0.10 * max(y - 0.70, 0) ** 2) / sqrt(1 + l * l); return max(smax(top, a, mix(0.034, 0.030, step5(-0.5, -1.2, z))), 0.56 - y, z - 1.18); };
export const archF = (() => { const g = poly([[0.850, 0.02, 0.01], [0.868, 0.400, 0.16], [0.985, 0.628, 0.10], [1.110, 0.656, 0.16], [1.345, 0.656, 0.10], [1.480, 0.605, 0.16], [1.592, 0.380, 0.16], [1.600, 0.02, 0.01]], 0.012); return (y, z) => g(z, y); })();
export const archR = (() => { const g = poly([[-0.830, 0.02, 0.01], [-0.846, 0.430, 0.17], [-0.975, 0.672, 0.11], [-1.105, 0.708, 0.17], [-1.360, 0.708, 0.11], [-1.500, 0.655, 0.17], [-1.616, 0.420, 0.17], [-1.625, 0.02, 0.01]], 0.012); return (y, z) => g(z, y); })();
/** The trough between the shoulders behind the rear window. */
export const troughW = z => 0.405 - 0.045 * step5(-0.9, -1.9, z);
export function skin(x, y, z) {
  let f = lower(x, y, z); if (y > 0.5 && z < 1.25) f = smin(f, cabin(x, y, z), 0.022);
  if (z < -1.5) f = smax(f, (tailZ(x) + 0.30 * max(0.82 - y, 0) - z) * 0.955, 0.018);
  if (x > 0.6) { const a = archF(y, z), b = archR(y, z), h = step5(0.64, 0.80, x); f -= h * (0.011 * lip(a, 0, 0.026, 0.004) + 0.012 * lip(b, 0, 0.026, 0.004)); } // a flat brow around the wheels
  return f;
}
