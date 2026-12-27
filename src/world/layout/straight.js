// The Thunder Straight as pure data: where the road and its tunnel lie beyond the southern border of the map, how the ground is shaped around them, what is solid, and the race down and back.
// The forest beside it is grown while driving (endless/straight.js), the tunnel is built in straight/tunnel.js. Both ask here.
// Everybody keeps left, as in Japan: the way out lies at x + LANE, the way back at x - LANE.
import { clamp, smoothstep } from '../../core/rng.js';
import { HALF, NODES, STRAIGHT, TUNNEL } from './design.js';
import { speedProfile } from './roads.js';

const { x: X, y: Y, width: W, turn: T } = STRAIGHT, NARROW = NODES.exit.width, FLARE = 26; // FLARE: how softly the straight opens into the ring
const LANE = 4.5, START = STRAIGHT.from + 10, FINISH = START + 700; // the fastest car needs almost all of it to stop before the forest lanes begin
export const SIDE = 224; // the country ends so many metres beside the road
export const END = T.z + T.r + 160;

/** Width of the road, it opens up behind the border of the map. */
export const widthAt = z => NARROW + (W - NARROW) * smoothstep(HALF, STRAIGHT.from, z);
/** Metres to the edge of the asphalt, negative on it. */
export function edgeAt(x, z) {
  const past = z - T.z, side = Math.abs(x - X) - widthAt(z) / 2, bar = past > 0 ? Math.max(side, past) : side; if (z < T.z - T.r - 90) return bar;
  const ring = Math.abs(Math.hypot(x - X, past) - T.r) - T.width / 2, road = Math.max(bar, z - (T.z - T.r)); // the straight ends in the ring, an island of trees stands in its middle
  const k = clamp(0.5 + (ring - road) / (2 * FLARE)); return past < -T.r * 0.55 ? ring + (road - ring) * k - FLARE * k * (1 - k) : ring;
}
/** 1 in the hill with the tunnel, 0 far from it. */
export const hillAt = z => smoothstep(TUNNEL.from - 45, TUNNEL.from, z) * smoothstep(TUNNEL.to + 45, TUNNEL.to, z);
/** Earth above the road where the tunnel is. */
export const coverAt = z => { const [low, high] = TUNNEL.hill, d = Math.min(z - TUNNEL.from, TUNNEL.to - z); return low + (high - low) * smoothstep(10, 190, d); };
export const inTunnel = z => z > TUNNEL.from && z < TUNNEL.to;
/** Height of the vault above the road, sideways metres from its middle. */
export const vaultAt = side => { const { half, wall, top } = TUNNEL, s = Math.abs(side) / half; return s >= 1 ? wall : wall + (top - wall) * Math.sqrt(1 - s * s); };
/** Metres from the middle to the point where the earth beside the tunnel starts to rise, and to where it has closed above it. On both sides of the lines of the ground mesh, so that a coarse mesh stays outside of the walls. */
export const RISE = [12, 16];
/** Closeness of the tunnel for ears and light: 0 outside, 1 deep inside. */
export const deepIn = (x, z) => (Math.abs(x - X) > TUNNEL.half + 2 ? 0 : smoothstep(-6, 34, Math.min(z - TUNNEL.from, TUNNEL.to - z)));

/** The barriers in the tunnel, the walls beside its portals, the borders of the country and the slope behind the ring. Deepest contact of a circle, added to what `out` already holds. */
export function wallsAt(x, z, r, depth, out) {
  const s = x - X, side = Math.abs(s), hit = (d, nx, nz, type) => { if (d > depth) { depth = d; out.nx = nx; out.nz = nz; out.depth = d; out.type = type; } };
  if (z + r > TUNNEL.from && z - r < TUNNEL.to && side + r > TUNNEL.rail) {
    const out0 = TUNNEL.from - z, out1 = z - TUNNEL.to, front = Math.max(out0, out1), in_ = TUNNEL.rail - side;
    if (front <= 0) hit(r - in_, -Math.sign(s) || 1, 0, 'building'); // along the wall
    else { const dz = out0 > 0 ? -1 : 1, dx = Math.max(0, in_), l = Math.hypot(dx, front); if (l < r) hit(r - l, dx ? -Math.sign(s) * dx / l : 0, dz * front / l, 'building'); } // against the face of a portal
  }
  hit(side + r - (SIDE - 34), -Math.sign(s), 0, 'border'); hit(z + r - (END - 60), 0, -1, 'border');
  return depth;
}

/** The middle of the road in samples of one metre, like the lanes of the map. */
export function buildStraight() {
  const n = Math.round(T.z - T.r - HALF) + 1, same = v => new Float32Array(n).fill(v), z = Float32Array.from({ length: n }, (_, i) => HALF + i);
  const road = { id: 'donner', name: 'Thunder Straight', n, step: 1, length: n - 1, x: same(X), y: same(Y), z, s: z.map(v => v - HALF), tx: same(0), tz: same(1), width: z.map(widthAt), curvature: same(0) };
  road.at = v => clamp(Math.ceil(v - HALF), 0, n - 1); road.walk = road.nearest = (x, v) => clamp(Math.round(v - HALF), 0, n - 1); road.reach = () => {};
  return road;
}

/** Out on the left lane, around the ring, back on the other one. Points about one metre apart. */
function line() {
  const pts = [], lead = 34, mid = T.r + 1, from = T.z - Math.sqrt((lead + mid) ** 2 - (lead + LANE) ** 2); // from: where an arc of radius `lead` leaves the lane, so that it touches the circle in the middle of the ring
  const arc = (cx, cz, r, a0, a1) => { const n = Math.round(Math.abs(a1 - a0) * r); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; pts.push([cx + r * Math.sin(a), cz + r * Math.cos(a)]); } };
  const touch = Math.atan2(lead + LANE, from - T.z), right = Math.PI / 2; // directions, 0 looks along +z and a quarter turn along +x
  for (let z = START; z < from; z++) pts.push([X + LANE, z]);
  arc(X + LANE + lead, from, lead, -right, touch - Math.PI); arc(X, T.z, mid, touch, -touch); arc(X - LANE - lead, from, lead, Math.PI - touch, right);
  for (let z = Math.floor(from); z >= FINISH; z--) pts.push([X - LANE, z]);
  return pts;
}

/** Seconds that each car needs for the whole way with perfect hands, from tools/measure-straight.mjs. */
export const RUN_SECONDS = { hayate: 134.2, tsubame: 151.4, shirasagi: 161.5, suzume: 198.1, yaiba: 149.4, kitsune: 161.2, shizuku: 194.2, arashi: 138.2, raijin: 117.2, hotaru: 113.8, suzaku: 104, kaguya: 98.3 };

/** The race in the form of the other routes. Its line is not a loop: it ends on the way back, early enough to brake from top speed before the forest lanes begin. The first gate of the list is the finish. */
export function buildStraightRoute() {
  const pts = line(), n = pts.length, f32 = f => Float32Array.from({ length: n }, (_, i) => f(i)), at = i => pts[clamp(i, 0, n - 1)];
  const dir = q => { const i = clamp(q, 1, n - 2), a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const l = { n, x: f32(i => pts[i][0]), y: f32(() => Y), z: f32(i => pts[i][1]), tx: f32(i => dir(i)[0]), tz: f32(i => dir(i)[1]), width: f32(() => W / 2), s: new Float32Array(n), curvature: null };
  for (let i = 1; i < n; i++) l.s[i] = l.s[i - 1] + Math.hypot(l.x[i] - l.x[i - 1], l.z[i] - l.z[i - 1]);
  l.curvature = f32(i => { const a = dir(i - 3), b = dir(i + 3); return Math.asin(clamp(a[1] * b[0] - a[0] * b[1], -1, 1)) / 6; });
  const len = l.s[n - 1]; l.step = len / n; l.speed = speedProfile(l.curvature, l.step, { power: 900, traction: 9, vmax: 142 });
  // Gates over the whole road. Those of the way back stand halfway between those of the way out. None in the tunnel, its walls are too close.
  const GAP = 470, last = STRAIGHT.to - 200, both = n + FINISH - START, marks = [], free = z => z < TUNNEL.from - 12 || z > TUNNEL.to + 12, gate = (i, width = W + 3) => marks.push({ x: X, y: Y, z: l.z[i], heading: Math.atan2(l.tx[i], l.tz[i]), width, s: l.s[i], index: i });
  gate(n - 1); for (let z = FINISH + GAP / 2; z < last; z += GAP) if (free(z)) gate(Math.round(z - START));
  gate(both >> 1, T.width + 2); marks[marks.length - 1].x = l.x[both >> 1]; // on the far side of the ring
  for (let z = FINISH + GAP * Math.floor((last - FINISH) / GAP); z > FINISH; z -= GAP) if (free(z)) gate(both - 1 - Math.round(z - START));
  const route = { id: 'donner', name: 'Thunder Straight', lengthM: len, legs: [], line: l, open: true, modes: ['time'], seconds: RUN_SECONDS, checkpoints: marks, start: { x: l.x[0], y: Y, z: l.z[0], heading: 0 }, lapSeconds: RUN_SECONDS.hayate || l.speed.reduce((a, v) => a + l.step / v, 0) };
  route.project = (x, z, hint = -1, out = {}) => {
    const from = hint < 0 ? 0 : Math.max(0, hint - 40), to = hint < 0 ? n : Math.min(n, hint + 41); let best = from, d2 = Infinity;
    for (let i = from; i < to; i++) { const d = (l.x[i] - x) ** 2 + (l.z[i] - z) ** 2; if (d < d2) { d2 = d; best = i; } }
    const dx = x - l.x[best], dz = z - l.z[best]; out.index = best; out.s = l.s[best] + dx * l.tx[best] + dz * l.tz[best]; out.lateral = dx * l.tz[best] - dz * l.tx[best]; return out;
  };
  return route;
}
