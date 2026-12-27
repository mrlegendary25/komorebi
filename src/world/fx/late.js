// Late layer: rain, dust, flames and specks are drawn after the temporal filter and the motion blur, straight into the finished picture
// and before bloom. Both passes only know depth and speed of the opaque scene and would tear thin or fast things into blocks.
// The engine calls prepare() after the motion blur and draw() while the finished picture is the target, see Engine.render.
import * as THREE from 'three';
import { G } from '../../core/globals.js';
import { Pass, rt } from '../../core/pass.js';
import { v } from './common.js';

const OVER = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export class LateLayer {
  constructor(engine) {
    this.engine = engine; this.last = null; // camera position of the frame before
    this.soft = rt(1, 1); this.soft2 = rt(1, 1); this.far = rt(1, 1, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.uniforms = { uSceneZ: v(null), uSoftZ: v(this.far.texture), uLate: v(new THREE.Vector3(1, 1, 0.01)), uLateJit: engine.post.jit, uLateZ: v(new THREE.Vector2(-1, -0.16)), uPixel: v(0.001), uCamVel: v(new THREE.Vector3()) };
    this.fineScene = new THREE.Scene(); this.softScene = new THREE.Scene(); this.fineScene.matrixWorldAutoUpdate = this.softScene.matrixWorldAutoUpdate = false;
    // Depth in metres for the soft sprites, at their size. Things narrower than the segment are left out: a flying stone is smeared away by the
    // motion blur, and dust that is tested against its sharp outline would show a hole there. Wide bodies keep their edge.
    this.open = new Pass('fx:latedepth', `uniform highp sampler2D uSceneZ; uniform vec4 uRes; uniform vec2 uLateJit,uLateZ;
      float zAt(vec2 p){ return uLateZ.y/(texelFetch(uSceneZ,clamp(ivec2(p),ivec2(0),ivec2(uRes.xy)-1),0).r*2.-1.+uLateZ.x); }
      void main(){ vec2 p=uv*uRes.xy+uLateJit; float z=1e9, r=max(3.,uRes.y*.024);
        for(int i=0;i<4;i++){ float a=float(i)*.7854+.2; vec2 d=vec2(cos(a),sin(a))*r; float a0=zAt(p-d), a1=zAt(p-d*.5), b1=zAt(p+d*.5), b0=zAt(p+d); z=min(z,min(max(a1,b1),min(max(a0,a1),max(b0,b1)))); }
        o=vec4(max(z,zAt(p))); }`, { uSceneZ: this.uniforms.uSceneZ, uRes: G.uRes, uLateJit: this.uniforms.uLateJit, uLateZ: this.uniforms.uLateZ });
    // The sprites hang in the air, so the shutter smears them like the ground behind them. Without this the sharp outline of a bush that
    // rushes past would be cut out of the dust. Pixels that move along with the camera, such as the car, neither give nor take.
    this.smear = new Pass('fx:latesmear', `uniform sampler2D tS,tMove; uniform float uShutter;
      void main(){ vec2 n=vec2(textureSize(tS,0)), v=textureLod(tMove,uv,0.).xy*uShutter; float l=length(v*n), cap=n.y*.055; o=texelFetch(tS,ivec2(gl_FragCoord.xy),0); if(l<.7) return; v*=min(1.,cap/l);
        vec4 s=vec4(0.); float w=0., j=ign(gl_FragCoord.xy); const int N=8;
        for(int i=0;i<N;i++){ vec2 q=uv+v*((float(i)+j)/float(N)-.5); float a=smoothstep(.02,.12,dot(textureLod(tMove,q,0.).xy*uShutter,v)/dot(v,v)); s+=a*textureLod(tS,q,0.); w+=a; }
        if(w>0.) o=s/w; }`, { tS: v(null), tMove: v(null), uShutter: v(0) });
    // Lays the small picture of the sprites over the finished one. Texels from the other side of a depth edge do not count. The distance is read
    // smoothed, otherwise every small leaf in front of the mist would get a stair-stepped rim.
    this.join = new Pass('fx:latejoin', `uniform sampler2D tS,tMove; uniform highp sampler2D uSoftZ; uniform vec4 uRes; uniform vec2 uLateJit;
      void main(){ if(dot(textureLod(tS,uv,0.),vec4(1.))<.0005) discard; vec2 n=vec2(textureSize(tS,0)), p=uv*n-.5, f=fract(p); ivec2 b=ivec2(floor(p)), m=ivec2(n)-1; float near=textureLod(tMove,uv+uLateJit*uRes.zw,0.).z, w=0.; o=vec4(0.);
        for(int k=0;k<4;k++){ ivec2 e=ivec2(k&1,k>>1), q=clamp(b+e,ivec2(0),m); float u=((e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.004)/(.03+abs(texelFetch(uSoftZ,q,0).r*near-1.)); o+=texelFetch(tS,q,0)*u; w+=u; }
        o/=w; }`, { tS: v(null), tMove: v(null), uSoftZ: this.uniforms.uSoftZ, uRes: G.uRes, uLateJit: this.uniforms.uLateJit }, OVER);
  }
  add(mesh, soft) { (soft ? this.softScene : this.fineScene).add(mesh); return mesh; }
  /** Starts the translation of all shaders in the background, so that the first flame or the first rain does not stall a frame. */
  warm() { const camera = new THREE.PerspectiveCamera(); for (const s of [this.fineScene, this.softScene]) this.engine.renderer.compile(s, camera); }
  reset() { this.last = null; this.uniforms.uCamVel.value.set(0, 0, 0); }
  /** Before the frame. dt = 0 keeps the last camera speed. */
  update(camera, position, dt) {
    const E = this.engine, u = this.uniforms, p = camera.projectionMatrix.elements, speed = u.uCamVel.value;
    if (dt > 0) { this.last ??= position.clone(); speed.copy(position).sub(this.last).divideScalar(dt); if (speed.length() > 200) speed.set(0, 0, 0); this.last.copy(position); }
    u.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / E.H; u.uLateZ.value.set(p[10], p[14]);
    u.uLate.value.z = Math.max(0.5, E.post.settings.motionBlur * 1.15) / 60;
  }
  /** Draws the soft sprites, a fifth of the finished picture per side: large and blurry, as they are, they need no more. Returns false when there is nothing to show. */
  prepare(renderer, camera) {
    const E = this.engine, u = this.uniforms, shown = m => m.visible; this.fine = this.fineScene.children.some(shown); this.sprites = null; if (!this.softScene.children.some(shown)) return this.fine;
    const w = Math.ceil(E.W / 5), h = Math.ceil(E.H / 5); for (const t of [this.soft, this.soft2, this.far]) t.setSize(w, h);
    camera.updateProjectionMatrix(); u.uSceneZ.value = E.depth; u.uLate.value.x = 1 / w; u.uLate.value.y = 1 / h; // the projection comes back without the jitter
    this.open.render(renderer, this.far);
    renderer.setRenderTarget(this.soft); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.render(this.softScene, camera); this.sprites = this.soft;
    if (E.post.shutter.value > 0) { const m = this.smear.u; m.tS.value = this.soft.texture; m.tMove.value = E.rPre.textures[1]; m.uShutter.value = E.post.shutter.value; this.smear.render(renderer, this.sprites = this.soft2); }
    return true;
  }
  /** Lays everything over the finished picture in target. */
  draw(renderer, camera, target) {
    const E = this.engine, u = this.uniforms;
    if (this.sprites) { this.join.u.tS.value = this.sprites.texture; this.join.u.tMove.value = E.rPre.textures[1]; this.join.render(renderer, target); }
    if (this.fine) { camera.updateProjectionMatrix(); u.uSceneZ.value = E.depth; u.uLate.value.x = 1 / target.width; u.uLate.value.y = 1 / target.height; renderer.setRenderTarget(target); renderer.render(this.fineScene, camera); }
  }
  dispose() {
    for (const m of [...this.fineScene.children, ...this.softScene.children]) { m.geometry.dispose(); m.material.dispose(); }
    for (const x of [this.soft, this.soft2, this.far, this.open.material, this.smear.material, this.join.material]) x.dispose();
  }
}
