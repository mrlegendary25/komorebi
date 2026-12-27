// Drives every car out and back on the Thunder Straight in the game's own physics: node tools/measure-straight.mjs [id ...] [--write] [--trace=file.json]
// The times are the measure for the medals, and they differ a lot from car to car. That is why the straight does not use the pace of the forest routes.
// --write puts them into src/world/layout/straight.js. --trace writes revs, gear and speed of every frame, for the sound tests (dev/audio.js).
import fs from 'node:fs';
import { SURFACES, createVehicle } from '../src/game/vehicle.js';
import { tuneFor } from '../src/game/vehicle/cars.js';
import { FACTS } from '../src/assets/car/models/facts.js';
import { STRAIGHT, TUNNEL } from '../src/world/layout/design.js';
import { buildStraightRoute, deepIn } from '../src/world/layout/straight.js';
import { specOf } from './measure-cars.mjs';

const IDS = ['hayate', 'tsubame', 'shirasagi', 'suzume', 'yaiba', 'kitsune', 'shizuku', 'arashi', 'raijin', 'hotaru', 'suzaku', 'kaguya'], FILE = new URL('../src/world/layout/straight.js', import.meta.url), DT = 1 / 120;
const args = process.argv.slice(2), names = args.filter(a => !a.startsWith('--')), route = buildStraightRoute(), l = route.line, traces = {}, seconds = {};
const world = { heightAt: () => STRAIGHT.y, normalAt: (x, z, o) => { o[0] = 0; o[1] = 1; o[2] = 0; return o; }, surfaceAt: () => SURFACES.asphalt, collide: () => null };

for (const id of names.length ? names : IDS) {
  const spec = await specOf(id), v = createVehicle({ spec, tune: tuneFor(spec), world }), s = v.state, grip = 0.62 * (spec.drive?.grip ?? 1), hard = 0.72, input = { throttle: 0, brake: 0, handbrake: 0, steer: 0, gearUp: false, gearDown: false, autoGears: true };
  v.reset(l.x[0], l.z[0], 0); let at = 0, t = 0, top = 0, held = 0, wide = 0; const trace = [];
  for (let frame = 0; t < 400 && at < l.n - 4; t += DT, frame++) {
    let best = 1e9; for (let i = at; i < Math.min(l.n, at + 40); i++) { const d = (l.x[i] - s.pos[0]) ** 2 + (l.z[i] - s.pos[2]) ** 2; if (d < best) { best = d; at = i; } } wide = Math.max(wide, Math.sqrt(best));
    let allowed = 200; for (let i = at; i < Math.min(l.n, at + 1100); i += 2) { const c = Math.abs(l.curvature[i]); if (c > 2e-3) allowed = Math.min(allowed, Math.sqrt(grip * 9.81 / c + 2 * hard * 9.81 * Math.max(0, i - at - 6))); }
    const speed = Math.max(1, s.speed), aim = Math.min(l.n - 1, at + Math.round(5 + speed * 0.32)), bearing = Math.atan2(l.x[aim] - s.pos[0], l.z[aim] - s.pos[2]), q = s.quat, heading = Math.atan2(2 * (q[0] * q[2] + q[3] * q[1]), 1 - 2 * (q[0] ** 2 + q[1] ** 2)), off = Math.atan2(Math.sin(bearing - heading), Math.cos(bearing - heading));
    input.steer = Math.max(-1, Math.min(1, off * 3.2)); input.throttle = speed < allowed ? 1 : 0; input.brake = speed > allowed + 0.6 ? Math.min(1, (speed - allowed) * 0.4) : 0; v.step(DT, input);
    if (s.speed > top) top = s.speed; if (s.speed > 0.99 * FACTS[id].top / 3.6) held += DT;
    if (frame % 2 === 0) trace.push([+s.rpm.toFixed(0), s.gear, +s.speed.toFixed(2), +s.throttle.toFixed(2), +(s.boost || 0).toFixed(2), +deepIn(s.pos[0], s.pos[2]).toFixed(3), +((s.pos[0] - STRAIGHT.x) / TUNNEL.rail).toFixed(2)]);
  }
  seconds[id] = +t.toFixed(1); traces[id] = trace; console.log(`${id.padEnd(10)} ${t.toFixed(1)} s  top ${(top * 3.6).toFixed(0)} km/h  ${held.toFixed(1)} s at top speed  ${wide.toFixed(1)} m beside the line`);
}
const trace = args.find(a => a.startsWith('--trace=')); if (trace) fs.writeFileSync(trace.slice(8), JSON.stringify(traces));
if (args.includes('--write')) fs.writeFileSync(FILE, fs.readFileSync(FILE, 'utf8').replace(/RUN_SECONDS = \{[^}]*\}/, `RUN_SECONDS = { ${Object.entries(seconds).map(([k, t]) => `${k}: ${t}`).join(', ')} }`));
