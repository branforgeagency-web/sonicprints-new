"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { glslColor, THEME_COLORS } from "@/theme";

/* ------------------------------------------------------------------ */
/* Liquid Glass & Chrome Metaballs — Raymarched SDF Hero Shader       */
/* Adapted from Three.js raymarching metaballs / thin-film            */
/* iridescence techniques with procedural studio softbox reflections, */
/* ambient occlusion, smooth-minimum (smin) morphing, and scroll-     */
/* driven transformation from clustered liquid pearls -> sculpted     */
/* prismatic ring on a clean white studio canvas.                     */
/* ------------------------------------------------------------------ */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const RAYMARCH_FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;       // 0..1 smooth scroll progress
  uniform vec2 uResolution;
  uniform vec2 uMouse;         // -1..1 eased pointer
  varying vec2 vUv;

  #define MAX_STEPS 58
  #define MAX_DIST 14.0
  #define SURF_DIST 0.0022

  const vec3 COL_WHITE  = ${glslColor(THEME_COLORS.white)};
  const vec3 COL_PAPER  = ${glslColor(THEME_COLORS.cream)};
  const vec3 COL_INK    = ${glslColor(THEME_COLORS.primary)};
  const vec3 COL_AMBER  = ${glslColor(THEME_COLORS.secondary)};
  const vec3 COL_BRIGHT = ${glslColor(THEME_COLORS.secondaryBright)};
  const vec3 COL_PEACH  = ${glslColor(THEME_COLORS.secondaryPeach)};
  const vec3 COL_SAGE   = ${glslColor(THEME_COLORS.mintFill)};

  mat2 rot2(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
  }

  // Polynomial smooth minimum for organic liquid metaball merging
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
  }

  // Scene SDF: morphs smoothly with scroll from organic floating metaballs
  // into a refined sculpted ring surrounded by orbiting liquid droplets.
  float mapScene(vec3 p) {
    float s = uScroll;
    float t = uTime * 0.42;

    // Gentle global orbital tilt driven by scroll & cursor
    vec3 q = p;
    q.xz *= rot2(s * 2.2 + uMouse.x * 0.24 + t * 0.12);
    q.yz *= rot2(0.18 + s * 1.1 - uMouse.y * 0.18 + sin(t * 0.35) * 0.08);

    // Subtle organic surface ripple for believable molten-glass fluidity
    float ripple = sin(q.x * 2.9 + t * 1.3) * sin(q.y * 2.6 - t * 1.0) * sin(q.z * 2.5 + t * 0.8) * 0.045;

    // Spread factor: starts framing the centered copy gracefully, tightens into a hero ring on scroll
    float spread = mix(1.0, 0.62, smoothstep(0.05, 0.58, s));

    // 5 orbiting liquid-glass / chrome bodies
    vec3 p1 = vec3(-2.15 * spread + sin(t * 0.85) * 0.28,  0.92 * spread + cos(t * 0.62) * 0.22,  0.18 * sin(t * 0.5)) + vec3(uMouse * 0.18, 0.0);
    vec3 p2 = vec3( 2.10 * spread + cos(t * 0.72) * 0.26, -0.78 * spread + sin(t * 0.80) * 0.24, -0.25 * cos(t * 0.6));
    vec3 p3 = vec3( 1.55 * spread + sin(t * 0.95) * 0.22,  1.22 * spread + cos(t * 0.55) * 0.20,  0.32 * sin(t * 0.7));
    vec3 p4 = vec3(-1.45 * spread + cos(t * 0.68) * 0.24, -1.18 * spread + sin(t * 0.74) * 0.18, -0.20);
    vec3 p5 = vec3( sin(t * 0.6) * 0.55, cos(t * 0.52) * 0.42, -0.95 + sin(t * 0.4) * 0.22);

    float d = length(q - p1) - 0.84;
    d = smin(d, length(q - p2) - 0.92, 0.58);
    d = smin(d, length(q - p3) - 0.60, 0.52);
    d = smin(d, length(q - p4) - 0.64, 0.52);
    d = smin(d, length(q - p5) - 0.56, 0.68);

    // Scroll morph target: sculpted liquid torus ring emerging around center
    float ringPhase = smoothstep(0.18, 0.68, s);
    vec3 rq = q;
    rq.xy *= rot2(0.45 + s * 1.4);
    rq.xz *= rot2(t * 0.25);
    float torus = sdTorus(rq, vec2(1.48 + sin(t * 0.5) * 0.06, 0.34 + 0.10 * sin(s * 3.14159)));

    // Blend smoothly between organic metaball cluster & sculpted liquid torus
    float res = mix(d, smin(torus, d + 0.18, 0.65), ringPhase);
    return res + ripple;
  }

  vec3 getNormal(vec3 p) {
    vec2 e = vec2(0.002, 0.0);
    return normalize(vec3(
      mapScene(p + e.xyy) - mapScene(p - e.xyy),
      mapScene(p + e.yxy) - mapScene(p - e.yxy),
      mapScene(p + e.yyx) - mapScene(p - e.yyx)
    ));
  }

  // Fast 4-sample ambient occlusion inside creases & liquid bridges
  float calcAO(vec3 p, vec3 n) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 4; i++) {
      float h = 0.06 + 0.14 * float(i);
      float d = mapScene(p + h * n);
      occ += (h - d) * sca;
      sca *= 0.68;
    }
    return clamp(1.0 - 1.35 * occ, 0.2, 1.0);
  }

  // Procedural photorealistic HDR studio softbox environment map
  vec3 sampleStudio(vec3 dir) {
    // Base airy cyclorama gradient
    vec3 sky = mix(COL_PAPER, COL_WHITE, smoothstep(-0.6, 0.85, dir.y));

    // Crisp overhead architectural softbox strip
    float boxTop = smoothstep(0.55, 0.92, dir.y) * smoothstep(0.75, 0.15, abs(dir.x));
    sky = mix(sky, vec3(1.55), boxTop * 0.85);

    // Left warm key softbox
    vec3 keyDir = normalize(vec3(-0.78, 0.42, 0.55));
    float keyBox = pow(max(dot(dir, keyDir), 0.0), 8.0);
    sky += mix(COL_PEACH, vec3(1.25), 0.5) * keyBox * 0.95;

    // Right burnt-amber studio reflector panel (ties the chrome directly to SonicPrints brand!)
    vec3 rimDir = normalize(vec3(0.86, -0.18, 0.45));
    float rimBox = pow(max(dot(dir, rimDir), 0.0), 6.0);
    sky += mix(COL_AMBER, COL_BRIGHT, 0.65) * rimBox * 1.15;

    // Dark studio horizon flag for crisp high-contrast chrome bands
    float flagBand = exp(-pow((dir.y + 0.14) * 5.2, 2.0));
    sky = mix(sky, mix(COL_INK, COL_SAGE, 0.12), flagBand * 0.62);

    // Secondary subtle dark edge contrast strip
    float flagLeft = exp(-pow((dir.x + 0.65) * 4.5, 2.0)) * smoothstep(0.5, -0.2, dir.y);
    sky = mix(sky, COL_INK, flagLeft * 0.35);

    return sky;
  }

  // Thin-film interference tint biased toward SonicPrints warm amber & pearl tones
  vec3 iridescence(float ndv) {
    float phase = ndv * 5.2 + uTime * 0.25 + uScroll * 2.4;
    vec3 spec = 0.5 + 0.5 * cos(phase + vec3(0.0, 1.35, 2.75));
    return mix(mix(COL_PEACH, COL_BRIGHT, spec.r), mix(COL_WHITE, COL_SAGE, spec.b * 0.45), 0.55);
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect;

    // Smooth camera glide on scroll
    float camZ = mix(5.85, 4.95, smoothstep(0.0, 0.62, uScroll));
    vec3 ro = vec3(uMouse.x * 0.12, uMouse.y * 0.08, camZ);
    vec3 rd = normalize(vec3(uv, -1.55));

    // Clean airy white studio background with delicate warm paper falloff
    vec3 bg = mix(COL_WHITE, COL_PAPER, smoothstep(0.15, 1.15, length(uv)));
    // Soft grounded shadow pool behind the sculpture
    float shadowMask = exp(-dot(uv * vec2(0.82, 1.05), uv * vec2(0.82, 1.05)) * 1.9);
    bg = mix(bg, mix(COL_PAPER, COL_INK, 0.045), shadowMask * 0.55);

    // Raymarch loop
    float dO = 0.0;
    bool hit = false;
    for (int i = 0; i < MAX_STEPS; i++) {
      vec3 p = ro + rd * dO;
      float dS = mapScene(p);
      if (abs(dS) < SURF_DIST) {
        hit = true;
        break;
      }
      dO += dS;
      if (dO > MAX_DIST) break;
    }

    vec3 col = bg;

    if (hit) {
      vec3 p = ro + rd * dO;
      vec3 n = getNormal(p);
      vec3 v = -rd;
      float ndv = clamp(dot(n, v), 0.0, 1.0);
      float ao = calcAO(p, n);

      // Schlick Fresnel (glass/liquid-chrome balance)
      float fresnel = pow(1.0 - ndv, 3.2);

      // Reflective liquid chrome + softbox HDR sampling
      vec3 refl = reflect(rd, n);
      vec3 envRefl = sampleStudio(refl);

      // Chromatic dispersion refracted background (real glass optical feel)
      vec3 refrR = refract(rd, n, 1.0 / 1.44);
      vec3 refrG = refract(rd, n, 1.0 / 1.48);
      vec3 refrB = refract(rd, n, 1.0 / 1.52);
      vec3 envRefr = vec3(
        sampleStudio(refrR).r,
        sampleStudio(refrG).g,
        sampleStudio(refrB).b
      );

      // Tint deeper internal volume with subtle burnt-amber glass absorption
      vec3 volumeTint = mix(COL_PEACH, COL_AMBER, smoothstep(0.0, 0.85, uScroll * 0.65 + (1.0 - ao) * 0.6));
      vec3 glassBody = mix(envRefr * mix(vec3(1.0), volumeTint, 0.34), envRefl, 0.38 + fresnel * 0.56);

      // Thin-film iridescent pearl sheen on grazing rims
      vec3 irid = iridescence(ndv);
      col = mix(glassBody, irid, fresnel * 0.58);

      // Dual crisp studio specular highlights
      vec3 l1 = normalize(vec3(-0.65, 0.78, 0.85));
      vec3 l2 = normalize(vec3(0.85, 0.15, 0.65));
      float spec1 = pow(max(dot(reflect(-l1, n), v), 0.0), 64.0);
      float spec2 = pow(max(dot(reflect(-l2, n), v), 0.0), 42.0);
      col += vec3(1.0) * spec1 * 1.15;
      col += COL_PEACH * spec2 * 0.52;

      // Apply subtle crease ambient occlusion
      col *= mix(0.68, 1.0, ao);

      // Soft amber edge glow strictly on curved silhouettes
      col = mix(col, COL_BRIGHT, pow(fresnel, 4.5) * 0.28);

      // Smooth fade at far edges into white background
      float fog = smoothstep(5.5, 11.5, dO);
      col = mix(col, bg, fog);
    }

    // Subtle filmic shoulder so studio highlights roll off silky smooth
    col = col / (col + vec3(0.18));
    col *= 1.16;
    col = clamp(col, 0.0, 1.0);
    // Keep white studio edges pure clean white
    col = mix(col, COL_WHITE, smoothstep(0.92, 0.99, dot(col, vec3(0.3333))) * (hit ? 0.15 : 0.75));

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface Props {
  progressRef: { current: number };
  className?: string;
}

export default function LiquidGlassScene({ progressRef, className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: progressRef.current },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: RAYMARCH_FRAG,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    scene.add(quad);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      // Slightly lighter pixel ratio keeps full-screen raymarching buttery 60fps on every device
      const dpr = w < 640 ? 0.85 : Math.min(window.devicePixelRatio, 1.35);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
      if (reduced) renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const targetMouse = new THREE.Vector2();
    const onPointer = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      targetMouse.set(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1));
      targetMouse.clampScalar(-1.2, 1.2);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let inView = true;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    io.observe(host);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let smoothScroll = progressRef.current;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 1 / 24);
      last = now;
      if (!inView) return;

      elapsed += dt;
      smoothScroll += (progressRef.current - smoothScroll) * (1 - Math.exp(-dt * 5.2));
      uniforms.uTime.value = elapsed;
      uniforms.uScroll.value = smoothScroll;
      uniforms.uMouse.value.lerp(targetMouse, 1 - Math.exp(-dt * 4.5));
      renderer.render(scene, camera);
    };

    if (reduced) {
      uniforms.uScroll.value = 0.0;
      renderer.render(scene, camera);
    } else {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      quad.geometry.dispose();
      mat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [progressRef]);

  return <div ref={hostRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`} />;
}
