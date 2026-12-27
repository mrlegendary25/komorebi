// The rest of the Thunder Straight as seen from far away: a road, two walls of forest and the hill above the tunnel, a few triangles per hundred metres.
// It is there for all of its five kilometres and gives way wherever the real forest has grown (see stream.js).
import * as THREE from 'three';
import { applyMaterial, createMaterial } from '../../core/material.js';
import { noise2 } from '../../core/rng.js';
import { HALF, STRAIGHT, TUNNEL } from '../layout/design.js';
import { coverAt, edgeAt, END, hillAt, inTunnel, widthAt } from '../layout/straight.js';

const { x: X, y: Y, turn } = STRAIGHT, STEP = 12, FIRST = HALF + 8, LAST = END - 70;
const GREEN = { cedar: [0.030, 0.046, 0.017], maple: [0.150, 0.046, 0.012], bamboo: [0.085, 0.105, 0.030], other: [0.046, 0.066, 0.018] };

const SURFACE = /* glsl */`
void surface(inout Surface s){
  if(vWP.z>uGrown.x+24.*ditherNoise()&&vWP.z<uGrown.y-24.*ditherNoise()) discard;
  vec3 N=normalize(vN), up=skyRadiance(vec3(0.,1.,0.)), c=vCol.rgb; float shade_=vCol.a;
  if(shade_>1.5){ // the road, with the lines that a pixel can still hold
    vec2 f=max(fwidth(vWP.xz),vec2(.004)); float x=abs(vWP.x-${X.toFixed(1)}), line=saturate((.08-abs(x-vUV.x))/f.x+.5)*min(1.,.16/f.x), mid=saturate((.08-x)/f.x+.5)*min(1.,.16/f.x)*.5; c=mix(c,vec3(.42,.41,.38),max(line,mid)); shade_=1.;
  } else { float a=vnoise(vec2(vWP.z*.33,vWP.y*.42)+vWP.x*.11), b=vnoise(vec2(vWP.z*1.1,vWP.y*1.3)+7.); c*=.45+.75*a+.45*b; shade_*=.55+.75*a; } // crowns, not walls
  float light=max(dot(N,uSunDir),0.)*.55+.12; s.emissive=c*(up*(.55+.45*N.y)*shade_+uSunCol*light*shade_/PI); // lit here: the maps with the light of the forest end where the grown squares end
  s.albedo=vec3(0.); s.f0=0.; s.roughness=1.; }`;

/** wood(x, z): what grows where, from createLand. -> { show(on), grown(from, to) } */
export function createDistance(engine, wood) {
  const p = [], n = [], uv = [], c = [], index = [];
  const colour = (x, z) => { const w = wood(x, z), k = [w.cedar * 0.9, w.maple * 0.8, w.bamboo], rest = Math.max(0, 1 - k[0] - k[1] - k[2]), sum = k[0] + k[1] + k[2] + rest; return [0, 1, 2].map(i => (GREEN.cedar[i] * k[0] + GREEN.maple[i] * k[1] + GREEN.bamboo[i] * k[2] + GREEN.other[i] * rest) / sum); };
  const vert = (x, y, z, normal, rgb, shade, u = 0) => { p.push(X + x, Y + y, z); const l = Math.hypot(...normal); n.push(...normal.map(v => v / l)); uv.push(u, 0); c.push(...rgb, shade); return p.length / 3 - 1; };
  /** Rows of corners from left to right while z grows; flip when the row runs the other way round. */
  const skin = (rows, flip = false) => { for (let r = 1; r < rows.length; r++) for (let i = 1; i < rows[r].length; i++) { const a = rows[r - 1][i - 1], b = rows[r - 1][i], d = rows[r][i - 1], e = rows[r][i]; if (flip) index.push(a, b, e, a, e, d); else index.push(a, e, b, a, d, e); } };
  const zs = []; for (let z = FIRST; z < LAST; z += STEP) zs.push(z); zs.push(LAST);
  const wild = (z, s, k) => noise2(z / 19 + k * 7.3, s * 5 + k, 31) * 0.6 + noise2(z / 6.5, s * 9 + k * 3.1, 32) * 0.4;

  skin(zs.filter(z => z <= turn.z - turn.r).map(z => { const w = widthAt(z) / 2 + 1.4; return [-w, w].map(x => vert(x, 0.03, z, [0, 1, 0], [0.052, 0.050, 0.047], 2, w - 1.82)); }));
  for (const s of [-1, 1]) skin(zs.map(z => [widthAt(z) / 2 + 1.3, 40].map(x => vert(s * x, 0.02, z, [0, 1, 0], [0.085, 0.060, 0.036], 0.5))), s < 0); // leaves beside it
  for (const s of [-1, 1]) skin(zs.map(z => {
    const cut = hillAt(z), foot = Math.max(widthAt(z) / 2 + 3, z > turn.z - turn.r - 60 ? ringEdge(z) : 0), a = wild(z, s, 0), b = wild(z, s, 1), d = wild(z, s, 2), rgb = colour(X + s * 24, z), lift = cut * coverAt(z);
    return [[foot + a, lift * 0.1, 0.10], [foot + 1.5 * a, 3 + 2 * a + lift * 0.9, 0.22], [foot - 1.5 + 3 * b, 9 + 3 * b + lift, 0.65], [foot + 3 + 4 * d, 13 + 11 * d + lift, 1], [foot + 14 + 5 * a, 16 + 13 * b + lift, 1], [foot + 45, 24 + 9 * d + lift * 0.8, 1]].map(([x, y, k], i) => vert(s * x, y, z, [-s * (i < 4 ? 0.9 : 0.35), i < 2 ? 0.1 : 0.7, wild(z, s, 5 + i) - 0.5], rgb, k));
  }), s < 0);
  // The hill above the tunnel, closed by crowns from side to side.
  const over = zs.filter(z => inTunnel(z) && z > TUNNEL.from + 6 && z < TUNNEL.to - 6), ends = [TUNNEL.from + 4, ...over, TUNNEL.to - 4], xs = [-24, -15, -7, 1, 9, 16, 24];
  skin(ends.map((z, r) => xs.map((x, i) => { const rim = r === 0 || r === ends.length - 1, a = wild(z, i, 3); return vert(x, coverAt(z) + (rim ? 1 : 9 + 6 * a), z, [x * 0.02, 1, r === 0 ? -1.5 : rim ? 1.5 : a - 0.5], colour(X + x, z), rim ? 0.3 : 1); })));
  // Both ends of the view: the bend towards the map and the wood behind the ring.
  for (const [z, dir] of [[FIRST, 1], [LAST, -1]]) { const across = Array.from({ length: 15 }, (_, i) => (i - 7) * 12); skin([0.2, 0.7, 1].map(k => across.map((x, i) => vert(x, k * (17 + 7 * wild(x, 1, i)) + (dir > 0 ? 3 : 0), z + dir * (1 - k) * 4, [0, 0.4, dir], colour(X + x, z), k))), dir > 0); }

  const g = new THREE.BufferGeometry(), uGrown = { value: new THREE.Vector2(1e9, -1e9) }; for (const [k, a, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), size)); g.setIndex(index);
  const set = createMaterial({ name: 'distance', attrs: ['uv', 'color'], side: 'both', uniforms: { uGrown }, uniformsGLSL: 'uniform vec2 uGrown;', surface: SURFACE, shadow: false, probe: false });
  const mesh = applyMaterial(new THREE.Mesh(g), set, { shadow: false, probe: false }); mesh.name = 'distance'; mesh.frustumCulled = false; mesh.renderOrder = 30; engine.addMesh(mesh); mesh.visible = false;
  return { mesh, show(on) { mesh.visible = on; }, /** The real forest stands from here to there. */ grown(from, to) { uGrown.value.set(from, to); } };
}
/** Metres beside the middle where the wood around the ring begins. */
function ringEdge(z) { let x = 9; while (x < 90 && edgeAt(X + x, z) < 4) x += 1; return x; }
