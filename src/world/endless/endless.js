// The endless drive: a lane that never ends, with the forest growing ahead of the car and forgotten behind it.
// All maps (heights, ground masks, lane edges, light) cover SPAN x SPAN metres and repeat. A place always lives at the same texel, whatever is a kilometre
// further on takes it over later. So nothing ever moves in memory: a new square of 64 m is one small upload, and the shaders read the maps as they always do.
import * as THREE from 'three';
import { SURFACES } from '../layout.js';
import { CELL, CHUNK, createLand, growChunk, SPAN } from './chunk.js';
import { createRoad } from './road.js';

const TEX = SPAN / CELL, HALF_TEX = TEX / 2, wrap = TEX - 1, LIGHT = 512, LIT = CHUNK / 2; // texels: maps, light volume, one square of light
const RADIUS = 440, KEEP = 500; // squares grow and vanish at these distances. Both stay below SPAN / 2 plus the size of a square, so no two of them claim the same texels
const START = { x: 0, z: 1024 }; // far from the places of the hand-made world that shaders know by their coordinates (layout/mapleway.js)
const FAR_OUT = 8192; // metres until the origin moves, see rebase()

/** kit: { terrain, palette, fixed: objects that only belong to the hand-made world } */
export function createEndless(engine, { terrain, palette, fixed }) {
  const r = engine.renderer, squares = new Map(), key = (i, j) => `${i},${j}`, box = new THREE.Box3(), at = new THREE.Vector3();
  let land, road, maps, tex, volumes, job = null, ready = [], focus = { x: START.x, z: START.z }, on = false;

  /** Everything that needs memory waits for the first drive. */
  function build(seed) {
    land = createLand(seed); road = createRoad(seed, land.base, START);
    maps = { height: new Float32Array(TEX * TEX), masks: new Uint8Array(TEX * TEX * 8), extra: new Uint8Array(HALF_TEX * HALF_TEX * 4), lane: new Uint8Array(HALF_TEX * HALF_TEX).fill(255) }; maps.road = maps.masks.subarray(0, TEX * TEX * 4); maps.ground = maps.masks.subarray(TEX * TEX * 4);
    const repeat = (t, mips) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; return t; };
    // Textures over the same numbers: one on the card, and flat ones that are never sent as a whole, from which single squares are copied.
    const pair = (make, mips, desk = [make()]) => { const card = repeat(make(), mips); card.needsUpdate = true; r.initTexture(card); return { card, desk }; };
    tex = {
      height: pair(() => new THREE.DataTexture(maps.height, TEX, TEX, THREE.RedFormat, THREE.FloatType), false), masks: pair(() => new THREE.DataArrayTexture(maps.masks, TEX, TEX, 2), true, [maps.road, maps.ground].map(a => new THREE.DataTexture(a, TEX, TEX))),
      extra: pair(() => new THREE.DataTexture(maps.extra, HALF_TEX, HALF_TEX), true), lane: pair(() => new THREE.DataTexture(maps.lane, HALF_TEX, HALF_TEX, THREE.RedFormat), false),
    };
    volumes = engine.skyvis.volumes(THREE.RepeatWrapping);
  }

  // ---- what the car feels ----
  const texel = v => Math.floor(v / CELL + 0.5) & wrap;
  const heightAt = (x, z) => { const u = x / CELL, v = z / CELL, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = i & wrap, b = (i + 1) & wrap, c = (j & wrap) * TEX, d = ((j + 1) & wrap) * TEX, H = maps.height; return (H[c + a] * (1 - f) + H[c + b] * f) * (1 - g) + (H[d + a] * (1 - f) + H[d + b] * f) * g; };
  const maskAt = (x, z, o) => { const k = (texel(z) * TEX + texel(x)) * 4, { road: a, ground: b } = maps; o.core = a[k] / 255; o.rim = a[k + 1] / 255; o.rut = a[k + 2] / 255; o.edge = a[k + 3] / 255 * 32 - 8; o.litter = b[k] / 255; o.moss = b[k + 1] / 255; o.rock = b[k + 2] / 255; o.wet = b[k + 3] / 255; return o; };
  const m = {}, api = {
    heightAt, terrainAt: heightAt,
    normalAt(x, z, out = {}) { const e = CELL, dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = 1 / Math.hypot(dx, 1, dz); out.x = -dx * l; out.y = l; out.z = -dz * l; return out; },
    surfaceAt(x, z, out = {}) { maskAt(x, z, m); const type = m.core > 0.43 ? 'dirt' : m.rim > 0.35 ? 'gravel' : m.rock > 0.55 ? 'rock' : m.moss > m.litter ? 'grass' : 'litter'; Object.assign(out, SURFACES[type]); out.type = type; out.wet = m.wet; return out; },
    /** Deepest contact of a circle with a trunk or stone, like colliders.collide of the layout. */
    collide(x, z, radius, out = {}) {
      let depth = 0; const reach = radius + 1.4; // the thickest trunk
      for (let j = Math.floor((z - reach) / CHUNK); j <= Math.floor((z + reach) / CHUNK); j++) for (let i = Math.floor((x - reach) / CHUNK); i <= Math.floor((x + reach) / CHUNK); i++) {
        const S = squares.get(key(i, j))?.solids; if (!S) continue;
        for (let k = 0; k < S.length; k += 3) { const dx = x - S[k], dz = z - S[k + 1], d = radius + S[k + 2]; if (dx > d || dx < -d || dz > d || dz < -d) continue; const l = Math.hypot(dx, dz); if (d - l > depth) { depth = d - l; out.nx = l > 1e-6 ? dx / l : 1; out.nz = l > 1e-6 ? dz / l : 0; } }
      }
      if (!depth) return null; out.depth = depth; out.type = 'tree'; out.index = -1; return out;
    },
    nearestRoad(x, z) { const i = road.nearest(x, z), dist = Math.hypot(road.x[i] - x, road.z[i] - z); return { road, index: i, s: i, dist, edge: dist - road.width[i] / 2 }; },
  };

  // ---- growing ----
  function upload(q, last) {
    const i = (q.x / CELL) & wrap, j = (q.z / CELL) & wrap, n = CHUNK / CELL;
    const copy = ({ card, desk }, k) => { const mips = card.generateMipmaps; box.min.set(i / k, j / k, 0); box.max.set((i + n) / k, (j + n) / k, 1); desk.forEach((from, layer) => { card.generateMipmaps = mips && last && layer === desk.length - 1; r.copyTextureToTexture(from, card, box, at.set(i / k, j / k, layer)); }); card.generateMipmaps = mips; };
    copy(tex.height, 1); copy(tex.masks, 1); copy(tex.extra, 2); copy(tex.lane, 2);
  }
  const around = (q, test) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = squares.get(key(q.cx + i, q.cz + j)); if (!o || !test(o)) return false; } return true; };
  const rect = q => [(q.x / 2) & (LIGHT - 1), (q.z / 2) & (LIGHT - 1), LIT, LIT];
  /** The crowns of a square and its neighbours, as seen from the period of the maps that holds the square. */
  function dense(q) {
    const ox = Math.floor(q.x / SPAN) * SPAN, oz = Math.floor(q.z / SPAN) * SPAN, all = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) all.push(squares.get(key(q.cx + i, q.cz + j))?.crowns || []);
    const out = new Float32Array(all.reduce((s, a) => s + a.length, 0)); let n = 0; for (const a of all) for (let k = 0; k < a.length; k += 7) { for (let c = 0; c < 7; c++) out[n + c] = a[k + c]; out[n] -= ox; out[n + 1] -= oz; n += 7; }
    engine.skyvis.bakeDensity(r, out, rect(q));
  }
  const away = (i, j) => Math.hypot((i + 0.5) * CHUNK - focus.x, (j + 0.5) * CHUNK - focus.z);
  /** The closest missing square, null when all are there. */
  function missing() { let best = null, d = RADIUS; const ci = Math.floor(focus.x / CHUNK), cj = Math.floor(focus.z / CHUNK), n = Math.ceil(RADIUS / CHUNK); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const e = away(i, j); if (e < d && !squares.has(key(i, j))) { d = e; best = [i, j]; } } return best; }
  function forget() { for (const [k, q] of squares) if (away(q.cx, q.cz) > KEEP) { engine.scatter.unplant(q.planted); squares.delete(k); ready = ready.filter(o => o !== q); } }
  /** Grows for about `ms` milliseconds. mips: the smaller copies of the maps are made with the coming square, they cost as much for one as for all. -> 'idle' when nothing is missing, 'done' after an upload, else 'busy' */
  function grow(ms, mips = true) {
    const end = performance.now() + ms;
    do {
      if (!job) { const c = missing(); if (!c) return 'idle'; road.reach(focus.z + SPAN); job = growChunk(...c, { land, road, maps, palette }); }
      const { value: q, done } = job.next(); if (!done) continue;
      job = null; q.dense = 0; q.lit = false; upload(q, mips); q.planted = engine.scatter.plant(q.x, q.z, q.plants); q.plants = null; squares.set(key(q.cx, q.cz), q); ready.push(q); return 'done';
    } while (performance.now() < end);
    return 'busy';
  }
  /** Light needs the crowns and the ground of all neighbours. A square at the rim gets a first guess without them, and the real one when they are there. One step for the closest square that waits. */
  function light() {
    ready.sort((a, b) => away(a.cx, a.cz) - away(b.cx, b.cz));
    for (const q of ready) {
      if (q.dense < 2) { const all = around(q, () => true); if (all || !q.dense) { dense(q); q.dense = all ? 2 : 1; return true; } }
      const all = q.dense === 2 && around(q, o => o.dense === 2); if (!all && q.lit) continue;
      engine.skyvis.bakeSky(r, rect(q)); engine.skyvis.bakeSun(r, rect(q)); q.lit = true; if (all) ready.splice(ready.indexOf(q), 1); return true;
    }
    return false;
  }

  const world = { uWorld: new THREE.Vector4(-CELL / 2, -CELL / 2, 1 / SPAN, 0), half: 1e9, heightAt, waterAt: () => 0, maskAt, squares: () => squares.values() };
  return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ // not Object.assign: that would read the getters once and for all
    get on() { return on; }, get road() { return road; }, squares, stats: () => ({ squares: squares.size, dark: ready.length, busy: !!job }),
    /** Shows the endless forest and waits until everything in sight has grown. */
    async enter(seed = 7) {
      if (!road) build(seed); if (on) return; on = true; for (const o of fixed) o.removeFromParent();
      engine.useGround({ ground: { data: maps.height, n: TEX, x0: 0, z0: 0, size: SPAN, wrap: true }, texture: tex.height.card, rect: new THREE.Vector4(-CELL / 2, -CELL / 2, SPAN, SPAN), lanes: tex.lane.card, volumes });
      terrain.show({ ...world, uMaskTex: tex.masks.card, uExtraTex: tex.extra.card }); engine.scatter.stage(true); api.busy = true;
      // Only the last upload makes the smaller copies of the maps.
      road.reach(focus.z + SPAN); const breathe = () => new Promise(f => setTimeout(f, 0)); let t = performance.now(); while (grow(1e3, false) !== 'idle') if (performance.now() - t > 30) { await breathe(); t = performance.now(); }
      const any = squares.values().next().value; if (any) upload(any, true); while (light()) if (performance.now() - t > 30) { await breathe(); t = performance.now(); } api.busy = false;
    },
    /** Back to the hand-made world. The weather has to be set again afterwards, its sunlight is as old as the last visit. */
    leave() { if (!on) return; on = false; for (const o of fixed) engine.scene.add(o); engine.useGround(null); terrain.show(null); engine.scatter.stage(false); },
    /** Where a drive starts, or the closest place on the lane, in the direction closest to `heading`. */
    pose(x, z, heading = 0) { road.reach(z + CHUNK); const i = road.nearest(x, z), h = Math.atan2(road.tx[i], road.tz[i]); return { x: road.x[i], z: road.z[i], heading: Math.cos(h - heading) >= 0 ? h : h + Math.PI }; },
    start: START,
    /** Where the last drive ended, the next one goes on there. */
    get last() { return focus; },
    /** Every frame. The forest grows around a place somewhat ahead of the car. */
    update(x, z, vx, vz) {
      if (!on || api.busy) return; const v = Math.hypot(vx, vz), lead = Math.min(70, v * 2.5) / Math.max(v, 1); focus.x = x + vx * lead; focus.z = z + vz * lead;
      forget(); const behind = missing(); const close = behind && away(...behind) < RADIUS - 100; if (grow(close ? 5 : 1.5) !== 'done') light(); // light and uploads take turns, together they could be felt
    },
    /** Numbers on the graphics card get coarse far from the origin. True when it is time to move it, best while the picture is black. */
    get farOut() { return on && !api.busy && Math.hypot(focus.x - START.x, focus.z - START.z) > FAR_OUT; },
    /** Moves the origin by whole periods of the maps, so that these stay as they are. -> what was taken off every position */
    rebase() {
      const dx = Math.round((focus.x - START.x) / SPAN) * SPAN, dz = Math.round((focus.z - START.z) / SPAN) * SPAN, all = [...squares.values()]; while (job) if (job.next().done) job = null;
      road.shift(dx, dz); land.move(dx, dz); squares.clear(); for (const q of all) { q.x -= dx; q.z -= dz; q.cx -= dx / CHUNK; q.cz -= dz / CHUNK; for (let k = 0; k < q.solids.length; k += 3) { q.solids[k] -= dx; q.solids[k + 1] -= dz; } for (let k = 0; k < q.crowns.length; k += 7) { q.crowns[k] -= dx; q.crowns[k + 1] -= dz; } engine.scatter.shift(q.planted, dx, dz); squares.set(key(q.cx, q.cz), q); }
      focus.x -= dx; focus.z -= dz; terrain.show({ ...world, uMaskTex: tex.masks.card, uExtraTex: tex.extra.card }); engine.shadows.force = true; engine.probe.warm = 0; return { dx, dz };
    },
  }));
}
