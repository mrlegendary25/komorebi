// One square of a growing forest as pure data: heights, ground masks, plants, trunks to hit. Everything follows from the seed and the place, so a square that comes back looks the same.
// The endless lane and the Thunder Straight use it. The straight brings a `land` that knows more: see straight.js.
// The work is a generator: it pauses often, and the caller spreads it over many frames.
import { clamp, hash2, noise2, rng, smoothstep } from '../../core/rng.js';
import { CODE } from '../layout/mapleway.js';
import { tileAt, tileFbm, tileNoise } from '../layout/noise.js';
import { TREE_SPECS } from '../layout/scatter.js';
import { clearance, laneHeight } from './road.js';

export const CHUNK = 64, CELL = 0.5, N = CHUNK / CELL, SPAN = 1024; // SPAN: the maps repeat after so many metres, see endless.js
const TEX = SPAN / CELL, wrap = TEX - 1, BANK = [0.9, 34], FAR = 200; // nobody needs to know the lane beyond FAR metres
const SIZE = { cedar: [0.82, 1.25], maple: [0.75, 1.3], broadleaf: [0.75, 1.25], beech: [0.8, 1.25], bamboo: [0.8, 1.2], sapling: [0.6, 1.35] };
const LEAN = { cedar: 0.012, maple: 0.13, broadleaf: 0.12, beech: 0.09, bamboo: 0.2, sapling: 0.16 };

export function createLand(seed) {
  const hills = tileFbm(512, 8, 3, seed + 11), broad = tileFbm(512, 12, 3, seed + 21), patch = tileFbm(512, 64, 2, seed + 22), grain = tileNoise(512, 170, seed + 23), clumps = tileFbm(512, 20, 3, seed + 61);
  let ox = 0, oz = 0; // how far the origin of the world has moved, the country stays where it is
  const hill = (x, z, k, o) => tileAt(hills, 512, (x + ox) * k + o, (z + oz) * k - o);
  /** The wide shape of the country, the lane follows it. */
  const base = (x, z) => 24 + 30 * hill(x, z, 0.115, 40) + 9 * hill(x, z, 0.29, 170);
  /** Natural ground d metres beside the lane: it rises on both sides, so the lane runs through a valley and every view ends in forest. */
  const wild = (x, z, d) => base(x, z) + 9 * hill(x, z, 0.61, 300) * smoothstep(4, 60, d) + smoothstep(18, FAR - 10, d) * (30 + 34 * hill(x, z, 0.17, 90)) + 0.16 * tileAt(patch, 512, x * 3, z * 3);
  /** What grows where: shares of cedar wood, autumn maples and bamboo, 0..1. */
  const wood = (x, z) => { x += ox; z += oz; return { cedar: smoothstep(0.46, 0.66, noise2(x / 210, z / 210, seed + 5)), maple: smoothstep(0.57, 0.7, noise2(x / 170, z / 170, seed + 6)), bamboo: smoothstep(0.7, 0.76, noise2(x / 120, z / 120, seed + 7)) }; };
  return { seed, base, wild, hill, wood, broad, patch, grain, clumps, move(dx, dz) { ox += dx; oz += dz; }, seedOf: (cx, cz) => (hash2(cx + ox / CHUNK, cz + oz / CHUNK, seed) * 4294967296) >>> 0 };
}

/** Circles that keep their distance, for one square. */
class Discs {
  constructor() { this.cells = Array.from({ length: 256 }, () => []); }
  _at(v) { return clamp(Math.floor(v / 4), 0, 15); }
  free(x, z, r) { const q = r + 0.01; for (let j = this._at(z - q); j <= this._at(z + q); j++) for (let i = this._at(x - q); i <= this._at(x + q); i++) for (const [a, b, s] of this.cells[j * 16 + i]) { const m = (r + s) / 2; if ((a - x) ** 2 + (b - z) ** 2 < m * m) return false; } return true; }
  add(x, z, r) { this.cells[this._at(z) * 16 + this._at(x)].push([x, z, r]); }
}

/** Seed of a maple in full autumn colour, hue 0 gold to 1 wine red (see layout/mapleway.js). */
function autumn(R, hue) { let best = 0, d = 9; for (let k = 0; k < 24; k++) { const f = (Math.floor(R() * 917) + 0.9925) / CODE.full, h = (f * CODE.hue) % 1, e = Math.abs(h - hue); if (e < d) { d = e; best = f; } } return best; }

/**
 * land: from createLand. Optional parts of it, all for the straight: edge(x, z) metres to the edge of the road, paved = asphalt, room = metres beside the road without trunks,
 *   bank(z) [from, to] metres beside the edge in which the ground leaves the level of the road, join(x, z, height) and seam(x, z, ground, at) fit it to the map next door,
 *   roof(x, z) height of the earth above a tunnel or null, where the plants stand on that earth, dark(x0, z0, size, crowns) adds what keeps the light out of it.
 * maps: { height, road, ground, extra, lane, loose }, the repeating maps, written in place. palette: lists of plant models, see world.js.
 * -> { cx, cz, x, z, bounds, plants: Map model -> numbers (8 per plant), crowns, solids }
 */
export function* growChunk(cx, cz, { land, road, maps, palette }) {
  const X0 = cx * CHUNK, Z0 = cz * CHUNK, { patch, grain, broad, clumps } = land, R = rng(land.seedOf(cx, cz));
  // The closest lane sample, first for a grid of 8 m, then from texel to texel.
  const near = new Int32Array(81), from = road.at(Z0 - FAR), to = road.at(Z0 + CHUNK + FAR);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = X0 + i * 8, z = Z0 + j * 8; let best = 1e18, at = from; for (let k = from; k <= to; k += 5) { const d = (road.x[k] - x) ** 2 + (road.z[k] - z) ** 2; if (d < best) { best = d; at = k; } } near[j * 9 + i] = at; }
  yield;
  const edge = new Float32Array(N * N), index = new Int32Array(N * N), lo = new Float32Array(64).fill(1e9), hi = new Float32Array(64).fill(-1e9), gx = ((X0 / CELL) & wrap), gz = ((Z0 / CELL) & wrap);
  for (let j = 0; j < N; j++) {
    if (j % 16 === 0 && j) yield; const z = Z0 + j * CELL, row = (gz + j) * TEX + gx, bank = land.bank ? land.bank(z) : BANK;
    for (let i = 0; i < N; i++) {
      const x = X0 + i * CELL, k = road.walk(x, z, near[((j + 8) >> 4) * 9 + ((i + 8) >> 4)]), dx = x - road.x[k], dz = z - road.z[k], lat = dx * road.tz[k] - dz * road.tx[k], d = Math.min(FAR, Math.hypot(dx, dz)), w = road.width[k], e = land.edge ? land.edge(x, z) : d - w / 2;
      const lane = laneHeight(road, k, lat) - 0.2 * Math.exp(-(((e - 1.5) / 0.65) ** 2)) * (4 - bank[0]) / 3.1, t = smoothstep(bank[0], bank[1], e); let h = t < 1 ? lane + (land.wild(x, z, d) - lane) * t + 0.05 * tileAt(patch, 512, x * 2, z * 2) * smoothstep(0, 1.5, e) : land.wild(x, z, d);
      if (land.join) h = land.join(x, z, h);
      maps.height[row + i] = h; edge[j * N + i] = e; index[j * N + i] = k; const b = (j >> 4) * 8 + (i >> 4); if (h < lo[b]) lo[b] = h; if (h > hi[b]) hi[b] = h;
    }
  }
  yield;
  // The masks of the ground, painted like those of the hand-made world (layout/masks.js).
  const kinds = [0, 1, 2, 3].map(k => land.wood(X0 + (k & 1) * CHUNK, Z0 + (k >> 1) * CHUNK)), mixAt = (name, u, v) => (kinds[0][name] * (1 - u) + kinds[1][name] * u) * (1 - v) + (kinds[2][name] * (1 - u) + kinds[3][name] * u) * v;
  for (let j = 0; j < N; j++) {
    if (j % 32 === 0 && j) yield;
    for (let i = 0; i < N; i++) {
      const o = j * N + i, tx = gx + i, tz = gz + j, q = (tz * TEX + tx) * 4, t = ((tz & 511) << 9) | (tx & 511), e = edge[o], b = broad[t], p = patch[t], below = maps.height[tz * TEX + ((tx + (i < N - 1 ? 1 : -1)) & wrap)], slope = Math.abs(below - maps.height[tz * TEX + tx]) / CELL;
      let litter = 0.76 + b * 0.5 + p * 0.25, moss = 0.26 + b * -0.55 + p * 0.2, rock = smoothstep(0.75, 1.25, slope + p * 0.3) * 0.8, wet = 0.24 + b * 0.12, core = 0, rim = 0, rut = 0;
      if (e < 9) {
        const k = index[o], lat = (X0 + i * CELL - road.x[k]) * road.tz[k] - (Z0 + j * CELL - road.z[k]) * road.tx[k], en = e + (p * 0.55 + grain[t] * 0.25) * (land.paved ? 0.2 : 1);
        core = 1 - smoothstep(-0.55, 0.35, en); rim = smoothstep(-1.3, -0.1, en) * (1 - smoothstep(0.5, 2.1, en + b));
        const wander = land.paved ? 99 : 0.3 * Math.sin(k / 21) + 0.14 * Math.sin(k / 8.3) + road.curvature[k] * 9, wear = 0.62 + 0.38 * Math.sin(k / 31) * Math.sin(k / 13); rut = Math.exp(-(((Math.abs(lat - wander) - 0.84) / 0.32) ** 2)) * wear * core;
        const drift = Math.exp(-(((e - 0.7) / (e < 0.7 ? 2.3 : 1.5)) ** 2)), mid = Math.exp(-(((lat - wander) / 0.42) ** 2));
        litter = clamp(litter) * (1 - core) + clamp((land.paved ? p * 0.2 - 0.04 : 0.1 + p * 0.5) + drift * 0.75 + mid * 0.16 - rut * 0.4) * core + drift * 0.3 * (1 - core); moss = clamp(moss) * (1 - core) * (1 - drift * 0.35) + clamp(mid * 0.4 * (0.7 + b * 1.2) - rut) * core; rock *= 1 - core; wet = Math.max(wet * (1 - core * 0.55), rut * 0.27);
      }
      const cover = land.roof && land.roof(X0 + i * CELL, Z0 + j * CELL) !== null; if (cover) { litter = moss = wet = rock = 0; }
      maps.road[q] = core * 255; maps.road[q + 1] = rim * 255; maps.road[q + 2] = rut * 255; const far = maps.road[q + 3] = clamp(((cover ? 24 : e) + 8) / 32) * 255 + 0.5; // below the earth nothing keeps the crowns off the lane
      maps.ground[q] = clamp(litter) * 255; maps.ground[q + 1] = clamp(moss) * 255; maps.ground[q + 2] = rock * 255; maps.ground[q + 3] = clamp(wet) * 255; if (land.seam) land.seam(X0 + i * CELL, Z0 + j * CELL, maps.ground, q);
      if (!(i & 1) && !(j & 1)) { const c = (tz >> 1) * (TEX / 2) + (tx >> 1); maps.lane[c] = far; maps.loose[c * 4] = maps.ground[q]; maps.loose[c * 4 + 1] = 0; maps.loose[c * 4 + 2] = core * 255; maps.loose[c * 4 + 3] = 70; maps.extra[c * 4] = land.paved ? (1 - smoothstep(-0.4, 0.6, e)) * 255 : 0; maps.extra[c * 4 + 2] = maps.extra[c * 4 + 3] = 0; maps.extra[c * 4 + 1] = 40 + 170 * mixAt('cedar', i / N, j / N); }
    }
  }
  yield;

  // Plants. u, v: metres inside the square.
  const plants = new Map(), crowns = [], solids = [], trunks = new Discs(), bushes = new Discs(), low = new Discs(), texel = v => Math.min(N - 1, Math.round(v / CELL));
  const roofAt = (u, v) => (land.roof ? land.roof(X0 + u, Z0 + v) : null), ON_ROOF = 12; // up there the forest is as dense as twelve metres beside the lane
  const at = (u, v) => texel(v) * N + texel(u), edgeAt = (u, v) => (roofAt(u, v) === null ? edge[at(u, v)] : ON_ROOF), floorAt = (u, v) => { const x = u / CELL, y = v / CELL, i = Math.min(N - 2, x | 0), j = Math.min(N - 2, y | 0), f = Math.min(1, x - i), g = Math.min(1, y - j), k = (gz + j) * TEX + gx + i, H = maps.height; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + TEX] * (1 - f) + H[k + TEX + 1] * f) * g; }, groundAt = (u, v) => roofAt(u, v) ?? floorAt(u, v);
  const clump = (u, v, k) => tileAt(clumps, 512, (X0 + u) * k, (Z0 + v) * k);
  const put = (model, u, v, y, s, rot, lx, lz, sd) => { let a = plants.get(model); if (!a) plants.set(model, a = []); a.push(X0 + u, y, Z0 + v, s, rot, lx, lz, sd); const c = model.crown; if (c) crowns.push(X0 + u, Z0 + v, c.centerH * s + (roofAt(u, v) === null ? 0 : y - floorAt(u, v)), c.radius * s, c.halfHeight * s, c.density * 0.5, 0); };
  const small = (list, u, v, s, rot = R() * 6.283) => { if (!list?.length) return; const m = R.pick(list); put(m, u, v, groundAt(u, v) - (m.sink || 0) * s, s, rot, (R() - 0.5) * 0.12, (R() - 0.5) * 0.12, R()); };
  function tree(name, u, v, tall = 1) {
    const list = palette.tree[name]; if (!list?.length) return; const spec = TREE_SPECS[name], m = R.pick(list), size = SIZE[name], e = edgeAt(u, v), k = index[at(u, v)], light = 1 - smoothstep(2, 9, e), own = (size[0] + (size[1] - size[0]) * R()) * tall;
    const dir = light > 0.02 ? Math.atan2(road.x[k] - X0 - u, road.z[k] - Z0 - v) + (R() - 0.5) * 0.9 : R() * 6.283, lean = Math.tan(LEAN[name] * (0.22 * R() + light * (0.45 + 0.55 * R()))), s = own * (name === 'bamboo' ? 1 : clamp(spec.height / m.height, 0.75, 1.25));
    const red = name === 'maple' && R() < 0.1 + 0.85 * mixAt('maple', u / CHUNK, v / CHUNK), sd = red ? autumn(R, clamp(0.5 + clump(u, v, 0.4) * 1.3 + R.gauss() * 0.08, 0.02, 0.96)) : R();
    put(m, u, v, groundAt(u, v) - 0.08 - spec.trunk * own * 0.5, s, R() * 6.283, lean * Math.sin(dir), lean * Math.cos(dir), sd);
    if (name !== 'sapling' && roofAt(u, v) === null) solids.push(X0 + u, Z0 + v, (name === 'bamboo' ? 0.5 : spec.trunk) * own);
  }
  for (let n = 0; n < 900; n++) {
    if (n % 300 === 299) yield; const u = R() * CHUNK, v = R() * CHUNK, e = edgeAt(u, v); if (e < (land.room ?? 1.5)) continue;
    const k = index[at(u, v)], side = Math.sign((X0 + u - road.x[k]) * road.tz[k] - (Z0 + v - road.z[k]) * road.tx[k]); if (e < 7 && e < clearance(road.curvature[k] * side, road.width[k])) continue; // the driver has to see the exit of a bend
    const w = land.wood(X0 + u, Z0 + v), bamboo = w.bamboo > 0.4, r = bamboo ? 2.1 + Math.min(3, e * 0.05) : (e < 5 ? 3.6 : 4.6) * (1 + 0.95 * smoothstep(26, 100, e)) * (1 - clump(u, v, 0.8) * 0.7); if (!trunks.free(u, v, r)) continue;
    trunks.add(u, v, r); const t = R(), old = e < 6 && t < 0.6; // old broadleaf trees close the roof above the lane
    tree(bamboo ? 'bamboo' : R() < w.maple * 0.8 ? 'maple' : R() < w.cedar * 0.9 ? 'cedar' : t < 0.24 ? 'maple' : t < 0.62 ? 'broadleaf' : 'beech', u, v, old ? 1.2 : 1);
  }
  let reach = 1e9; for (let i = 0; i < edge.length; i += 7) if (edge[i] < reach) reach = edge[i];
  if (reach < 90) {
    const each = (count, fn) => { for (let n = 0; n < count; n++) { const u = R() * CHUNK, v = R() * CHUNK, e = edgeAt(u, v); if (R() < 0.05 + 0.95 * (1 - smoothstep(9, 60, e))) fn(u, v, e); } };
    each(230, (u, v, e) => { if (e > (land.room ?? 1.4) && R() < 0.3 && trunks.free(u, v, 1)) tree('sapling', u, v); }); yield;
    each(520, (u, v, e) => { // shrubs
      const s = 0.65 + R() * 0.65, t = R(); if (e < 0.4 + s * 0.8 || R() > 0.42 + clump(u, v, 1.3) * 1.5 || !bushes.free(u, v, s * 1.5)) return; bushes.add(u, v, s * 1.5); low.add(u, v, s * 0.8);
      small(palette.shrub[t < 0.62 ? 'aoki' : t < 0.78 ? 'azalea' : 'sasa'], u, v, s); }); yield;
    for (let pass = 0; pass < 2; pass++) { each(1100, (u, v, e) => { // ferns: a belt along the lane, colonies behind it
      const s = (0.62 + R() * 0.72) * (0.8 + 0.2 * Math.min(1, e / 1.6)); if (e < 0.35 + s * 0.4 || R() > (e < 5 ? 0.6 : 0.24) + clump(u, v, 1.9) * 1.9 || !low.free(u, v, 0.6 * s)) return; low.add(u, v, 0.6 * s);
      small(palette.fern[R() < 0.72 ? 'shield' : 'ostrich'], u, v, s); }); yield; }
    each(1200, (u, v, e) => { if (e > 0.12 && R() < (e < 7 ? 0.55 : 0.16) + clump(u, v, 2.6)) small(palette.grass, u, v, 0.6 + R() * 0.8); });
    each(700, (u, v, e) => { if (e > 0.3 && e < 9 && R() < 0.8) { const t = R(); small(t < 0.8 ? palette.herb : t < 0.93 ? palette.moss : palette.ivy, u, v, 0.7 + R() * 0.65); } }); yield;
    each(160, (u, v, e) => { const s = 0.12 + R() ** 3 * 0.95; if (e < s * 0.8 + 0.25 || (s > 0.55 && e < (land.room ?? 0)) || !trunks.free(u, v, s)) return; small(s < 0.25 ? palette.pebble : s > 0.8 ? palette.boulder : palette.rock, u, v, s); if (s > 0.55 && roofAt(u, v) === null) solids.push(X0 + u, Z0 + v, s * 0.72); });
    each(230, (u, v, e) => { if (e > 0.1) small(palette.branch, u, v, 0.6 + R() * 0.9); });
    each(5, (u, v, e) => { if (e < (land.room ?? 1.6) || !trunks.free(u, v, 1.6)) return; const s = 0.7 + R() * 0.6; small(palette.stump, u, v, s); if (roofAt(u, v) === null) solids.push(X0 + u, Z0 + v, 0.27 * s); });
    each(3, (u, v, e) => { if (e > 5 && trunks.free(u, v, 2)) small(palette.log, u, v, 0.75 + R() * 0.4); }); // too far from the lane to be driven into
  }
  if (land.dark) land.dark(X0, Z0, CHUNK, crowns);
  return { cx, cz, x: X0, z: Z0, bounds: pyramid(lo, hi), plants, crowns, solids };
}

/** Height bounds of the patches of the ground mesh: 8 x 8 of the finest and every coarser level (terrain/mesh.js). */
export function pyramid(lo, hi) {
  const bounds = [{ s: 8, lo, hi }]; for (let s = 4; s; s >>= 1) { const last = bounds[bounds.length - 1], a = new Float32Array(s * s), b = new Float32Array(s * s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const q = [0, 1, last.s, last.s + 1].map(k => j * 2 * last.s + i * 2 + k); a[j * s + i] = Math.min(...q.map(k => last.lo[k])); b[j * s + i] = Math.max(...q.map(k => last.hi[k])); } bounds.push({ s, lo: a, hi: b }); }
  for (const b of bounds) for (let i = 0; i < b.lo.length; i++) { b.lo[i] -= 0.6; b.hi[i] += 0.6; } // the last row belongs to the neighbour
  return bounds;
}
