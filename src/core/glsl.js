// GLSL building blocks for all world materials.
const BASE = /* glsl */`
#define PI 3.14159265
#define saturate(x) clamp(x,0.,1.)
float sq(float x){ return x*x; }
float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 hash32(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float hash13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
`;
const HASHED = /* glsl */`
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }
float vnoise3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
// The same two functions out of a table of random numbers: one read instead of four or eight hashes. For everything that is drawn anew in every frame.
const TABLED = /* glsl */`
uniform highp sampler2D uNoise; uniform highp sampler3D uNoise3;
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(uNoise,(i+f+.5)/128.,0.).r; }
vec4 vnoise4(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise3,(i+f+.5)/32.,0.); } // four independent patterns at once
float vnoise3(vec3 p){ return vnoise4(p).r; }
`;
const REST = /* glsl */`
float fbm(vec2 p){ float s=0.,a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s+=a*vnoise(p); p=m*p; a*=.5; } return s; }
vec2 octEnc(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 e=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.); return e; }
vec3 octDec(vec2 e){ vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y); if(n.y<0.) n.xz=(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.); return normalize(n); }
vec3 envPack(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 srgb(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
`;
/** Exact patterns for baked textures. */
export const COMMON = BASE + HASHED + REST;
/** For materials and passes that carry the uniforms of globals.js. */
export const COMMON_LIVE = BASE + TABLED + REST;

/** Needs uTunnel and uLamps. */
export const INDOORS = /* glsl */`// How far inside the tunnel a place lies: 0 outside, 1 from thirty metres behind a portal on.
float indoors(vec3 p){ return uTunnel.w<=0.||abs(p.x-uTunnel.x)>uTunnel.w||p.y>uLamps.w?0.:smoothstep(0.,30.,min(p.z-uTunnel.y,uTunnel.z-p.z)); }
`;
export const GLOBAL_UNIFORMS = /* glsl */`
uniform float uTime, uPrevTime, uFrame, uWet, uEnvMips, uVisH, uSunSoft, uAOStrength, uCarOn, uMip;
uniform vec3 uCam, uSunDir, uSunCol, uGroundBounce, uLeafBounce;
uniform vec4 uRes, uVisRect, uGroundRect, uWind;
uniform mat4 uViewProj, uPrevViewProj, uCarInv; uniform vec4 uCarBox, uSight; // uSight: the car as the camera should see it, w: on
uniform vec4 uTunnel, uLamps; // see globals.js
vec2 besideCar(vec3 p){ return abs(p.xz-vec2(0.,uCarBox.y+uCarBox.z)*.5)-vec2(uCarBox.x,(uCarBox.y-uCarBox.z)*.5); } // metres beyond the flanks and the ends of the car, for a point in its own space
${INDOORS}`;

// Wind for foliage. bend: whole plant sway, flutter: leaf motion, phase decorrelates branches.
export const WIND = /* glsl */`
vec3 windOffset(vec3 wp, float bend, float flutter, float phase, float t){
  vec2 d=uWind.xy; float s=uWind.z;
  float gust=.55+.45*sin(dot(wp.xz,d)*.045-t*uWind.w*1.1+sin(dot(wp.xz,d.yx)*.021)*2.);
  float sway=sin(t*1.1+phase*6.283+dot(wp.xz,vec2(.13,.17)))*.5+sin(t*2.3+phase*17.)*.22;
  vec3 o=vec3(d.x,0.,d.y)*(gust*.7+sway*.6)*bend*s;
  float f=t*(5.+phase*3.);
  o+=vec3(sin(f+wp.x*2.1+phase*40.),sin(f*1.27+wp.z*2.7+phase*23.)*.8,cos(f*.91+wp.y*2.3+phase*31.))*flutter*s*(.35+gust);
  return o;
}`;

// Everything a fragment needs to be lit. PASS_LIGHT: once per pixel for the whole picture, what differs between surfaces comes from the buffer.
export const LIGHTING = /* glsl */`
#ifdef PASS_LIGHT
bool gLeaf=false, gCar=false, gGround=false; uniform samplerCube uEnvNear; uniform int uTaps;
#endif
uniform highp sampler2DShadow uShadowTex;
uniform highp sampler3D uVisTex;
uniform highp sampler3D uSunVisTex;
uniform samplerCube uEnv;
uniform sampler2D uAO;
uniform vec3 uSkySH[9];
uniform mat4 uShadowMat[3];
uniform vec4 uShadowInfo[3]; uniform vec4 uShadowPx;
uniform vec3 uHeadPos[2]; uniform vec3 uHeadDir, uHeadCol, uBrakePos, uBrakeCol, uLampCol;

struct Surface {
  vec3 albedo; vec3 normal; float roughness; float metallic; float f0;
  float ao;          // baked or texture occlusion
  vec3 trans;        // colour of light coming through (leaves), 0 = opaque
  float clearcoat; float ccRough; vec3 ccNormal;
  vec3 emissive;
  float sheen;       // soft grazing sheen (moss, cloth)
  float opacity;     // only for blend materials
};

// The reflection cubes hold tone-compressed light, so that bright gaps between leaves blend smoothly instead of forming hard squares.
vec3 envAt(vec3 d,float lod){
  #ifdef PASS_LIGHT
  vec3 c=gGround?textureLod(uEnvNear,d,lod).rgb:textureLod(uEnv,d,lod).rgb;
  #else
  vec3 c=textureLod(uEnv,d,lod).rgb;
  #endif
  return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
vec3 skyRadiance(vec3 n){ // smooth sky radiance towards n
  return max(vec3(0.),uSkySH[0]*.282095+.488603*(uSkySH[1]*n.y+uSkySH[2]*n.z+uSkySH[3]*n.x)
   +1.092548*(uSkySH[4]*n.x*n.y+uSkySH[5]*n.y*n.z+uSkySH[7]*n.x*n.z)+uSkySH[6]*.315392*(3.*n.z*n.z-1.)+uSkySH[8]*.546274*(n.x*n.x-n.y*n.y));
}
vec3 visCoord(vec3 wp,float relH){ return vec3((wp.xz-uVisRect.xy)/uVisRect.zw,sqrt(saturate(relH/uVisH))); }
vec4 skyVisSH(vec3 wp,float relH){ // rgb: linear term, a: constant term. Open field: a=.5, linear=(0,.5,0) in units of cosine irradiance
  vec4 t=texture(uVisTex,visCoord(wp,relH)); return vec4(t.xyz*2.-1.,t.w);
}
float visIrradiance(vec4 v,vec3 n){ return max(0.,v.w+dot(v.xyz,n)); }
float visRadiance(vec4 v,vec3 d){ return saturate(v.w+dot(v.xyz,d)*1.35); }

float cascadeShadow(int i,vec3 p,vec3 n,float rot,float soft){
  vec4 info=uShadowInfo[i]; 
  float graze=i==0?1.-saturate(dot(n,uSunDir)):0.; // where the sun only brushes the body, one shadow texel covers a long piece of it
  vec3 q=(uShadowMat[i]*vec4(p+n*info.z*(1.6+3.4*graze),1.)).xyz;
  float size=i==0?uShadowPx.z:uShadowPx.w, r=max(soft/(info.z*size),.75/size); float s=0.;
  float bias=(info.z*.7+soft*.55)*(1.+1.6*graze)/info.w;
  #if defined(PASS_LIGHT)
  int N=gLeaf?(uTaps+1)/2:uTaps;
  #elif defined(SCATTER)&&defined(HAS_ALPHA)
  const int N=(SHADOW_TAPS+1)/2; // the leaves are finer than the noise of fewer taps, and time averages it
  #else
  int N=i==0?(SHADOW_TAPS+1)/2:SHADOW_TAPS;
  #endif
  for(int k=0;k<N;k++){ float a=(float(k)+.5)/float(N), th=float(k)*2.39996+rot; vec2 o=vec2(cos(th),sin(th))*sqrt(a)*r;
    vec2 uv=clamp(q.xy+o,1.5/size,1.-1.5/size); s+=textureLod(uShadowTex,vec3((uv*size+info.xy)/uShadowPx.xy,q.z-bias*(.35+sqrt(a))),0.); }
  return s/float(N);
}
// Komorebi: gaps between leaves are too small for the shadow maps. Each one throws a soft round image of the sun, in loose groups that sway with the crowns.
float komorebi(vec3 p,float open){
  if(open>=.96) return 0.;
  vec3 a=normalize(vec3(uSunDir.z,0.,-uSunDir.x)), b=cross(uSunDir,a); vec2 u=vec2(dot(p,a),dot(p,b))+sin(uTime*vec2(.7,.9)+p.zx*.15)*.045;
  float group=smoothstep(.40,.72,vnoise(u*.31+3.)), f=smoothstep(.59,.75,vnoise(u*1.7)*.68+vnoise(u*4.1+11.)*.32);
  return mix(f,.17,smoothstep(28.,85.,distance(uCam,p)))*mix(.12,1.,group)*(1.-smoothstep(.72,.96,open))*.82;
}
float sunShadow(vec3 p,vec3 n,float relH,float open,vec2 px){
  float far=texture(uSunVisTex,visCoord(p,relH)).r;
  #ifdef PASS_PROBE
  return far;
  #else
  float rot=(ign(px)+uFrame*.61803)*6.28318;
  float w=1., s=0., own=1.;
  { vec3 q=(uShadowMat[0]*vec4(p,1.)).xyz; vec3 e=abs(q-.5)*2.; float k=1.-smoothstep(.86,.97,max(e.x,max(e.y,e.z*.98))); if(k>0.) own=mix(1.,cascadeShadow(0,p,n,rot,uSunSoft),k); } // car and small things, on top of the shade of the forest
  for(int i=1;i<3;i++){
    vec3 q=(uShadowMat[i]*vec4(p,1.)).xyz; vec3 e=abs(q-.5)*2.; float m=max(e.x,max(e.y,e.z*.98));
    float k=1.-smoothstep(.86,.97,m); if(k<=0.) continue;
    s+=w*k*cascadeShadow(i,p,n,rot,uSunSoft*(1.+float(i)*.7)); w*=1.-k; if(w<.01) break;
  }
  s+=w*far; if(uSunCol.x>1.) s=max(s,komorebi(p,open));
  return min(own,s)*(1.-smoothstep(.1,.6,indoors(p))); // the shadow maps end before a long tunnel does
  #endif
}
vec2 envBRDF(float r,float nv){ vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04); vec4 q=r*c0+c1; float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; return vec2(-1.04,1.04)*a+q.zw; }
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=max(r*r,.0016),a2=a*a; float nh=saturate(dot(n,h)),nl=saturate(dot(n,l)),nv=saturate(dot(n,v))+1e-4;
  float d=a2/(PI*sq(nh*nh*(a2-1.)+1.)); float k=a*.5; float g=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); return min(d*g,64.)*nl; }
// What lacquer and metal of the car mirror. The body stands above its own shade, so the ground below it is dim, and glowing autumn crowns only tint the paint instead of repainting it.
vec3 carMirror(vec3 c,vec3 r){ float l=luma(c), warm=saturate((c.r-c.b)/max(l*1.6,1e-3)); return mix(c,vec3(l)*vec3(.96,1.,1.07),.82*warm)*mix(.36,1.,smoothstep(-.42,.10,r.y)); }
vec3 fres(vec3 f0,float c){ return f0+(1.-f0)*pow(1.-c,5.); }

// Occlusion of the sky by the car body for points on the ground around it.
float carOcclusion(vec3 wp,vec3 n){
  if(uCarOn<.5) return 1.;
  vec3 p=(uCarInv*vec4(wp,1.)).xyz; if(abs(p.x)>4.||abs(p.z)>5.7||p.y>1.) return 1.;
  vec2 d=besideCar(p)+.10; float o=length(max(d,0.))+min(max(d.x,d.y),0.);
  float h=max(.16-p.y,.03);
  float under=1.-smoothstep(-.34,.86,o);           // directly below the floor
  float wide=.64*exp(-max(o,0.)*1.05)*saturate(1.2-p.y);  // the flank blocks half of the sky close to it
  float up=smoothstep(.18,1.25,-p.y); under*=1.-.80*up; wide*=1.-.75*up;   // in a jump the light comes back under the car
  return mix(1.,.02,under)*(1.-wide*(1.-under*.7));
}

float ssAO(vec2 px){ 
  #ifdef PASS_PROBE
  return 1.;
  #else
  return mix(1.,texture(uAO,px*uRes.zw).r,uAOStrength);
  #endif
}
vec3 aoTint(float ao,vec3 alb){ vec3 a=2.0404*alb-.3324,b=-4.7951*alb+.6417,c=2.7552*alb+.6903; return max(vec3(ao),((ao*a+b)*ao+c)*ao); }

vec3 headlights(vec3 wp,vec3 n,vec3 v,vec3 alb,float rough,vec3 trans){
  vec3 sum=vec3(0.);
  if(uHeadCol.x>0.) for(int i=0;i<2;i++){ vec3 d=wp-uHeadPos[i]; float r2=dot(d,d); vec3 l=d/sqrt(r2);
    float c=dot(l,uHeadDir); float up=l.y-uHeadDir.y; float cone=smoothstep(.72,.97,c)*(.25+.75*smoothstep(.09,-.02,up))+pow(max(c,0.),60.)*1.5*smoothstep(.12,.0,up);
    float a=cone/(1.+r2*.9); sum+=uHeadCol*a*((alb/PI)*saturate(dot(n,-l))+trans/PI*saturate(dot(n,l))*.7+.04*ggx(n,v,-l,max(rough,.25))); }
  if(uBrakeCol.x>0.){ vec3 d=wp-uBrakePos; float r2=dot(d,d); vec3 l=-d/sqrt(r2+1e-4); sum+=uBrakeCol*alb*saturate(dot(n,l)*.7+.3)/(1.+r2*2.2); }
  return sum;
}

// The shade of the car under a lamp of the tunnel, all in car space: the way from p towards the lamp meets the floor, the shoulders and the roof. The longer that way, the softer the edge.
float lampShade(vec3 p,vec3 l){
  #ifdef ENV_IS_PROBE
  const float inset=.16; // the car on itself: only what lies well below its skin
  #else
  const float inset=.05;
  #endif
  float s=1.;
  for(int i=0;i<3;i++){ float h=i==0?.24:i==1?.60:uCarBox.w-.08, t=(h-p.y)/max(l.y,.05), soft=.02+.07*t; if(t<=0.) continue; // the roof is shorter and narrower than the rest
    vec2 q=besideCar(p+l*t)+inset+.3+(i<2?vec2(0.):vec2(uCarBox.x*.36,(uCarBox.y-uCarBox.z)*.28)); s=min(s,smoothstep(-soft,soft,length(max(q,0.))+min(max(q.x,q.y),0.)-.3)); }
  return s;
}
// The lamps of the tunnel hang in two rows. The four closest ones light a place, those behind them and the pale walls fill the shade.
vec3 tunnelLight(vec3 wp,vec3 n,vec3 v,vec3 alb,float rough,vec3 trans,float ao){
  if(uTunnel.w<=0.||abs(wp.x-uTunnel.x)>uTunnel.w||wp.y>uLamps.w||wp.z<uTunnel.y-16.||wp.z>uTunnel.z+16.) return vec3(0.);
  vec3 sum=vec3(0.), p=(uCarInv*vec4(wp,1.)).xyz; float k=floor((wp.z-uTunnel.y)/uLamps.z-.5);
  #ifdef PASS_PROBE
  const bool shaded=false;
  #else
  bool shaded=uCarOn>.5&&all(lessThan(besideCar(p),vec2(2.)));
  #endif
  for(int i=0;i<4;i++){ float z=uTunnel.y+(k+.5+float(i>>1))*uLamps.z; if(z<uTunnel.y||z>uTunnel.z) continue; vec3 d=vec3(uTunnel.x+(float(i&1)*2.-1.)*uLamps.x,uLamps.y,z)-wp; float r2=dot(d,d); vec3 l=d/sqrt(r2);
    float a=(.3+.7*saturate(l.y))*(1.-smoothstep(.55,1.,abs(d.z)/uLamps.z))/(2.+r2); if(shaded) a*=lampShade(p,mat3(uCarInv)*l); sum+=a*(alb/PI*saturate(dot(n,l))+trans/PI*saturate(-dot(n,l))*.7+.04*ggx(n,v,l,max(rough,.22))); }
  return uLampCol*(sum+alb*ao*(.0042+.0012*n.y)*smoothstep(-16.,14.,min(wp.z-uTunnel.y,uTunnel.z-wp.z)));
}
// Highlights that run over the lacquer from lamp to lamp.
float tunnelGloss(vec3 wp,vec3 n,vec3 v,float rough){
  if(uTunnel.w<=0.||abs(wp.x-uTunnel.x)>uTunnel.w||wp.z<uTunnel.y-16.||wp.z>uTunnel.z+16.) return 0.;
  float sum=0., k=floor((wp.z-uTunnel.y)/uLamps.z-.5);
  for(int i=0;i<4;i++){ float z=uTunnel.y+(k+.5+float(i>>1))*uLamps.z; if(z<uTunnel.y||z>uTunnel.z) continue; vec3 d=vec3(uTunnel.x+(float(i&1)*2.-1.)*uLamps.x,uLamps.y,z)-wp; float r2=dot(d,d); sum+=(1.-smoothstep(.55,1.,abs(d.z)/uLamps.z))/(2.+r2)*min(ggx(n,v,d/sqrt(r2),rough),14.); }
  return sum;
}

// The last touch that does not depend on light: cleaner greens, and wetness that darkens and smooths porous surfaces.
void settle(inout Surface s){
  if(max(s.trans.r,s.trans.g)>.001&&s.albedo.g>s.albedo.r*.98) s.albedo*=vec3(1.,1.04,.92), s.trans*=vec3(1.,1.04,.92);
  #ifdef POROUS
  float wet=uWet*(1.-indoors(vWP))*saturate(s.normal.y*.7+.4); s.albedo*=mix(1.,.55,wet); s.roughness=mix(s.roughness,min(s.roughness,.32),wet*.8);
  #endif
}
vec3 shade(Surface s,vec3 wp,vec3 v,float relH,vec2 px){
  #ifndef PASS_LIGHT
  settle(s);
  #endif
  vec3 n=s.normal; float nv=saturate(dot(n,v)), day=1.-indoors(wp); // day: what the crowns scatter reaches nobody in a tunnel
  float calm=1.; // of the car only: how much of its gloss a pixel keeps where the surface turns away within that pixel
  #ifdef ENV_IS_PROBE
  { vec3 e=fwidth(n); calm=1./(1.+9.*max(dot(e,e)-.04,0.)); s.roughness=sqrt(sqrt(min(pow(s.roughness,4.)+min(dot(e,e)*.25,.10),1.))); } // edges thinner than a pixel would sparkle and break into dots
  #endif
  float sso=ssAO(px), ao=max(s.trans.r,max(s.trans.g,s.trans.b))>.001?s.ao*mix(1.,sso,.6):min(s.ao,sso); // leaf shade is already in the tree itself
  #if defined(PASS_LIGHT)
  float car=gCar?carOcclusion(wp,n):1.;
  #elif defined(RECEIVE_CAR_AO)
  float car=carOcclusion(wp,n);
  #else
  float car=1.;
  #endif
  vec4 vis=skyVisSH(wp+n*.25,relH+n.y*.25);
  vec3 f0=mix(vec3(s.f0),s.albedo,s.metallic), diff=s.albedo*(1.-s.metallic);
  // sky light: visible part of the sky, plus green light filtered by leaves, plus light bounced from the ground
  vec3 bent=normalize(vis.xyz+n*.35+vec3(0.,.25,0.)); vec3 sky=skyRadiance(bent);
  float vi=visIrradiance(vis,n); float open=saturate(vis.w*2.);
  // Gaps in the canopy: soft pools of light 3 to 8 metres wide, dark ground between them. The coarse volume is too smooth to hold them.
  vec2 pq=wp.xz+wp.y*vec2(.35,-.2); float pool=smoothstep(.30,.74,vnoise(pq*.17)*.62+vnoise(pq*.43+7.)*.38), dap=mix(1.,mix(.58,1.44,pool),(1.-smoothstep(.55,.95,open))*smoothstep(-.2,.5,n.y+.35));
  if(s.trans.x+s.trans.y<=0.) vi+=(1.-vi)*day*.30*smoothstep(.1,.9,n.y)*saturate(.3+vis.w*6.); // light that trickles through the crowns reaches the forest floor evenly, the coarse volume cannot hold it
  vec3 up=skyRadiance(vec3(0.,1.,0.));
  bool leaf=s.trans.x+s.trans.y>0.; float under=leaf?.48:1.75; // the ground collects light from every crown above it, a leaf deep in a crown hardly any
  vec3 E=sky*vi + up*uLeafBounce*day*under*(1.-open*.6)*(.6+.4*n.y) + up*uGroundBounce*open*(.5-.5*n.y);
  E*=dap; vec3 amb=E*diff*aoTint(ao,diff)*car;
  if(leaf){ float vb=visIrradiance(vis,-n); amb+=(sky*vb+up*uLeafBounce*day*.24)*s.trans*ao*car*dap; }
  // reflection
  vec3 r=reflect(-v,n); r=normalize(mix(r,n,s.roughness*s.roughness*.4));
  vec2 eb=envBRDF(s.roughness,nv);
  #ifdef ENV_IS_PROBE
  vec3 env=carMirror(envAt(r,s.roughness*uEnvMips*.9),r); float so=saturate(pow(nv+ao,exp2(-16.*s.roughness-1.))-1.+ao);
  #else
  float rv=visRadiance(vis,r); vec3 env=mix(up*uLeafBounce*.8,envAt(r,max(s.roughness*uEnvMips*.9,1.5)),max(smoothstep(.05,.85,rv),1.-day)); float so=saturate(pow(nv+ao,exp2(-16.*s.roughness-1.))-1.+ao)*car;
  #endif
  vec3 spec=env*(f0*eb.x+eb.y)*so*calm; if(leaf) spec*=.5; // a leaf is hidden by its neighbours from most of the sky it could mirror
  // sun
  float sh=sunShadow(wp,n,relH,open,px)*car; vec3 L=uSunDir; float nl=dot(n,L);
  vec3 sun=uSunCol*sh; vec3 dir=vec3(0.);
  if(nl>0.){ vec3 h=normalize(v+L); dir+=diff/PI*nl+fres(f0,saturate(dot(v,h)))*ggx(n,v,L,s.roughness)*(leaf?.22:calm); } // the waxy gloss of single leaves would turn whole sprays white
  dir+=s.trans/PI*saturate(.25-nl*.9)*1.1*(1.+1.6*pow(saturate(dot(-v,L)),6.));
  vec3 col=amb+spec+dir*sun+headlights(wp,n,v,diff,s.roughness,s.trans)+tunnelLight(wp,n,v,diff,s.roughness,s.trans,ao*car);
  if(s.sheen>0.) col+=E*s.sheen*pow(1.-nv,3.)*s.albedo*car*mix(1.,ao,.7);
  #ifdef CLEARCOAT
  vec3 cn=s.ccNormal; float cnv=saturate(dot(cn,v)); float cf=.04+.96*pow(1.-cnv,5.); cf*=s.clearcoat*calm; vec3 cr=reflect(-v,cn);
  vec3 jt=vec3(ign(px+uFrame*5.3),ign(px.yx+uFrame*3.7+19.),ign(px+uFrame*2.9+53.))-.5; float es=float(textureSize(uEnv,0).x), foot=length(fwidth(cr))*es*.52; vec3 ce=envAt(cr+jt*(3.4/es),clamp(log2(max(foot,1.)),max(s.ccRough*uEnvMips,.6),4.5)); /* where the body bends sharply one pixel sees a wide piece of the forest */ /* the jitter is averaged over time and hides the texels */ float sunny=saturate(luma(uSunCol)*.1); ce=carMirror(ce,cr)*mix(mix(.62,.34,sunny),1.85,smoothstep(.14,.85,luma(ce)/max(luma(up)+luma(uSunCol)*.10,1e-4))); /* lacquer: gaps of sky stand out hard against the dark forest, as in the video */ col=col*(1.-cf)+ce*cf*mix(1.,ao,.6);
  float bend=dot(fwidth(cn),fwidth(cn)), cra=sqrt(sqrt(min(pow(max(s.ccRough,.07),4.)+min(bend*.5,.12),1.))); col+=cf*(min(ggx(cn,v,L,cra),14.)*sun+uLampCol*tunnelGloss(wp,cn,v,max(cra,.10))); // seams and tight bends would break up into dots
  #endif
  return col+s.emissive;
}
`;

// What the geometry pass writes, 128 bits per pixel in ONE target. (With several targets Direct3D builds would translate every shader a second time at its first draw.)
//   x motion   y albedo, occlusion   z normal 2 x 12 bits, roughness   w kind, flag and what this kind needs
// kind: 0 sky and car (lit elsewhere), 1 plain (f0, metal, sheen), 2 leaf (light through it, f0), 3 glowing. flag: 1 receives contact shade of the car, 2 ground, 3 undergrowth
// Undergrowth keeps numbers for its own formula (see light.js) instead of colours: light through the leaf, f0, how open the place is, mirrored light.
export const TARGETS = /* glsl */`
layout(location=0) out highp uvec4 oG;
uint pack8(vec4 v){ uvec4 q=uvec4(saturate(v)*255.+.5); return q.x|(q.y<<8)|(q.z<<16)|(q.w<<24); }
uint packN(vec3 n,float r){ uvec2 e=uvec2((octEnc(n)*.5+.5)*4095.+.5); return e.x|(e.y<<12)|(uint(saturate(r)*255.+.5)<<24); }
void writeNothing(vec3 n,vec2 motion){ oG=uvec4(packHalf2x16(motion),0u,packN(n,0.),0u); }`;
export const SURFACE_OUT = /* glsl */`${TARGETS}
vec3 gUnder=vec3(0.);
void writeSurface(Surface s,vec2 motion){
  #if defined(UNDERGROWTH)
  const uint flag=3u;
  #elif defined(GROUND)
  const uint flag=2u;
  #elif defined(RECEIVE_CAR_AO)
  const uint flag=1u;
  #else
  const uint flag=0u;
  #endif
  float d=(fract(ign(gl_FragCoord.xy)+uFrame*.61803)-.5)/255.; vec3 t=saturate(s.trans), e=max(s.emissive,0.); float glow=max(e.r,max(e.g,e.b)); uint k, w; // the noise hides the steps of eight bits
  #ifdef UNDERGROWTH
  k=2u; w=uint(saturate(gUnder.x/1.6)*127.+.5)|(uint(saturate(s.f0/.16)*31.+.5)<<7)|(uint(saturate(gUnder.y)*127.+.5)<<12)|(uint(saturate(sqrt(gUnder.z)+d*.5)*511.+.5)<<19);
  #else
  if(glow>1e-3){ k=3u; uvec3 q=uvec3(e/glow*63.+.5); w=q.x|(q.y<<6)|(q.z<<12)|(uint(clamp(log2(glow*1024.)/16.*511.+.5+d*255.,0.,511.))<<18)|(t.r+t.g>1e-5?1u<<27:0u); } // equal steps of two percent from very dim to very bright
  else if(t.r+t.g>1e-5){ k=2u; uvec3 q=uvec3(saturate(sqrt(t)+d)*255.+.5); w=q.x|(q.y<<8)|(q.z<<16)|(uint(saturate(s.f0*8.)*15.+.5)<<24); }
  else { k=1u; uvec3 q=uvec3(saturate(vec3(s.f0*8.,s.metallic,s.sheen))*255.+.5); w=q.x|(q.y<<8)|(q.z<<16); }
  #endif
  oG=uvec4(packHalf2x16(motion),pack8(vec4(sqrt(saturate(s.albedo))+d,s.ao)),packN(normalize(s.normal),max(s.roughness,.03)),w|(k<<30)|(flag<<28));
}`;
/** The way back, for the passes after the geometry. */
export const SURFACE_IN = /* glsl */`uniform highp usampler2D tG;
vec4 open8(uint v){ return vec4(uvec4(v,v>>8,v>>16,v>>24)&255u)/255.; }
vec3 openN(uint v){ return octDec(vec2(uvec2(v,v>>12)&4095u)/4095.*2.-1.); }
`;
