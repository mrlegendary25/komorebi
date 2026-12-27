// Car surfaces for the render core. Keys match the material names of the car parts.
import * as THREE from 'three';
import { createMaterial } from '../../core/material.js';
import { DIALS } from './models/classic/dials.js';

// Dirt, wetness and flakes are procedural in car space, so they stay glued to the body.
const LIB = /* glsl */`
uniform float uDirt; uniform mat4 uCarM;
float dirtMask(vec3 p,vec3 n){ // a clean car only carries fine dust along its lowest edge, the spray pattern (sills, behind the wheels, tail) comes with real dirt
  float dust=smoothstep(.36,.14,p.y)*min(uDirt,.6)*(.35+.5*vnoise3(p*vec3(150.,190.,150.))); float spray=smoothstep(.38,1.,uDirt)*uDirt;
  float low=smoothstep(.62,.12,p.y); float wf=exp(-sq((p.z-uSpray.x)*2.2))+exp(-sq((p.z-uSpray.y)*2.4)); float tail=smoothstep(uSpray.z,uSpray.w,p.z)*smoothstep(.95,.3,p.y);
  float m=low*.75+wf*smoothstep(.75,.2,p.y)*.6+tail*.5; float g=vnoise3(p*vec3(9.,14.,7.))*.6+vnoise3(p*vec3(41.,55.,37.))*.4; return max(dust,saturate(m*1.5*spray-(1.-g)*.75)*.85); }
void addDirt(inout Surface s,vec3 p,vec3 n,float k){ float d=dirtMask(p,n)*k; s.albedo=mix(s.albedo,vec3(.115,.082,.055),d); s.metallic*=1.-d; s.roughness=mix(s.roughness,.92,d); s.clearcoat*=1.-min(1.,d*1.35); s.f0=mix(s.f0,.03,d); }
`;
// Every corner of the car carries the number of its part. So the whole car needs four programs instead of one per surface: a graphics card can only keep some dozens of them ready,
// and with more than that every single draw call gets slow (see docs/CONTRACT.md).
export const COAT = ['paint', 'carbon', 'caliper', 'enamel', 'paint2', 'wood'], GLASS = ['glass', 'lens']; // under clear lacquer, see-through
// albedo, roughness | metal, sheen, dirt, size of the grain | grain: lowest tone and span, occlusion, mirror strength
const PLAIN = {
  blackPlastic: [[0.0085, 0.0085, 0.0085, 0.55], [0, 0, 0.9]], dark: [[0.0035, 0.0035, 0.0035, 0.9]], gap: [[0.0008, 0.0008, 0.0008, 1], [], [1, 0, 0.25, 0]], mirrorGlass: [[0.105, 0.120, 0.145, 0.05], [1]],
  chrome: [[0.46, 0.47, 0.49, 0.20], [1, 0, 0.45]], steel: [[0.42, 0.42, 0.43, 0.3], [1, 0, 0.5]], emblem: [[0.72, 0.73, 0.75, 0.2], [0.5]], plate: [[0.31, 0.305, 0.275, 0.5], [0, 0, 0.8]], screen: [[0.004, 0.004, 0.004, 0.08]],
  rim: [[0, 0, 0, 0.34], [0.85]], rimFace: [[0, 0, 0, 0.32], [0.72]], rimDark: [[0.008, 0.008, 0.008, 0.62], [], [1, 0, 0.35, 0.025]], // the dark part sits in the wheel arch, the probe does not know that
  lightWhite: [[0.5, 0.5, 0.5, 0.3]], lightRed: [[0.075, 0.003, 0.003, 0.16]], lightRedOff: [[0.055, 0.002, 0.002, 0.12]],
  leatherRed: [[0.172, 0.074, 0.036, 0.46], [0, 0.10]], hoopLeather: [[0.122, 0.052, 0.0255, 0.55], [0, 0.05]], // the key comes from the parts format, the hide is cognac
  thread: [[0.36, 0.205, 0.110, 0.8], [0, 0.25, 0, 900], [0.8, 0.4]], leatherBlack: [[0.013, 0.013, 0.013, 0.55], [0, 0.1, 0, 300], [0.8, 0.4]], alcantara: [[0.012, 0.012, 0.012, 0.95], [0, 0.6, 0, 500], [0.7, 0.6]], // waxed thread, a little lighter than the hide
  rubber: [[0.0135, 0.0135, 0.0135, 0.86]], disc: [[0.105, 0.103, 0.10, 0.42], [1], [1, 0, 0.45]], skin: [[0.40, 0.215, 0.135, 0.52], [0, 0, 0, 60], [0.93, 0.14]], cloth: [[0.075, 0.08, 0.09, 0.95], [0, 0.5, 0, 520], [0.75, 0.5]],
  amber: [[0.42, 0.105, 0.005, 0.14]], whiteWall: [[0.46, 0.43, 0.36, 0.72], [0, 0, 0.6]], mesh: [[0.010, 0.010, 0.011, 0.5], [0.4, 0, 0.5]], glow: [[0.02, 0.03, 0.02, 0.2]],
  hair: [[0.012, 0.009, 0.008, 0.7], [0, 0.4, 0, 260], [0.7, 0.6]], wool: [[0.40, 0.36, 0.285, 0.95], [0, 0.5, 0, 420], [0.8, 0.4]],
};
/** Number of every part. */
export const PART = Object.fromEntries([...COAT, ...GLASS, ...Object.keys(PLAIN)].map((k, i) => [k, i]));
const FIRST = PART.blackPlastic, looks = () => Object.values(PLAIN).flatMap(([a, b = [], c = []]) => [new THREE.Vector4(...a), new THREE.Vector4(b[0] ?? 0, b[1] ?? 0, b[2] ?? 0, b[3] ?? 0), new THREE.Vector4(c[0] ?? 1, c[1] ?? 0, c[2] ?? 1, c[3] ?? 0.04)]);
const LOOKS = looks();
const IS = k => `vPart==${PART[k]}`;

const COAT_SURFACE = /* glsl */`
void surface(inout Surface s){
  if(${IS('paint')}||${IS('paint2')}){ bool two=${IS('paint2')}; vec3 paint=two?uPaint2:uPaint, flake=two?uFlake2:uFlake; vec3 N=s.normal; float nv=saturate(dot(N,normalize(uCam-vWP))); float dist=distance(uCam,vWP);
    // metal flakes: tiny tilted mirrors, only resolved close up, otherwise they widen the base lobe
    vec3 c=floor(vOP*900.); vec3 r=vec3(hash13(c),hash13(c+7.),hash13(c+19.))-.5; float near=smoothstep(3.4,.7,dist)*smoothstep(-.03,.14,two?uPaintMetal2:uPaintMetal); // plain lacquer has hardly any
    s.normal=normalize(N+r*.16*near); s.albedo=mix(paint*mix(.62,1.,smoothstep(.05,.35,luma(paint))),flake,(.028+.105*pow(nv,3.))*(two?.5:1.))*(1.+near*.9*(hash13(c+3.)-.4)); s.metallic=two?uPaintMetal2:uPaintMetal; s.roughness=mix(.44,.36,near);
    // clearcoat with a hint of orange peel
    vec3 peel=vnoise4(vOP*62.).rgb-.5; s.ccNormal=normalize(N+peel*.0045); s.clearcoat=1.; s.ccRough=.018;
    if(uWet>.35){ // beads of water
      vec3 a=abs(vON); vec2 w=a.y>.55?vOP.xz:(a.x>.5?vOP.zy:vOP.xy); w*=46.; vec2 id=floor(w); vec2 h=hash22(id); vec2 d=fract(w)-.5-(h-.5)*.55; float rad=.13+.24*h.x*h.y; float k=dot(d,d)/(rad*rad); float on=step(.35,h.x)*smoothstep(.35,.8,uWet)*step(k,1.)*smoothstep(9.,4.,dist);
      s.ccNormal=normalize(s.ccNormal+(a.y>.55?vec3(d.x,0.,d.y):(a.x>.5?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.)))*on*2.6); }
    addDirt(s,vOP,vON,1.); }
  else if(${IS('carbon')}){ vec2 w=(abs(vON.y)>.6?vOP.xz:(abs(vON.x)>.6?vOP.zy:vOP.xy))*260.; vec2 i=floor(w); float tw=step(.5,fract((i.x+i.y)*.25)); float near=smoothstep(3.2,.9,distance(uCam,vWP)); float f=mix(.5,tw,near);
    s.albedo=mix(vec3(.0065),vec3(.017),f); s.roughness=mix(.5,.34,f); s.metallic=.25; float low=smoothstep(.16,.38,vOP.y); s.clearcoat=.32*mix(.35,1.,low); s.ccRough=.20; s.f0*=mix(.22,1.,low); s.metallic*=low; s.ao*=mix(.4,1.,low); addDirt(s,vOP,vON,.7); } // sills and splitter lie in the shade of the body
  else if(${IS('wood')}){ float g=vnoise3(vOP*vec3(40.,220.,220.))*.6+vnoise3(vOP*vec3(120.,700.,700.))*.4; s.albedo=mix(vec3(.050,.017,.006),vec3(.150,.058,.020),g); s.roughness=.4; s.clearcoat=.8; s.ccRough=.05; }
  else if(${IS('caliper')}){ s.albedo=uCaliper; s.metallic=.55; s.roughness=.36; s.ao=.75; s.clearcoat=.5; s.ccRough=.08; }
  else { s.albedo=vec3(.0065,.0115,.044); s.roughness=.38; s.clearcoat=1.; s.ccRough=.03; addDirt(s,vOP,vON,.5); } // badge ground: deep indigo enamel under a thick clear glaze
}`;
const PLAIN_SURFACE = /* glsl */`uniform vec4 uLooks[${LOOKS.length}];
void surface(inout Surface s){
  int k=(vPart-${FIRST})*3; vec4 a=uLooks[k], b=uLooks[k+1], c=uLooks[k+2]; float wheel=length(vOP.yz), dist=distance(uCam,vWP);
  s.albedo=a.rgb; s.roughness=a.w; s.metallic=b.x; s.sheen=b.y; s.ao=c.z; s.f0=c.w; if(b.w>0.) s.albedo*=c.x+c.y*vnoise3(vOP*b.w*(${IS('hair')}?vec3(1.,.154,1.):vec3(1.)));
  // Close up, fine etched barbs run from the quill of each blade to its edges (9 blades, swept by .46 rad, see fittings/wheel.js).
  float w=wheel*(mod(atan(vOP.z,vOP.y)-.46*pow(clamp((wheel-.05)/.22,0.,1.1),1.5)+.34907,.69813)-.34907), q=(wheel-abs(w)*1.15)/.0042, fine=1.-smoothstep(.25,.6,fwidth(q));
  if(${IS('rimFace')}){ // satin lacquer in front, black in the depth, a little paler than the chosen tone, so that bronze stays metal and never turns orange. A share of plain diffuse colour keeps the blades readable in the shade of the forest
    float barb=smoothstep(.25,.5,abs(fract(q)-.5))*fine*smoothstep(.0030,.0045,abs(w))*step(wheel,.262)*step(.07,wheel); vec3 r=uRim*2.2/(1.+1.4*uRim); r=mix(r,vec3(luma(r)),.42); s.albedo=r*mix(.55,1.,smoothstep(.05,.235,wheel))*(1.-.42*barb);
    float d=saturate(uDirt*.5*(vnoise3(vOP*24.)*.7+vnoise3(vOP*71.)*.5)-.16); s.albedo=mix(s.albedo,vec3(.10,.075,.052),d); s.roughness=mix(s.roughness,.85,d); s.metallic*=1.-d; }
  else if(${IS('rim')}) s.albedo=mix(uRim,vec3(luma(uRim)),.3)*1.3; // same metal as the wheels: gills, crest of the keel, knobs in the cabin
  else if(${IS('rimDark')}) s.albedo+=uRim*.02;
  else if(${IS('rubber')}){ s.albedo=mix(s.albedo,vec3(.046,.040,.033),smoothstep(.325,.347,wheel)*(.4+.4*vnoise3(vOP*33.))); /* the tread carries the dust of the lane */ float d=saturate(uDirt*1.25*(vnoise3(vOP*19.)*.6+vnoise3(vOP*63.)*.6)-.22); s.albedo=mix(s.albedo,vec3(.060,.047,.035),d*.55); s.roughness=mix(s.roughness,.97,d); }
  else if(${IS('disc')}) s.albedo*=.85+.3*vnoise(vec2(wheel*420.,1.));
  else if(${IS('leatherRed')}){ float g=vnoise3(vOP*420.)*.5+vnoise3(vOP*190.)*.5; s.albedo*=mix(1.,.76+.44*g,smoothstep(2.6,.8,dist)); s.roughness+=.12*g; }
  else if(${IS('hoopLeather')}){ // seat trim on the humps: saddle tan hide, gathered into soft folds across the roll, darker in the folds and on its underside
    float g=vnoise3(vOP*420.)*.5+vnoise3(vOP*190.)*.5, r=vnoise3(vOP*vec3(58.,30.,34.))*.65+vnoise3(vOP*vec3(120.,64.,70.))*.35, fold=smoothstep(.62,.30,r), under=smoothstep(.35,-.35,vON.y); s.normal=normalize(s.normal+(vnoise4(vOP*46.).rgb-.5)*.30); s.albedo*=mix(1.,.78+.4*g,smoothstep(3.,.8,dist))*(1.-.55*fold)*(1.-.5*under); s.ao=(1.-.35*fold)*(1.-.45*under); s.roughness+=.12*g; }
  else if(${IS('skin')}) s.trans=vec3(.02,.005,.002);
  else if(${IS('lightWhite')}) s.emissive=vec3(1.,1.02,1.06)*(uLights>.5?9.:3.6); else if(${IS('lightRed')}) s.emissive=vec3(1.,.035,.018)*((uLights>.5?.075:.03)+uBrake*5.); else if(${IS('lightRedOff')}) s.emissive=vec3(1.,.03,.015)*uBrake*2.5;
  else if(${IS('screen')}) s.emissive=vec3(.05,.08,.11);
  else if(${IS('glow')}) s.emissive=uGlow*(uLights>.5?1.:.35); else if(${IS('amber')}) s.emissive=vec3(.045,.008,0.);
  if(b.z>0.) addDirt(s,vOP,vON,b.z);
}`;

/** -> { M: { coat, plain, shell, glass }, u }. coat and plain: lit surfaces. shell: only the shape, for depth and shadow. */
export function createCarMaterials(engine) {
  const u = { uDirt: { value: 0.35 }, uPaint: { value: new THREE.Color(0.012, 0.0175, 0.019) }, uFlake: { value: new THREE.Color(0.105, 0.13, 0.145) }, uRim: { value: new THREE.Color(0.215, 0.200, 0.190) }, uPaintMetal: { value: 0.8 }, uPaint2: { value: new THREE.Color(0.7, 0.66, 0.56) }, uFlake2: { value: new THREE.Color(0.8, 0.8, 0.8) }, uPaintMetal2: { value: 0.1 }, uCaliper: { value: new THREE.Color(0.082, 0.052, 0.034) }, uGlow: { value: new THREE.Color(0.9, 4.2, 2.2) },
    uTuck: { value: 1 }, uNeedle: { value: new THREE.Vector2(DIALS[0].from, DIALS[1].from) }, uDial: { value: DIALS.map(d => new THREE.Vector3(...d.o)) }, uDialAxis: { value: new THREE.Vector3(...DIALS[0].axis).normalize() }, uSpray: { value: new THREE.Vector4(0.72, -2.05, -1.7, -2.25) }, uLooks: { value: LOOKS }, uBrake: { value: 0 }, uLights: { value: 1 }, uEnv: engine.probe.uEnv };
  const mk = (name, surface, { defines, ...o } = {}) => createMaterial({
    name: 'car:' + name, dynamic: true, side: 'double', probe: false, ...o, uniforms: u, uniformsGLSL: 'uniform vec3 uPaint,uFlake,uPaint2,uFlake2,uRim,uCaliper,uGlow; uniform float uPaintMetal,uPaintMetal2,uBrake,uLights; uniform vec4 uSpray; ', varyings: 'vec3 vOP; vec3 vON; flat int vPart;', vertexDecl: `in vec4 aPart; uniform float uTuck; uniform vec2 uNeedle; uniform vec3 uDial[${DIALS.length}], uDialAxis; vec3 swing(vec3 p,float a){ float c=cos(a), s=sin(a); return p*c+cross(uDialAxis,p)*s+uDialAxis*dot(uDialAxis,p)*(1.-c); }`,
    vertex: `void vertexObject(inout Vertex v){
      // Hayate: the corners of the tail are cut upwards behind the rear wheels, so the tyres are seen from the chase camera.
      if(uTuck>.5&&v.pos.z<-1.78) v.pos.y+=.135*smoothstep(.64,.80,abs(v.pos.x))*smoothstep(-1.78,-2.06,v.pos.z)*smoothstep(.56,.24,v.pos.y);
      int dial=int(aPart.y+.5); if(dial>0){ float a=-uNeedle[dial-1]; v.pos=uDial[dial-1]+swing(v.pos-uDial[dial-1],a); v.nrm=swing(v.nrm,a); } // needles of the round instruments
      vOP=v.pos; vON=v.nrm; vPart=int(aPart.x+.5); }
    // A line of light gets a little thicker with distance, so that it stays one line and never breaks up into dots.
    vec3 vertexWorld(vec3 wp,Vertex v,float t){ return ${IS('lightWhite')}||${IS('lightRed')}||${IS('glow')}?wp+normalize(mat3(modelMatrix)*v.nrm)*clamp(distance(wp,uCam)*.0012-.0025,0.,.014):wp; }`,
    defines: { ENV_IS_PROBE: 1, SHADOW_TAPS: 14, ...defines }, /* few pixels, but smooth ones: the noise of fewer samples would show in the soft edges of the shade */ surface: LIB.replace('uniform mat4 uCarM;', '') + surface,
  });
  return { u, M: {
    coat: mk('coat', COAT_SURFACE, { defines: { CLEARCOAT: 1 }, shadow: false }), plain: mk('plain', PLAIN_SURFACE, { shadow: false }), shell: mk('shell', 'void surface(inout Surface s){}'),
    glass: mk('glass', `void surface(inout Surface s){ bool lens=${IS('lens')}; s.albedo=lens?vec3(.012,.013,.015):vec3(.01); s.roughness=lens?.02:.03; s.opacity=lens?.22:.34; }`, { blend: true }),
  } };
}
/** Colours that belong to a car and not to the player: hides, brakes, second paint, glow. S: its spec. */
export function dress(u, S) {
  const c = S.colours || {}, L = looks(), set = (k, hex, f = 1) => { const q = new THREE.Color(hex), v = L[(PART[k] - FIRST) * 3]; v.set(q.r * f, q.g * f, q.b * f, v.w); };
  if (c.hide) { set('leatherRed', c.hide); set('hoopLeather', c.hide, 0.7); set('thread', c.thread ?? c.hide, c.thread ? 1 : 1.7); } if (c.trim) set('leatherBlack', c.trim); if (c.cloth) set('alcantara', c.cloth); if (c.chrome) { set('chrome', c.chrome); L[(PART.chrome - FIRST) * 3].w = 0.13; } if (c.rimMetal !== undefined) for (const k of ['rim', 'rimFace']) L[(PART[k] - FIRST) * 3 + 1].x = c.rimMetal;
  u.uLooks.value = L; u.uCaliper.value.set(c.caliper ?? 0x50402f); u.uPaint2.value.set(c.paint2 ?? '#d9d4c4').multiplyScalar(0.8); u.uFlake2.value.set(c.flake2 ?? '#ffffff'); u.uPaintMetal2.value = c.metal2 ?? 0.1; u.uGlow.value.set(c.glow ?? '#7dffc0').multiplyScalar(4);
  u.uTuck.value = S.tuck ? 1 : 0; u.uSpray.value.set(S.zFront - S.wheelRadiusFront * 1.8, S.zRear - S.wheelRadiusRear * 1.9, S.tailZ + 0.55, S.tailZ);
}
/** Paint presets, linear colours. metal = metallic share, flake = colour of the flakes. */
export const PAINT_COLORS = {
  default: { base: [0.012, 0.0175, 0.019], flake: [0.10, 0.16, 0.16], metal: 0.8 },
};
