import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { glslColor, THEME_COLORS, THEME_HEX } from "@/theme";

/* ------------------------------------------------------------------ */
/* Hero post-processing: bloom, a cursor "wet ink" trail that ripples  */
/* the image, chromatic fringe, grain, vignette, and an ink dissolve   */
/* that turns the frame into paper as the hero scrolls away.           */
/* ------------------------------------------------------------------ */

/** Shared by the loader and the hero scene: the scene's fly-in waits until the loader lifts. */
export const HERO_INTRO = { played: false, started: false };

const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Ping-pong buffer: rg = smeared cursor velocity, b = ink amount. */
function createTrail(renderer: THREE.WebGLRenderer) {
  const SIZE = 160;
  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let read = new THREE.WebGLRenderTarget(SIZE, SIZE, opts);
  let write = new THREE.WebGLRenderTarget(SIZE, SIZE, opts);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tPrev: { value: read.texture },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uVel: { value: new THREE.Vector2() },
      uAspect: { value: 1 },
      uDecay: { value: 0.955 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D tPrev;
      uniform vec2 uMouse;
      uniform vec2 uVel;
      uniform float uAspect;
      uniform float uDecay;
      varying vec2 vUv;
      void main() {
        vec4 prev = texture2D(tPrev, vUv);
        // advect along the stored flow so the ink drifts like a liquid
        vec4 ink = texture2D(tPrev, vUv - prev.xy * 0.006) * uDecay;
        vec2 d = vUv - uMouse;
        d.x *= uAspect;
        float g = exp(-dot(d, d) / 0.0022);
        float speed = clamp(length(uVel) * 0.6, 0.0, 1.0);
        ink.xy += uVel * g * 0.6;
        ink.z += g * speed;
        ink.xy = clamp(ink.xy, -2.0, 2.0);
        ink.z = min(ink.z, 1.5);
        gl_FragColor = ink;
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const last = new THREE.Vector2(0.5, 0.5);
  let primed = false;

  return {
    get texture() {
      return read.texture;
    },
    update(mouse: THREE.Vector2, aspect: number, dt: number) {
      if (!primed) {
        last.copy(mouse);
        primed = true;
      }
      const vel = mat.uniforms.uVel.value as THREE.Vector2;
      if (dt > 0) vel.copy(mouse).sub(last).divideScalar(Math.max(dt, 1 / 120)).multiplyScalar(0.12);
      else vel.set(0, 0);
      last.copy(mouse);
      mat.uniforms.uMouse.value.copy(mouse);
      mat.uniforms.uAspect.value = aspect;
      mat.uniforms.tPrev.value = read.texture;
      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(write);
      renderer.render(scene, cam);
      renderer.setRenderTarget(prevTarget);
      [read, write] = [write, read];
    },
    dispose() {
      read.dispose();
      write.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}

const FINAL_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D tTrail;
uniform float uTime;
uniform float uAberr;
uniform float uDissolve;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec2 uRes;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec4 tr = texture2D(tTrail, vUv);
  vec2 uv = vUv - tr.xy * 0.03;
  vec2 c = uv - 0.5;
  float ab = uAberr + length(tr.xy) * 0.012;
  vec3 col = vec3(
    texture2D(tDiffuse, uv + c * ab).r,
    texture2D(tDiffuse, uv).g,
    texture2D(tDiffuse, uv - c * ab).b
  );

  // wet ink sheen where the cursor has been
  col += ${glslColor(THEME_COLORS.secondaryTrail)} * tr.z * 0.03;

  // vignette + grain (display space)
  float v = smoothstep(1.25, 0.35, length(c * vec2(1.05, 1.25)));
  col *= mix(0.84, 1.0, v);
  col += (hash(vUv * uRes + fract(uTime * 7.0) * 91.7) - 0.5) * 0.025;

  // ink dissolve into paper: rises from the bottom with a ragged, bleeding edge
  if (uDissolve > 0.0) {
    vec2 q = vec2(vUv.x * uRes.x / uRes.y, vUv.y);
    float field = vUv.y * 0.62 + fbm(q * 3.2 + vec2(0.0, uTime * 0.08)) * 0.5;
    float front = uDissolve * 1.25;
    float paper = smoothstep(field - 0.015, field + 0.015, front);
    float rim = 1.0 - smoothstep(0.0, 0.05, abs(field - front));
    float bleed = smoothstep(field - 0.045, field, front) * (1.0 - paper);
    col = mix(col, uInk, bleed * 0.35);
    col = mix(col, uPaper, paper);
    col += ${glslColor(THEME_COLORS.secondaryEmber)} * rim * (1.0 - paper) * 0.22 * step(0.001, uDissolve) * step(uDissolve, 0.999);
  }

  gl_FragColor = vec4(col, 1.0);
}`;

/** A colour as raw display (sRGB) values, for passes that run after OutputPass. */
const srgb = (c: THREE.ColorRepresentation) => {
  const col = new THREE.Color(c).convertLinearToSRGB();
  return new THREE.Vector3(col.r, col.g, col.b);
};

export interface HeroFx {
  composer: EffectComposer;
  setSize(w: number, h: number): void;
  /** mouse in 0..1 UV space. */
  update(t: number, dt: number, mouse: THREE.Vector2, aberr: number, dissolve: number): void;
  render(): void;
  dispose(): void;
}

export function createHeroFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  {
    bloom = true,
    paper = THEME_HEX.paper,
    bloomStrength = 0.5,
    bloomThreshold = 0.9,
  }: { bloom?: boolean; paper?: THREE.ColorRepresentation; bloomStrength?: number; bloomThreshold?: number } = {},
): HeroFx {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = bloom ? new UnrealBloomPass(new THREE.Vector2(256, 256), bloomStrength, 0.55, bloomThreshold) : null;
  if (bloomPass) composer.addPass(bloomPass);

  const trail = createTrail(renderer);
  const final = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tTrail: { value: null },
      uTime: { value: 0 },
      uAberr: { value: 0.002 },
      uDissolve: { value: 0 },
      uPaper: { value: srgb(paper) },
      uInk: { value: srgb(THEME_HEX.primary) },
      uRes: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: FINAL_FRAG,
  });
  // Tone mapping + sRGB first, so grain and the paper dissolve work in display colours (paper matches the page exactly).
  composer.addPass(new OutputPass());
  composer.addPass(final);

  let aspect = 1;
  return {
    composer,
    setSize(w, h) {
      aspect = w / h;
      composer.setSize(w, h);
      final.uniforms.uRes.value.set(w, h);
    },
    update(t, dt, mouse, aberr, dissolve) {
      trail.update(mouse, aspect, dt);
      final.uniforms.tTrail.value = trail.texture;
      final.uniforms.uTime.value = t;
      final.uniforms.uAberr.value = aberr;
      final.uniforms.uDissolve.value = dissolve;
    },
    render() {
      composer.render();
    },
    dispose() {
      trail.dispose();
      bloomPass?.dispose();
      final.material.dispose();
      composer.dispose();
    },
  };
}
