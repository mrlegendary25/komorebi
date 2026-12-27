// Bakes the cars of the garage from their designs: node tools/bake-cars.mjs [id ...] [--draft]
// src/assets/car/models/<id>/design.js exports PARTS (see kit/): fields that are turned into triangles here, and swept parts. The result is body.bin next to it.
//   part: { name, f, box, mirror, center, group, zones: [[material | null, field | null], ...], lines, minCell, maxCell, tol, simplify, ... } or { name, mesh: () => ({ material: mesh }), mirror, group }
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { engrave, extract, layers, merge, normals, simplify, split } from '../src/assets/car/kit/mesher.js';
import { decode, encode } from '../src/assets/car/kit/pack.js';

const MODELS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/assets/car/models'), design = id => import(path.join(MODELS, id, 'design.js'));
const settings = (p, draft) => ({ f: p.f, box: p.box, levels: Math.max(1, Math.round(Math.log2(0.064 / (p.minCell * (draft ? 2 : 1))))), maxCell: p.maxCell, tol: p.tol * (draft ? 3 : 1), detail: draft ? null : p.detail });
// Short triangles along the shut lines keep them smooth curves: the walls of a gap stand only a tenth of a millimetre apart from its edge.
const seams = p => { if (!p.lines) return p.limit; const E = p.maxEdge ?? 0.06; return (x, y, z) => { let d = 1; for (const s of p.lines) d = Math.min(d, Math.abs(s.g(x, y, z))); return Math.min(p.limit ? p.limit(x, y, z) : E, d < 0.02 && Math.abs(p.skin ? p.skin(x, y, z) : p.f(x, y, z)) < 0.004 ? 0.013 : E); }; };
const detailOf = p => ({ tol: p.simplify ?? 4e-4, maxEdge: p.maxEdge ?? 0.06, limit: seams(p), slack: p.slack, shade: p.shade });
const LACQUER = ['paint', 'paint2'];

function finish(part, m, draft) {
  const t0 = performance.now(), raw = m.idx.length / 3; if (part.center) m = split(m, x => -x, part.f, true)[0];
  if (part.wedge) { const h = Math.PI / part.wedge, c = Math.cos(h), s = Math.sin(h); m = split(split(m, (x, y, z) => -z, part.f)[0], (x, y, z) => z * c - y * s, part.f)[0]; }
  const slim = (m, o = detailOf(part)) => (draft || !m.idx.length ? m : simplify(m, part.f, o)); m = slim(m); const out = []; let rest = m;
  for (const [material, zone] of part.zones) {
    if (!rest.idx.length) break; let mine = rest; if (zone) [mine, rest] = split(rest, zone, part.f); else rest = { pos: new Float64Array(), idx: new Uint32Array() }; if (!material || !mine.idx.length) continue;
    const put = (material, m) => m.idx.length && out.push({ name: `${part.name}.${material}`, material, mirror: !!part.mirror, wedge: part.wedge, group: part.group, nor: m.nor || normals(m, part.f), pos: m.pos, idx: m.idx });
    if (part.lines && LACQUER.includes(material)) for (const [to, g] of Object.entries(engrave(mine, part.f, part.lines, material, { ...detailOf(part), limit: null, lineTol: 1.0e-4 }))) put(to, g); else put(material, zone ? slim(mine) : mine);
  }
  return { out, log: `${part.name.padEnd(14)} ${String(raw).padStart(7)} -> ` + out.map(o => `${o.material}:${o.idx.length / 3}`).join(' ') + `  (${((performance.now() - t0) / 1000).toFixed(1)}s)` };
}
async function work({ id, name, draft, slab, slabs }) {
  const part = (await design(id)).PARTS.find(p => p.name === name);
  if (part.mesh) { const all = Object.entries(part.mesh()).map(([material, m]) => ({ name: `${name}.${material}`, material, mirror: !!part.mirror, group: part.group, ...m })); return { out: all, log: `${name.padEnd(14)}   swept -> ${all.map(o => `${o.material}:${o.idx.length / 3}`).join(' ')}` }; }
  if (slab) { const m = extract({ ...settings(part, draft), slab }); return part.slab && !draft ? simplify(m, part.f, { ...detailOf(part), lockBorder: true }) : m; } return finish(part, merge(slabs), draft);
}

export async function bake(id, { draft = false, threads = Math.max(2, os.cpus().length - 1), quiet = false } = {}) {
  const t0 = performance.now(), { PARTS } = await design(id), idle = [], waiting = [], pool = Array.from({ length: threads }, () => new Worker(fileURLToPath(import.meta.url), { workerData: 'bake-cars' })); idle.push(...pool);
  const run = async job => { const w = idle.pop() || await new Promise(r => waiting.push(r)); try { return await new Promise((ok, no) => { w.once('message', m => (m.error ? no(new Error(`${job.name}: ${m.error}`)) : ok(m))); w.once('error', no); w.postMessage({ id, ...job }); }); } finally { w.removeAllListeners('message'); w.removeAllListeners('error'); const next = waiting.shift(); if (next) next(w); else idle.push(w); } };
  const done = new Map(); try {
    await Promise.all(PARTS.map(async part => { // big parts are cut into slabs, so that all threads have work
      const { name } = part, n = part.mesh ? 0 : layers(part), size = part.slab || n, jobs = []; for (let k = 0; k < n; k += size) jobs.push(run({ name, draft, slab: [k, Math.min(n, k + size)] }));
      const r = await run({ name, draft, slabs: await Promise.all(jobs) }); done.set(name, r.out); if (!quiet) console.log(r.log);
    }));
  } finally { for (const w of pool) w.terminate(); }
  const meshes = PARTS.flatMap(p => done.get(p.name)).filter(m => m.idx.length); for (const m of meshes) for (const a of [m.pos, m.nor]) for (const v of a) if (!Number.isFinite(v)) throw new Error('bad numbers in ' + m.name);
  const bin = encode(meshes), small = zlib.deflateRawSync(bin, { level: 9 }), count = l => l.reduce((s, m) => s + m.idx.length / 3 * (m.mirror ? 2 : m.wedge ? 2 * m.wedge : 1), 0); decode(bin); fs.writeFileSync(path.join(MODELS, id, 'body.bin'), small);
  console.log(`${id}: body ${count(meshes.filter(m => !m.group))} tris, wheels ${2 * count(meshes.filter(m => m.group))} tris, ${(small.length / 1024).toFixed(0)} KB, ${((performance.now() - t0) / 1000).toFixed(1)}s${draft ? ', DRAFT' : ''}`);
}

if (!isMainThread && workerData === 'bake-cars') parentPort.on('message', async job => { let r; try { r = await work(job); } catch (e) { r = { error: e.stack }; } parentPort.postMessage(r); });
else if (process.argv[1]?.endsWith('bake-cars.mjs')) { const names = process.argv.slice(2).filter(a => !a.startsWith('--')), all = names.length ? names : fs.readdirSync(MODELS).filter(d => fs.existsSync(path.join(MODELS, d, 'design.js'))); for (const id of all) await bake(id, { draft: process.argv.includes('--draft'), quiet: process.argv.includes('--quiet') || all.length > 1 }); }
