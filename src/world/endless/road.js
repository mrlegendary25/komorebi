// The endless lane. Its heading swings around +z and never reaches a right angle, so the lane cannot meet itself and a place is found by its z alone.
// Samples lie one metre apart and only depend on the seed. They are kept for the whole drive: a hundred kilometres are a few megabytes.
import { clamp, noise2 } from '../../core/rng.js';

const wave = (s, length, seed) => noise2(s / length, 0.5, seed) * 2 - 1;
const EASE = 80; // samples to both sides that the height of the lane is averaged over
export const BEHIND = 1500; // metres of lane behind the start, for those who turn around

export function createRoad(seed, land, start) {
  const road = { name: 'Endless Drive', step: 1, n: 0, x: [], y: [], z: [], tx: [], tz: [], width: [], curvature: [] }, raw = [];
  // Three swings: the direction of the valley, bends, and small corrections in between. The tightest bends have a radius of about 30 m.
  const headingAt = s => 1.2 * Math.tanh((0.8 * wave(s, 430, seed + 1) + 1.25 * wave(s, 165, seed + 2) + 0.6 * wave(s, 78, seed + 3)) / 1.2);
  let px = start.x, pz = start.z - BEHIND * 0.86;
  function sample() {
    const s = raw.length, h = headingAt(s), sin = Math.sin(h), cos = Math.cos(h); px += sin; pz += cos;
    road.x.push(px); road.z.push(pz); road.tx.push(sin); road.tz.push(cos); road.curvature.push(headingAt(s + 0.5) - headingAt(s - 0.5)); road.width.push(6.2 + 0.5 * wave(s, 60, seed + 4)); raw.push(land(px, pz));
  }
  /** Makes the lane reach at least to this z. The height follows the land, eased: n counts the samples whose height is final. */
  road.reach = z => {
    while (road.n === 0 || road.z[road.n - 1] < z) {
      while (raw.length < road.n + EASE + 1) sample();
      let sum = 0, w = 0; for (let k = -EASE; k <= EASE; k++) { const i = road.n + k; if (i < 0) continue; const g = 1 - (k / (EASE + 1)) ** 2; sum += raw[i] * g; w += g; }
      road.y.push(sum / w); road.n++;
    }
  };
  /** First sample at or behind z. */
  road.at = z => { let a = 0, b = road.n - 1; while (a < b) { const m = (a + b) >> 1; if (road.z[m] < z) a = m + 1; else b = m; } return a; };
  /** Walks from sample i to the closest one. */
  road.walk = (x, z, i) => {
    const { x: X, z: Z } = road, d = k => (X[k] - x) ** 2 + (Z[k] - z) ** 2; let best = d(i);
    for (let step = 8; step; step >>= 1) for (;;) { const a = i - step, b = i + step, da = a >= 0 ? d(a) : 1e18, db = b < road.n ? d(b) : 1e18; if (da < best && da <= db) { i = a; best = da; } else if (db < best) { i = b; best = db; } else break; }
    return i;
  };
  /** Closest sample to a place, searched from scratch. */
  road.nearest = (x, z) => { const from = road.at(z - 90), to = road.at(z + 90); let best = 1e18, at = from; for (let i = from; i <= to; i += 6) { const d = (road.x[i] - x) ** 2 + (road.z[i] - z) ** 2; if (d < best) { best = d; at = i; } } return road.walk(x, z, at); };
  /** Moves the origin, see Endless.rebase. */
  road.shift = (dx, dz) => { for (let i = 0; i < road.x.length; i++) { road.x[i] -= dx; road.z[i] -= dz; } px -= dx; pz -= dz; };
  return road;
}

/** Height of the lane surface beside sample i, lat metres to the left. Bends lean inwards. */
export const laneHeight = (road, i, lat) => road.y[i] - clamp(road.curvature[i] * 2.2, -0.055, 0.055) * clamp(lat, -5, 5);
/** How far from the edge high things stay on the inside of a bend, so that the driver sees the exit. */
export function clearance(k, width) { if (k < 0.004) return 0; const radius = 1 / k, look = clamp(radius * 1.15, 18, 62); return Math.min(6.2, look * look / (8 * radius)) - width / 2 + 0.6; }
