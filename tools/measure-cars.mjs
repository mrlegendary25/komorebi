// Drives every car of the garage on a flat road in the game's own physics and writes what it can do: node tools/measure-cars.mjs [id ...] [--write] [--laps]
// --laps also sends the test driver around the three routes. A car that needs longer than the Hayate gets more time for its medals (pace).
// --write keeps the numbers of the cars that were not named.
// The numbers in the garage come from here (src/assets/car/models/facts.js), so they are what a player can really reach on asphalt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SURFACES, createVehicle } from '../src/game/vehicle.js';
import { tuneFor } from '../src/game/vehicle/cars.js';
import { CAR } from '../src/assets/car/spec.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/assets/car/models'), IDS = ['hayate', 'tsubame', 'shirasagi', 'suzume', 'yaiba', 'kitsune', 'shizuku', 'arashi', 'raijin', 'hotaru', 'suzaku', 'kaguya'];
export const specOf = async id => (id === 'hayate' ? CAR : (await import(path.join(ROOT, id, 'spec.js'))).SPEC);
const world = kind => ({ heightAt: () => 0, normalAt: (x, z, o) => { o[0] = 0; o[1] = 1; o[2] = 0; return o; }, surfaceAt: () => SURFACES[kind], collide: () => null });
const pedals = o => ({ throttle: 0, brake: 0, handbrake: 0, steer: 0, gearUp: false, gearDown: false, autoGears: true, ...o });

export function measure(spec, kind = 'asphalt') {
  const v = createVehicle({ spec, tune: tuneFor(spec), world: world(kind) }), s = v.state, dt = 1 / 120, go = pedals({ throttle: 1 }), out = {}; let t = 0, best = 0, since = 0, far = 0;
  v.reset(0, 0, 0); for (let i = 0; i < 60; i++) v.step(dt, pedals({ brake: 1, handbrake: 1 }));
  while (t < 240) { v.step(dt, go); t += dt; far += s.speed * dt; const k = s.speed * 3.6; for (const [n, x] of [['to60', 60], ['to100', 100], ['to200', 200], ['to300', 300]]) if (k >= x && !out[n]) out[n] = t; if (far >= 400 && !out.quarter) { out.quarter = t; out.quarterSpeed = k; } if (k > best + 0.02) { best = k; since = 0; } else if ((since += dt) > 6) break; }
  out.top = best; v.reset(0, 0, 0, 100 / 3.6); const z = s.pos[2]; for (t = 0; t < 12 && s.speed > 0.3; t += dt) v.step(dt, pedals({ brake: 1 })); out.stop = s.pos[2] - z;
  v.reset(0, 0, 0, 90 / 3.6); let g = 0; for (t = 0; t < 9; t += dt) { v.step(dt, pedals({ steer: Math.min(1, t / 2), throttle: s.speed < 25 ? 0.45 : 0.1 })); if (t > 4) g = Math.max(g, Math.abs(s.accelG[0])); } out.grip = g; return out;
}
/** Fastest clean lap of the test driver on every route, in seconds. */
async function laps(specs) {
  const { createLayout } = await import('../src/world/layout.js'), { keyboardDriver } = await import('../dev/physics.scenarios.js'), L = createLayout(), n = { x: 0, y: 1, z: 0 }, ground = {}, out = {};
  const land = { heightAt: L.heightAt, normalAt(x, z, o) { L.normalAt(x, z, n); o[0] = n.x; o[1] = n.y; o[2] = n.z; }, surfaceAt: (x, z) => L.surfaceAt(x, z, ground), collide: L.collide };
  const lanes = L.routes.filter(r => !r.open).map(({ line }) => { const c = line.x.length, P = Array.from({ length: c }, (_, i) => ({ x: line.x[i], z: line.z[i] })), way = (i, k) => { const a = P[(i + c - k) % c], b = P[(i + k) % c]; return [Math.atan2(b.x - a.x, b.z - a.z), Math.hypot(b.x - a.x, b.z - a.z)]; }; P.forEach((p, i) => { p.dir = way(i, 2)[0]; }); P.forEach((p, i) => { const t = P[(i + 4) % c].dir - P[(i + c - 4) % c].dir; p.curve = Math.atan2(Math.sin(t), Math.cos(t)) / Math.max(1, way(i, 4)[1]); }); return P; });
  for (const [id, spec] of Object.entries(specs)) {
    const v = createVehicle({ spec, tune: tuneFor(spec), world: land }); out[id] = lanes.map(lane => { let best = 999; for (const delay of [0.10, 0.11, 0.12, 0.13, 0.14, 0.15, 0.16, 0.17, 0.18]) { const { drive } = keyboardDriver(lane, { delay, grip: 0.52 * (spec.drive?.grip ?? 1), top: 60, brakeG: 0.4 }), input = pedals(); let t = 0; v.clearTrail(); v.reset(lane[0].x, lane[0].z, lane[0].dir); for (; t < 300 && drive(t, input, v.state) !== false; t += 1 / 60) { v.step(1 / 60, input); if (v.isStuck) v.recover(); } best = Math.min(best, t); } return best; });
  }
  return out;
}
const power = curve => { let best = [0, 0], most = [0, 0]; for (let i = 0; i + 1 < curve.length; i++) for (let k = 0; k <= 20; k++) { const f = k / 20, rpm = curve[i][0] + (curve[i + 1][0] - curve[i][0]) * f, nm = curve[i][1] + (curve[i + 1][1] - curve[i][1]) * f, kw = nm * rpm / 9549.3; if (kw > best[0]) best = [kw, rpm]; if (nm > most[0]) most = [nm, rpm]; } return { kw: best[0], atPower: best[1], nm: most[0], atTorque: most[1] }; };

if (process.argv[1]?.endsWith('measure-cars.mjs')) {
  const names = process.argv.slice(2).filter(a => !a.startsWith('--')), ids = names.length ? names : IDS, old = fs.existsSync(path.join(ROOT, 'facts.js')) ? (await import('../src/assets/car/models/facts.js')).FACTS : {}, facts = { ...old };
  const lap = process.argv.includes('--laps') ? await laps(Object.fromEntries(await Promise.all(['hayate', ...ids].map(async id => [id, await specOf(id)])))) : null, sum = l => l.reduce((a, b) => a + b, 0);
  for (const id of ids) {
    const spec = await specOf(id), tune = tuneFor(spec), a = measure(spec), d = measure(spec, 'dirt'), p = power(tune.engine.curve), hp = p.kw * 1.341;
    facts[id] = { hp: Math.round(hp), kw: Math.round(p.kw), nm: Math.round(p.nm), kg: spec.mass, to100: +a.to100.toFixed(1), top: Math.round(a.top), to200: a.to200 ? +a.to200.toFixed(1) : null, stop: Math.round(a.stop), grip: +a.grip.toFixed(2), pace: lap ? +(sum(lap[id]) / sum(lap.hayate)).toFixed(3) : old[id]?.pace ?? 1 };
    console.log(`${id.padEnd(10)} ${String(Math.round(hp)).padStart(5)} hp @${Math.round(p.atPower)}  ${String(Math.round(p.nm)).padStart(5)} Nm @${Math.round(p.atTorque)}  ${spec.mass} kg | asphalt 0-60 ${a.to60?.toFixed(2)} 0-100 ${a.to100?.toFixed(2)} s  0-200 ${a.to200?.toFixed(1) ?? '-'}  0-300 ${a.to300?.toFixed(1) ?? '-'}  400 m ${a.quarter?.toFixed(1)} s @${a.quarterSpeed?.toFixed(0)}  top ${a.top.toFixed(0)} km/h  stop ${a.stop.toFixed(1)} m  ${a.grip.toFixed(2)} g | dirt 0-100 ${d.to100?.toFixed(2)} s  top ${d.top.toFixed(0)}${lap ? ' | laps ' + lap[id].map(t => t.toFixed(1)).join(' ') + ' pace ' + facts[id].pace : ''}`);
  }
  if (process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT, 'facts.js'), `// Written by tools/measure-cars.mjs. Every number was driven on flat asphalt in the game's own physics.\n// hp, kW, Nm at the crank | to100, to200: seconds from standstill to that speed in km/h | top: km/h | stop: metres from 100 km/h | grip: g in a bend | pace: time for the three routes compared to the Hayate\nexport const FACTS = {\n${Object.entries(facts).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"/g, '').replace(/,/g, ', ').replace(/:/g, ': ')},`).join('\n')}\n};\n`);
}
