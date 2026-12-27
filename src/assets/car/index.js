// The drivable car: merges parts by material, poses body, wheels and steering wheel, feeds lights and ground shade.
import * as THREE from 'three';
import { G } from '../../core/globals.js';
import { applyMaterial } from '../../core/material.js';
import { LAYER } from '../../core/layers.js';
import { COAT, GLASS, PART, createCarMaterials } from './materials.js';
import { simplify } from './simplify.js';
import { createDriverRig } from './fittings/rig.js';
import { CAR } from './spec.js';

const TINTS = { [0x7c7e82]: 'wool' };
const moving = p => /^(driver-pullover|driver-hand|head-)/.test(p.name || ''); // the rig writes into the arrays of these parts

/** Joins parts into one set of corners. Parts of a kind lie next to each other, lacquered ones first. The geometries of moving parts are turned into windows on the shared arrays, so whoever bends them bends the joined mesh. */
function joinParts(parts) {
  const all = (parts || []).map(p => ({ p, kind: PART[TINTS[p.tint] || (p.material in PART ? p.material : 'dark')], n: p.geometry.attributes.position.count, m: (p.geometry.index || p.geometry.attributes.position).count })).sort((a, b) => a.kind - b.kind), corners = all.reduce((s, a) => s + a.n, 0);
  const position = new Float32Array(corners * 3), normal = new Float32Array(corners * 3), part = new Uint8Array(corners * 4), index = new Uint32Array(all.reduce((s, a) => s + a.m, 0)), ranges = {}; let v = 0, t = 0;
  for (const { p, kind, n, m } of all) {
    const g = p.geometry, { position: P, normal: N } = g.attributes; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { position[(v + i) * 3 + j] = P.getComponent(i, j); normal[(v + i) * 3 + j] = N.getComponent(i, j); } part[(v + i) * 4] = kind; }
    for (let i = 0; i < m; i++) index[t + i] = (g.index ? g.index.getX(i) : i) + v; const name = Object.keys(PART)[kind], r = ranges[name] ??= [v, v]; r[1] = v + n;
    if (moving(p)) { g.setAttribute('position', new THREE.BufferAttribute(position.subarray(v * 3, (v + n) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal.subarray(v * 3, (v + n) * 3), 3)); } v += n; t += m;
  }
  return { position, normal, part: part.filter((_, i) => i % 4 === 0), index, ranges, attributes: { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), aPart: new THREE.BufferAttribute(part, 4) } };
}
const geometryOf = (attributes, index) => { const g = new THREE.BufferGeometry(); for (const k in attributes) g.setAttribute(k, attributes[k]); g.setIndex(new THREE.BufferAttribute(attributes.position.count > 65535 ? index : Uint16Array.from(index), 1)); return g; };

export function createCar(engine, set) {
  const { M, u } = createCarMaterials(engine), root = new THREE.Group(), body = new THREE.Group(), levels = [], live = []; root.name = 'car'; root.add(body);
  const add = (parent, name, geometry, mats, only) => { const m = new THREE.Mesh(geometry); m.name = name; m.frustumCulled = false; applyMaterial(m, { main: Object.values(mats)[0] }); Object.assign(m.userData, { mats, only, castShadow: !!mats.shadow, inProbe: false, cascades: [0] }); parent.add(m); return m; };
  /** One rigid group: depth in one draw call, colour in one or two, shadow from a coarse version. All versions share their corners. */
  const attach = (parent, parts) => {
    if (!parts?.length) return; const J = joinParts(parts), is = (list, i) => list.some(k => PART[k] === J.part[i]), solid = [], clear = []; for (let i = 0; i < J.index.length; i += 3) (is(GLASS, J.index[i]) ? clear : solid).push(J.index[i], J.index[i + 1], J.index[i + 2]);
    if (clear.length) { const m = new THREE.Mesh(geometryOf(J.attributes, Uint32Array.from(clear))); m.name = 'glass'; m.frustumCulled = false; applyMaterial(m, M.glass); parent.add(m); }
    // The paint lies a millimetre or two above a black lining, and its mirror image shows every kink: it has to stay much closer to the model than the rest.
    const full = { ...J, index: Uint32Array.from(solid) }, tight = p => p === PART.paint || p === PART.carbon || p === PART.gap, road = simplify(full, { fold: 0.5, error: p => (tight(p) ? 2e-4 : 1.4e-3), turn: p => (tight(p) ? 0.25 : 1.2) }), split = I => { const a = [], b = []; for (let i = 0; i < I.length; i += 3) (is(COAT, I[i]) ? a : b).push(I[i], I[i + 1], I[i + 2]); return [a, b].map(x => (x.length ? geometryOf(J.attributes, Uint32Array.from(x)) : null)); };
    const whole = [full.index, road].map(I => geometryOf(J.attributes, I)), lit = [full.index, road].map(split), swap = (mesh, list) => { if (list[1]) levels.push([mesh, list]); return mesh; };
    swap(add(parent, 'shape', whole[0], { pre: M.shell.pre }, LAYER.PRE), whole).userData.ranges = J.ranges; add(parent, 'shade', geometryOf(J.attributes, simplify(full, { error: () => 3e-3, turn: null, fold: 0.3 })), { shadow: M.shell.shadow }, LAYER.SHADOW0);
    [M.coat, M.plain].forEach((mat, i) => { if (lit[0][i]) swap(add(parent, i ? 'plain' : 'coat', lit[0][i], { main: mat.main }, LAYER.LIT), lit.map(l => l[i])); }); if (parts.some(moving)) live.push(J.attributes.position, J.attributes.normal);
  };
  const driver = new THREE.Group(), cockpit = body; body.add(driver); attach(body, [...set.body, ...(set.interior || [])]); attach(driver, set.driver?.filter(p => !moving(p))); attach(driver, set.driver?.filter(moving));
  let steer = null; if (set.steeringWheel) { steer = new THREE.Group(); steer.position.set(...set.steeringWheel.pivot); attach(steer, set.steeringWheel.parts); steer.userData.axis = new THREE.Vector3(...set.steeringWheel.axis).normalize(); body.add(steer); }
  const wheels = set.wheels.map(w => { const hub = new THREE.Group(), spin = new THREE.Group(); hub.position.set(...w.position); hub.add(spin); attach(spin, w.spin); attach(hub, w.fixed); root.add(hub); return { hub, spin, rest: hub.position.clone(), was: new THREE.Matrix4(), angle: 0 }; });
  const rig = set.driver?.some(p => p.name === 'driver-pullover') ? createDriverRig(set.driver) : null; let look = 0, turn = 0, odd = false, far = 0;
  engine.addMesh(root);
  const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
  const spinM = new THREE.Matrix4(), tmp = new THREE.Vector3(), hl = [new THREE.Vector3(0.62, 0.60, 2.05), new THREE.Vector3(-0.62, 0.60, 2.05)];
  const car = {
    root, body, cockpit, driver, wheels, steer, uniforms: u, materials: M, spec: CAR, headPower: 5, tailPower: 1,
    /** s: vehicle state, dt only for the brake light fade */
    update(s) {
      root.position.set(s.pos[0], s.pos[1], s.pos[2]); root.quaternion.set(s.quat[0], s.quat[1], s.quat[2], s.quat[3]);
      wheels.forEach((w, i) => { const ws = s.wheels[i]; w.hub.position.y = w.rest.y + (ws.compression || 0); w.hub.rotation.y = ws.steer || 0; w.spin.rotation.x = ws.spin || 0; });
      // The hands stay on the rim, so the wheel turns no further than arms can follow. The driver looks where the car goes.
      const a = 1.15 * Math.tanh((s.wheels[0].steer || 0) * 4.4), gaze = Math.max(-0.62, Math.min(0.62, a * 0.42 - (s.driftAngle || 0) * 0.75)); turn += (a - turn) * 0.35; look += (gaze - look) * 0.08;
      if (steer) steer.quaternion.setFromAxisAngle(steer.userData.axis, turn); if (rig && driver.visible && (odd = !odd) && rig.update({ steer: turn, look })) for (const a of live) a.needsUpdate = true;
      root.updateMatrixWorld(true); this.settlePrevious(); this.publish(s);
    },
    /** 0: the full model for menus, photos and the cockpit, 1: the one for driving behind the car, a third of the triangles and nowhere more than about a pixel off */
    detail(level) { if (level !== far) { far = level; for (const [mesh, list] of levels) mesh.geometry = list[level] || list[0]; } },
    publish(s) {
      G.uCarInv.value.copy(root.matrixWorld).invert(); G.uCarOn.value = 1;
      hl.forEach((h, i) => G.uHeadPos.value[i].copy(h).applyMatrix4(root.matrixWorld)); G.uHeadDir.value.set(0, -0.09, 1).normalize().transformDirection(root.matrixWorld);
      G.uBrakePos.value.set(0, 0.55, -2.5).applyMatrix4(root.matrixWorld);
      const on = u.uLights.value > 0.5 ? 1 : 0, b = u.uBrake.value; G.uHeadCol.value.set(1, 0.96, 0.885).multiplyScalar(on * this.headPower); G.uBrakeCol.value.set(1.1, 0.05, 0.03).multiplyScalar((on * 0.005 + b * 0.05) * this.tailPower);
      engine.probe.pos.copy(tmp.set(0, 0.95, 0).applyMatrix4(root.matrixWorld));
    },
    /** A wheel turns up to a radian per frame. The full chord would smear the rim across the picture, so the motion vectors only see a small part of the spin. */
    settlePrevious() {
      for (const w of wheels) {
        const a = w.spin.rotation.x; let d = a - w.angle; d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.max(-0.28, Math.min(0.28, d));
        spinM.makeRotationX(a - d).premultiply(w.was); for (const m of w.spin.children) m.userData.prevMatrix?.copy(spinM);
        w.angle = a; w.was.copy(w.hub.matrixWorld);
      }
    },
    setPaint({ srgb, flake, metal }) { u.uPaint.value.set(srgb).multiplyScalar(0.8); u.uFlake.value.set(flake); u.uPaintMetal.value = metal; },
    setRim(srgb) { u.uRim.value.set(srgb); },
  };
  return car;
}
/** Adapts the raw buildCar() format (designers' variants) for tests. */
export function setFromParts(c) { return { body: c.parts, interior: [], driver: [], wheels: (c.wheels || []).map(w => ({ position: w.position, spin: w.parts, fixed: [] })) }; }
