// Instanced vegetation and debris. Instances live in a grid; every frame the visible cells are copied into draw lists, one per kind and level of detail.
// Shadow cascades and the reflection probe get their own lists, because they see other parts of the forest.
import * as THREE from 'three';
import { G } from './globals.js';
import { LAYER } from './layers.js';
import { KINDS } from './material.js';
import { Pool } from './pool.js';

const CELL = 16, HALF = 1024, GRID = (HALF * 2) / CELL, BLOCK = 4, REACH = CELL * 0.72; // covers -1024..1024. BLOCK x BLOCK cells are looked at together first
class List { // the instances of one kind in one level, shared by all parts of the plant
  constructor(cap, most = cap) { this.n = 0; this.most = most; this.meshes = []; this.geos = []; this.tris = 0; this._room(cap); }
  _room(cap) { const old = this.data; this.cap = cap; this.data = new Float32Array(cap * 8); if (old) this.data.set(old.subarray(0, this.n * 8)); }
  /** The long ranges of the high levels need more room than a list starts with. */
  _grow(n) { const most = List.wild ? 60000 : this.most; if ((List.wide || List.wild) && this.cap < most) this._room(Math.min(most, Math.max(n, this.cap * 2))); }
  begin() { this.n = 0; }
  push(src, i, cnt) { if (this.n + cnt > this.cap) this._grow(this.n + cnt); if (this.n + cnt > this.cap) cnt = this.cap - this.n; if (cnt <= 0) return; this.data.set(src.subarray(i * 8, (i + cnt) * 8), this.n * 8); this.n += cnt; }
  one(src, i) { if (this.n >= this.cap) this._grow(this.n + 1); if (this.n >= this.cap) return; const d = this.data; for (let k = 0, a = i * 8, b = this.n * 8; k < 8; k++) d[b + k] = src[a + k]; this.n++; }
  end() { for (const m of this.meshes) { m.geometry.instanceCount = this.n; m.visible = this.n > 0; } }
  mesh(geometry, material, layer) {
    const g = new THREE.InstancedBufferGeometry(); g.index = outsideFirst(geometry); for (const k in geometry.attributes) g.setAttribute(k, pack(geometry.attributes[k], k)); this.tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    Pool.blank(g); this.geos.push(g);
    const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(layer); this.meshes.push(m); return m;
  }
}
/** What the hills hide. A fan of rays over the view walks the ground and keeps the steepest slope seen so far; a cell whose highest twig stays below it cannot be seen. */
const RAYS = 128, STEP = 8, FAR = 90;
class Horizon {
  constructor() { this.slope = new Float32Array(RAYS * FAR); this.on = false; }
  update(cam, ground) {
    this.on = !!ground; if (!ground) return; const e = cam.matrixWorld.elements, { data, n, x0, z0, size, wrap } = ground, k = wrap ? n / size : (n - 1) / size, x = this.x = e[12], y = this.y = e[13], z = this.z = e[14];
    const level = Math.hypot(e[8], e[10]), half = Math.atan(1 / cam.projectionMatrix.elements[0]) / Math.max(level, 0.3) + 0.12; if (level < 0.5 || half > 1.5) { this.on = false; return; } this.mid = Math.atan2(-e[8], -e[10]); this.half = half;
    for (let r = 0; r < RAYS; r++) {
      const a = this.mid + (r / (RAYS - 1) * 2 - 1) * half, dx = Math.sin(a) * STEP * k, dz = Math.cos(a) * STEP * k; let top = -9, u = (x - x0) * k, v = (z - z0) * k; const o = r * FAR;
      for (let i = 0; i < FAR; i++) { u += dx; v += dz; let c = u | 0, d = v | 0; if (wrap) { c = Math.floor(u) & (n - 1); d = Math.floor(v) & (n - 1); } if (c >= 0 && d >= 0 && c < n && d < n) { const s = (data[d * n + c] - 0.6 - y) / ((i + 1) * STEP); if (s > top) top = s; } this.slope[o + i] = top; }
    }
  }
  /** x, z, half width w and top of something */
  hides(x, z, w, top) {
    const dx = x - this.x, dz = z - this.z, d = Math.sqrt(dx * dx + dz * dz) - w; if (d < 40) return false; const i = Math.min(FAR - 1, Math.floor(d / STEP) - 1), rise = top - this.y, s = rise / (rise > 0 ? d : d + 2 * w); /* seen from above, the far edge is the one that shows last */ let a = Math.atan2(dx, dz) - this.mid; if (a > Math.PI) a -= 6.283185307; else if (a < -Math.PI) a += 6.283185307;
    const q = (RAYS - 1) / (2 * this.half), g = w / d; if (Math.abs(a) + g > this.half) return false; /* not covered by the fan, a tilted camera can see it */ const lo = Math.max(0, Math.floor((a - g + this.half) * q)), hi = Math.min(RAYS - 1, Math.ceil((a + g + this.half) * q)); for (let r = lo; r <= hi; r++) if (this.slope[r * FAR + i] < s) return false; return true;
  }
}
const sorted = new WeakMap();
/** Draw order of the leaves of a plant: the outer ones first, whatever side it is seen from. What lies behind them is then dropped by the depth test before it costs anything. Triangles that share corners stay together. */
function outsideFirst(geometry) {
  const { index, attributes: { position: p } } = geometry; if (!index || sorted.has(geometry)) return sorted.get(geometry) ?? index;
  const I = index.array, parts = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], xyz = i => [p.getX(i), p.getY(i), p.getZ(i)]; for (let i = 0; i < p.count; i++) xyz(i).forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  for (let i = 0, last = -1, part; i < I.length; i += 3) { const a = Math.min(I[i], I[i + 1], I[i + 2]), b = Math.max(I[i], I[i + 1], I[i + 2]); if (a > last) parts.push(part = { from: i, to: i, at: [0, 0, 0] }); last = Math.max(last, b); part.to = i + 3; for (let j = 0; j < 3; j++) xyz(I[i + j]).forEach((v, k) => { part.at[k] += v; }); }
  for (const t of parts) t.far = t.at.reduce((s, v, k) => s + (((v / (t.to - t.from)) - (lo[k] + hi[k]) / 2) / (hi[k] - lo[k] + 1e-3)) ** 2, 0);
  const out = new I.constructor(I.length); let at = 0; for (const t of parts.sort((a, b) => b.far - a.far)) { out.set(I.subarray(t.from, t.to), at); at += t.to - t.from; }
  const done = new THREE.BufferAttribute(out, 1); sorted.set(geometry, done); return done;
}
const packed = new WeakMap(), PACKED = { normal: 'i16', color: 'half', tangent: 'half' };
/** Floats that do not need all their bits shrink to 16: every vertex of the forest is read again for every plant, and a graphics card without own memory feels each byte.
 *  The format depends on the name alone: every other combination would be one more pipeline that the card has to keep ready (see docs/CONTRACT.md). */
function pack(a, name) {
  const kind = PACKED[name]; if (!kind || !(a.array instanceof Float32Array) || a.isInterleavedBufferAttribute) return a; if (packed.has(a)) return packed.get(a); const src = a.array, w = a.itemSize; let out;
  if (kind === 'half') out = w === 4 ? new THREE.Float16BufferAttribute(src, 4) : a;
  else { const d = new Int16Array(a.count * 4); for (let i = 0; i < a.count; i++) for (let j = 0; j < w; j++) d[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, src[i * w + j])) * 32767); out = new THREE.BufferAttribute(d, 4, true); }
  packed.set(a, out); return out;
}
/** Kinds with the same surface and the same ranges as one species: they share materials and cells, so the card does not have to switch between them. The seed of an instance carries the number of its kind. */
function family(kinds) {
  const joined = new Map(), join = sets => { const k = sets.map(s => s.name).join('|'); if (!joined.has(k)) joined.set(k, sets[0].family.join(sets)); return joined.get(k); };
  const lods = kinds[0].lods.map((l, i) => ({ ...l, parts: l.parts.map((p, j) => ({ material: join(kinds.map(o => o.lods[i].parts[j].material)) })) }));
  const all = new Float32Array(kinds.reduce((a, o) => a + o.instances.length, 0)); let at = 0; kinds.forEach((o, k) => { all.set(o.instances, at); for (let i = at + 7; i < at + o.instances.length; i += 8) all[i] = k + Math.min(0.9999, Math.max(0, all[i])); at += o.instances.length; });
  return { ...kinds[0], name: kinds.map(o => o.name).join('+'), radius: Math.max(...kinds.map(o => o.radius)), height: Math.max(...kinds.map(o => o.height)), lods, instances: all, kinds };
}
/** Where a level of detail ends at a higher setting. The gain is full for what stands near; from 45 m on it fades, because triangles smaller than a pixel only cost time. Never below what High gives. */
const reach = (d, k) => { const w = d * k; return k <= 1.5 || w < 45 ? w : Math.max(d * 1.5, 45 + (w - 45) * 0.35); };
export class Scatter {
  constructor(engine) { this.engine = engine; this.pools = Array.from({ length: 5 }, () => new Pool()); /* picture, three cascades, reflection */ this.horizon = new Horizon(); this.species = []; this.shows = 'home'; this.planes = new Float64Array(24); this.frustum = new THREE.Frustum(); this.m4 = new THREE.Matrix4(); this.stats = { instances: 0, tris: 0 }; }
  /**
   * add({ name, instances: Float32Array of 8 per instance (x,y,z,scale, yaw,leanX,leanZ,seed), radius, height (bounds at scale 1),
   *   lods: [{ parts: [{ geometry, material(set) }], dist }],  // dist = end of the LOD range in metres, last one = draw distance
   *   fade: 0.12 (relative width of the cross fade), shadow: { lods: [1,2,2] } (LOD per cascade, null skips it) | null, probe: { lod: 2, dist: 60 } | null,
   *   cap: [per LOD capacity], lodScale: true (range follows the quality setting), grove: true (only drawn at levels with extra undergrowth) })
   */
  add(o) {
    if (this.stock) { this.stock.push(o); return null; }
    const src = o.instances, n = src.length / 8, kinds = o.kinds || [o], K = kinds.length, sp = { fade: 0.14, lodScale: true, ...o, n, K }, cells = new Map(), blocks = new Map(), kindOf = i => (K > 1 ? Math.floor(src[i * 8 + 7]) : 0);
    for (let i = 0; i < n; i++) { const cx = Math.floor((src[i * 8] + HALF) / CELL), cz = Math.floor((src[i * 8 + 2] + HALF) / CELL), k = cz * GRID + cx; let c = cells.get(k); if (!c) cells.set(k, c = Array.from({ length: K }, () => [])); c[kindOf(i)].push(i); }
    const sorted = sp.data = new Float32Array(n * 8), many = new Array(K).fill(0); let at = 0; sp.cells = [];
    for (const [k, sets] of cells) {
      const from = [at]; let y0 = 1e9, y1 = -1e9, ms = 0; sets.forEach((idx, j) => { for (const i of idx) { sorted.set(src.subarray(i * 8, i * 8 + 8), at * 8); y0 = Math.min(y0, src[i * 8 + 1]); y1 = Math.max(y1, src[i * 8 + 1]); ms = Math.max(ms, src[i * 8 + 3]); at++; } many[j] += idx.length; from.push(at); });
      const gx = k % GRID, gz = Math.floor(k / GRID), h = o.height * ms, c = { from, x: (gx + 0.5) * CELL - HALF, z: (gz + 0.5) * CELL - HALF, y: (y0 + y1 + h) / 2, top: y1 + h, w: CELL * 0.7072 + o.radius * ms, r: Math.hypot(CELL * 0.7072 + o.radius * ms, (y1 - y0 + h) / 2) }; sp.cells.push(c);
      const key = Math.floor(gz / BLOCK) * GRID + Math.floor(gx / BLOCK); if (!blocks.has(key)) blocks.set(key, []); blocks.get(key).push(c);
    }
    for (const list of blocks.values()) { const b = { x: 0, y: 0, z: 0, r: 0, w: 0, top: -1e9 }; for (const c of list) { b.x += c.x / list.length; b.y += c.y / list.length; b.z += c.z / list.length; c.block = b; } for (const c of list) { b.r = Math.max(b.r, Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) + c.r); b.w = Math.max(b.w, Math.hypot(c.x - b.x, c.z - b.z) + c.w); b.top = Math.max(b.top, c.top); } }
    sp.cells.sort((a, b) => a.block.z - b.block.z || a.block.x - b.block.x);
    const size = (cap, k) => Math.min(many[k], cap ?? many[k]), scene = this.engine.scene; let from = 0; sp.lists = [];
    sp.levels = o.lods.map((l, li) => {
      const to = l.dist, f = sp.fade, range = new THREE.Vector4(li ? from * (1 - f) : -2, li ? from : -1, to * (1 - f), to), sets = l.parts.map(p => p.material.withLod(range)); from = to;
      const lists = kinds.map((kind, k) => { const L = new List(size(kind.cap?.[li], k), many[k]); if (many[k]) kind.lods[li].parts.forEach((p, j) => { const set = sets[j], m = L.mesh(p.geometry, set.main, set.deferred ? LAYER.PRE : LAYER.MAIN); m.userData = { mats: set, scatter: true }; m.name = `${kind.name}:${li}`; m.renderOrder = 1 + li; /* near before far: what is hidden costs nothing */ if (!set.deferred) this.engine.meshes.push(m); scene.add(m); }); sp.lists.push(L); return L; });
      return { range, base: range.clone(), lists };
    });
    const other = (li, cap, pick, layer) => { const l = Math.min(li, o.lods.length - 1), sets = o.lods[l].parts.map(p => p.material[pick]); return kinds.map((kind, k) => { const L = new List(size(cap, k), many[k]); if (many[k]) kind.lods[l].parts.forEach((p, j) => { if (sets[j]) scene.add(L.mesh(p.geometry, sets[j], layer)); }); return L; }); };
    if (o.shadow) sp.shadows = (o.shadow.lods || [1, 2, 2]).map((li, c) => (li === null ? null : { c, lists: other(li, o.shadow.cap, 'shadow', LAYER.SHADOW0 + c) })).filter(Boolean);
    if (o.probe) sp.mirror = other(o.probe.lod, o.probe.cap, 'probe', LAYER.PROBE);
    sp.home = sp.cells; sp.wild = []; sp.sets = this._sets(sp);
    this.species.push(sp); return sp;
  }
  /** Which plants are shown: 'home' those that were added, 'wild' those of plant(), 'both'. */
  stage(what) { if (this.shows === what) return; this.shows = what; List.wild = what !== 'home'; for (const sp of this.species) { sp.sets = this._sets(sp); sp.around = []; } }
  _sets(sp) { return this.shows === 'home' ? [sp.home] : this.shows === 'wild' ? [sp.wild] : [sp.home, sp.wild]; }
  /** Where a model ended up: { sp, kind }, or null when nothing of it was planted and it has no meshes. */
  find(model) { for (const sp of this.species) if (!sp.grove) { const kind = (sp.kinds || [sp]).findIndex(k => k.lods === model.lods); if (kind >= 0) return { sp, kind }; } return null; }
  /** Adds a square of BLOCK x BLOCK cells with its corner at x0, z0. plants: Map model -> numbers, 8 per plant. Hand the result to unplant(). */
  plant(x0, z0, plants) {
    const by = new Map(), out = []; for (const [model, list] of plants) { const at = (this.found ??= new Map()).has(model) ? this.found.get(model) : this.find(model); this.found.set(model, at); if (at) { if (!by.has(at.sp)) by.set(at.sp, []); by.get(at.sp).push([at.kind, list]); } }
    for (const [sp, lists] of by) {
      const cells = Array.from({ length: BLOCK * BLOCK }, () => Array.from({ length: sp.K }, () => [])); let n = 0;
      for (const [kind, a] of lists) for (let i = 0; i < a.length; i += 8) { const cx = Math.min(BLOCK - 1, Math.max(0, Math.floor((a[i] - x0) / CELL))), cz = Math.min(BLOCK - 1, Math.max(0, Math.floor((a[i + 2] - z0) / CELL))); cells[cz * BLOCK + cx][kind].push([a, i]); n++; }
      const data = new Float32Array(n * 8), block = { x: x0 + BLOCK * CELL / 2, y: 0, z: z0 + BLOCK * CELL / 2, r: 0, w: 0, top: -1e9 }, list = []; let at = 0;
      cells.forEach((sets, q) => {
        const from = [at]; let y0 = 1e9, y1 = -1e9, ms = 0; sets.forEach((set, kind) => { for (const [a, i] of set) { for (let k = 0; k < 8; k++) data[at * 8 + k] = a[i + k]; if (sp.K > 1) data[at * 8 + 7] = kind + Math.min(0.9999, Math.max(0, a[i + 7])); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); ms = Math.max(ms, a[i + 3]); at++; } from.push(at); });
        if (from[0] === at) return; const h = sp.height * ms, w = CELL * 0.7072 + sp.radius * ms; list.push({ data, from, block, x: x0 + (q % BLOCK + 0.5) * CELL, z: z0 + (Math.floor(q / BLOCK) + 0.5) * CELL, y: (y0 + y1 + h) / 2, top: y1 + h, w, r: Math.hypot(w, (y1 - y0 + h) / 2) });
      });
      for (const c of list) block.y += c.y / list.length; for (const c of list) { block.r = Math.max(block.r, Math.hypot(c.x - block.x, c.y - block.y, c.z - block.z) + c.r); block.w = Math.max(block.w, Math.hypot(c.x - block.x, c.z - block.z) + c.w); block.top = Math.max(block.top, c.top); }
      sp.wild.push(...list); sp.around = []; out.push({ sp, data, block, list });
    }
    return out;
  }
  unplant(planted) { for (const { sp, block } of planted) { const w = sp.wild; let n = 0; for (const c of w) if (c.block !== block) w[n++] = c; w.length = n; sp.around = []; } }
  /** Moves a planted square, for a new origin of the world. */
  shift(planted, dx, dz) { for (const { sp, data, block, list } of planted) { for (let i = 0; i < data.length; i += 8) { data[i] -= dx; data[i + 2] -= dz; } block.x -= dx; block.z -= dz; for (const c of list) { c.x -= dx; c.z -= dz; } sp.around = []; } }
  /** Everything added between collect() and settle() is sorted into families first, see family(). */
  collect() { this.stock = []; }
  settle() { for (const _ of this.families()); }
  /** The same in steps, one family at a time, for planting while the game runs. */
  *families() {
    const list = this.stock, by = new Map(); this.stock = null; let lone = 0;
    for (const o of list) { const k = o.lods.every(l => l.parts.every(p => p.material.family)) ? JSON.stringify([o.lods.map(l => l.dist), o.fade, o.shadow, o.probe, o.lodScale]) + o.lods.map(l => l.parts.map(p => p.material.family.key).join('&')).join('/') : `lone${lone++}`; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const [k, kinds] of by) for (let i = 0; i < kinds.length; i += KINDS) { const some = kinds.slice(i, i + KINDS); yield this.add(k.startsWith('lone') ? some[0] : family(some)); } // a single kind counts as a family too, it saves a program
  }
  /** Cells of a species around a point in groups, searched again only after some metres. Every user (picture, each shadow cascade, reflection) keeps its own list. */
  _around(sp, slot, x, z, r) {
    const q = (sp.around ??= [])[slot]; if (q && q.r >= r && (q.x - x) ** 2 + (q.z - z) ** 2 < 144) return q.groups;
    const m = r + 12, groups = []; let g = null; for (const cells of sp.sets) for (const c of cells) { if ((c.x - x) ** 2 + (c.z - z) ** 2 > m * m) continue; if (g?.block !== c.block) groups.push(g = { block: c.block, cells: [] }); g.cells.push(c); }
    const far = c => (c.x - x) ** 2 + (c.z - z) ** 2; if (!slot) { groups.sort((a, b) => far(a.block) - far(b.block)); for (const l of groups) l.cells.sort((a, b) => far(a) - far(b)); } return (sp.around[slot] = { x, z, r, groups }).groups; // near before far for the picture: what stands behind costs less
  }
  _look(cam) { this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.m4); this.frustum.planes.forEach((p, i) => { const o = i * 4, P = this.planes; P[o] = p.normal.x; P[o + 1] = p.normal.y; P[o + 2] = p.normal.z; P[o + 3] = p.constant; }); }
  /** 0 outside the view, 1 on the border, 2 inside */
  _seen(c) { const P = this.planes; let all = 2; for (let i = 0; i < 24; i += 4) { const d = P[i] * c.x + P[i + 1] * c.y + P[i + 2] * c.z + P[i + 3]; if (d < -c.r) return 0; if (d < c.r) all = 1; } return all; }
  /** One plant of a cell on the border of the view */
  _shows(x, y, z, r) { const P = this.planes; for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false; return true; }
  update(camera) {
    const { lod, trees } = this.engine.quality; List.wide = Math.max(lod, trees) > 1.5; this._look(camera); this.horizon.update(camera, this.engine.ground); const e = camera.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14]; let inst = 0, tris = 0;
    for (const sp of this.species) {
      if (sp.grove && (sp.hold || !this.engine.quality.grove)) { if (!sp.idle) { sp.idle = true; for (const L of sp.lists) { L.begin(); L.end(); } for (const s of sp.shadows || []) for (const L of s.lists) { L.begin(); L.end(); } } continue; } sp.idle = false;
      const k = !sp.lodScale ? 1 : sp.crown ? trees : lod, V = sp.levels, K = sp.K; for (const l of V) { const B = l.base, last = l === V[V.length - 1], e = Math.min(k, 1.5); l.range.copy(B); if (B.x >= 0) { l.range.x = reach(B.x, k); l.range.y = reach(B.y, k); } l.range.z = Math.max(l.range.y, last ? B.z * e : reach(B.z, k)); l.range.w = Math.max(l.range.z + 1, last ? B.w * e : reach(B.w, k)); } /* the draw distance itself grows less than the detail */ for (const L of sp.lists) L.begin();
      const share = sp.grove ? this.engine.quality.grove : 1, half = sp.height / 2, ball = Math.hypot(sp.radius, half); // a level can ask for a part of the extra undergrowth only
      const maxD = V[V.length - 1].range.w, lim = (maxD + REACH) ** 2;
      for (const g of this._around(sp, 0, cx, cz, maxD + REACH)) {
        const whole = this._seen(g.block), H = this.horizon, hill = H.on; if (!whole || (hill && H.hides(g.block.x, g.block.z, g.block.w, g.block.top))) continue;
        for (const c of g.cells) {
          const dx = c.x - cx, dz = c.z - cz, d2 = dx * dx + dz * dz; const edge = whole < 2 ? this._seen(c) : 2; if (d2 > lim || !edge || (hill && d2 > 3600 && H.hides(c.x, c.z, c.w, c.top))) continue; const d = Math.sqrt(d2), near = d - REACH, far = Math.hypot(d + REACH, c.y - cy) + c.r * 0.2, F = c.from, data = c.data || sp.data;
          for (const l of V) { // a cell may touch several ranges; the shader fades instances that are outside
            const R = l.range; if (near > R.w || far < R.x) continue;
            if (edge > 1 && near >= R.x && far <= R.w) { for (let j = 0; j < K; j++) if (F[j + 1] > F[j]) l.lists[j].push(data, F[j], Math.ceil((F[j + 1] - F[j]) * share)); }
            else for (let j = 0; j < K; j++) for (let i = F[j], n = i + Math.ceil((F[j + 1] - i) * share), L = l.lists[j]; i < n; i++) { const o = i * 8, a = data[o] - cx, b = data[o + 2] - cz, y = data[o + 1] - cy, r = Math.sqrt(a * a + b * b + y * y); if (r >= R.x && r <= R.w && (edge > 1 || this._shows(data[o], data[o + 1] + half * data[o + 3], data[o + 2], (ball + sp.height * (Math.abs(data[o + 5]) + Math.abs(data[o + 6]))) * data[o + 3] + 0.5))) /* leaning ones reach further */ L.one(data, i); }
          }
        }
      }
      for (const L of sp.lists) { L.end(); inst += L.n; tris += L.n * L.tris; }
    }
    this.pools[0].flush(this.species.filter(sp => !sp.idle).flatMap(sp => sp.lists)); this.stats.instances = inst; this.stats.tris = tris;
  }
  _near(s, sp, x, z, r, ex = 0, ez = 0) { // capsule test: caster may stand towards the sun
    const l2 = ex * ex + ez * ez, at = (dx, dz) => { const t = l2 ? Math.max(0, Math.min(1, (dx * ex + dz * ez) / l2)) : 0; const u = dx - ex * t, w = dz - ez * t; return Math.sqrt(u * u + w * w); }, wide = r + REACH + sp.radius * 1.4; for (const L of s.lists) L.begin();
    for (const g of this._around(sp, 1 + s.c, x, z, wide + Math.sqrt(l2))) for (const c of g.cells) {
      const d = at(c.x - x, c.z - z), F = c.from, data = c.data || sp.data; if (d > wide) continue;
      for (let j = 0; j < sp.K; j++) { const L = s.lists[j]; if (d + REACH < r) { L.push(data, F[j], F[j + 1] - F[j]); continue; } for (let i = F[j]; i < F[j + 1]; i++) { const o = i * 8; if (at(data[o] - x, data[o + 2] - z) < r + sp.radius * data[o + 3]) L.one(data, i); } } // border cells: plant by plant
    }
    for (const L of s.lists) L.end(); }
  fillShadow(i, ctr, r) { const L = G.uSunDir.value, el = Math.max(L.y, 0.15), reach = sp => Math.min((sp.height * 1.2) / el, 60), all = []; for (const sp of this.species) if (!sp.idle) for (const s of sp.shadows || []) if (s.c === i) { this._near(s, sp, ctr.x, ctr.z, r, L.x * reach(sp), L.z * reach(sp)); all.push(...s.lists); } this.pools[1 + i].flush(all); }
  /** Casters for one cube face only: the other five would be clipped anyway. */
  fillProbe(p, cam) {
    this._look(cam); const all = [];
    for (const sp of this.species) { if (!sp.mirror) continue; for (const L of sp.mirror) L.begin(); const R = sp.probe.dist + REACH + sp.radius; for (const g of this._around(sp, 4, p.x, p.z, R)) { if (!this._seen(g.block)) continue; for (const c of g.cells) if (Math.hypot(c.x - p.x, c.z - p.z) <= R && this._seen(c)) for (let j = 0; j < sp.K; j++) sp.mirror[j].push(c.data || sp.data, c.from[j], c.from[j + 1] - c.from[j]); } for (const L of sp.mirror) L.end(); all.push(...sp.mirror); }
    this.pools[4].flush(all);
  }
}
