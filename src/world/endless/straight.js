// The country around the Thunder Straight: 5 km of forest that begin where the hand-made map ends in the south.
// It lies on the maps of stream.js. The southern part of the map is copied onto them as well, so the change from one to the other happens on a lane that looks the same on both, somewhere in the last bends before the border.
// Where the road and the tunnel lie is written in layout/straight.js.
import { clamp, smoothstep } from '../../core/rng.js';
import { HALF, NODES, STRAIGHT, TUNNEL } from '../layout/design.js';
import { tileAt } from '../layout/noise.js';
import { buildStraight, coverAt, edgeAt, END, hillAt, inTunnel, RISE, SIDE, vaultAt, wallsAt } from '../layout/straight.js';
import { createDistance } from '../straight/distance.js';
import { createTunnel } from '../straight/tunnel.js';
import { CELL, CHUNK, createLand, growChunk, N, pyramid, SPAN } from './chunk.js';

const { x: X, y: Y, width: W } = STRAIGHT, EDGE = HALF / CHUNK, TEX = SPAN / CELL, wrap = TEX - 1;
const COLUMNS = [(X - SIDE) / CHUNK, (X + SIDE) / CHUNK - 1], LAST = Math.ceil(END / CHUNK) - 1;
const GATE = { x: 20, z: 400 }; // the ground grows around this place as long as the car is on the map
const CHANGE = [340, 305]; // the new ground is shown south of the first line, and the old one again north of the second

const mix = (a, b, t) => a + (b - a) * t, highest = (a, b, k) => { const t = clamp(0.5 + (a - b) / (2 * k)); return mix(b, a, t) + k * t * (1 - t); }; // maximum with a rounded corner

/** The ground beyond the border, in the terms of growChunk. home: { heights: { data, n }, groundmap, size } */
export function straightLand(seed, home) {
  const land = createLand(seed), { patch, hill } = land, last = (home.heights.n - 1) * home.heights.n;
  /** The last row of heights of the map. */
  const border = x => home.heights.data[last + Math.round((x + HALF) / CELL)];
  /** A valley like that of the endless lane, but its floor is level with the road. */
  const valley = (x, z, d) => Y + 1.2 + (3.5 + 6 * hill(x, z, 0.61, 300)) * smoothstep(6, 50, d) + smoothstep(20, 190, d) * (30 + 26 * hill(x, z, 0.17, 90)) + 0.16 * tileAt(patch, 512, x * 3, z * 3);
  const wild = (x, z) => {
    const k = hillAt(z), d = Math.max(edgeAt(x, z) + W / 2, RISE[1] * k), low = valley(x, z, d); if (k === 0) return low;
    const calm = smoothstep(4, 50, Math.min(z - TUNNEL.from, TUNNEL.to - z)), top = Y + coverAt(z) + (4 * hill(x, z, 0.61, 300) + 0.3 * tileAt(patch, 512, x * 3, z * 3)) * calm; // beside the portals the earth ends just below the edge of the wall
    return mix(low, d < 40 ? mix(top, highest(low, top, 5), smoothstep(RISE[1], 40, d)) : highest(low, top, 5), k);
  };
  return Object.assign(land, {
    wild, edge: edgeAt, paved: true, room: 3.2, bank: z => { const k = hillAt(z); return [mix(0.9, RISE[0] - W / 2, k), mix(34, RISE[1] - W / 2, k)]; },
    join(x, z, h) { const s = z - HALF; if (s >= 60) return h; const beside = smoothstep(0, 4, edgeAt(x, z)); return mix(h, border(x), (1 - smoothstep(0, 60, s)) * mix(1, beside, smoothstep(0, 10, s))); },
    seam(x, z, ground, q) { const s = z - HALF; if (s >= 14) return; const k = 1 - smoothstep(0, 14, s), o = ((home.size - 1) * home.size + Math.round((x + HALF) / CELL)) * 4; for (let c = 0; c < 4; c++) ground[q + c] = mix(ground[q + c], home.groundmap[o + c], k); },
    roof: (x, z) => (Math.abs(x - X) < RISE[1] && inTunnel(z) ? wild(x, z) : null), roofAt: wild,
    /** For the light the vault is a row of crowns without a gap. */
    dark(x0, z0, size, crowns) { if (x0 > X + 16 || x0 + size < X - 16) return; for (let z = Math.max(z0, Math.ceil(TUNNEL.from / 8) * 8); z < Math.min(z0 + size, TUNNEL.to - 3); z += 4) for (const s of [-9, -3, 3, 9]) if (X + s >= x0 && X + s < x0 + size) crowns.push(X + s, z, vaultAt(s) + 2.6, 5, 2.6, 0.8, 0); },
  });
}

/** One square of the hand-made map in the form of growChunk. Its plants stand there already. home: what straightLand gets, plus roadmap, extra, lane and crowns (per square) */
function* copySquare(cx, cz, maps, home) {
  const x0 = cx * CHUNK, z0 = cz * CHUNK, { heights, size } = home, i0 = (x0 + HALF) / CELL, j0 = (z0 + HALF) / CELL, gx = (x0 / CELL) & wrap, gz = (z0 / CELL) & wrap, lo = new Float32Array(64).fill(1e9), hi = new Float32Array(64).fill(-1e9);
  const rows = (from, to, width, channels, half) => { const n = N / half * channels, a = i0 / half * channels, b = gx / half * channels; for (let j = 0; j < N / half; j++) { const p = (j0 / half + j) * width * channels + a; to.set(from.subarray(p, p + n), (gz / half + j) * TEX / half * channels + b); } };
  for (let j = 0; j < N; j++) { const p = (j0 + j) * heights.n + i0; maps.height.set(heights.data.subarray(p, p + N), (gz + j) * TEX + gx); for (let i = 0; i < N; i++) { const h = heights.data[p + i], b = (j >> 4) * 8 + (i >> 4); if (h < lo[b]) lo[b] = h; if (h > hi[b]) hi[b] = h; } }
  yield;
  rows(home.roadmap, maps.road, size, 4, 1); rows(home.groundmap, maps.ground, size, 4, 1); rows(home.extra, maps.extra, size / 2, 4, 2); rows(home.lane, maps.lane, size / 2, 1, 2);
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) { const o = ((gz / 2 + j) * TEX / 2 + gx / 2 + i) * 4, q = ((gz + 2 * j + 1) * TEX + gx + 2 * i + 1) * 4; maps.loose[o] = maps.ground[q]; maps.loose[o + 1] = maps.extra[o + 2]; maps.loose[o + 2] = maps.road[q]; maps.loose[o + 3] = 70; } // like fx/worldmap.js
  return { cx, cz, x: x0, z: z0, bounds: pyramid(lo, hi), plants: new Map(), crowns: home.crowns.get(`${cx},${cz}`) || [], solids: [] };
}

/**
 * kit: { stream, palette, layout, home: { heights, roadmap, groundmap, extra, lane, size }, crowns: those of the map, seven numbers each, onChange(on) }
 * The ground is either shown (`on`) or grows unseen beside the border while somebody drives on the map (`awake`).
 */
export function createStraight(engine, { stream, palette, layout, home, crowns, onChange }) {
  const road = buildStraight(), { line } = layout.routes.find(r => r.open); const land = straightLand(23, home), tunnel = createTunnel(engine, land.roofAt), distance = createDistance(engine, land.wood); let country, on = false, awake = false, busy = false, old = false; // old: the sunlight of the map is from before the last change of weather
  function build() {
    home.crowns = new Map(); for (let k = 0; k < crowns.length; k += 7) { const c = `${Math.floor(crowns[k] / CHUNK)},${Math.floor(crowns[k + 1] / CHUNK)}`; if (!home.crowns.has(c)) home.crowns.set(c, []); home.crowns.get(c).push(crowns[k], crowns[k + 1], crowns[k + 2], crowns[k + 3], crowns[k + 4], crowns[k + 5] * 0.5, 0); } // half: see Engine.bakeVisibility
    country = { offset: 0, beside: true, has: (i, j) => (j < EDGE ? j >= -EDGE && i >= -EDGE && i < EDGE : j <= LAST && i >= COLUMNS[0] && i <= COLUMNS[1]), grow: (cx, cz, maps) => (cz < EDGE ? copySquare(cx, cz, maps, home) : growChunk(cx, cz, { land, road, maps, palette })) };
  }
  const beyond = z => z >= HALF, side = (a, b) => (x, z, o) => (beyond(z) ? b(x, z, o) : a(x, z, o));
  /** Tells the far view how far the forest around the car has grown without a gap. Rows of squares, only the ones beside the road count. */
  function reach() {
    const full = j => [-1, 0, 1, 2].every(i => stream.squares.has(`${i},${j}`)), row = Math.floor(stream.focus.z / CHUNK); let a = row, b = row;
    if (!full(row)) return distance.grown(1e9, -1e9); while (full(a - 1)) a--; while (full(b + 1)) b++; distance.grown(a * CHUNK, (b + 1) * CHUNK);
  }
  function change(to, soft) {
    if (on === to) return; on = to; tunnel.show(to); distance.show(to); if (to) reach(); if (to) stream.show(soft); else { stream.hide(soft); if (old) { engine.skyvis.bakeSun(engine.renderer); old = false; } }
    onChange(on);
  }
  const ground = {
    heightAt: side(layout.heightAt, stream.heightAt), terrainAt: side(layout.terrainAt, stream.heightAt), normalAt: side(layout.normalAt, stream.normalAt), surfaceAt: side(layout.surfaceAt, stream.surfaceAt),
    collide(x, z, r, out = {}) { const a = z < HALF + 2 ? layout.collide(x, z, r, out) : null; if (z < HALF - 2) return a; const d = stream.collide(x, z, r, out)?.depth || a?.depth || 0; return wallsAt(x, z, r, d, out) ? out : null; },
    nearestRoad(x, z, out = {}) { if (z < HALF) return layout.nearestRoad(x, z, out); const i = road.nearest(x, z); return Object.assign(out, { road, index: i, s: i, dist: Math.hypot(x - X, z - road.z[i]), edge: edgeAt(x, z) }); },
  };
  return {
    land: ground, road, get on() { return on; }, get busy() { return busy; }, stats: () => ({ squares: stream.squares.size, dark: stream.waiting, busy: stream.busy }),
    /** From now on the ground beside the border grows while somebody drives on the map. Costs memory and a moment of time once, so call it while the picture is black. */
    wake() { if (!country) build(); stream.use(country); awake = true; },
    /** Straight to a place out there, waits until everything in sight has grown. */
    async enter(x, z) { this.wake(); busy = true; stream.focus.x = x; stream.focus.z = z; change(true); await stream.fill(); reach(); busy = false; },
    /** Back to the map, for a cut. The weather has to be set again afterwards. */
    leave() { change(false); awake = false; old = false; },
    /** The closest place on the way out or back, for a car that looks along `heading`. */
    pose(x, z, heading) {
      if (z < STRAIGHT.turn.z - STRAIGHT.turn.r - 20) { const back = Math.cos(heading) < 0; return { x: X + (back ? -1 : 1) * widthAt(z) / 4, z, heading: back ? Math.PI : 0 }; }
      let best = 1e18, at = 0; for (let i = 0; i < line.n; i++) { const d = (line.x[i] - x) ** 2 + (line.z[i] - z) ** 2 + 400 * (1 - line.tx[i] * Math.sin(heading) - line.tz[i] * Math.cos(heading)); if (d < best) { best = d; at = i; } } return { x: line.x[at], z: line.z[at], heading: Math.atan2(line.tx[at], line.tz[at]) };
    },
    /** The sun has moved: what grows unseen gets its light once more, and so does the map when the car comes back to it. */
    weather() { if (on) old = true; else if (awake) stream.dim(); },
    /** Every frame. The forest grows around a place well ahead of the car, the faster the further. */
    update(x, z, vx, vz) {
      if (!awake || busy) return; const { focus } = stream, v = Math.hypot(vx, vz);
      if (on) { const lead = Math.min(240, v * 2.4) / Math.max(v, 1); focus.x = x + vx * lead * 0.3; focus.z = z + vz * lead; } else Object.assign(focus, GATE);
      stream.forget(); const next = stream.missing(), gap = next ? stream.away(...next) : 1e9;
      if (!on) { // on the map there is time, unless the car is about to leave it
        const late = z > CHANGE[0] && Math.abs(x - NODES.exit.x) < 60; let lit = false; if (stream.grow(late ? 14 : 1.2) !== 'done') for (let n = late ? 4 : 1; n-- && !lit;) lit = !stream.light();
        if (late && !next && (lit || z > HALF - 60)) change(true, true); return;
      }
      if (z < CHANGE[1]) return change(false, true); reach();
      if (stream.grow(gap < 300 ? 9 : gap < 380 ? 5 : 2) !== 'done') for (let n = Math.min(4, 1 + (stream.waiting >> 2)); n-- && stream.light(););
    },
  };
}
