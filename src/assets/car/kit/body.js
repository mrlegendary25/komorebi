// The large volumes of a car, drawn like a three-view: side curves over z, plan curves over z or x, section shapes. All fields are about distances and smooth everywhere,
// because lacquer shows every break in curvature. x is the distance from the centre plane.
import { exp, hypot, max, mix, ramp, smaxE, sqrt, step5, abs } from './math.js';

const val = v => (typeof v === 'function' ? v : () => v);
/**
 * Lower body. All curves over z unless noted.
 *   centreY height on the centre line, crown: how fast it falls sideways (k x^2); crestY, crestX, crestW: ridge of the wings, a bell of width crestW around crestX
 *   halfW widest line in plan; section: wideY its height, tumble / under: how fast the side falls in above / below it, soft: how round it is there; shoulder: radius between top and side
 *   floorY; nose(x), tail(x): ends in plan; noseIn(y), tailIn(y): how far the ends step back at a height; noseK, tailK [centre, corner]: radius of the end edges
 */
export function hull(c) {
  const soft = val(c.soft ?? 0.06), noseK = c.noseK || [0.02, 0.13], tailK = c.tailK || [0.02, 0.12], bend = c.bend || (() => 0);
  const topY = (x, z) => { const y = c.centreY(z), xr = c.crestX(z), k = c.crown(z), r = c.crestY(z) - y + k * xr * xr, t = (x - xr) / c.crestW(z); return y - k * x * x + r * exp(-t * t); };
  const sideX = (y, z) => { const e = soft(z), d = y - c.wideY(z), u = ramp(d, e) - e * 0.5 * exp(-abs(d) / e), l = ramp(-d, e * 1.4); return c.halfW(z) - c.tumble(z) * u * u - c.under(z) * l * l + bend(y, z); };
  const f = (x, y, z) => {
    let g = smaxE((y - topY(x, z)) * 0.95, x - sideX(y, z), c.shoulder(z));
    if (z > c.mid) g = smaxE(g, (z - c.nose(x) + c.noseIn(y)) * 0.94, mix(noseK[0], noseK[1], step5(0.2, 0.9, x / c.halfW(c.nose(0)))));
    else g = smaxE(g, (c.tail(x) + c.tailIn(y) - z) * 0.95, mix(tailK[0], tailK[1], step5(0.3, 1, x / c.halfW(c.tail(0)))));
    return smaxE(g, c.floorY(z) - y, 0.03);
  };
  return Object.assign(f, { topY, sideX });
}
/**
 * Cabin. roofY(z): centre line from the foot of the windscreen over the roof to the tail. wrap(z): how far the panes curve back at the sides (z shifts by wrap x^2, negative in front),
 * crown(z): roof curvature, belt(z): height where the side glass starts, halfW(z): half width there, lean(z), bulge: how the side glass leans in, k(z): radius along the roof edge,
 * ends [front, back]: where the volume is cut off, somewhere inside the lower body
 */
export function greenhouse(c) {
  const wrap = val(c.wrap ?? 0), crown = val(c.crown ?? 0.1), lean = val(c.lean ?? 0.45), bulge = val(c.bulge ?? 0.2), k = val(c.k ?? 0.06), low = c.low ?? 0.6, [z1, z0] = c.ends || [9, -9];
  const top = (x, z) => c.roofY(z - wrap(z) * x * x) - crown(z) * x * x, side = (y, z) => { const u = ramp(y - c.belt(z), 0.05); return c.halfW(z) - lean(z) * u - bulge(z) * u * u; }; // upright below the belt
  const f = (x, y, z) => { const e = 1e-3, s = (c.roofY(z + e) - c.roofY(z - e)) / (2 * e); return max(smaxE((y - top(x, z)) / sqrt(1 + s * s * 0.8), (x - side(y, z)) * 0.92, k(z)), low - y, z - z1, z0 - z); };
  return Object.assign(f, { top, side });
}
/** Wheel opening: circle around the axle, below it a little wider. */
export const arch = (z0, y0, r) => (y, z) => { const a = z - z0, b = y - y0; return hypot(a, b > 0 ? b : b * 0.86) - r; };
/** Space for a wheel: arch field, inner wall at x0. s: skin field, so that the roof of the well stays below the metal. */
export const well = (a, x0, x, y, z, s) => max(a(y, z), x0 - x, s + 0.03 - 0.3 * step5(x0 + 0.10, x0 + 0.24, x));
/** Tube with a flat front, e.g. a lamp tunnel: axis from o along unit vector a, radius r (function of the way along). -> distance, way along */
export const tunnel = (o, a, r) => (x, y, z) => { const p = x - o[0], q = y - o[1], s = z - o[2], t = p * a[0] + q * a[1] + s * a[2]; return [hypot(p - a[0] * t, q - a[1] * t, s - a[2] * t) - (typeof r === 'function' ? r(t) : r), t]; };
