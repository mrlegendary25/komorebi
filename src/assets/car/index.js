// The drivable car: merges parts by material, poses body, wheels and steering wheel, feeds lights and ground shade.
// The object stays the same for the whole game; load() puts another car of the garage into it.
import * as THREE from 'three';
import { G } from '../../core/globals.js';
import { applyMaterial } from '../../core/material.js';
import { LAYER } from '../../core/layers.js';
import { COAT, GLASS, PART, createCarMaterials, dress } from './materials.js';
import { simplifySteps } from './simplify.js';
import { createDriverRig } from './fittings/rig.js';
import { DIALS } from './models/classic/dials.js';
import { CAR } from './spec.js';

const TINTS = { [0x7c7e82]: 'wool' };
const moving = p => /^(driver-pullover|driver-hand|head-)/.test(p.name || ''); // the rig writes into the arrays of these parts
const ROOM = [0.031, 0.035]; // metres between tyre and wing in most of the cars, front and rear
const plainArray = a => a.itemSize === 3 && !a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array;

/** Joins parts into one set of corners. Parts of a kind lie next to each other, lacquered ones first. The geometries of moving parts are turned into windows on the shared arrays, so whoever bends them bends the joined mesh. */
function joinParts(parts) {
  const all = (parts || []).map(p => ({ p, kind: PART[TINTS[p.tint] || (p.material in PART ? p.material : 'dark')], n: p.geometry.attributes.position.count, m: (p.geometry.index || p.geometry.attributes.position).count })).sort((a, b) => a.kind - b.kind), corners = all.reduce((s, a) => s + a.n, 0);
  const position = new Float32Array(corners * 3), normal = new Float32Array(corners * 3), part = new Uint8Array(corners * 4), index = new Uint32Array(all.reduce((s, a) => s + a.m, 0)), ranges = {}; let v = 0, t = 0;
  for (const { p, kind, n, m } of all) {
    const g = p.geometry, needle = +(/^needle(\d)/.exec(p.name || '')?.[1] || 0); for (const [A, out] of [[g.attributes.position, position], [g.attributes.normal, normal]]) { if (plainArray(A)) out.set(A.array.length === n * 3 ? A.array : A.array.subarray(0, n * 3), v * 3); else for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) out[(v + i) * 3 + j] = A.getComponent(i, j); }
    for (let i = v; i < v + n; i++) { part[i * 4] = kind; part[i * 4 + 1] = needle; }
    if (g.index) { const I = g.index.array; for (let i = 0; i < m; i++) index[t + i] = I[i] + v; } else for (let i = 0; i < m; i++) index[t + i] = i + v; const name = Object.keys(PART)[kind], r = ranges[name] ??= [v, v]; r[1] = v + n;
    if (moving(p)) { g.setAttribute('position', new THREE.BufferAttribute(position.subarray(v * 3, (v + n) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal.subarray(v * 3, (v + n) * 3), 3)); } v += n; t += m;
  }
  const kinds = new Uint8Array(corners); for (let i = 0; i < corners; i++) kinds[i] = part[i * 4];
  return { position, normal, part: kinds, index, ranges, attributes: { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), aPart: new THREE.BufferAttribute(part, 4) } };
}
const geometryOf = (attributes, index) => { const g = new THREE.BufferGeometry(); for (const k in attributes) g.setAttribute(k, attributes[k]); g.setIndex(new THREE.BufferAttribute(attributes.position.count > 65535 ? index : Uint16Array.from(index), 1)); return g; };
const spinM = new THREE.Matrix4(), tmp = new THREE.Vector3();

export function createCar(engine, set) {
  const { M, u } = createCarMaterials(engine), root = new THREE.Group(), body = new THREE.Group(), hl = [new THREE.Vector3(), new THREE.Vector3()]; root.name = 'car'; root.add(body); engine.addMesh(root);
  let levels = [], live = [], todo = [], rig = null, look = 0, turn = 0, odd = false, far = 0;

  const add = (parent, name, geometry, mats, only) => { const m = new THREE.Mesh(geometry); m.name = name; m.frustumCulled = false; applyMaterial(m, { main: Object.values(mats)[0] }); Object.assign(m.userData, { mats, only, castShadow: !!mats.shadow, inProbe: false, cascades: [0] }); parent.add(m); return m; };
  const splitBy = (J, list, I) => { const a = [], b = []; for (let i = 0; i < I.length; i += 3) (list[J.part[I[i]]] ? a : b).push(I[i], I[i + 1], I[i + 2]); return [Uint32Array.from(a), Uint32Array.from(b)]; }, flags = names => { const f = new Uint8Array(256); for (const k of names) f[PART[k]] = 1; return f; }, CLEAR = flags(GLASS), LACQUER = flags(COAT);
  /** One rigid group: depth in one draw call, colour in one or two, shadow from a coarse version. All versions share their corners. The two lighter versions are made later, in work(). */
  function attach(parent, parts) {
    if (!parts?.length) return; const J = joinParts(parts), [clear, solid] = splitBy(J, CLEAR, J.index), geo = I => geometryOf(J.attributes, I);
    if (clear.length) { const m = new THREE.Mesh(geo(clear)); m.name = 'glass'; m.frustumCulled = false; applyMaterial(m, M.glass); parent.add(m); }
    const full = { ...J, index: solid }, lit = I => splitBy(J, LACQUER, I).map(x => (x.length ? geo(x) : null)), whole = geo(solid), first = lit(solid), shape = add(parent, 'shape', whole, { pre: M.shell.pre }, LAYER.PRE), shade = add(parent, 'shade', whole, { shadow: M.shell.shadow }, LAYER.SHADOW0); shape.userData.ranges = J.ranges;
    const colour = [M.coat, M.plain].map((mat, i) => (first[i] ? add(parent, i ? 'plain' : 'coat', first[i], { main: mat.main }, LAYER.LIT) : null)); if (parts.some(moving)) live.push(J.attributes.position, J.attributes.normal);
    // The paint lies a millimetre or two above a black lining, and its mirror image shows every kink: it has to stay much closer to the model than the rest.
    const tight = flags(['paint', 'paint2', 'carbon', 'gap']);
    todo.push(function* () { shade.geometry = geo(yield* simplifySteps(full, { error: () => 3e-3, turn: null, fold: 0.3 })); }, function* () {
      const road = yield* simplifySteps(full, { fold: 0.5, error: p => (tight[p] ? 2e-4 : 1.4e-3), turn: p => (tight[p] ? 0.25 : 1.2) }), L = lit(road); levels.push([shape, [whole, geo(road)]]); colour.forEach((m, i) => { if (m && L[i]) levels.push([m, [first[i], L[i]]]); }); show(far);
    });
  }
  const show = level => { far = level; for (const [mesh, list] of levels) mesh.geometry = list[level] || list[0]; };
  /** Everything of the last car goes back to the graphics card's owner. */
  function unload() {
    const old = new Set(); root.traverse(o => { if (o.isMesh) old.add(o); }); engine.removeMeshes(old); for (const [, list] of levels) list.forEach(g => g?.dispose()); for (const m of old) m.geometry.dispose(); body.clear(); root.clear(); root.add(body); levels = []; live = []; todo = []; rig = null;
  }

  const car = {
    root, body, uniforms: u, materials: M, headPower: 5, tailPower: 1, spec: null, cockpit: null, driver: null, wheels: [], steer: null, dials: null, eye: new THREE.Vector3(), bonnet: new THREE.Vector3(),
    /** Builds a car from its set (see models/index.js). at once: also the lighter versions, else they come bit by bit in work(). */
    load(set, atOnce = false) {
      unload(); const spec = car.spec = set.spec || CAR, driver = car.driver = new THREE.Group(), people = (set.driver || []).map(p => (moving(p) ? { ...p, geometry: p.geometry.clone() } : p)); let cockpit = body; dress(u, spec); // the rig bends its parts, the set has to stay as it was built
      if (set.cabin) { cockpit = new THREE.Group(); cockpit.position.set(...set.cabin.at); cockpit.scale.set(...set.cabin.scale); body.add(cockpit); attach(body, set.body); attach(cockpit, set.interior); } else attach(body, [...set.body, ...(set.interior || [])]); cockpit.add(driver); attach(driver, people.filter(p => !moving(p))); attach(driver, people.filter(moving)); car.cockpit = cockpit; car.dials = set.dials;
      car.steer = null; if (set.steeringWheel) { const steer = car.steer = new THREE.Group(); steer.position.set(...set.steeringWheel.pivot); attach(steer, set.steeringWheel.parts); steer.userData.axis = new THREE.Vector3(...set.steeringWheel.axis).normalize(); cockpit.add(steer); }
      car.wheels = set.wheels.map(w => { const hub = new THREE.Group(), spin = new THREE.Group(); hub.position.set(...w.position); hub.add(spin); attach(spin, w.spin); attach(hub, w.fixed); root.add(hub); return { hub, spin, rest: hub.position.clone(), was: new THREE.Matrix4(), angle: 0, up: 0 }; });
      rig = people.some(p => p.name === 'driver-pullover') ? createDriverRig(people) : null; turn = look = 0; const lamp = spec.lamp || [0.62, 0.60, 2.05]; hl.forEach((h, i) => h.set((i ? -1 : 1) * lamp[0], lamp[1], lamp[2]));
      // Eyes of the driver, closer to the glass under a low roof (cabin.eye), and the view over the bonnet.
      car.eye.set(0.37, 1.02, -0.30); if (set.cabin) car.eye.multiply(cockpit.scale).add(cockpit.position); if (set.cabin?.eye) car.eye.add(tmp.set(...set.cabin.eye)); car.bonnet.set(...(spec.bonnet || [0, 0.98, 0.55]));
      engine.addMesh(root); for (const w of car.wheels) w.was.copy(w.hub.matrixWorld); if (atOnce) while (car.work(1e9)); return car;
    },
    /** Goes on with the lighter versions for about ms milliseconds. -> true while there is something left */
    work(ms) {
      const end = performance.now() + ms; while (todo.length) { let job = todo[0]; if (typeof job === 'function') todo[0] = job = job(); while (!job.next().done) if (performance.now() > end) return true; todo.shift(); } return false;
    },
    /** s: vehicle state, dt only for the brake light fade */
    update(s) {
      root.position.set(s.pos[0], s.pos[1], s.pos[2]); root.quaternion.set(s.quat[0], s.quat[1], s.quat[2], s.quat[3]);
      // No tyre may cut through its wing (spec.room: how far it can go up, front and rear). What all four wheels travel beyond that lifts the body instead, a single one sinks into the ground for a moment.
      let over = 1; car.wheels.forEach((w, i) => { const c = s.wheels[i].compression || 0, half = (car.spec.room ?? ROOM)[i >> 1] / 2; w.up = c < half ? c : half * (2 - Math.exp(1 - c / half)); over = Math.min(over, c - w.up); }); root.position.y += over;
      car.wheels.forEach((w, i) => { const ws = s.wheels[i]; w.hub.position.y = w.rest.y + w.up; w.hub.rotation.y = ws.steer || 0; w.spin.rotation.x = ws.spin || 0; });
      // The hands stay on the rim, so the wheel turns no further than arms can follow. The driver looks where the car goes.
      const a = 1.15 * Math.tanh((s.wheels[0].steer || 0) * 4.4), gaze = Math.max(-0.62, Math.min(0.62, a * 0.42 - (s.driftAngle || 0) * 0.75)); turn += (a - turn) * 0.35; look += (gaze - look) * 0.08; const { steer, driver } = car;
      if (steer) steer.quaternion.setFromAxisAngle(steer.userData.axis, turn); if (rig && driver.visible && (odd = !odd) && rig.update({ steer: turn, look })) for (const a of live) a.needsUpdate = true;
      car.dials?.(s).forEach((x, i) => { const { from, to } = DIALS[i], v = u.uNeedle.value, was = v.getComponent(i); v.setComponent(i, was + (from + (to - from) * Math.min(1.02, x) - was) * 0.25); });
      root.updateMatrixWorld(true); this.settlePrevious(); this.publish(s);
    },
    /** 0: the full model for menus, photos and the cockpit, 1: the one for driving behind the car, a third of the triangles and nowhere more than about a pixel off */
    detail(level) { if (level !== far) show(level); },
    publish(s) {
      G.uCarInv.value.copy(root.matrixWorld).invert(); G.uCarOn.value = 1; G.uCarBox.value.set(car.spec.width / 2, car.spec.noseZ, car.spec.tailZ, car.spec.height);
      hl.forEach((h, i) => G.uHeadPos.value[i].copy(h).applyMatrix4(root.matrixWorld)); G.uHeadDir.value.set(0, -0.09, 1).normalize().transformDirection(root.matrixWorld);
      G.uBrakePos.value.set(0, 0.55, car.spec.tailZ - 0.2).applyMatrix4(root.matrixWorld);
      const on = u.uLights.value > 0.5 ? 1 : 0, b = u.uBrake.value; G.uHeadCol.value.set(1, 0.96, 0.885).multiplyScalar(on * this.headPower); G.uBrakeCol.value.set(1.1, 0.05, 0.03).multiplyScalar((on * 0.005 + b * 0.05) * this.tailPower);
      engine.probe.pos.copy(tmp.set(0, 0.95, 0).applyMatrix4(root.matrixWorld));
    },
    /** A wheel turns up to a radian per frame. The full chord would smear the rim across the picture, so the motion vectors only see a small part of the spin. */
    settlePrevious() {
      for (const w of car.wheels) {
        const a = w.spin.rotation.x; let d = a - w.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.max(-0.28, Math.min(0.28, d));
        spinM.makeRotationX(a - d).premultiply(w.was); for (const m of w.spin.children) m.userData.prevMatrix?.copy(spinM);
        w.angle = a; w.was.copy(w.hub.matrixWorld);
      }
    },
    setPaint({ srgb, flake, metal }) { u.uPaint.value.set(srgb).multiplyScalar(0.8); u.uFlake.value.set(flake); u.uPaintMetal.value = metal; },
    setRim(srgb) { u.uRim.value.set(srgb); },
  };
  if (set) car.load(set, true);
  return car;
}
/** Adapts the raw buildCar() format (designers' variants) for tests. */
export function setFromParts(c) { return { body: c.parts, interior: [], driver: [], wheels: (c.wheels || []).map(w => ({ position: w.position, spin: w.parts, fixed: [] })) }; }
