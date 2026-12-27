// The cars of the garage as sets for createCar(): body, wheels, cabin, driver. The Hayate has its own builder, all others are baked by tools/bake-cars.mjs.
// A set can be used again and again, car/index.js copies what it changes.
import * as THREE from 'three';
import { decode } from '../kit/pack.js';
import { buildCarSet } from '../build.js';
import { CAR } from '../spec.js';
import { buildDriver, buildInterior, buildRunning, buildSteeringWheel, STEERING } from '../fittings/build.js';
import classicBin from './classic/body.bin';
import visionBin from './vision/body.bin';
import { SPEC as tsubame } from './tsubame/spec.js';
import tsubameBin from './tsubame/body.bin';
import { SPEC as shirasagi } from './shirasagi/spec.js';
import shirasagiBin from './shirasagi/body.bin';
import { SPEC as suzume } from './suzume/spec.js';
import suzumeBin from './suzume/body.bin';
import { SPEC as yaiba } from './yaiba/spec.js';
import yaibaBin from './yaiba/body.bin';
import { SPEC as kitsune } from './kitsune/spec.js';
import kitsuneBin from './kitsune/body.bin';
import { SPEC as shizuku } from './shizuku/spec.js';
import shizukuBin from './shizuku/body.bin';
import { SPEC as arashi } from './arashi/spec.js';
import arashiBin from './arashi/body.bin';
import { SPEC as raijin } from './raijin/spec.js';
import raijinBin from './raijin/body.bin';
import { SPEC as hotaru } from './hotaru/spec.js';
import hotaruBin from './hotaru/body.bin';
import { SPEC as suzaku } from './suzaku/spec.js';
import suzakuBin from './suzaku/body.bin';
import { SPEC as kaguya } from './kaguya/spec.js';
import kaguyaBin from './kaguya/body.bin';

export const MODELS = {
  hayate: { spec: CAR, build: buildCarSet },
  tsubame: { spec: tsubame, bin: tsubameBin },
  shirasagi: { spec: shirasagi, bin: shirasagiBin },
  suzume: { spec: suzume, bin: suzumeBin },
  yaiba: { spec: yaiba, bin: yaibaBin },
  kitsune: { spec: kitsune, bin: kitsuneBin },
  shizuku: { spec: shizuku, bin: shizukuBin },
  arashi: { spec: arashi, bin: arashiBin },
  raijin: { spec: raijin, bin: raijinBin },
  hotaru: { spec: hotaru, bin: hotaruBin },
  suzaku: { spec: suzaku, bin: suzakuBin },
  kaguya: { spec: kaguya, bin: kaguyaBin },
};

const unpack = async bin => decode(new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
function geometry({ position, normal, index }) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g; }
/** The other side of the car: mirrored, so that a swept wheel turns the same way on both sides. */
function mirrored({ position, normal, index }) { const f = a => { const b = a.slice(); for (let i = 0; i < b.length; i += 3) b[i] = -b[i]; return b; }, I = index.slice(); for (let i = 0; i < I.length; i += 3) { I[i + 1] = index[i + 2]; I[i + 2] = index[i + 1]; } return { position: f(position), normal: f(normal), index: I }; }

const kept = {}, once = (k, make) => (kept[k] ??= make()), driver = () => once('driver', buildDriver); // the same people sit in all cars
const bare = p => !/belt|buckle/.test(p.name), SUIT = { 'driver-pullover': 'leatherBlack', 'driver-hand-left': 'leatherBlack', 'driver-hand-right': 'leatherBlack' };
/** Cabins that are baked like the bodies. The people in them wear no harness.
 *  dials: engine data -> (vehicle state -> how far the two needles are, 0..1) */
const CABINS = {
  classic: { bin: classicBin, crew: () => driver().filter(bare), dials: () => s => [Math.abs(s.speed || 0) * 3.6 / 280, (s.rpm || 0) / 9000] }, // round dials and a wooden wheel
  // A yoke, black suit and helmet. The right disc shows how much of the power is in use.
  vision: { bin: visionBin, crew: parts => [...driver().filter(p => bare(p) && !p.name.startsWith('head-')).map(p => (SUIT[p.name] ? { ...p, material: SUIT[p.name], tint: 0 } : p)), ...parts.filter(p => p.name.startsWith('head-'))],
    dials: ({ curve }) => { const best = Math.max(...curve.map(p => p[0] * p[1])) / Math.max(...curve.map(p => p[1])); return s => [Math.abs(s.speed || 0) * 3.6 / 600, Math.max(0, s.engineLoad || 0) * (s.rpm || 0) / best]; } },
};
/** dash: what the dashboard of an old car is made of */
async function bakedCabin({ cabin: { style, dash = 'paint' }, drive }) {
  const C = CABINS[style], raw = await once(style, async () => (await unpack(C.bin)).map(p => ({ ...p, geometry: geometry(p) }))), parts = raw.map(p => ({ name: p.name, group: p.group, material: p.name === 'dash.paint' ? dash : p.material, geometry: p.geometry }));
  return { interior: parts.filter(p => !p.group && !p.name.startsWith('head-')), steeringWheel: { ...STEERING, parts: parts.filter(p => p.group) }, driver: C.crew(parts), dials: C.dials(drive.engine) };
}

/** -> { body, wheels, interior, driver, steeringWheel, spec, cabin, dials } */
export async function buildSet(id) {
  const { spec: S, bin, build } = MODELS[id]; if (build) return { ...build(), spec: S };
  const parts = await unpack(bin), part = (p, m = p) => ({ name: p.name, material: p.material, geometry: geometry(m) }), wheels = [];
  for (const axle of ['front', 'rear']) for (const side of [1, -1]) {
    const F = axle === 'front', run = buildRunning(S, side, axle, S.running), rim = parts.filter(p => p.group === axle).map(p => part(p, side > 0 ? p : mirrored(p)));
    wheels.push({ name: (F ? 'F' : 'R') + (side > 0 ? 'L' : 'R'), side, axle, position: [side * (F ? S.trackFront : S.trackRear) / 2, F ? S.wheelRadiusFront : S.wheelRadiusRear, F ? S.zFront : S.zRear], spin: [...rim, ...run.spin], fixed: run.fixed });
  }
  const inside = S.cabin.style ? await bakedCabin(S) : { interior: once('modern', buildInterior), driver: driver(), steeringWheel: once('wheel', buildSteeringWheel) };
  return { body: parts.filter(p => !p.group).map(p => part(p)), wheels, ...inside, spec: S, cabin: S.cabin };
}
