// Ground that grows ahead of the car and is forgotten behind it.
// All maps (heights, ground masks, lane edges, light) cover SPAN x SPAN metres and repeat. A place always lives at the same texel, whatever is a kilometre
// further on takes it over later. So nothing ever moves in memory: a new square of 64 m is one small upload, and the shaders read the maps as they always do.
// Two countries use it, one at a time: the endless lane (endless.js) and the Thunder Straight (straight.js).
import * as THREE from 'three';
import { SURFACES } from '../layout.js';
import { CELL, CHUNK, SPAN } from './chunk.js';

const TEX = SPAN / CELL, HALF_TEX = TEX / 2, wrap = TEX - 1, LIGHT = 512, LIT = CHUNK / 2; // texels: maps, light volume, one square of light
export const RADIUS = 440, KEEP = 500; // squares grow and vanish at these distances. Both stay below SPAN / 2 plus the size of a square, so no two of them claim the same texels

/**
 * A country: {
 *   grow(cx, cz, maps)   generator of one square, see growChunk,   has(cx, cz)  false where the country has nothing,
 *   offset               metres from a corner of the maps to the first texel of the masks: -CELL / 2 or 0,
 *   ahead(z)             called before squares up to this z are grown,
 *   beside               true: the plants of the hand-made map stay in sight
 * }
 */
export function createStream(engine, { terrain }) {
  const r = engine.renderer, squares = new Map(), key = (i, j) => `${i},${j}`, box = new THREE.Box3(), at = new THREE.Vector3(), focus = { x: 0, z: 0 };
  let maps = null, tex, volumes, view, country = null, job = null, ready = [], shown = false;

  /** Everything that needs memory waits for the first drive. */
  function build() {
    maps = { height: new Float32Array(TEX * TEX), masks: new Uint8Array(TEX * TEX * 8), extra: new Uint8Array(HALF_TEX * HALF_TEX * 4), loose: new Uint8Array(HALF_TEX * HALF_TEX * 4), lane: new Uint8Array(HALF_TEX * HALF_TEX).fill(255) }; maps.road = maps.masks.subarray(0, TEX * TEX * 4); maps.ground = maps.masks.subarray(TEX * TEX * 4);
    const repeat = (t, mips) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; return t; };
    // Textures over the same numbers: one on the card, and flat ones that are never sent as a whole, from which single squares are copied.
    const pair = (make, mips, desk = [make()]) => { const card = repeat(make(), mips); card.needsUpdate = true; r.initTexture(card); return { card, desk }; };
    tex = {
      height: pair(() => new THREE.DataTexture(maps.height, TEX, TEX, THREE.RedFormat, THREE.FloatType), false), masks: pair(() => new THREE.DataArrayTexture(maps.masks, TEX, TEX, 2), true, [maps.road, maps.ground].map(a => new THREE.DataTexture(a, TEX, TEX))),
      extra: pair(() => new THREE.DataTexture(maps.extra, HALF_TEX, HALF_TEX), true), loose: pair(() => new THREE.DataTexture(maps.loose, HALF_TEX, HALF_TEX), false), lane: pair(() => new THREE.DataTexture(maps.lane, HALF_TEX, HALF_TEX, THREE.RedFormat), false),
    };
    volumes = engine.skyvis.volumes(THREE.RepeatWrapping);
    view = { ground: { data: maps.height, n: TEX, x0: 0, z0: 0, size: SPAN, wrap: true }, texture: tex.height.card, rect: new THREE.Vector4(-CELL / 2, -CELL / 2, SPAN, SPAN), lanes: tex.lane.card, volumes };
  }

  // ---- what the car feels ----
  const texel = v => Math.floor((v - country.offset) / CELL) & wrap;
  const heightAt = (x, z) => { const u = x / CELL, v = z / CELL, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = i & wrap, b = (i + 1) & wrap, c = (j & wrap) * TEX, d = ((j + 1) & wrap) * TEX, H = maps.height; return (H[c + a] * (1 - f) + H[c + b] * f) * (1 - g) + (H[d + a] * (1 - f) + H[d + b] * f) * g; };
  const maskAt = (x, z, o) => { const k = (texel(z) * TEX + texel(x)) * 4, { road: a, ground: b } = maps; o.core = a[k] / 255; o.rim = a[k + 1] / 255; o.rut = a[k + 2] / 255; o.edge = a[k + 3] / 255 * 32 - 8; o.litter = b[k] / 255; o.moss = b[k + 1] / 255; o.rock = b[k + 2] / 255; o.wet = b[k + 3] / 255; return o; };
  const extraAt = (x, z, channel) => maps.extra[((Math.floor(z) & (HALF_TEX - 1)) * HALF_TEX + (Math.floor(x) & (HALF_TEX - 1))) * 4 + channel] / 255;
  const m = {};

  // ---- growing ----
  function upload(q, last) {
    const i = (q.x / CELL) & wrap, j = (q.z / CELL) & wrap, n = CHUNK / CELL;
    const copy = ({ card, desk }, k) => { const mips = card.generateMipmaps; box.min.set(i / k, j / k, 0); box.max.set((i + n) / k, (j + n) / k, 1); desk.forEach((from, layer) => { card.generateMipmaps = mips && last && layer === desk.length - 1; r.copyTextureToTexture(from, card, box, at.set(i / k, j / k, layer)); }); card.generateMipmaps = mips; };
    copy(tex.height, 1); copy(tex.masks, 1); copy(tex.extra, 2); copy(tex.lane, 2); if (country.beside) copy(tex.loose, 2);
  }
  const around = (q, test) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = squares.get(key(q.cx + i, q.cz + j)); if (o ? !test(o) : country.has(q.cx + i, q.cz + j)) return false; } return true; };
  // The light volume begins at -SPAN / 2, not at 0 like the maps (see uVisRect in core/globals.js).
  const lightTexel = v => ((v + SPAN / 2) / 2) & (LIGHT - 1), rect = q => [lightTexel(q.x), lightTexel(q.z), LIT, LIT], period = v => Math.floor((v + SPAN / 2) / SPAN) * SPAN;
  /** The crowns of a square and its neighbours, as seen from the period of the maps that holds the square. */
  function dense(q) {
    const ox = period(q.x), oz = period(q.z), all = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) all.push(squares.get(key(q.cx + i, q.cz + j))?.crowns || []);
    const out = new Float32Array(all.reduce((s, a) => s + a.length, 0)); let n = 0; for (const a of all) for (let k = 0; k < a.length; k += 7) { for (let c = 0; c < 7; c++) out[n + c] = a[k + c]; out[n] -= ox; out[n + 1] -= oz; n += 7; }
    engine.skyvis.bakeDensity(r, out, rect(q));
  }
  const away = (i, j) => Math.hypot((i + 0.5) * CHUNK - focus.x, (j + 0.5) * CHUNK - focus.z);
  /** The closest missing square, null when all are there. */
  function missing(within = RADIUS) { let best = null, d = within; const ci = Math.floor(focus.x / CHUNK), cj = Math.floor(focus.z / CHUNK), n = Math.ceil(within / CHUNK); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const e = away(i, j); if (e < d && !squares.has(key(i, j)) && country.has(i, j)) { d = e; best = [i, j]; } } return best; }
  function drop(k, q) { engine.scatter.unplant(q.planted); squares.delete(k); ready = ready.filter(o => o !== q); }
  function forget() { for (const [k, q] of squares) if (away(q.cx, q.cz) > KEEP) drop(k, q); }
  /** Grows for about `ms` milliseconds. mips: the smaller copies of the maps are made with the coming square, they cost as much for one as for all. -> 'idle' when nothing is missing, 'done' after an upload, else 'busy' */
  function grow(ms, mips = true) {
    const end = performance.now() + ms;
    do {
      if (!job) { const c = missing(); if (!c) return 'idle'; country.ahead?.(focus.z + SPAN); job = country.grow(...c, maps); }
      const { value: q, done } = job.next(); if (!done) continue;
      job = null; q.dense = 0; q.lit = false; upload(q, mips); q.planted = engine.scatter.plant(q.x, q.z, q.plants); q.plants = null; squares.set(key(q.cx, q.cz), q); ready.push(q); return 'done';
    } while (performance.now() < end);
    return 'busy';
  }
  /** Light needs the crowns and the ground of all neighbours. A square at the rim gets a first guess without them, and the real one when they are there. One step for the closest square that waits. */
  function light() { if (shown) return shine(); engine.useGround(view, true); const did = shine(); engine.useGround(null, true); return did; } // unseen ground is lit with its own maps
  function shine() {
    ready.sort((a, b) => away(a.cx, a.cz) - away(b.cx, b.cz));
    for (const q of ready) {
      if (q.dense < 2) { const all = around(q, () => true); if (all || !q.dense) { dense(q); q.dense = all ? 2 : 1; return true; } }
      const all = q.dense === 2 && around(q, o => o.dense === 2); if (!all && q.lit) continue;
      engine.skyvis.bakeSky(r, rect(q)); engine.skyvis.bakeSun(r, rect(q)); q.lit = true; if (all) ready.splice(ready.indexOf(q), 1); return true;
    }
    return false;
  }
  /** Gives up the square in the making, it is grown again from the start. */
  const finish = () => { job = null; };

  const stream = {
    focus, squares, heightAt, maskAt, missing, away,
    get country() { return country; }, get shown() { return shown; }, get busy() { return !!job; }, get waiting() { return ready.length; }, get loose() { return tex.loose.card; },
    normalAt(x, z, out = {}) { const e = CELL, dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = 1 / Math.hypot(dx, 1, dz); out.x = -dx * l; out.y = l; out.z = -dz * l; return out; },
    surfaceAt(x, z, out = {}) { maskAt(x, z, m); const type = m.core > 0.43 ? (extraAt(x, z, 0) > 0.5 ? 'asphalt' : 'dirt') : m.rim > 0.35 ? 'gravel' : m.rock > 0.55 ? 'rock' : m.moss > m.litter ? 'grass' : 'litter'; Object.assign(out, SURFACES[type]); out.type = type; out.wet = m.wet; return out; },
    /** Deepest contact of a circle with a trunk or stone, like colliders.collide of the layout. */
    collide(x, z, radius, out = {}) {
      let depth = 0; const reach = radius + 1.4; // the thickest trunk
      for (let j = Math.floor((z - reach) / CHUNK); j <= Math.floor((z + reach) / CHUNK); j++) for (let i = Math.floor((x - reach) / CHUNK); i <= Math.floor((x + reach) / CHUNK); i++) {
        const S = squares.get(key(i, j))?.solids; if (!S) continue;
        for (let k = 0; k < S.length; k += 3) { const dx = x - S[k], dz = z - S[k + 1], d = radius + S[k + 2]; if (dx > d || dx < -d || dz > d || dz < -d) continue; const l = Math.hypot(dx, dz); if (d - l > depth) { depth = d - l; out.nx = l > 1e-6 ? dx / l : 1; out.nz = l > 1e-6 ? dz / l : 0; } }
      }
      if (!depth) return null; out.depth = depth; out.type = 'tree'; out.index = -1; return out;
    },
    /** Changes the country, what grew of the last one is forgotten. */
    use(next) { if (!maps) build(); if (country === next) return; if (shown) stream.hide(); finish(); for (const [k, q] of squares) drop(k, q); ready = []; country = next; },
    grow, light, forget,
    /** The sun has moved, every square waits for its light again. */
    dim() { ready = [...squares.values()]; for (const q of ready) q.lit = false; },
    /** Grows everything around the focus and waits for it. */
    async fill() {
      const breathe = () => new Promise(f => setTimeout(f, 0)); let t = performance.now(); const rest = async () => { if (performance.now() - t > 30) { await breathe(); t = performance.now(); } };
      forget(); while (grow(1e3, false) !== 'idle') await rest(); // only the last upload makes the smaller copies of the maps
      const any = squares.values().next().value; if (any) upload(any, true); while (light()) await rest();
    },
    /** Puts the game on this ground. soft: what is in sight stays the same, so nothing has to settle again. */
    show(soft = false) {
      shown = true; engine.useGround(view, soft); stream.ground(soft); engine.scatter.stage(country.beside ? 'both' : 'wild');
    },
    ground(soft) { terrain.show({ uWorld: new THREE.Vector4(country.offset, country.offset, 1 / SPAN, 0), half: 1e9, heightAt, waterAt: country.beside ? (x, z) => extraAt(x, z, 2) : () => 0, maskAt, squares: () => squares.values(), uMaskTex: tex.masks.card, uExtraTex: tex.extra.card }, soft); },
    /** Back to the hand-made world. Unless soft, the weather has to be set again afterwards: the sunlight there is as old as the last visit. */
    hide(soft = false) { shown = false; engine.useGround(null, soft); terrain.show(null, soft); engine.scatter.stage('home'); },
    /** Moves the origin by whole periods of the maps, so that these stay as they are. */
    shift(dx, dz) {
      const all = [...squares.values()]; squares.clear(); for (const q of all) { q.x -= dx; q.z -= dz; q.cx -= dx / CHUNK; q.cz -= dz / CHUNK; for (let k = 0; k < q.solids.length; k += 3) { q.solids[k] -= dx; q.solids[k + 1] -= dz; } for (let k = 0; k < q.crowns.length; k += 7) { q.crowns[k] -= dx; q.crowns[k + 1] -= dz; } engine.scatter.shift(q.planted, dx, dz); squares.set(key(q.cx, q.cz), q); }
      focus.x -= dx; focus.z -= dz;
    },
    finish,
  };
  return stream;
}
