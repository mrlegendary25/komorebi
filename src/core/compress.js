// Baked textures in a quarter of the memory. Every picture reads texels from all over the memory, and waiting for them takes longer than all the calculations with them.
// So the graphics card packs them once at the start: BC7 keeps 4 x 4 texels in 16 bytes. Colours lose about two steps of 255, normals some more, but nobody can tell the pictures apart.
import * as THREE from 'three';
import { Pass, rt } from './pass.js';

// A block holds a line through colour space, given by its two ends, and for every texel the place on that line. Two kinds of blocks are tried and the better one is written:
// mode 6 has one line for colour and alpha with 16 places, mode 5 has a line for the colour and another one for alpha with 4 places each.
const FRAG = /* glsl */`
uniform sampler2DArray tS; uniform int uLevel,uColour;
vec4 C[16]; uvec4 bits=uvec4(0u); int at=0;
void put(uint v,int n){ int w=at>>5, s=at&31; bits[w]|=v<<uint(s); if(s+n>32) bits[w+1]|=v>>uint(32-s); at+=n; }
const float W16[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.), W4[4]=float[4](0.,21.,43.,64.);
// An end of the line as the block stores it. kind 0: 7 bits and a last one that all four channels share, 1: 7 bits, 2: 8 bits
vec4 store(vec4 e,int kind,out uvec4 q,out uint last){
  vec4 v=clamp(e,0.,1.)*255.; last=0u; if(kind==2){ q=uvec4(v+.5); return vec4(q)/255.; } if(kind==1){ q=uvec4(v*127./255.+.5); return vec4((q<<1)|(q>>6))/255.; }
  uvec4 a=min(uvec4(v*.5+.5),127u), b=min(uvec4(v*.5),127u); vec4 da=vec4(a*2u)-v, db=vec4(b*2u+1u)-v; last=dot(db,db)<dot(da,da)?1u:0u; q=last==1u?b:a; return vec4(q*2u+last)/255.; }
struct Line { uvec4 a,b; uint lastA,lastB; int id[16]; float err; };
// The line that fits best. k: channels that count
Line fit(vec4 k,int kind){
  vec4 m=vec4(0.); for(int i=0;i<16;i++) m+=C[i]/16.; mat4 S=mat4(0.); for(int i=0;i<16;i++){ vec4 e=(C[i]-m)*k; S+=outerProduct(e,e); }
  vec4 d=(S*vec4(1.)+vec4(1e-9))*k; for(int i=0;i<8;i++){ d=S*d; d/=max(max(max(abs(d.x),abs(d.y)),max(abs(d.z),abs(d.w))),1e-12); } d/=max(length(d),1e-9); // main direction of the colours
  float lo=0., hi=0., top=kind==0?15.:3.; for(int i=0;i<16;i++){ float t=dot(C[i]-m,d); lo=min(lo,t); hi=max(hi,t); } vec4 a=m+d*lo, b=m+d*hi; Line best; best.err=1e9;
  for(int r=0;r<3;r++){
    Line l; l.err=0.; vec4 e0=store(a,kind,l.a,l.lastA), e1=store(b,kind,l.b,l.lastB), v=(e1-e0)*k, xa=vec4(0.), xb=vec4(0.); float vv=max(dot(v,v),1e-9), aa=0., ab=0., bb=0.;
    for(int i=0;i<16;i++){ int j=int(clamp(dot(C[i]-e0,v)/vv*top+.5,0.,top)); l.id[i]=j; float w=(kind==0?W16[j]:W4[j])/64., u=1.-w; vec4 e=(mix(e0,e1,w)-C[i])*k; l.err+=dot(e,e); aa+=u*u; ab+=u*w; bb+=w*w; xa+=C[i]*u; xb+=C[i]*w; }
    if(l.err<best.err) best=l; float det=aa*bb-ab*ab; if(det<1e-4) break; a=(xa*bb-xb*ab)/det; b=(xb*aa-xa*ab)/det; } // now the places are known: the best ends for them
  if(best.id[0]>int(top)/2){ Line l=best; best.a=l.b; best.b=l.a; best.lastA=l.lastB; best.lastB=l.lastA; for(int i=0;i<16;i++) best.id[i]=int(top)-l.id[i]; } // the first place is stored without its highest bit
  return best; }
void places(Line l,int n){ for(int i=0;i<16;i++) put(uint(l.id[i]),i==0?n-1:n); }
void main(){
  ivec2 m=textureSize(tS,uLevel).xy-1, p=ivec2(gl_FragCoord.xy); int rows=(m.y+4)>>2, layer=p.y/rows; p.y-=layer*rows; // all layers below each other
  for(int i=0;i<16;i++){ vec4 c=texelFetch(tS,ivec3(min(p*4+ivec2(i&3,i>>2),m),layer),uLevel); if(uColour==1) c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,1e-6),vec3(1./2.4))-.055,step(.0031308,c.rgb)); C[i]=floor(c*255.+.5)/255.; }
  Line q=fit(vec4(1.),0), c=fit(vec4(1.,1.,1.,0.),1), a=fit(vec4(0.,0.,0.,1.),2);
  if(q.err<=c.err+a.err){ put(64u,7); for(int i=0;i<4;i++){ put(q.a[i],7); put(q.b[i],7); } put(q.lastA,1); put(q.lastB,1); places(q,4); }
  else { put(32u,8); for(int i=0;i<3;i++){ put(c.a[i],7); put(c.b[i],7); } put(a.a.w,8); put(a.b.w,8); places(c,2); places(a,2); }
  o=bits; }`;

/** Packs every baked array that a material in the scene reads. The texture objects stay the same, only what they stand for on the card is exchanged. */
export async function compressTextures(renderer, scene) {
  const gl = renderer.getContext(), bc7 = gl.getExtension('EXT_texture_compression_bptc'), all = new Set(); if (!bc7) return 0; // phones do without
  scene.traverse(o => { for (const m of [o.material, ...Object.values(o.userData.mats || {})]) for (const u of Object.values(m?.uniforms || {})) { const t = u.value; if (t?.isDataArrayTexture && t.isRenderTargetTexture && t.type === THREE.UnsignedByteType && t.format === THREE.RGBAFormat) all.add(t); } });
  const P = renderer.properties, A = gl.TEXTURE_2D_ARRAY, aniso = gl.getExtension('EXT_texture_filter_anisotropic')?.TEXTURE_MAX_ANISOTROPY_EXT;
  const pass = new Pass('compress', FRAG, { tS: { value: null }, uLevel: { value: 0 }, uColour: { value: 1 } }, { out: 'highp uvec4' });
  for (const t of all) {
    const old = P.get(t).__webglTexture; if (!old) continue; // never drawn
    const colour = t.colorSpace === THREE.SRGBColorSpace, format = colour ? bc7.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : bc7.COMPRESSED_RGBA_BPTC_UNORM_EXT, { width, height, depth } = t.image, levels = Math.floor(Math.log2(Math.max(width, height))) + 1, made = gl.createTexture();
    const same = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, aniso].filter(Boolean); gl.bindTexture(A, old); const how = same.map(k => gl.getTexParameter(A, k)); gl.bindTexture(A, made); same.forEach((k, i) => gl.texParameterf(A, k, how[i])); gl.texStorage3D(A, levels, format, width, height, depth); renderer.resetState();
    for (let l = 0; l < levels; l++) {
      const w = Math.max(1, width >> l), h = Math.max(1, height >> l), W = Math.ceil(w / 4), H = Math.ceil(h / 4) * depth, size = W * H * 16, blocks = rt(W, H, { type: THREE.UnsignedIntType, format: THREE.RGBAIntegerFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), buffer = gl.createBuffer(); blocks.texture.internalFormat = 'RGBA32UI';
      pass.u.tS.value = t; pass.u.uLevel.value = l; pass.u.uColour.value = +colour; pass.render(renderer, blocks);
      // From the picture into the texture through a buffer of the card, the page never touches the data.
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_COPY); gl.readPixels(0, 0, W, H, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buffer); gl.bindTexture(A, made); gl.compressedTexSubImage3D(A, l, 0, 0, 0, w, h, depth, format, size, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.deleteBuffer(buffer); renderer.resetState(); blocks.dispose();
    }
    if (gl.getError()) { gl.deleteTexture(made); continue; } // out of memory or a driver that cannot do it: keep the plain one
    P.get(t).__webglTexture = made; const target = t.renderTarget && P.get(t.renderTarget); if (target?.__webglFramebuffer) { gl.deleteFramebuffer(target.__webglFramebuffer); target.__webglFramebuffer = undefined; } gl.deleteTexture(old); await new Promise(f => setTimeout(f, 0));
  }
  pass.material.dispose(); renderer.setRenderTarget(null); return all.size;
}
