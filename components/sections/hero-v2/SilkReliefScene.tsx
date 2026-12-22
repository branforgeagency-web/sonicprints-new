"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { glslColor, THEME_COLORS } from "@/theme";

/* ------------------------------------------------------------------ */
/* Silk & Cotton-Stock Architectural Relief — Domain-Warped FBM       */
/* Adapted from Inigo Quilez's classic GLSL domain-warping technique  */
/* paired with finite-difference normals, directional self-shadowing, */
/* GGX microfacet specular sheen, subsurface amber valley bounce,     */
/* interactive cursor ripples, and scroll-driven raking studio light. */
/* ------------------------------------------------------------------ */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const RELIEF_FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;       // 0..1 smooth scroll progress
  uniform vec2 uResolution;
  uniform vec2 uMouse;         // -1..1 eased pointer
  varying vec2 vUv;

  const vec3 COL_WHITE  = ${glslColor(THEME_COLORS.white)};
  const vec3 COL_CREAM  = ${glslColor(THEME_COLORS.cream)};
  const vec3 COL_WARM   = ${glslColor(THEME_COLORS.creamWarm)};
  const vec3 COL_INK    = ${glslColor(THEME_COLORS.primary)};
  const vec3 COL_AMBER  = ${glslColor(THEME_COLORS.secondary)};
  const vec3 COL_BRIGHT = ${glslColor(THEME_COLORS.secondaryBright)};
  const vec3 COL_PEACH  = ${glslColor(THEME_COLORS.secondaryPeach)};

  // Smooth value noise (hash-based, artifact-free)
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  mat2 rot2(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
  }

  const mat2 FBM_ROT = mat2(0.80, -0.60, 0.60, 0.80);

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      val += amp * vnoise(p);
      p = FBM_ROT * p * 2.03 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return val;
  }

  // Domain-warped sculpted silk/paper fold heightfield
  // Returns x = height, y = warp ridge mask (for subtle warm amber subsurface pooling)
  vec2 relief(vec2 uv) {
    float t = uTime * 0.14;
    float s = uScroll;

    // Scroll rotates & stretches folds from organic silk drapes into crisp architectural ridges
    vec2 p = uv * mix(1.45, 2.05, s);
    p *= rot2(-0.22 + s * 0.68);
    p.x += t * 0.35 + s * 0.8;
    p.y -= t * 0.12;

    // Level 1 warp (flowing silk folds)
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * 0.35),
      fbm(p + vec2(5.2, 1.3) - t * 0.25)
    );

    // Level 2 warp (deep sculpted pleats & soft creases)
    vec2 r = vec2(
      fbm(p + 2.35 * q + vec2(1.7, 9.2) + t * 0.18),
      fbm(p + 2.35 * q + vec2(8.3, 2.8) - t * 0.16)
    );

    float h = fbm(p + 2.15 * r);

    // Sculpted sine-pleat modulation inspired by fine architectural cotton paper
    float pleat = sin((p.x + r.x * 1.45 + q.y * 0.85) * 3.4 - uTime * 0.45) * 0.5 + 0.5;
    h = mix(h, smoothstep(0.08, 0.92, pleat), 0.34 + s * 0.18);

    // Soft interactive ripple expanding gently around the cursor
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 md = (vUv - (uMouse * 0.5 + 0.5)) * aspect;
    float mdist = length(md);
    float ripple = sin(mdist * 22.0 - uTime * 3.2) * exp(-mdist * 4.8) * 0.055;
    h += ripple;

    // Subtle paper grain micro-texture for photorealistic tactile surface
    float grain = (hash21(gl_FragCoord.xy * 0.5 + fract(uTime) * 7.0) - 0.5) * 0.004;
    return vec2(h + grain, clamp(length(r - 0.5) * 1.35, 0.0, 1.0));
  }

  // GGX microfacet specular term (authentic satin-paper sheen)
  float specGGX(vec3 n, vec3 v, vec3 l, float rough) {
    vec3 h = normalize(v + l);
    float ndh = max(dot(n, h), 0.0);
    float a2 = rough * rough;
    float denom = ndh * ndh * (a2 - 1.0) + 1.0;
    return a2 / max(3.14159 * denom * denom, 0.0001);
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect;

    // Sample heightfield + finite-difference derivatives for ultra-smooth surface normals
    float eps = 0.0045;
    vec2 c = relief(uv);
    float hx = relief(uv + vec2(eps, 0.0)).x;
    float hy = relief(uv + vec2(0.0, eps)).x;

    float bump = mix(1.85, 2.55, smoothstep(0.0, 0.7, uScroll));
    vec3 n = normalize(vec3((c.x - hx) / eps * bump * 0.015, (c.x - hy) / eps * bump * 0.015, 1.0));
    vec3 v = normalize(vec3(-uv * 0.35, 1.0));

    // Raking studio key light sweeps dramatically across the sculpture as you scroll
    float angle = mix(-0.85, 1.25, uScroll) + uMouse.x * 0.35;
    vec3 lKey = normalize(vec3(cos(angle) * 0.92, 0.42 + uMouse.y * 0.25, 0.62));
    vec3 lRim = normalize(vec3(-cos(angle) * 0.88, -0.35, 0.48));

    // Fast 4-step directional self-shadowing (gives real photographed 3D fold depth!)
    float shadow = 1.0;
    vec2 sDir = lKey.xy * 0.042;
    for (int i = 1; i <= 4; i++) {
      float fi = float(i);
      float sh = relief(uv + sDir * fi).x;
      float expected = c.x + fi * 0.022;
      shadow -= max(0.0, sh - expected) * (0.72 / fi);
    }
    shadow = clamp(shadow, 0.42, 1.0);

    // Ambient occlusion from valley depth
    float ao = smoothstep(0.05, 0.85, c.x);

    // Diffuse lighting
    float diffKey = max(dot(n, lKey), 0.0);
    float diffRim = max(dot(n, lRim), 0.0);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.4);

    // Vivid multi-colour printing-ink palette (CMYK + vibrant emerald, violet & SonicPrints amber)
    vec3 inkCyan    = vec3(0.00, 0.72, 0.94);
    vec3 inkMagenta = vec3(0.94, 0.12, 0.50);
    vec3 inkYellow  = vec3(1.00, 0.78, 0.04);
    vec3 inkViolet  = vec3(0.46, 0.22, 0.95);
    vec3 inkEmerald = vec3(0.04, 0.74, 0.52);

    // Multi-layered flowing colour waves sweeping across the entire sculpted relief
    float fA = c.y * 2.2 + uv.x * 1.1 - uv.y * 0.6 + uTime * 0.20 + uScroll * 1.8;
    float fB = c.x * 2.8 - uv.x * 0.8 + uv.y * 1.1 - uTime * 0.16 + uScroll * 1.4;

    float wC = pow(0.5 + 0.5 * sin(fA), 1.6);
    float wM = pow(0.5 + 0.5 * sin(fA + 1.256), 1.6);
    float wY = pow(0.5 + 0.5 * sin(fA + 2.513), 1.6);
    float wV = pow(0.5 + 0.5 * sin(fB + 0.8), 1.8);
    float wE = pow(0.5 + 0.5 * sin(fB + 3.4), 1.8);
    float wA = pow(0.5 + 0.5 * sin(fA + 4.4), 1.7);

    vec3 inkMix = (
      inkCyan * wC +
      inkMagenta * wM +
      inkYellow * wY +
      inkViolet * wV * 0.85 +
      inkEmerald * wE * 0.75 +
      COL_BRIGHT * wA * 0.95
    ) / max(wC + wM + wY + wV * 0.85 + wE * 0.75 + wA * 0.95, 0.001);

    // Brighten colour saturation & blend boldly across valleys AND mid-slopes (high visibility)
    vec3 paperBase = mix(COL_CREAM, COL_WHITE, smoothstep(0.30, 0.96, c.x));
    float inkMask = mix(0.58, 0.95, smoothstep(0.08, 0.82, c.y));
    float crestLift = smoothstep(0.76, 1.0, c.x) * 0.42;
    vec3 base = mix(paperBase, inkMix, clamp(inkMask - crestLift, 0.28, 0.86));

    // Compose physically grounded studio lighting with vibrant translucent colour bounce
    vec3 lit = base * (0.76 + 0.36 * diffKey * shadow + 0.14 * ao);
    lit += inkMix * diffRim * (0.14 + 0.10 * uScroll);

    // Crisp satin sheen along crests
    float spec = specGGX(n, v, lKey, 0.32) * shadow;
    lit += COL_WHITE * min(spec, 0.65) * 0.28;
    lit += mix(COL_WHITE, inkMix, 0.45) * fresnel * 0.20;

    // Very light corner lift so full multi-colour stays vivid edge-to-edge
    float edgeFade = smoothstep(0.75, 1.55, length(uv * vec2(0.88, 1.05)));
    lit = mix(lit, mix(COL_WHITE, inkMix, 0.38), edgeFade * 0.18);

    // Soft tone-lift so whites stay pure crisp studio white
    lit = pow(clamp(lit, 0.0, 1.0), vec3(0.96));
    gl_FragColor = vec4(lit, 1.0);
  }
`;

interface Props {
  progressRef: { current: number };
  className?: string;
}

export default function SilkReliefScene({ progressRef, className = "" }: Props) {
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
      fragmentShader: RELIEF_FRAG,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    scene.add(quad);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      const dpr = w < 640 ? 0.9 : Math.min(window.devicePixelRatio, 1.5);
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
      smoothScroll += (progressRef.current - smoothScroll) * (1 - Math.exp(-dt * 5.0));
      uniforms.uTime.value = elapsed;
      uniforms.uScroll.value = smoothScroll;
      uniforms.uMouse.value.lerp(targetMouse, 1 - Math.exp(-dt * 4.5));
      renderer.render(scene, camera);
    };

    if (reduced) {
      uniforms.uScroll.value = 0;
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
