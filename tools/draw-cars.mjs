// Draws the side view of every car as an SVG path, traced from its real model: node tools/draw-cars.mjs  ->  src/ui/shapes.js
// One unit is a centimetre, the nose points to the right, y grows downwards, the ground is at 0.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { specOf } from './measure-cars.mjs';
import { decode } from '../src/assets/car/kit/pack.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), MODELS = path.join(ROOT, 'src/assets/car/models'), IDS = ['hayate', 'tsubame', 'shirasagi', 'suzume', 'yaiba', 'kitsune', 'shizuku', 'arashi', 'raijin', 'hotaru', 'suzaku', 'kaguya'];
registerHooks({ load: (url, ctx, next) => (url.endsWith('.bin') ? { format: 'module', shortCircuit: true, source: `export default new Uint8Array(Buffer.from('${fs.readFileSync(fileURLToPath(url)).toString('base64')}','base64'))` } : next(url, ctx)) });

/** Every part as { material, position, index }, in car space. */
async function partsOf(id) {
  if (id === 'hayate') { const { buildCarSet } = await import('../src/assets/car/build.js'), s = await buildCarSet(); return s.body.map(p => ({ material: p.material, position: p.geometry.attributes.position.array, index: p.geometry.index?.array || Uint32Array.from({ length: p.geometry.attributes.position.count }, (_, i) => i) })); }
  return decode(zlib.inflateRawSync(fs.readFileSync(path.join(MODELS, id, 'body.bin')))).filter(p => !p.group);
}
const CELL = 0.01, Z0 = -3, W = 600, H = 150;
/** Shadow of the triangles on a grid of centimetres. */
function shadow(parts, keep) {
  const g = new Uint8Array(W * H); for (const p of parts) { if (!keep(p)) continue; const P = p.position, I = p.index; for (let t = 0; t < I.length; t += 3) {
    const v = [0, 1, 2].map(k => [(P[I[t + k] * 3 + 2] - Z0) / CELL, P[I[t + k] * 3 + 1] / CELL]), x0 = Math.max(0, Math.floor(Math.min(...v.map(q => q[0])))), x1 = Math.min(W - 1, Math.ceil(Math.max(...v.map(q => q[0])))), y0 = Math.max(0, Math.floor(Math.min(...v.map(q => q[1])))), y1 = Math.min(H - 1, Math.ceil(Math.max(...v.map(q => q[1])))); const [a, b, c] = v, area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(area) < 1e-6) { continue; }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e0 = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area, e1 = ((c[0] - b[0]) * (y - b[1]) - (c[1] - b[1]) * (x - b[0])) / area, e2 = 1 - e0 - e1; if (e0 >= -0.02 && e1 >= -0.02 && e2 >= -0.02) g[y * W + x] = 1; }
  } } return g;
}
/** Outlines of the filled cells, as rings of grid corners. */
function outlines(g) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g[y * W + x] : 0), next = new Map(), key = (x, y) => y * (W + 1) + x, add = (a, b, c, d) => { const k = key(a, b); (next.get(k) || next.set(k, []).get(k)).push([c, d]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)) { if (!at(x, y - 1)) add(x, y, x + 1, y); if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) add(x, y + 1, x, y); }
  const rings = []; for (const [k, list] of next) while (list.length) { const ring = [[k % (W + 1), Math.floor(k / (W + 1))]]; let [x, y] = list.pop(); while (key(x, y) !== k) { ring.push([x, y]); const l = next.get(key(x, y)); [x, y] = l.pop(); } rings.push(ring); } return rings;
}
/** Chaikin smoothing against the stairs of the grid, then Douglas and Peucker. */
function smooth(ring, tolerance) {
  const n = ring.length, avg = ring.map((_, i) => { let a = 0, b = 0, w = 0; for (let k = -4; k <= 4; k++) { const q = ring[(i + k + n * 9) % n], f = 5 - Math.abs(k); a += q[0] * f; b += q[1] * f; w += f; } return [a / w, b / w]; });
  const rdp = pts => { if (pts.length < 3) return pts; const [a, b] = [pts[0], pts.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let far = 0, at = 0; for (let i = 1; i < pts.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (pts[i][1] - a[1]) - (b[1] - a[1]) * (pts[i][0] - a[0])) / l; if (d > far) { far = d; at = i; } } return far <= tolerance ? [a, b] : [...rdp(pts.slice(0, at + 1)).slice(0, -1), ...rdp(pts.slice(at))]; };
  let far = 0, at = 0; avg.forEach((p, i) => { const d = Math.hypot(p[0] - avg[0][0], p[1] - avg[0][1]); if (d > far) { far = d; at = i; } }); return [...rdp(avg.slice(0, at + 1)).slice(0, -1), ...rdp([...avg.slice(at), avg[0]]).slice(0, -1)];
}
const signed = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, area = r => Math.abs(signed(r)), f = v => +v.toFixed(1), draw = rings => rings.map(r => 'M' + r.map(([x, y]) => `${f(x + Z0 / CELL)} ${f(-y)}`).join('L') + 'Z').join('');

const out = {};
for (const id of IDS) {
  const S = await specOf(id), parts = await partsOf(id), all = shadow(parts, p => !/^(mesh)$/.test(p.material)), body = outlines(all).filter(r => signed(r) > 25) /* holes run the other way round */.map(r => smooth(r, 0.35)), glass = outlines(shadow(parts, p => p.material === 'glass')).filter(r => area(r) > 60).map(r => smooth(r, 0.35));
  const wheel = (z, y, r) => [f(z * 100), f(-y * 100), f(r * 100)]; out[id] = { body: draw(body), glass: draw(glass), wheels: [wheel(S.zRear, S.wheelRadiusRear, S.wheelRadiusRear), wheel(S.zFront, S.wheelRadiusFront, S.wheelRadiusFront)], box: [f(S.tailZ * 100), f(S.noseZ * 100), f(S.height * 100)] }; console.log(id, out[id].body.length, out[id].glass.length, 'characters');
}
fs.writeFileSync(path.join(ROOT, 'src/ui/shapes.js'), `// Side views of the cars, traced from their models by tools/draw-cars.mjs. Centimetres, nose to the right, ground at 0.\n// body, glass: SVG paths | wheels: [x, y, r] rear and front | box: tail, nose, height\nexport const SHAPES = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
