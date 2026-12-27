// The tunnel on the Thunder Straight: vault, tiled walls, barriers, two rows of lamps, both portals and the earth on top. One mesh, static.
// Its measures stand in layout/design.js. The light of the lamps is part of the light model (tunnelLight in core/glsl.js), only their bright glass is drawn here.
import * as THREE from 'three';
import { G } from '../../core/globals.js';
import { applyMaterial, createMaterial } from '../../core/material.js';
import { STRAIGHT, TUNNEL } from '../layout/design.js';
import { RISE, vaultAt } from '../layout/straight.js';

const { x: X, y: Y } = STRAIGHT, { from: Z0, to: Z1, half: H, rail: R, wall: WALL, top: TOP, lamps } = TUNNEL;
const PART = { vault: 0, tiles: 1, kerb: 2, portal: 3, lamp: 4, soil: 5, sign: 6 };
const FACE = 0.9, PARAPET = 12.9, WIDE = RISE[1] + 0.9; // how far the portals stand in front of the hill, their height and half their width

/** Quads with one normal per corner. uv in metres, the part a surface belongs to goes into the colour. */
class Shell {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  vert(p, n, u, v, part, shade = 1) { this.p.push(X + p[0], Y + p[1], p[2]); this.n.push(...n); this.uv.push(u, v); this.c.push((part + 0.5) / 8, shade, 0, 1); return this.p.length / 3 - 1; }
  /** Corners in a circle, seen from the side the normal points to. */
  quad(a, b, c, d, part, uv = null) {
    const e = (q, o) => [q[0] - o[0], q[1] - o[1], q[2] - o[2]], [ux, uy, uz] = e(b, a), [vx, vy, vz] = e(d, a), n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1, m = n.map(q => q / l);
    const flat = q => (Math.abs(m[2]) > 0.6 ? [q[0], q[1]] : Math.abs(m[1]) > 0.6 ? [q[0], q[2]] : [q[2], q[1]]), k = [a, b, c, d].map((q, i) => this.vert(q, m, ...(uv ? uv[i] : flat(q)), part)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  /** Sweeps a line of points { p: [x, y], n: [x, y], part } along z. Points with the same place start a new surface. */
  sweep(line, zs) {
    let u = 0; const us = line.map((q, i) => (u += i ? Math.hypot(q.p[0] - line[i - 1].p[0], q.p[1] - line[i - 1].p[1]) : 0)), rows = zs.map(z => line.map((q, i) => this.vert([q.p[0], q.p[1], z], [q.n[0], q.n[1], 0], us[i], z, q.part)));
    for (let r = 1; r < rows.length; r++) for (let i = 1; i < line.length; i++) { if (us[i] === us[i - 1]) continue; const a = rows[r - 1][i - 1], b = rows[r - 1][i], c = rows[r][i], d = rows[r][i - 1]; this.i.push(a, c, b, a, d, c); }
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['color', this.c, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** The inside from the left foot of the wall over the crown to the right one, normals point into the tunnel. */
function profile() {
  const out = [], N = 28, corner = (p, n, a, b) => out.push({ p, n, part: a }, { p, n, part: b });
  out.push({ p: [H, 0.3], n: [-1, 0], part: PART.tiles }); corner([H, WALL], [-1, 0], PART.tiles, PART.vault);
  for (let i = 1; i < N; i++) { const a = Math.PI * i / N, x = Math.cos(a), y = Math.sin(a), nx = x / H, ny = y / (TOP - WALL), l = Math.hypot(nx, ny); out.push({ p: [H * x, WALL + (TOP - WALL) * y], n: [-nx / l, -ny / l], part: PART.vault }); }
  corner([-H, WALL], [1, 0], PART.vault, PART.tiles); out.push({ p: [-H, 0.3], n: [1, 0], part: PART.tiles }); return out;
}
/** The barrier beside the road and the narrow walk behind it. s: side of the road */
function barrier(s, height) {
  const flat = [[R - 0.02, 0], [R + 0.1, 0.28 * height], [R + 0.24, 0.92 * height], [R + 0.44, 0.92 * height], [R + 0.48, 0.3], [H, 0.3]], out = [];
  for (let i = 1; i < flat.length; i++) { const [a, b] = [flat[i - 1], flat[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l]; for (const q of [a, b]) out.push({ p: [q[0] * s, q[1]], n, part: PART.kerb }); }
  return s > 0 ? out : out.reverse();
}

/** A wall of dressed stone with a round opening. dir: -1 the northern portal, 1 the southern one */
function portal(S, dir) {
  const z = (dir < 0 ? Z0 : Z1) + dir * FACE, back = z - dir * (FACE + 1.4), put = (a, b, c, d, part = PART.portal) => (dir < 0 ? S.quad(a, b, c, d, part) : S.quad(d, c, b, a, part));
  // The face: from every point of the opening straight out to the rim of the wall. The two corners of the rim get points of their own.
  const inner = [], N = 40, C = [0, WALL], top = PARAPET - WALL; inner.push([H, 0], [H, WALL]); const angles = Array.from({ length: N - 1 }, (_, i) => Math.PI * (i + 1) / N), corner = Math.atan2(top, WIDE); angles.push(corner, Math.PI - corner); angles.sort((a, b) => a - b);
  const outer = [[WIDE, 0], [WIDE, WALL]];
  for (const a of angles) { const c = Math.cos(a), s = Math.sin(a), k = Math.min(WIDE / Math.max(Math.abs(c), 1e-6), top / s), t = Math.atan2(s / (TOP - WALL), c / H); inner.push([H * Math.cos(t), WALL + (TOP - WALL) * Math.sin(t)]); outer.push([C[0] + c * k, C[1] + s * k]); }
  inner.push([-H, WALL], [-H, 0]); outer.push([-WIDE, WALL], [-WIDE, 0]);
  const out = z + dir * 0.22, ring = 0.95, grown = inner.map(([x, y], i) => { const [ox, oy] = outer[i], l = Math.hypot(ox - x, oy - y); return [x + (ox - x) / l * ring, y + (oy - y) / l * ring]; });
  for (let i = 1; i < inner.length; i++) {
    const [a, b] = [inner[i - 1], inner[i]], [c, d] = [outer[i - 1], outer[i]], [e, f] = [grown[i - 1], grown[i]];
    put([...e, z], [...f, z], [...d, z], [...c, z]); // the wall
    put([...a, out], [...b, out], [...f, out], [...e, out]); put([...e, out], [...f, out], [...f, z], [...e, z]); // the arch stands out a hand's breadth
    put([...b, out], [...a, out], [...a, dir < 0 ? Z0 : Z1], [...b, dir < 0 ? Z0 : Z1]); // depth of the opening
  }
  const box = (x0, x1, y0, y1, za, zb, part) => { const f = dir < 0 ? Math.min(za, zb) : Math.max(za, zb), g = dir < 0 ? Math.max(za, zb) : Math.min(za, zb); put([x1, y0, f], [x0, y0, f], [x0, y1, f], [x1, y1, f], part); put([x1, y1, f], [x0, y1, f], [x0, y1, g], [x1, y1, g], part); put([x0, y0, f], [x1, y0, f], [x1, y0, g], [x0, y0, g], part); put([x1, y0, g], [x1, y0, f], [x1, y1, f], [x1, y1, g], part); put([x0, y0, f], [x0, y0, g], [x0, y1, g], [x0, y1, f], part); };
  box(-WIDE - 0.3, WIDE + 0.3, PARAPET, PARAPET + 0.55, z + dir * 0.35, back, PART.portal); // coping
  for (const s of [-1, 1]) put(...(s > 0 ? [[WIDE, 0, back], [WIDE, 0, z], [WIDE, PARAPET, z], [WIDE, PARAPET, back]] : [[-WIDE, 0, z], [-WIDE, 0, back], [-WIDE, PARAPET, back], [-WIDE, PARAPET, z]])); // both ends
  const w = 3.1, y0 = 9.75, y1 = 11.45, f = z + dir * 0.1, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], face = [[w, y0, f], [-w, y0, f], [-w, y1, f], [w, y1, f]]; // the plate with the name, its letters run from left to right for whoever drives in
  box(-w - 0.16, w + 0.16, y0 - 0.16, y1 + 0.16, z + dir * 0.08, z, PART.portal); S.quad(...(dir < 0 ? face : [face[1], face[0], face[3], face[2]]), PART.sign, uv);
}

/** Name of the tunnel, white on black: 雷神隧道. */
function plate() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 280; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 280); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 148px "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","MS Mincho",serif'; [...'雷神隧道'].forEach((q, i) => g.fillText(q, 512 + (i - 1.5) * 205, 112)); g.font = '600 46px "Segoe UI","Helvetica Neue",Arial,sans-serif'; [...'THUNDER TUNNEL'].forEach((q, i) => g.fillText(q, 512 + (i - 6.5) * 52, 236));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

const SURFACE = /* glsl */`
float seam(float x,float every,float width){ float f=max(fwidth(x),1e-4), d=abs(fract(x/every+.5)-.5)*every; return saturate((width-d)/f+.5)*min(1.,2.*width/f); } // 1 on lines, softer the further away
void surface(inout Surface s){
  int part=int(vCol.r*8.); vec2 u=vUV; float a=vnoise(u*.9)*.6+vnoise(u*3.7+5.)*.4, fine=vnoise(u*23.)*.5+vnoise(u*61.)*.5, big=vnoise(u*.13+9.); vec3 N=normalize(vN);
  if(part==${PART.vault}){ // cast in rings of ten metres; soot gathers at the crown, water has drawn pale and dark tongues below the seams
    float ring=seam(vWP.z-${Z0.toFixed(1)},10.,.035), up=saturate((vWP.y-${(Y + WALL).toFixed(1)})/${(TOP - WALL).toFixed(1)}), board=vnoise(vec2(u.x*5.,u.y*.35)); float drip=smoothstep(.52,.85,vnoise(vec2(vWP.z*1.7,u.x*.12))*.7+a*.35);
    s.albedo=vec3(.245,.236,.218)*(.74+.30*a+.16*fine+.10*board)*mix(1.,.62,up*up*(.5+.5*big)); s.albedo=mix(s.albedo,vec3(.105,.098,.088),drip*.55); s.albedo*=1.-.7*ring; s.roughness=.88-.12*fine; s.ao=1.-.35*ring;
  } else if(part==${PART.tiles}){ // cream tiles with a vermilion band, dull from the dust of the road towards the floor
    float y=vWP.y-${Y.toFixed(1)}; vec2 t=vec2(vWP.z,y); float grout=max(seam(t.x,.6,.006),seam(t.y,.3,.006)); vec2 id=floor(vec2(t.x/.6+.5,t.y/.3+.5)); float one=hash12(id), band=smoothstep(.02,.0,abs(y-2.85)-.15);
    vec3 c=mix(vec3(.50,.475,.40),vec3(.36,.052,.022),band)*(.90+.14*one); float grime=smoothstep(1.7,.35,y+a*.9-.3)*.6+smoothstep(.55,.9,big)*.18; c=mix(c,vec3(.085,.077,.066),grime); s.albedo=c*(1.-.45*grout); s.roughness=mix(.20,.62,saturate(grime+grout*.6)); s.f0=.045; s.ao=mix(.55,1.,smoothstep(.3,1.1,y));
    if(y>${(WALL - 0.12).toFixed(2)}) s.albedo=vec3(.16,.155,.145)*(.8+.3*a);
  } else if(part==${PART.kerb}){ // cast concrete, black and yellow at its ends, with a small reflector every ten metres
    float gap=seam(vWP.z-${Z0.toFixed(1)},4.,.018), end=min(vWP.z-${Z0.toFixed(1)},${Z1.toFixed(1)}-vWP.z); s.albedo=vec3(.30,.29,.268)*(.68+.38*a+.2*fine)*(1.-.75*gap); s.roughness=.85;
    float rub=smoothstep(.45,.75,vnoise(vec2(vWP.z*.31,vWP.y*9.)))*smoothstep(.75,.35,vWP.y-${Y.toFixed(1)}); s.albedo=mix(s.albedo,vec3(.05),rub*.55);
    if(end<4.&&N.y<.7){ float st=step(.5,fract((vWP.z+vWP.y)*.8)); s.albedo=mix(vec3(.030),vec3(.52,.32,.03),st)*(.75+.4*a); }
    vec2 r=vec2(abs(fract((vWP.z-${(Z0 + 5).toFixed(1)})/10.+.5)-.5)*10.,vWP.y-${(Y + 0.62).toFixed(2)}); if(abs(N.x)>.8&&r.x<.07&&abs(r.y)<.05){ s.albedo=vec3(.9,.42,.05); s.emissive=vec3(1.,.38,.04)*.9; }
  } else if(part==${PART.portal}){ // blocks of dressed stone, dark with age, moss on whatever looks up
    vec2 q=abs(N.z)>.5?vWP.xy:abs(N.y)>.5?vWP.xz:vWP.zy; q.y-=${Y.toFixed(1)}; float row=floor(q.y/.62); vec2 b=vec2(q.x+mod(row,2.)*.6,q.y); float cut=max(seam(b.x,1.2,.014),seam(b.y,.62,.014)); float one=hash12(vec2(floor(b.x/1.2+.5),row)); float m=vnoise(vWP.xy*vec2(.8,.35)+vWP.z)*.6+vnoise(vWP.xy*2.7+3.)*.4;
    s.albedo=mix(vec3(.205,.198,.180),vec3(.142,.140,.130),one)*(.62+.4*vnoise(vWP.xy*5.+vWP.z*3.)+.3*fine)*(1.-.6*cut); s.albedo*=mix(1.,.45,smoothstep(.45,.75,m)*smoothstep(2.,11.,q.y)); s.albedo=mix(s.albedo,vec3(.050,.062,.022)*(.6+.8*fine),smoothstep(.50,.78,m+.35*max(N.y,0.)+.22*smoothstep(2.2,.0,q.y))*.8); s.roughness=.92; s.ao=1.-.4*cut;
  } else if(part==${PART.lamp}){ s.albedo=vec3(.6); s.roughness=.4; if(N.y<-.5) s.emissive=uLampCol*.11; else s.albedo=vec3(.06);
  } else if(part==${PART.sign}){ float ink=texture(uPlate,u).r; s.albedo=mix(vec3(.040,.042,.044)*(.8+.4*fine),vec3(.62,.58,.48),ink); s.roughness=mix(.35,.7,ink); s.f0=.05;
  } else { s.albedo=mix(vec3(.075,.052,.032),vec3(.055,.062,.022),smoothstep(.45,.65,vnoise(vWP.xz*.5)))*(.6+.8*fine); s.roughness=.95; }
}`;

/** roof(x, z): height of the earth above the tunnel. -> { mesh, show(on) } */
export function createTunnel(engine, roof) {
  const S = new Shell(), rows = [Z0]; while (rows[rows.length - 1] < Z1) rows.push(Math.min(Z1, rows[rows.length - 1] + 10));
  S.sweep(profile(), rows);
  for (const s of [-1, 1]) { const low = barrier(s, 0.36), high = barrier(s, 1); S.sweep(high, rows.map(z => Math.min(Z1 - 4, Math.max(Z0 + 4, z)))); for (const [z, inside] of [[Z0, Z0 + 4], [Z1, Z1 - 4]]) ramp(S, low, high, z, inside); }
  portal(S, -1); portal(S, 1);
  for (let z = Z0 + lamps.every / 2; z < Z1; z += lamps.every) for (const s of [-1, 1]) { // a flat case under the vault, its glass looks down
    const x = s * lamps.side, w = 0.2, l = 0.95, y = vaultAt(x) - 0.42, t = vaultAt(x) + 0.05; S.quad([x + w, y, z - l], [x + w, y, z + l], [x - w, y, z + l], [x - w, y, z - l], PART.lamp);
    S.quad([x - w, y, z - l], [x - w, y, z + l], [x - w, t, z + l], [x - w, t, z - l], PART.lamp); S.quad([x + w, y, z + l], [x + w, y, z - l], [x + w, t, z - l], [x + w, t, z + l], PART.lamp);
    S.quad([x + w, y, z - l], [x - w, y, z - l], [x - w, t, z - l], [x + w, t, z - l], PART.lamp); S.quad([x - w, y, z + l], [x + w, y, z + l], [x + w, t, z + l], [x - w, t, z + l], PART.lamp);
  }
  earth(S, roof);
  const set = createMaterial({ name: 'tunnel', attrs: ['uv', 'color'], uniforms: { uPlate: { value: plate() } }, uniformsGLSL: 'uniform sampler2D uPlate;', surface: SURFACE, defines: { RECEIVE_CAR_AO: 1 } });
  const mesh = applyMaterial(new THREE.Mesh(S.geometry()), set); mesh.name = 'tunnel'; engine.addMesh(mesh); mesh.visible = false;
  return { mesh, /** The lamps burn as long as the tunnel can be seen. */ show(on) { mesh.visible = on; G.uTunnel.value.set(X, Z0, Z1, on ? H + 0.4 : 0); G.uLamps.value.set(lamps.side, Y + lamps.height, lamps.every, Y + TOP + 0.6); G.uLampCol.value.set(1, 0.66, 0.32).multiplyScalar(on ? 175 : 0); } };
}
/** The barrier sinks towards the portal over a few metres. */
function ramp(S, low, high, z, inside) {
  const at = [[low, z], [high, inside]]; if (z > inside) at.reverse(); const rows = at.map(([line, w]) => line.map((q, i) => S.vert([q.p[0], q.p[1], w], [q.n[0], q.n[1], 0], i, w, q.part)));
  for (let i = 1; i < low.length; i += 2) { const [a, b] = rows; S.i.push(a[i - 1], b[i], a[i], a[i - 1], b[i - 1], b[i]); }
}
/** Forest floor above the vault. Its plants grow with the squares of the ground around it. */
function earth(S, roof) {
  const xs = Array.from({ length: 18 }, (_, i) => -RISE[1] - 0.8 + i * (RISE[1] + 0.8) * 2 / 17), zs = []; for (let z = Z0 + 0.4; z < Z1 - 0.4; z += 3) zs.push(z); zs.push(Z1 - 0.4); const h = (x, z) => roof(X + x, z) - Y - 0.06, e = 0.5;
  const rows = zs.map(z => xs.map(x => { const nx = h(x - e, z) - h(x + e, z), nz = h(x, z - e) - h(x, z + e), l = Math.hypot(nx, 2 * e, nz); return S.vert([x, h(x, z), z], [nx / l, 2 * e / l, nz / l], x, z, PART.soil); }));
  for (let r = 1; r < rows.length; r++) for (let i = 1; i < xs.length; i++) { const a = rows[r - 1][i - 1], b = rows[r - 1][i], c = rows[r][i], d = rows[r][i - 1]; S.i.push(a, c, b, a, d, c); }
}
