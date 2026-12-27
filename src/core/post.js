// Screen-space passes: ambient occlusion, atmosphere, temporal upsampling, motion blur, depth of field, bloom, exposure, final grade.
// The finished picture has two to four times more pixels than are drawn. So everything soft is worked out smaller, and only three passes run at
// the full size: the temporal filter, compose (which lays blur and mist over its picture) and the grade.
import * as THREE from 'three';
import { G } from './globals.js';
import { INDOORS } from './glsl.js';
import { Pass, rt, SLIM } from './pass.js';

// uLens: device depth to metres. uRay: place in the picture times uRay.xy plus uRay.zw, times metres = view space.
const LENS = 'uniform vec2 uLens; uniform vec4 uRay; float linZ(float d){ return uLens.y/(d*2.-1.+uLens.x); } vec3 viewAt(vec2 u,float z){ return vec3((u*uRay.xy+uRay.zw)*z,-z); }';
const NEAREST = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };

export class Post {
  constructor() {
    const t = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() }); this.invProj = { value: new THREE.Matrix4() }; this.proj = { value: new THREE.Matrix4() }; this.view = { value: new THREE.Matrix4() }; this.invViewProj = { value: new THREE.Matrix4() };
    this.lens = v2(); this.ray = { value: new THREE.Vector4() }; this.out = v2(); this.jit = v2(); this.shutter = { value: 0 }; // shutter: share of the motion of one frame that is smeared
    this.shared = { uView: this.view, uFrame: G.uFrame, uRes: G.uRes, uLens: this.lens, uRay: this.ray, uOut: this.out, uJit: this.jit, uShutter: this.shutter };
    this.settings = { ao: true, aoRadius: 0.75, motionBlur: 0.34, dof: null, bloom: 0.045, volumetric: true, grain: 0.028, vignette: 0.32, sharpen: 0.35, saturation: 1.06, contrast: 1.21, exposure: 1, autoExposure: 0.66 };

    // Metres at half size in full precision: occlusion compares neighbours that are millimetres apart. Texel p stands for the drawn pixel 2p+1.
    this.half = new Pass('halfz', `uniform highp sampler2D tDepth; uniform vec4 uRes; ${LENS} void main(){ o=vec4(linZ(texelFetch(tDepth,min(ivec2(gl_FragCoord.xy)*2+1,ivec2(uRes.xy)-1),0).r)); }`, { ...this.shared, tDepth: t() });
    this.gtao = new Pass('gtao', `uniform highp sampler2D tZ; uniform sampler2D tPre; uniform mat4 uView; uniform vec4 uRes; uniform float uFrame,uRadius,uFocal; ${LENS}
      float arc(float h,float n){ return .25*(-cos(2.*h-n)+cos(n)+2.*h*sin(n)); }
      vec3 at(ivec2 p){ return viewAt((vec2(p)*2.+1.5)*uRes.zw,texelFetch(tZ,p,0).r); }
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=textureSize(tZ,0)-1; vec3 P=at(p); vec2 nn=texelFetch(tPre,min(p*2+1,ivec2(uRes.xy)-1),0).xy*2.-1.; if(-P.z>600.){ o=vec4(1.,6e4,0.,0.); return; }
        vec3 V=normalize(-P), N=normalize(mat3(uView)*octDec(nn)); P+=N*.002*-P.z;
        float px=clamp(uRadius*uFocal/-P.z,1.5,55.);
        vec2 fc=gl_FragCoord.xy; float n1=fract(ign(fc)+uFrame*.61803), n2=fract(ign(fc+37.)+uFrame*.7548777); float vis=0.; const int SL=2, ST=4;
        for(int s=0;s<SL;s++){ float phi=(float(s)+n1)*PI/float(SL); vec2 om=vec2(cos(phi),sin(phi)); vec3 dv=vec3(om,0.), od=normalize(dv-V*dot(dv,V)), ax=normalize(cross(od,V)); vec3 pn=N-ax*dot(N,ax); float pl=length(pn)+1e-5;
          float n=sign(dot(od,pn))*acos(clamp(dot(pn,V)/pl,-1.,1.)); float lowA=cos(n+PI*.5), lowB=cos(n-PI*.5), c2=lowA, c1=lowB; // c2: horizon on the side of +om, open down to the surface itself
          for(int j=0;j<ST;j++){ float t=(float(j)+n2)/float(ST); t=t*t+.012; vec2 off=om*t*px;
            vec3 A=at(clamp(ivec2(floor(fc+off)),ivec2(0),m))-P, B=at(clamp(ivec2(floor(fc-off)),ivec2(0),m))-P; float la=length(A), lb=length(B);
            // Leaves and twigs are thin: what lies far in front of the point (seen from the camera) hides little of its sky.
            float ta=length(vec3(A.xy,A.z*(A.z>0.?3.2:1.))), tb=length(vec3(B.xy,B.z*(B.z>0.?3.2:1.)));
            float wa=saturate(1.3-1.3*ta/uRadius), wb=saturate(1.3-1.3*tb/uRadius);
            c2=max(c2,mix(lowA,dot(A,V)/la,wa)); c1=max(c1,mix(lowB,dot(B,V)/lb,wb)); }
          float h2=n+min(acos(clamp(c2,-1.,1.))-n,PI*.5), h1=n+max(-acos(clamp(c1,-1.,1.))-n,-PI*.5);
          vis+=pl*(arc(h1,n)+arc(h2,n)); }
        o=vec4(vis/float(SL),-P.z,nn); }`, { ...this.shared, tZ: t(), tPre: t(), uRadius: { value: 1.1 }, uFocal: { value: 1 } });
    // To full size: only half size texels on the same plane with the same direction count, so a leaf never shares its shade with the soil below.
    // Every other texel of a 4 x 4 field, the other half in the next frame.
    this.aoBlur = new Pass('aoblur', `uniform sampler2D tAO,tMove,tPre; uniform mat4 uView; uniform vec4 uRes; uniform float uFrame; ${LENS}
      void main(){ ivec2 fc=ivec2(gl_FragCoord.xy); float z=1./texelFetch(tMove,fc,0).z; if(z>600.){ o=vec4(1.); return; }
        ivec2 n=textureSize(tAO,0)-1; vec2 p=(vec2(fc)-1.)*.5, b=floor(p); vec3 N=octDec(texelFetch(tPre,fc,0).xy*2.-1.), Nv=mat3(uView)*N, P=viewAt(uv,z); float s=0., w=0., flat_=1./(.012+z*.0025), deep=1./(.15+z*.06); int odd=fc.x+fc.y+int(uFrame);
        for(int i=0;i<8;i++){ int y=i>>1; vec2 c=b+vec2(((i&1)<<1)+((y+odd)&1)-1,y-1), q=c-p; vec4 a=texelFetch(tAO,clamp(ivec2(c),ivec2(0),n),0); vec3 Q=viewAt((c*2.+1.5)*uRes.zw,a.y);
          float d=saturate(dot(N,octDec(a.zw))); d*=d; float e=exp(-dot(q,q)*.32-abs(dot(Q-P,Nv))*flat_-abs(a.y-z)*deep)*d*d*d+1e-5; s+=e*a.x; w+=e; }
        o=vec4(s/w); }`, { ...this.shared, tAO: t(), tMove: t(), tPre: t() });

    // light scattered by the air, marched through the sky visibility volume (gives shafts and dark forest interior)
    const vol = { uVisTex: G.uVisTex, uSunVisTex: G.uSunVisTex, uGroundTex: G.uGroundTex, uVisRect: G.uVisRect, uGroundRect: G.uGroundRect, uVisH: G.uVisH, uSunDir: G.uSunDir, uSunCol: G.uSunCol, uCam: G.uCam, uFogDensity: G.uFogDensity, uFogHeight: G.uFogHeight, uFogCol: G.uFogCol, uFogBase: G.uFogBase, uShadowTex: G.uShadowTex, uShadowMat: G.uShadowMat, uShadowInfo: G.uShadowInfo, uShadowPx: G.uShadowPx, uTunnel: G.uTunnel, uLamps: G.uLamps };
    this.volume = new Pass('volume', `uniform highp sampler2D tZ; uniform sampler2D uGroundTex; uniform highp sampler3D uVisTex,uSunVisTex; uniform highp sampler2DShadow uShadowTex; uniform mat4 uView,uShadowMat[3]; uniform vec4 uRes,uVisRect,uGroundRect,uShadowInfo[3],uShadowPx; uniform float uVisH,uFrame,uFogDensity,uFogHeight,uFogBase; uniform vec3 uSunDir,uSunCol,uCam,uFogCol; uniform vec4 uTunnel,uLamps; ${INDOORS} ${LENS}
      void main(){ ivec2 px=ivec2(gl_FragCoord.xy); float z=texelFetch(tZ,px,0).r; vec3 rd=viewAt((vec2(px)*2.+1.5)*uRes.zw,z)*mat3(uView); float len=length(rd); rd/=len; if(z>600.) len=900.;
        float mu=dot(rd,uSunDir); float g=.62; float ph=.25/PI*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.8+.25/PI*.2;
        float L=min(len,150.); const int N=12; float T=1.; vec3 S=vec3(0.); float j=fract(ign(gl_FragCoord.xy)+uFrame*.61803); float t0=0.;
        for(int i=0;i<N;i++){ float f=(float(i)+1.)/float(N); float t1=L*f*f; float dt=t1-t0; float t=t0+dt*j; vec3 p=uCam+rd*t; vec2 g2=(p.xz-uGroundRect.xy)/uGroundRect.zw; float h=max(p.y-textureLod(uGroundTex,g2,0.).r,0.);
          float den=uFogDensity*mix(.10,1.,smoothstep(6.,55.,t))*(.35+.65*exp(-h/uFogHeight*2.))*exp(-max(p.y-uFogBase,0.)/140.); vec3 vc=vec3((p.xz-uVisRect.xy)/uVisRect.zw,sqrt(saturate(h/uVisH))); float sv=textureLod(uSunVisTex,vc,0.).r; float av=textureLod(uVisTex,vc,0.).a*2.;
          vec3 s1=(uShadowMat[1]*vec4(p,1.)).xyz; if(all(lessThan(abs(s1-.5),vec3(.48)))) sv=min(sv*1.6,1.)*textureLod(uShadowTex,vec3((clamp(s1.xy,.002,.998)*uShadowPx.w+uShadowInfo[1].xy)/uShadowPx.xy,s1.z-.002),0.);
          vec3 e=uSunCol*ph*sv*2.2+uFogCol*(.06+.94*av); den*=1.-.96*indoors(p); float a=1.-exp(-den*dt); S+=T*a*e; T*=1.-a; t0=t1; }
        if(len>L){ float a=1.-exp(-(1.-.94*indoors(uCam+rd*L)*step(1e-3,indoors(uCam+rd*len)))*uFogDensity*.55*(len-L)*exp(-max(uCam.y+rd.y*L-uFogBase,0.)/140.)/(1.+max(rd.y,0.)*18.)); S+=T*a*(uFogCol+uSunCol*ph*.7); T*=1.-a; }
        o=vec4(S,T); }`, { ...this.shared, ...vol, tZ: t() });
    // The temporal filter compares colours in a compressed space of brightness and tint. It reads each drawn pixel many times, so the picture is turned into that space here, once.
    const TINT = /* glsl */`vec3 toY(vec3 c){ c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
      vec3 fromY(vec3 c){ c=max(vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z),0.); return c/max(1.-max(c.r,max(c.g,c.b)),1e-4); }`;
    this.atmos = new Pass('atmos', `uniform sampler2D tCol,tVol,tMove; uniform highp sampler2D tZ; uniform float uAir; ${TINT}
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 c=texelFetch(tCol,p,0).rgb; if(uAir>.5){ float k=texelFetch(tMove,p,0).z, z=1./k, w=0.; vec4 s=vec4(0.); ivec2 b=(p-1)>>1, m=textureSize(tVol,0)-1; vec2 f=vec2((p-1)&1)*.5;
          for(int i=0;i<4;i++){ ivec2 e=ivec2(i&1,i>>1), q=clamp(b+e,ivec2(0),m); float x=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.01)/(.02+abs(texelFetch(tZ,q,0).r-z)*k); s+=texelFetch(tVol,q,0)*x; w+=x; } s/=w; c=c*s.a+s.rgb; }
        o=vec4(toY(c),1.); }`, { ...this.shared, tCol: t(), tVol: t(), tMove: t(), tZ: t(), uAir: { value: 1 } });

    // Temporal upsampling. Every frame draws other places inside the pixels, so over some frames each finished pixel gets samples of its own. A sample counts by how close it
    // lies to the finished pixel, measured in finished pixels: that is what makes the picture as sharp as the screen and not as soft as the drawn one.
    // uKernel: how fast that weight falls (narrow, wide), in drawn pixels. The wide one is for places without a usable past. Alpha of the history: how much a pixel has collected.
    // The five closest drawn pixels do: their corners add nothing, and thin outlines even get clearer without them. Written out, because a vector read with a computed index is slow on some cards.
    this.taa = new Pass('taa', `uniform sampler2D tCol,tHist,tMove; uniform vec4 uRes; uniform vec2 uOut,uJit,uKernel; uniform float uReset; ${TINT}
      vec4 hist(vec2 u){ vec2 p=u*uOut, c=floor(p-.5)+.5, f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f); vec2 w12=w1+w2, p0=(c-1.)/uOut, p3=(c+2.)/uOut, p12=(c+w2/w12)/uOut;
        vec4 mid=textureLod(tHist,p12,0.); vec4 w=vec4(w12.x*w0.y,w0.x*w12.y,w3.x*w12.y,w12.x*w3.y); float m=w12.x*w12.y;
        vec3 r=mid.rgb*m+textureLod(tHist,vec2(p12.x,p0.y),0.).rgb*w.x+textureLod(tHist,vec2(p0.x,p12.y),0.).rgb*w.y+textureLod(tHist,vec2(p3.x,p12.y),0.).rgb*w.z+textureLod(tHist,vec2(p12.x,p3.y),0.).rgb*w.w; return vec4(max(r/(m+dot(w,vec4(1.))),0.),mid.a); }
      void main(){ vec2 p=uv*uRes.xy+uJit, i0=floor(p), f=p-i0-.5; ivec2 ip=ivec2(i0), mx=ivec2(uRes.xy)-1; vec2 vel=texelFetch(tMove,clamp(ip,ivec2(0),mx),0).xy, hu=uv-vel; float speed=saturate(length(vel*uOut)*.2);
        vec3 dx=vec3(-1.,0.,1.)-f.x, dy=vec3(-1.,0.,1.)-f.y; dx*=dx; dy*=dy; float kn=uKernel.x*mix(1.,.7,speed), kw=uKernel.y*mix(1.,2.2,speed); vec3 nx=exp(-kn*dx), ny=exp(-kn*dy), wx=exp(-kw*dx), wy=exp(-kw*dy);
        vec3 near=vec3(0.), m1=vec3(0.), m2=vec3(0.), c; float full=0., all=0.;
        #define TAP(X,Y,N,W) c=texelFetch(tCol,clamp(ip+ivec2(X,Y),ivec2(0),mx),0).rgb; near+=c*(N); full+=N; m1+=c*(W); m2+=c*c*(W); all+=W;
        TAP(0,0,nx.y*ny.y,wx.y*wy.y) TAP(-1,0,nx.x*ny.y,wx.x*wy.y) TAP(1,0,nx.z*ny.y,wx.z*wy.y) TAP(0,-1,nx.y*ny.x,wx.y*wy.x) TAP(0,1,nx.y*ny.z,wx.y*wy.z)
        float hit=mix(.06,1.,nx.y*ny.y); near/=full; m1/=all; m2/=all; vec3 sd=sqrt(max(m2-m1*m1,0.)); // hit: how close the best sample came
        if(uReset>.5||any(lessThan(hu,vec2(0.)))||any(greaterThan(hu,vec2(1.)))){ o=vec4(fromY(m1),.3); return; }
        vec4 past=hist(hu); vec3 h=toY(past.rgb), ex=sd*mix(2.4,1.3,speed)+1e-4, dv=(h-m1)/ex; float out_=max(abs(dv.x),max(abs(dv.y),abs(dv.z))); vec3 hc=out_>1.?m1+(h-m1)/out_:h; // what the past shows has to fit to its surroundings of today
        float most=mix(14.,2.4,speed), have=min(past.a,most)*(1.-.7*saturate((out_-1.)*.45)), a=hit/(have+hit); vec3 cur=mix(m1,near,smoothstep(.4,1.,have/most));
        float wc=a/(1.+cur.x), wh=(1.-a)/(1.+hc.x); o=vec4(fromY((cur*wc+hc*wh)/(wc+wh)),have+hit); }`, { ...this.shared, tCol: t(), tHist: t(), tMove: t(), uKernel: { value: new THREE.Vector2(2.4, 1.2) }, uReset: { value: 1 } });

    this.tileMax = new Pass('tilemax', `uniform sampler2D tMove; uniform vec2 uTiles; void main(){ vec2 best=vec2(0.); float bl=-1.; for(int y=0;y<6;y++) for(int x=0;x<6;x++){ vec2 v=textureLod(tMove,uv+((vec2(x,y)+.5)/6.-.5)/uTiles,0.).xy; float l=dot(v,v); if(l>bl){ bl=l; best=v; } } o=vec4(best,0.,1.); }`, { tMove: t(), uTiles: v2() });
    this.neighMax = new Pass('neighmax', `uniform sampler2D tT; uniform vec2 uTiles; void main(){ vec2 best=vec2(0.); float bl=-1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 v=textureLod(tT,uv+vec2(x,y)/uTiles,0.).xy; float l=dot(v,v); if(l>bl){ bl=l; best=v; } } o=vec4(best,0.,1.); }`, { tT: t(), uTiles: v2() });
    // Motion blur at half size: what is smeared has no finer detail anyway. Alpha is the share that came from elsewhere, compose lays it over the sharp picture.
    this.mblur = new Pass('mblur', `uniform sampler2D tCol,tMove,tN; uniform vec4 uRes; uniform vec2 uOut,uTiles,uJit; uniform float uShutter,uFrame;
      float cone(float d,float v){ return saturate(1.-d/max(v,1e-4)); } float cyl(float d,float v){ return 1.-smoothstep(.95*v,1.05*v,d); }
      void main(){ float n=fract(ign(gl_FragCoord.xy)+uFrame*.61803)-.5; vec2 vm=textureLod(tN,uv+vec2(n,ign(gl_FragCoord.yx+11.)-.5)*.6/uTiles,0.).xy*uShutter*uOut; float lm=length(vm); if(lm<.8){ o=vec4(0.); return; } float cap=uOut.y*.042; if(lm>cap){ vm*=cap/lm; lm=cap; }
        ivec2 mx=ivec2(uRes.xy)-1; vec4 m=texelFetch(tMove,clamp(ivec2(uv*uRes.xy+uJit),ivec2(0),mx),0); float zc=1./m.z, lc=clamp(m.w*uShutter,.5,cap); int N=int(clamp(ceil(lm/3.5),3.,14.));
        float w0=1./max(lc,1.)*1.2*float(N)/18., w=0.; vec3 s=vec3(0.);
        for(int i=0;i<N;i++){ float t=mix(-1.,1.,(float(i)+n+1.)/float(N+1)); vec2 off=vm*t*.5; vec2 q=uv+off/uOut; if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) continue; float dl=length(off); vec4 e=texelFetch(tMove,clamp(ivec2(q*uRes.xy+uJit),ivec2(0),mx),0); float ls=clamp(e.w*uShutter,.5,cap)*.5; float lcc=lc*.5; float k=max(.04*zc,.05);
          float ze=1./e.z, f=saturate(1.-(ze-zc)/k), b=saturate(1.-(zc-ze)/k); float a=f*cone(dl,ls)+b*cone(dl,lcc)+cyl(dl,ls)*cyl(dl,lcc)*2.; w+=a; s+=a*textureLod(tCol,q,0.).rgb; }
        o=w>0.?vec4((s+w0*textureLod(tCol,uv,0.).rgb)/(w+w0),1.)*(w/(w+w0))*smoothstep(.8,5.,lm):vec4(0.); }`, { ...this.shared, tCol: t(), tMove: t(), tN: t(), uTiles: v2() }); // a smear of two or three pixels would only cost sharpness here
    // Depth and speed exist only at render size and are shifted by the jitter. Where something slow stands before the rushing background (the car), its share of the pixel is
    // taken from the closest samples: the background is blurred on its own and the smooth edge of the finished picture is laid over it.
    this.compose = new Pass('compose', `uniform sampler2D tCol,tBlur,tMove; uniform vec2 uJit; uniform vec4 uRes; uniform float uShutter;
      void main(){ o=vec4(texelFetch(tCol,ivec2(gl_FragCoord.xy),0).rgb,1.); if(uShutter<=0.) return; vec2 p=uv*vec2(textureSize(tBlur,0))-.5, f=fract(p); ivec2 b=ivec2(floor(p)), m=textureSize(tBlur,0)-1; vec4 s=vec4(0.); float least=1.;
        for(int i=0;i<4;i++){ ivec2 e=ivec2(i&1,i>>1); vec4 t=texelFetch(tBlur,clamp(b+e,ivec2(0),m),0); least=min(least,t.a); s+=t*(e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y); }
        if(s.a<=.002) return; float own=smoothstep(1.,4.,textureLod(tMove,uv+uJit*uRes.zw,0.).w*uShutter); // least: something fast smears over what stands still behind it
        o.rgb=mix(o.rgb,s.rgb/s.a,max(least,own*min(1.,s.a*6.))); }`, { ...this.shared, tCol: t(), tBlur: t(), tMove: t() });

    this.dof = new Pass('dof', `uniform sampler2D tCol; uniform highp sampler2D tDepth; uniform vec2 uOut; uniform float uFocus,uAperture,uFrame; ${LENS}
      float coc(float z){ return clamp(uAperture*(z-uFocus)/max(z,.05)*uOut.y*.012,-uOut.y*.02,uOut.y*.02); }
      void main(){ float z=linZ(textureLod(tDepth,uv,0.).r), c=coc(z); vec3 s=textureLod(tCol,uv,0.).rgb; float w=1.; const int N=48; float rot=ign(gl_FragCoord.xy)*6.283; float R=uOut.y*.02;
        for(int i=0;i<N;i++){ float r=sqrt((float(i)+.5)/float(N)), a=float(i)*2.39996+rot; vec2 off=vec2(cos(a),sin(a))*r*R; vec2 q=uv+off/uOut; float zs=linZ(textureLod(tDepth,q,0.).r), cs=coc(zs); float ac=abs(cs); if(zs>z) ac=min(ac,abs(c)*1.2); float k=smoothstep(r*R-1.,r*R+1.,ac); k/=max(ac*ac*.12,1.); vec3 sc=textureLod(tCol,q,0.).rgb; s+=min(sc,vec3(24.))*k*6.; w+=k*6.; } o=vec4(s/w,1.); }`, { ...this.shared, tCol: t(), tDepth: t(), uFocus: { value: 5 }, uAperture: { value: 1 } });

    this.down = new Pass('down', `uniform sampler2D tS; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 q){ vec3 c=textureLod(tS,uv+q*uPx,0.).rgb; return min(c,vec3(40.)); }
      void main(){ vec3 a=s(vec2(-1,-1)),b=s(vec2(1,-1)),c=s(vec2(-1,1)),d=s(vec2(1,1)),e=s(vec2(0)); vec3 r; if(uFirst>.5){ float wa=1./(1.+luma(a)),wb=1./(1.+luma(b)),wc=1./(1.+luma(c)),wd=1./(1.+luma(d)),we=1./(1.+luma(e)); r=(a*wa+b*wb+c*wc+d*wd+e*we*2.)/(wa+wb+wc+wd+we*2.); } else r=(a+b+c+d)*.2+e*.2; o=vec4(r,1.); }`, { tS: t(), uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.up = new Pass('up', `uniform sampler2D tS,tB; uniform vec2 uPx; uniform float uMix; void main(){ vec3 r=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) r+=textureLod(tS,uv+vec2(x,y)*uPx,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.; o=vec4(mix(textureLod(tB,uv,0.).rgb,r,uMix),1.); }`, { tS: t(), tB: t(), uPx: { value: new THREE.Vector2() }, uMix: { value: 0.62 } });
    this.expo = new Pass('expo', `uniform sampler2D tS,tPrev; uniform float uRate; void main(){ float s=0.,w=0.; for(int y=0;y<12;y++) for(int x=0;x<12;x++){ vec2 q=(vec2(x,y)+.5)/12.; float k=exp(-dot(q-vec2(.5,.45),q-vec2(.5,.45))*3.5); s+=k*log2(max(luma(textureLod(tS,q,0.).rgb),1e-4)); w+=k; } float l=s/w; float p=texelFetch(tPrev,ivec2(0),0).r; o=vec4(uRate>=1.?l:mix(p,l,uRate)); }`, { tS: t(), tPrev: t(), uRate: { value: 1 } });

    // The grade works on one colour per pixel. Sharpening comes first, in a space where equal steps look about equal, so that the costly tone curve runs once and not for every neighbour.
    this.final = new Pass('final', `uniform sampler2D tCol,tBloom,tExpo; uniform highp sampler2D uNoise; uniform vec2 uOut; uniform float uFrame,uBloom,uExposure,uAuto,uGrain,uVig,uSharp,uSat,uCon,uFade; uniform vec3 uTintLo,uTintHi;
      const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
      const mat3 AI=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
      vec3 agx(vec3 c){ c=A*max(c,0.); c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/16.5; vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        float l=luma(c); c=pow(max(c,0.),vec3(1.12*uCon)); c=mix(vec3(luma(c)),c,1.28*uSat); return clamp(AI*c,0.,1.); }
      float ex; vec3 squeeze(vec3 c){ c=max(c,0.)*ex; return sqrt(c/(1.+max(c.r,max(c.g,c.b)))); }
      vec3 g(ivec2 q){ return squeeze(texelFetch(tCol,clamp(q,ivec2(0),ivec2(uOut)-1),0).rgb); }
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy); ex=uExposure*exp2(-(texelFetch(tExpo,ivec2(0),0).r+2.6)*uAuto); vec3 c=mix(texelFetch(tCol,p,0).rgb,textureLod(tBloom,uv,0.).rgb,uBloom);
        if(uSharp>0.){ vec3 e0=squeeze(c),n=g(p+ivec2(0,1)),s=g(p-ivec2(0,1)),e=g(p+ivec2(1,0)),w=g(p-ivec2(1,0)); vec3 mn=min(e0,min(min(n,s),min(e,w))),mx=max(e0,max(max(n,s),max(e,w))); vec3 am=sqrt(saturate(min(mn,1.-mx)/max(mx,1e-3))); float k=-uSharp*.19*min(am.r,min(am.g,am.b)); c=clamp((e0+(n+s+e+w)*k)/(1.+4.*k),0.,.999); c*=c; c/=max(1.-max(c.r,max(c.g,c.b)),.002); } else c*=ex;
        c=agx(c); float l=luma(c); c*=mix(uTintLo,uTintHi,smoothstep(0.,.75,l));
        vec2 q=(uv-.5)*vec2(uOut.x/uOut.y,1.)/1.2; c*=1.-uVig*smoothstep(.12,1.05,dot(q,q)*1.35);
        vec4 r=texelFetch(uNoise,(p+ivec2(uFrame*vec2(37.,59.)))&127,0); c+=(r.x+r.y-1.)*uGrain*(1.-l*.75)*.7; c*=uFade; o=vec4(c+(r.z-.5)/255.,1.); }`,
    { ...this.shared, uNoise: G.uNoise, tCol: t(), tBloom: t(), tExpo: t(), uBloom: { value: 0.04 }, uExposure: { value: 1 }, uAuto: { value: 0.5 }, uGrain: { value: 0.03 }, uVig: { value: 0.3 }, uSharp: { value: 0.3 }, uSat: { value: 1 }, uCon: { value: 1 }, uFade: { value: 1 }, uTintLo: { value: new THREE.Vector3(1, 1, 1) }, uTintHi: { value: new THREE.Vector3(1, 1, 1) } });
    this.exp = [rt(1, 1, { type: THREE.FloatType, ...NEAREST }), rt(1, 1, { type: THREE.FloatType, ...NEAREST })]; this.ei = 0;
  }
  /** Follows the lens of the frame. projection: with the jitter of this frame in it. */
  aim(projection) {
    const e = projection.elements; this.lens.value.set(e[10], e[14]); this.ray.value.set(2 / e[0], 2 / e[5], (e[8] - 1) / e[0], (e[9] - 1) / e[5]); this.gtao.u.uFocal.value = e[5] * 0.25 * G.uRes.value.y;
  }
  resize(w, h, W, H) { // internal and output size
    for (const k of ['rZ', 'rAO', 'rAO2', 'rVol', 'rAtm', 'rTile', 'rNeigh', 'rMB', 'rOut', 'rDof']) { this[k]?.dispose(); this[k] = null; } this.hist?.forEach(r => r.dispose()); this.mips?.forEach(m => { m.a.dispose(); m.b.dispose(); });
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), HW = Math.ceil(W / 2), HH = Math.ceil(H / 2);
    this.rZ = rt(hw, hh, { ...NEAREST, format: THREE.RedFormat, type: THREE.FloatType }); this.rAO = rt(hw, hh, NEAREST); this.rAO2 = rt(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType }); this.rVol = rt(hw, hh); this.rAtm = rt(w, h, NEAREST); this.hist = [rt(W, H), rt(W, H)]; this.hi = 0; this.reset = true;
    const tw = Math.ceil(W / 24), th = Math.ceil(H / 24); this.rTile = rt(tw, th, NEAREST); this.rNeigh = rt(tw, th, NEAREST); this.rMB = rt(HW, HH); this.rOut = rt(W, H, SLIM);
    this.mips = []; let mw = W / 4, mh = H / 4; for (let i = 0; i < 5 && mh > 6; i++) { this.mips.push({ a: rt(mw, mh), b: rt(mw, mh) }); mw /= 2; mh /= 2; }
    this.out.value.set(W, H); this.taa.u.uKernel.value.set(1.7 * Math.max(1, W / w) ** 2, 1.2); for (const p of [this.tileMax, this.neighMax, this.mblur]) p.u.uTiles.value.set(tw, th);
  }
}
