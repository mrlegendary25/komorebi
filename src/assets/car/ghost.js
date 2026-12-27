// Best-run ghost: the same body as a pale, dithered silhouette without collision.
import * as THREE from 'three';
import { createMaterial, applyMaterial } from '../../core/material.js';
const BODY = ['paint', 'paint2', 'carbon', 'blackPlastic'], WHEEL = ['rubber', 'rim', 'rimFace', 'rimDark', 'chrome'];
export function createGhost(engine) {
  const mat = createMaterial({ name: 'ghost', dynamic: true, shadow: false, probe: false, alpha: 'float alphaAt(){ vec3 v=normalize(uCam-vWP); float rim=pow(1.-abs(dot(normalize(vN),v)),1.6); return .37+rim*.42; }', surface: 'void surface(inout Surface s){ s.albedo=vec3(.5,.55,.55); s.roughness=.6; s.emissive=vec3(.35,.42,.42); }' });
  const root = new THREE.Group(), m = new THREE.Mesh(new THREE.BufferGeometry()); applyMaterial(m, mat, { shadow: false, probe: false }); m.frustumCulled = false; root.add(m); engine.addMesh(root); root.visible = false; let now = null;
  const n = { x: 0, y: 1, z: 0 }, up = new THREE.Vector3(), q = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0);
  return {
    root,
    /** Takes the shape of a car, see models/index.js. */
    load(set) {
      if (set === now) return; now = set; const parts = [...set.body.filter(p => BODY.includes(p.material)).map(p => [p.geometry, [0, 0, 0]]), ...set.wheels.flatMap(w => w.spin.filter(p => WHEEL.includes(p.material)).map(p => [p.geometry, w.position]))];
      const count = g => g.attributes.position.count, corners = parts.reduce((s, [g]) => s + count(g), 0), P = new Float32Array(corners * 3), N = new Float32Array(corners * 3), I = new Uint32Array(parts.reduce((s, [g]) => s + (g.index ? g.index.count : count(g)), 0)); let v = 0, t = 0;
      for (const [g, o] of parts) { const a = g.attributes.position, b = g.attributes.normal, c = count(g); for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) { P[(v + i) * 3 + k] = a.getComponent(i, k) + o[k]; N[(v + i) * 3 + k] = b.getComponent(i, k); } const l = g.index ? g.index.count : c; for (let i = 0; i < l; i++) I[t++] = v + (g.index ? g.index.getX(i) : i); v += c; }
      m.geometry.dispose(); m.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)).setAttribute('normal', new THREE.BufferAttribute(N, 3)).setIndex(new THREE.BufferAttribute(I, 1));
    },
    pose(p, layout) { layout.normalAt(p.x, p.z, n); up.set(n.x, n.y, n.z); root.position.set(p.x, layout.heightAt(p.x, p.z), p.z); root.quaternion.setFromUnitVectors(y, up).multiply(q.setFromAxisAngle(y, p.heading)); root.updateMatrixWorld(true); },
  };
}
