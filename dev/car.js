// The car in the real render pipeline. ?v=a|b|c|final
import { createLab, fail } from './lab.js';
import { createCar, setFromParts } from '../src/assets/car/index.js';
import { G } from '../src/core/globals.js';
import { PAINTS, RIMS } from '../src/ui/data.js';
try {
  const v = new URLSearchParams(location.search).get('v') || 'final';
  const LOAD = { a: () => import('../src/assets/car/a/build.js'), b: () => import('../src/assets/car/b/build.js'), c: () => import('../src/assets/car/c/build.js'), final: () => import('../src/assets/car/build.js') };
  const lab = await createLab({ car: false, height: () => 0, shots: { R01: [[2.9, 1.35, 4.9], [0.25, 0.62, 0.2], 46], R02: [[5.4, 1.2, 2.2], [0, 0.6, 0.1], 46], R03: [[-2.5, 1.75, -5.4], [-0.2, 0.75, 0], 47], R05: [[3.8, 1.6, -4.7], [0.1, 0.7, -0.1], 46], tail: [[1.4, 1.0, -3.9], [0.1, 0.55, -2], 44], wheel: [[2.5, 0.55, 2.1], [0.85, 0.36, 1.36], 32], top: [[1.6, 2.6, 2.9], [0, 0.5, 0], 46], chase: [[0, 1.92, -5.75], [0, 0.9, 0], 50], seat: [[0.9, 1.75, -2.6], [0.2, 0.9, -0.5], 40], wheelR: [[-2.6, 0.6, -2.3], [-0.85, 0.36, -1.36], 32], nose: [[1.75, 0.95, 3.7], [0.62, 0.55, 1.75], 28], dash: [[-0.35, 1.42, -0.95], [0.3, 0.72, 0.35], 55], deck: [[0.9, 1.75, -3.6], [0, 0.75, -1.6], 40], gills: [[2.6, 0.95, 1.15], [0.92, 0.55, 0.15], 26], lamp: [[1.35, 1.0, 3.2], [0.66, 0.6, 2.03], 18], mark: [[0.35, 1.15, -3.4], [0, 0.75, -2.2], 24], garage: [[Math.sin(0.95) * 5.35, 1.25, Math.cos(0.95) * 5.35], [0, 0.62, 0], 42], front34: [[4.2, 1.35, 5.9], [0, 0.55, 0.05], 31], rear34: [[4.2, 1.6, -5.9], [0, 0.55, -0.05], 31], rear34r: [[-4.2, 1.6, -5.9], [0, 0.55, -0.05], 31], side: [[8.5, 1.1, 0.6], [0, 0.6, 0], 30], cabin: [[3.0, 1.7, 1.4], [0.1, 0.85, 0], 30] } });
  const m = new URLSearchParams(location.search).get('m'), mod = m ? null : await LOAD[v](), t0 = performance.now(), set = m ? await (await import('../src/assets/car/models/index.js')).buildSet(m) : mod.buildCarSet ? await mod.buildCarSet() : setFromParts(await mod.buildCar()), t1 = performance.now();
  const car = createCar(lab.engine, set), C = set.spec?.colours; window.car = car; console.log(`set ${(t1 - t0).toFixed(0)} ms, car ${(performance.now() - t1).toFixed(0)} ms`); car.uniforms.uLights.value = 0; car.setPaint(C ? { srgb: C.paint, flake: C.flake || '#ffffff', metal: C.metal ?? 0.3 } : PAINTS[0]); car.setRim(C?.rim || RIMS[0].srgb);
  car.update({ pos: [0, 0, 0], quat: [0, 0, 0, 1], wheels: [0, 1, 2, 3].map(() => ({ compression: 0, steer: 0, spin: 0 })) });
  window.__view = async (from, to, fov) => { const c = lab.camera; c.fov = fov; c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); lab.engine.post.reset = true; lab.draw(48); };
  await lab.ready('R03');
} catch (e) { fail(e); }
