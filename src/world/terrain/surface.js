// The ground material. Masks decide which layers may appear, the height channels decide who lies on top, texel by texel.
import { BAKE_GLSL } from '../../core/bake.js';
import { createMaterial } from '../../core/material.js';
import { FALL_GLSL } from '../../assets/trees/broadleaf/autumn.js';
import { TRACK_GLSL } from '../fx/tracks.js';
import { HALF, NODES, STRAIGHT, TUNNEL } from '../layout/design.js';
import { WAY } from '../layout/mapleway.js';
import { NODE } from './mesh.js';
import { GROUND, LAYER_DEPTH, TILE } from './tiles.js';

const L = Object.fromEntries(Object.entries(GROUND).map(([k, v]) => [k, `${v}`])), N = LAYER_DEPTH.length;

export const GROUND_UNIFORMS = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uGC,uGD,uMaskTex; uniform sampler2D uExtraTex,uMacro,uTrackTex; uniform vec4 uTrackRect,uWorld; uniform vec3 uProbePos; uniform vec2 uRelief;
`;

/** Fallen maple leaves on the Maple Lane, also used by the loose leaves in carpet.js. */
// x = how thick, y = colour. The lane is a line z over x (layout/mapleway.js), the distance to its edge comes from the road mask.
export const MAPLE_WAY = /* glsl */`${FALL_GLSL}
const float WAY_Z[${WAY.z.length}]=float[${WAY.z.length}](${WAY.z.map(v => v.toFixed(1)).join(',')});
vec2 mapleLitter(vec2 P,float edge){
  float g=(${WAY.east.toFixed(1)}-P.x)/${WAY.step.toFixed(1)}; if(g<=0.||g>=${(WAY.z.length - 1).toFixed(1)}||edge>17.) return vec2(0.);
  int i=int(g); float z=mix(WAY_Z[i],WAY_Z[i+1],fract(g)), t=saturate((${WAY.from.toFixed(1)}-P.x)/${(WAY.from - WAY.to).toFixed(1)});
  float h=t<.25?mix(.02,.30,t*4.):t<.5?mix(.30,.58,t*4.-1.):t<.75?mix(.58,.72,t*4.-2.):mix(.72,.95,t*4.-3.);
  return vec2(smoothstep(17.,5.,edge)*smoothstep(27.,20.,abs(P.y-z))*smoothstep(-.02,.05,(${WAY.from.toFixed(1)}-P.x)/${(WAY.from - WAY.to).toFixed(1)})*smoothstep(${(WAY.z.length - 1).toFixed(1)},${(WAY.z.length - 1.8).toFixed(1)},g),h); }
`;

const WEIGHTS = /* glsl */`${TRACK_GLSL}${MAPLE_WAY}
uniform float uDepth[${N}]; // metres that the height channel of a layer covers
// w: strength of every layer in the order of GROUND, dirt litter oldLitter needles | humus moss gravel grass | stony asphalt
struct Site { vec4 wa,wb; vec2 wc; float core,rut,rim,edge,wet,water,press,skid; vec2 fall; vec4 m1,m2,m3,m4; };
// What the ground is made of at a place. The lookup is bent by noise, so no border follows the mask texels.
Site siteAt(vec2 P){
  Site s; s.m1=texture(uMacro,P*.0113); s.m2=texture(uMacro,vec2(P.x*.8-P.y*.6,P.x*.6+P.y*.8)*.047); s.m3=texture(uMacro,vec2(P.x*.6+P.y*.8,P.y*.6-P.x*.8)*.21); s.m4=texture(uMacro,P*.83+.31);
  vec2 q=P+(s.m3.rg-.5)*1.5+(s.m4.rg-.5)*.42; vec2 uv=(q-uWorld.xy)*uWorld.z;
  vec4 r=texture(uMaskTex,vec3(uv,0.)),g=texture(uMaskTex,vec3(uv,1.)),e=texture(uExtraTex,uv);
  s.core=r.r; s.rim=r.g; s.edge=r.a*32.-8.; float way=s.core*(1.-e.r); s.rut=texture(uMaskTex,vec3((mix(P,q,.22)-uWorld.xy)*uWorld.z,0.)).b*s.core; // wheels run straight, so the tracks are bent less than the borders
  float litter=g.r, mossy=g.g, needle=e.g; s.wet=g.a; s.water=e.b;
  s.fall=mapleLitter(P,s.edge); if(s.fall.x>0.){ litter=mix(litter,1.,s.fall.x*mix(.30,.92,smoothstep(-2.3,-.1,s.edge)*(.55+.45*s.m3.g))); mossy*=1.-.6*s.fall.x; needle*=1.-.8*s.fall.x; } // drifts at the edge of the lane, single leaves on it
  // On the lane leaves gather in a torn seam of 20 to 80 cm along the border and in drifts on the strip no wheel touches.
  float torn=.18+.62*smoothstep(.28,.72,s.m3.g*.55+s.m4.r*.45), calm=1.-smoothstep(.06,.42,s.rut);
  litter=max(litter,way*max(smoothstep(-torn-.12,-torn+.14,s.edge)*.84,smoothstep(-1.9,-2.6,s.edge)*calm*smoothstep(.42,.62,s.m2.b*.45+s.m3.g*.55)*.70));
  vec2 tk=trackAt(P+(s.m4.rg-.5)*.05); s.press=tk.r; s.skid=tk.g*.7;
  float off=1.-s.core, n=smoothstep(.30,.70,needle+(s.m1.g-.5)*.9+(s.m2.r-.5)*.7), clump=smoothstep(.25,.75,s.m2.b*.6+s.m3.g*.4+(s.m1.r-.5)*.8);
  float lit=litter*(1.-s.press*.40), dry=1.-e.r;
  float cover=smoothstep(.18,.95,lit*(1.-s.rut*.75)+(clump-.5)*.30+(s.m4.r-.5)*.20), on=s.core*cover; // drifts that close over the lane, with a torn border
  s.wa.x=s.core*dry*(1.-s.water)*(1.-.35*cover)+off*e.a*.35*(1.-lit)*smoothstep(3.,.4,s.edge);
  s.wa.y=off*lit*(1.-n)*mix(.82,1.25,clump)+on*1.18*(1.-n*.6);
  s.wa.z=off*(.30+.42*lit)*mix(1.12,.80,clump)*(1.-n*.35)+on*.72+s.core*dry*(.40+.34*clump*smoothstep(-3.0,-.3,s.edge))*(1.-s.rut*.85);
  s.wa.w=off*(.25+.8*lit)*n*mix(1.1,.85,clump)+on*n*.95;
  float open=smoothstep(.62,.25,litter); float green=smoothstep(.30,.95,mossy+(s.m3.b-.5)*.55+(s.m2.g-.5)*.5)*(1.-s.press*.8);
  float tuft=smoothstep(.22,.60,s.m4.b*.35+s.m3.g*.65);
  s.wb.x=off*(.34+.62*(1.-lit)+.25*s.press)+s.rim*.12+s.press*.2*off;
  s.wb.y=off*smoothstep(.45,.95,mossy*.75+s.wet*.35+(s.m2.b-.5)*.6)*smoothstep(.30,.62,s.m4.g*.45+s.m3.r*.55)*mix(1.05,.5,open); // small tufts, not one blot
  s.wb.z=s.rim*(.62+.55*s.m2.g)*(1.-s.press*.2)*(1.-.72*smoothstep(.45,.85,litter))+off*e.b*.6+s.core*dry*(1.-s.rut*.9)*(1.-.6*cover)*(.50+.34*smoothstep(.36,.66,s.m2.g*.55+s.m3.r*.45))+way*s.rut*(1.-s.rut)*.55; // grit, thickest where the wheels push it aside
  s.wb.w=(off+s.core*.55)*green*mix(.55,1.25,open)*mix(.62,1.06,tuft);
  s.wc=vec2(max(off*smoothstep(.25,.85,g.b+(s.m3.r-.5)*.6)*1.2,s.water*1.3),s.core*e.r);
  return s; }
// The three strongest layers and the strength of the fourth. Number and strength share one float (steps of 1/4096), so that this is a handful of comparisons.
float most(vec4 a,vec4 b,vec2 c){ vec4 m=max(a,b); return max(max(m.x,m.y),max(max(m.z,m.w),max(c.x,c.y))); }
void top3(vec4 a,vec4 b,vec2 c,out ivec3 id,out vec3 v,out float rest){
  a=floor(max(a,0.)*4096.)*16.+vec4(0.,1.,2.,3.); b=floor(max(b,0.)*4096.)*16.+vec4(4.,5.,6.,7.); c=floor(max(c,0.)*4096.)*16.+vec2(8.,9.); vec4 t;
  t.x=most(a,b,c); a*=step(a,vec4(t.x-.5)); b*=step(b,vec4(t.x-.5)); c*=step(c,vec2(t.x-.5)); t.y=most(a,b,c); a*=step(a,vec4(t.y-.5)); b*=step(b,vec4(t.y-.5)); c*=step(c,vec2(t.y-.5));
  t.z=most(a,b,c); a*=step(a,vec4(t.z-.5)); b*=step(b,vec4(t.z-.5)); c*=step(c,vec2(t.z-.5)); t.w=most(a,b,c); vec4 f=floor(t/16.); id=ivec3(t.xyz-f.xyz*16.+.5); v=f.xyz/4096.; rest=f.w/4096.; }
`;

// Everything here runs once per pixel for a third of the picture. Two rules keep it fast without changing what it shows: no arrays or vectors that are read
// with a computed index (the card would keep them in slow memory), and what several steps need later is folded into few numbers early on.
const SURFACE = /* glsl */`
struct Pick { vec2 uv; vec2 cs; float tone; }; // cs: cosine and sine of the turn of the tile
vec2 spin(vec2 cs,vec2 p){ return vec2(cs.x*p.x-cs.y*p.y,cs.y*p.x+cs.x*p.y); }
Pick hexCell(vec2 v,vec2 p){ vec3 h=hash32(v+31.7); float a=h.x*6.28318; Pick k; k.cs=vec2(cos(a),sin(a)); k.uv=spin(k.cs,p)+h.yz*7.31; k.tone=hash12(v+7.3)-.5; return k; }
// Hexagonal cells, each shows the tile turned and shifted. The two closest cells fight for a texel with their heights. lod: plain mip level of the tile here
Pick hexPick(vec2 p,vec2 bend,float layer,float lod){
  vec2 k=mat2(1.,0.,-.57735,1.1547)*((p+bend)*1.18), b=floor(k), f=k-b; float z=1.-f.x-f.y, s=z>0.?0.:1.;
  vec3 A=vec3(b+s,abs(z)), B=vec3(b+vec2(s,1.-s),s>0.?1.-f.y:f.y), C=vec3(b+vec2(1.-s,s),s>0.?1.-f.x:f.x), T; if(B.z>A.z){ T=A; A=B; B=T; } if(C.z>A.z){ B=A; A=C; } else if(C.z>B.z) B=C;
  Pick a=hexCell(A.xy,p); float gap=A.z-B.z; if(gap<.16){ Pick c=hexCell(B.xy,p); if(textureLod(uGC,vec3(c.uv,layer),max(lod-1.,0.)).a-textureLod(uGC,vec3(a.uv,layer),max(lod-1.,0.)).a>gap*5.) a=c; } return a; }
void axes(int d,vec3 N,out vec3 U,out vec3 W){ U=d==1?vec3(0.,sign(N.x),0.):vec3(1.,0.,0.); W=d==2?vec3(0.,sign(N.z),0.):vec3(0.,0.,-1.); }
// Mip level of the tile laid along U and W, without the filter for flat angles.
float level(vec3 px,vec3 py,vec3 U,vec3 W,float size){ vec2 a=vec2(dot(px,U),dot(px,W)), b=vec2(dot(py,U),dot(py,W)); return max(0.,.5*log2(max(dot(a,a),dot(b,b))*size*size)); }
// The tile is laid on from above or, on steep banks, from the side. Where two directions are equally good, the higher texel wins, so stones stay whole.
Pick project(vec3 N,vec3 px,vec3 py,float size,vec2 bend,float layer,float jit,out int side){
  vec3 fit=vec3(N.y-.07+jit,abs(N.xz)); int i=0,j=1; vec2 best=fit.xy; if(best.y>best.x){ best=best.yx; i=1; j=0; } if(fit.z>best.x){ best=vec2(fit.z,best.x); j=i; i=2; } else if(fit.z>best.y){ best.y=fit.z; j=2; }
  vec3 U,W; axes(i,N,U,W); side=i; float gap=best.x-best.y, lod=level(px,py,U,W,size); Pick k=hexPick(vec2(dot(vWP,U),dot(vWP,W))/${TILE.toFixed(2)},bend,layer,lod);
  if(gap<=.10){ float h=textureLod(uGC,vec3(k.uv,layer),lod).a; axes(j,N,U,W); lod=level(px,py,U,W,size); Pick c=hexPick(vec2(dot(vWP,U),dot(vWP,W))/${TILE.toFixed(2)},bend,layer,lod); if(textureLod(uGC,vec3(c.uv,layer),lod).a-gap*8.>h){ k=c; side=j; } }
  return k; }

#ifdef PASS_PROBE
void surface(inout Surface s){ // the car only mirrors broad colour
  Site a=siteAt(vWP.xz); ivec3 id; vec3 v; float rest; top3(a.wa,a.wb,a.wc,id,v,rest); vec2 p=vWP.xz/${TILE.toFixed(2)};
  vec3 c=textureLod(uGC,vec3(p,id.x),5.).rgb*v.x+textureLod(uGC,vec3(p,id.y),5.).rgb*v.y*.6; s.albedo=c/(v.x+v.y*.6)*(.8+.4*a.m1.r)*(1.-.4*saturate(a.core-a.wc.y)); s.roughness=.9; }
#else
// The lines on the Thunder Straight: white along both edges, broken white in the middle, unbroken yellow where the tunnel forbids to overtake. x white, y yellow
const vec4 PAVED=vec4(${[STRAIGHT.x, HALF + 4, STRAIGHT.turn.z - STRAIGHT.turn.r - 24, STRAIGHT.width / 2].map(v => v.toFixed(1)).join(',')}); // middle of the road, first and last metre with lines, half the width
vec2 roadLines(vec2 P){
  if(P.y>PAVED.z) return vec2(0.); vec2 f=max(fwidth(P),vec2(.004)); float x=abs(P.x-PAVED.x), half_=mix(${(NODES.exit.width / 2).toFixed(1)},PAVED.w,smoothstep(${HALF}.,${STRAIGHT.from}.,P.y)), begin=smoothstep(PAVED.y,PAVED.y+1.,P.y);
  float edge=saturate((.08-abs(x-half_+.42))/f.x+.5), mid=saturate((.08-x)/f.x+.5), gap=saturate((2.5-abs(mod(P.y,10.)-5.))/f.y+.5); // thin lines keep their share of a pixel, so they fade far away and do not flicker
  float fine=min(1.,.16/f.x); edge*=fine; mid*=fine; float solid=step(${(TUNNEL.from - 60).toFixed(1)},P.y)*step(P.y,${(TUNNEL.to + 60).toFixed(1)});
  return vec2(max(edge,mid*gap*(1.-solid)),mid*solid)*begin; }
// Rings die before they reach the border of their cell.
float ripples(vec2 p,float t){ float h=0.; for(int k=0;k<2;k++){ vec2 q=p*(1.7+float(k)*.9)+float(k)*7.3, i=floor(q); vec2 f=fract(q)-.5; float r=hash12(i+float(k)*19.); float ph=fract(t*(.9+.5*r)+r*7.); vec2 c=(hash22(i+floor(t*(.9+.5*r)+r*7.))-.5)*.5; float d=length(f-c)-ph*.19; h+=sin(d*52.)*exp(-sq(d*15.))*(1.-ph)*.7; } return h; }
bool leafy_(int i){ return i>=1&&i<=3; } bool tufted(int i){ return i==${L.moss}||i==${L.grass}; }
void surface(inout Surface s){
  vec2 P=vWP.xz; vec3 px=dFdx(vWP)/${(TILE / 0.7).toFixed(4)}, py=dFdy(vWP)/${(TILE / 0.7).toFixed(4)}, N=normalize(vN), V=uCam-vWP; float dist=length(V), size=float(textureSize(uGC,0).x); V/=dist; Site a=siteAt(P); float rainy=uWet*(1.-indoors(vWP));
  // Steep banks: leaves slide off, soil and stones show, and the tile is laid on from the side so it does not stretch.
  float steep=smoothstep(.90,.70,N.y+(a.m3.r-.5)*.18); a.wa.yzw*=1.-steep*vec3(.75,.35,.55); a.wb.w*=1.-steep*.5; a.wb.x+=steep*.35; a.wc.x+=steep*(.25+.5*a.m2.g);
  ivec3 id; vec3 v; float rest; top3(a.wa,a.wb,a.wc,id,v,rest); v.z*=smoothstep(20.,9.,dist); // far away two layers are enough, nobody can tell them apart
  // What the colour needs of the patterns and masks. old: wet and rotten leaves lie in dark drifts of half a metre to four metres between the fresh ones. broad, hue: whole areas lean to rust, straw or grey, so a hundred metres of forest never look like one tile.
  float vis=saturate(dist/40.), old=smoothstep(.40,.66,a.m3.b*.40+a.m2.r*.42+a.m4.g*.18), warm=smoothstep(.2,.8,a.m1.g*.5+a.m2.r*.5), patchy=a.m2.g, tarmac=saturate(a.wc.y), way=saturate(a.core-a.wc.y);
  float broad=(.74+.52*a.m1.r)*(1.+((a.m3.g-.5)*.55+(a.m4.a-.5)*.35)*(.35+.65*vis)), bare=max(way,max(a.rim*.8,steep*.65)*(1.-tarmac)), track=smoothstep(.10,.60,a.rut)*way, fallen=a.fall.x, fallHue=a.fall.y+(a.m3.g-.5)*.16+.07;
  broad*=1.-smoothstep(-.9,-.1,a.edge)*smoothstep(1.4,.1,a.edge)*.16; // the border of the lane stays dark and damp
  if(dist>14.) broad*=1.-.50*smoothstep(14.,42.,dist)*(1.-saturate(max(a.core,a.rim)))*(1.-.85*saturate(skyVisSH(vWP,.3).w*2.2-.25));
  float soak=saturate(rainy*(.55+.75*a.wet+.2*a.core)+a.wet*.35-.08), flat_=smoothstep(.955,.99,N.y), pool=rainy*1.05+a.wet*.42*rainy+a.rut*.5*rainy+((a.m3.r-.5)+(a.m2.g-.5)*.7)*.62-1.21-saturate(a.wb.w)*.16; // soaked ground turns dark and smooth, hollows fill up with rain
  int side; Pick k=project(N,px,py,size,(a.m4.rg-.5)*.22+(a.m3.gr-.5)*.25,float(id.x),(a.m4.r-.5)*.08,side); vec3 Tu,Tv; axes(side,N,Tu,Tv);
  float sharp=mix(.65,1.,smoothstep(2.,6.,dist))*exp2(gMip); vec2 gx=spin(k.cs,vec2(dot(px,Tu),dot(px,Tv)))*sharp, gy=spin(k.cs,vec2(dot(py,Tu),dot(py,Tv)))*sharp, uv=k.uv; float ga=dot(gx,gx), gb=dot(gy,gy);
  if(a.core>.05&&dist<46.){ // the ruts are not in the mesh, light and shade show them
    vec2 m=(P-uWorld.xy)*uWorld.z; vec2 e=vec2(.45*uWorld.z,0.); vec2 d=vec2(texture(uMaskTex,vec3(m+e,0.)).b-texture(uMaskTex,vec3(m-e,0.)).b,texture(uMaskTex,vec3(m+e.yx,0.)).b-texture(uMaskTex,vec3(m-e.yx,0.)).b);
    N=normalize(N+vec3(d.x,0.,d.y)*.38*a.core*(1.-dist/46.)); }

  // Tyre tracks: the print is pressed in, loose soil lies beside it.
  float berm=0.; if(dist<17.&&uTrackRect.z>1.){ const float e=.05; vec2 o=(a.m4.rg-.5)*.05; vec4 t=vec4(trackAt(P+o+vec2(e,0.)).r,trackAt(P+o-vec2(e,0.)).r,trackAt(P+o+vec2(0.,e)).r,trackAt(P+o-vec2(0.,e)).r);
    float near=max(max(t.x,t.y),max(t.z,t.w)); berm=saturate((near-a.press)*1.7-.25)*(1.-a.press); N=normalize(N+vec3(t.x-t.y,0.,t.z-t.w)*.42*(1.-dist/17.)); }

  // Relief near the camera: march the height of the leading layer. Fades out where two layers are equally strong and with distance.
  vec3 deep=vec3(uDepth[id.x],uDepth[id.y],uDepth[id.z]); float nv=dot(V,N), wall=0., relief=smoothstep(.02,.22,v.x-v.y)*(1.-smoothstep(uRelief.x*.55,uRelief.x,dist))*(1.-a.press*.6)*smoothstep(.10,.42,nv);
  if(relief>.01){
    float vn=max(nv,.20); vec3 Vt=V-N*nv; vec2 dir=spin(k.cs,vec2(dot(Vt,Tu),dot(Vt,Tv)))*(deep.x*relief/(vn*${TILE.toFixed(2)})); float lay=float(id.x), lod=max(0.,.5*log2(max(ga,gb)*size*size)-1.); const float piv=.55; // plain mip reads do for the march, only the final look-up is anisotropic
    float n=floor(mix(uRelief.y,min(6.,uRelief.y),vn)), st=1./n, t=st*fract(ign(gl_FragCoord.xy)+uFrame*.61803), pt=0., ph=1., skin=max(st*1.6,.10); bool hit=false;
    // Leaves are thin: a ray that is already well below an edge passes under it instead of smearing the edge downwards.
    for(float i=0.;i<=n;i++){ float d=(1.-t)-textureLod(uGC,vec3(uv+dir*(1.-t-piv),lay),lod).a; if(d<=0.){ if(d>-skin){ t=mix(t,pt,saturate(-d/max(max(ph,0.)-d,1e-4))); hit=true; break; } wall=.5; } pt=t; ph=d; t=min(t+st,1.); }
    wall*=relief; if(!hit) wall=max(wall,relief*.6);
    uv+=dir*(1.-t-piv);
  }

  // Three layers, weighted by mask strength plus height; the narrow band keeps whole leaves whole.
  // Only the leading colour is read with the costly filter for flat angles. The other reads take one plain sample at the level such a filter would pick; the picture is averaged over time anyway.
  float plain=max(0.,.5*log2(max(min(ga,gb),max(ga,gb)/16.)*size*size)+.5); vec3 reach=clamp(deep*9.,.18,.72), keep=vec3(1.,step(1e-3,v.y),step(1e-3,v.z)*smoothstep(0.,.1,v.z-rest)), sc=vec3(-9.);
  vec4 c0=textureGrad(uGC,vec3(uv,float(id.x)),gx,gy), c1=vec4(0.), c2=vec4(0.); sc.x=v.x+(c0.a-.5)*reach.x;
  if(v.y>1e-3){ c1=textureLod(uGC,vec3(uv,float(id.y)),plain); sc.y=v.y+(c1.a-.5)*reach.y; }
  if(v.z>1e-3){ c2=textureLod(uGC,vec3(uv,float(id.z)),plain); sc.z=v.z+(c2.a-.5)*reach.z-1.+keep.z; }
  vec3 band=vec3(tufted(id.x)?.17:.07,tufted(id.y)?.17:.07,tufted(id.z)?.17:.07), b=max(vec3(0.),sc-max(sc.x,max(sc.y,sc.z))+band)/band*keep; b/=max(b.x+b.y+b.z,1e-4);
  vec4 col=c0*b.x+c1*b.y+c2*b.z; vec3 alb=col.rgb; float hgt=col.a, leafy=(leafy_(id.x)?b.x:0.)+(leafy_(id.y)?b.y:0.)+(leafy_(id.z)?b.z:0.);
  float draw=ditherNoise(); vec4 det=textureLod(uGD,vec3(uv,float(draw<b.x?id.x:draw<b.x+b.y?id.y:id.z)),plain); // where layers meet every pixel takes the detail of one of them, the temporal filter mixes them
  nv=saturate(dot(N,V)); float ao=mix(det.b,1.,.55*pow(1.-nv,3.))*(1.-wall*.8), gloss=det.a; // a flat look hides the pits; rays that end inside a leaf edge look into the shade below it

  alb*=mix(1.,mix(.17,1.33,smoothstep(.12,.90,ao)),leafy*.62+.38)*mix(vec3(.64,.615,.62),vec3(.83,.765,.67),leafy); // dirt and shade collect in the gaps
  alb*=mix(vec3(1.),mix(vec3(1.10,1.07,1.02),vec3(.52,.53,.56),old),leafy*.8)*mix(vec3(1.),mix(vec3(.92,.96,1.0),vec3(1.07,1.0,.92),warm),.35+.5*leafy);
  alb*=broad*(mix(.84,.72,leafy)+mix(.32,.56,leafy)*patchy)*(1.+k.tone*.16);
  // Under the maples the leaves of the tile turn gold, orange and red. Rusty leaves of the tile become the deeper ones, pale ones stay brown, so every leaf keeps its outline.
  if(fallen>.01){ float rust=saturate(alb.r/max(alb.g,.004)*.8-.9), one=vnoise(P*17.)*.6+vnoise(P*41.+9.)*.4, h=saturate(fallHue+(rust-.5)*.24+(one-.5)*.5);
    alb=mix(alb,fallColour(h)*min(luma(alb)*6.,1.15),fallen*leafy*smoothstep(.10,.42,one+(patchy-.5)*.4)*.86); }
  // The lane: wheels polish the tracks and grind the leaves.
  alb*=mix(vec3(1.),vec3(.64,.575,.495),bare*(1.-leafy)); alb*=1.-track*mix(.36,.44,leafy); ao=mix(ao,1.,a.rut*.35); // damp brown earth, darker where it is rolled hard
  if(tarmac>.4&&P.y>PAVED.y){ vec2 l=roadLines(P); float worn=.62+.38*smoothstep(.22,.60,hgt*.5+a.m3.g*.5); vec3 paint=mix(vec3(.60,.58,.53),vec3(.60,.36,.055),l.y)*(.72+.4*hgt); float on=max(l.x,l.y)*worn*tarmac*(1.-leafy); alb=mix(alb,paint,on); gloss=mix(gloss,.75,on*.6); }
  // Tyre tracks: high grains stay dry, so the print breaks up at its edge.
  float print=smoothstep(.10,.72,a.press+(.5-hgt)*.55*step(.02,a.press)), skid=smoothstep(.08,.75,a.skid+(.5-hgt)*.5*step(.02,a.skid));
  alb*=1.-print*mix(.16,.30,leafy); alb=mix(alb,alb*vec3(.66,.62,.58),skid*.8); alb*=1.+berm*.20; ao=mix(ao,mix(ao,1.,.5),print)*(1.-berm*.15);

  // Water: a dark wet margin, then the mirror.
  float wetness=pool-(hgt-.5)*.08*(1.-smoothstep(6.,12.,dist))-leafy*.34, pud=smoothstep(.04,.12,wetness)*flat_*(1.-a.water); soak=max(soak,smoothstep(-.18,.02,wetness)*flat_*rainy);
  alb*=mix(1.,.46,soak*(1.-.12*leafy)); alb=max(mix(vec3(luma(alb)),alb,1.+.40*soak),0.); float rough=mix(.97,.42,gloss); rough=mix(rough,mix(.34,.36,leafy),soak*.85*smoothstep(.05,.9,soak));
  vec2 nn=(det.xy*2.-1.)*mix(1.15,.75,vis)*(1.-a.rut*.45)*(1.-a.press*.4), g=vec2(k.cs.x*nn.x+k.cs.y*nn.y,k.cs.x*nn.y-k.cs.y*nn.x); // turned back from the tile to the world
  vec3 wn=normalize(N*sqrt(max(1.-dot(g,g),.06))+normalize(Tu-N*dot(Tu,N))*g.x+normalize(Tv-N*dot(Tv,N))*g.y);
  if(pud>0.){
    alb=mix(alb,alb*vec3(.38,.34,.28),pud); ao=mix(ao,1.,pud); vec3 wnW=N;
    if(rainy>.55&&dist<14.){ float e=.012; float r0=ripples(P,uTime); wnW=normalize(N+vec3(r0-ripples(P+vec2(e,0.),uTime),0.,r0-ripples(P+vec2(0.,e),uTime))*.08*smoothstep(.55,1.,rainy)*(1.-dist/14.)); }
    wn=normalize(mix(wn,wnW,pud)); rough=mix(rough,.05,pud);
    // The core blurs ground reflections on purpose, a puddle needs a clear one: probe lookup corrected for its position.
    vec3 r=reflect(-V,wn); r.y=abs(r.y)+.02; vec3 o=vWP-uProbePos; float bq=dot(o,r), rad=16.; vec3 hit=length(o)<rad?o+r*(-bq+sqrt(max(bq*bq-dot(o,o)+rad*rad,0.))):r;
    hit.y=max(hit.y,.08*length(hit.xz)); // below the horizon the probe only holds the lane itself
    vec3 sky=envAt(hit,.8+dist*.04); float f=.02+.98*pow(1.-saturate(dot(V,wn)),5.); s.emissive=mix(vec3(luma(sky)),sky,.45)*vec3(.94,.93,.90)*f*pud; s.f0=mix(.04,.0,pud); // silt in the water takes the green out
  } else s.f0=mix(.028,.04,max(gloss*1.5,soak));
  s.sheen=mix(.45,.6,a.core)*(1.-soak)*(1.-pud); // dust and dry fibres catch the light at a flat angle
  s.albedo=alb; s.normal=wn; s.roughness=rough; s.ao=ao;
}
#endif`;

/** Material for the terrain. uRelief: reach in metres and steps of the relief, from the quality level. */
export function createGroundMaterial(uniforms, { disc = false } = {}) {
  const vertex = disc
    ? 'float groundHeight(vec2 p); void vertexObject(inout Vertex v){ vec2 p=v.pos.xz+uProbePos.xz; float e=1.; v.nrm=normalize(vec3(groundHeight(p-vec2(e,0.))-groundHeight(p+vec2(e,0.)),2.*e,groundHeight(p-vec2(0.,e))-groundHeight(p+vec2(0.,e)))); v.pos=vec3(p.x,groundHeight(p),p.y); }'
    : 'void vertexObject(inout Vertex v){ v.pos=terrainPoint(v.nrm); }';
  return createMaterial({ name: disc ? 'groundProbe' : 'ground', uniforms: { uRelief: { value: { x: 0.01, y: 1 } }, uDepth: { value: LAYER_DEPTH }, ...uniforms }, uniformsGLSL: GROUND_UNIFORMS, vertexDecl: disc ? '' : NODE, vertex, surface: BAKE_GLSL + WEIGHTS + SURFACE, defines: { RECEIVE_CAR_AO: 1, GROUND: 1 }, shadow: false, probe: disc });
}
