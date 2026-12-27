// Fullscreen passes.
import * as THREE from 'three';
import { COMMON } from './glsl.js';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene.add(quad);
scene.matrixWorldAutoUpdate = false;
export class Pass {
  /** common: COMMON_LIVE for passes that carry the uniforms of globals.js. out: type of the result o, 'highp uvec4' for targets of whole numbers */
  constructor(name, frag, uniforms = {}, { common = COMMON, out = 'vec4', ...opts } = {}) {
    this.name = name; this.u = uniforms;
    this.material = new THREE.RawShaderMaterial({ name, glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray;\n${common}\nin vec2 uv; layout(location=0) out ${out} o;\n${frag}`, ...opts });
  }
  render(renderer, target, layer = 0) { quad.material = this.material; renderer.setRenderTarget(target, layer); renderer.render(scene, cam); }
}
/** Light in half the memory: 11, 11 and 10 bits of floating point, no alpha. For pictures that are read again at once; steps of one percent disappear below the film grain. */
export const SLIM = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type };
export const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
