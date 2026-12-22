"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MOCKUP_HEX, THEME_COLORS, THEME_HEX, withAlpha } from "@/theme";
import { disposeTree, mountStage } from "./stage";
import { FONT, labelTexture, type Painter } from "./textures";

/* ------------------------------------------------------------------ */
/* Who We Print For — Scroll-driven dual-depth frosted 3D objects.    */
/* Replicates the exact editorial motion signature:                   */
/*   • Large hero frosted-acrylic object sweeps UP from bottom-right  */
/*     with heavy directional motion/DoF blur -> snaps razor-sharp -> */
/*     streaks UP & OUT with vertical blur as the next slide enters.  */
/*   • Smaller companion echo floats in the upper-right, softly       */
/*     blurred (depth-of-field bokeh) at a complementary angle.       */
/* All rendered inside ONE WebGL context via a two-pass separable     */
/* premultiplied-alpha Gaussian blur + ACES composite shader.         */
/* ------------------------------------------------------------------ */

const SLIDE_CENTERS = [0.08, 0.72] as const;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInCubic(t: number) {
  const x = clamp01(t);
  return x * x * x;
}

/* ------------------------------------------------------------------ */
/* Shared timeline math (also mirrored cleanly in Audiences.tsx)      */
/* ------------------------------------------------------------------ */

export interface SlideKinematics {
  /** -1 = fully below viewport, 0 = centered/sharp, +1 = exited above */
  offset: number;
  /** 0..1 visibility opacity */
  opacity: number;
  /** 0 = razor sharp, 1 = max blur */
  blur: number;
  /** 0..1 settle factor (1 when parked cleanly in focus) */
  settled: number;
}

export function getSlideKinematics(p: number, index: 0 | 1): SlideKinematics {
  if (index === 0) {
    // Starts immediately centered, sharp and balanced at p=0 (no empty top gap).
    if (p <= 0.28) {
      const hold = p / 0.28;
      return {
        offset: lerp(0, 0.03, hold),
        opacity: 1,
        blur: 0,
        settled: 1,
      };
    }
    const out = easeInCubic((p - 0.28) / 0.22);
    return {
      offset: lerp(0.03, 1.38, out),
      opacity: 1 - smoothstep(0.36, 0.50, p),
      blur: smoothstep(0.28, 0.43, p),
      settled: 1 - smoothstep(0.28, 0.39, p),
    };
  }

  // Slide 1 (B2C): starts peeking at p=0.34, snaps razor-sharp by p=0.58,
  // holds cleanly until p=0.88, gently lifts into release by p=1.00.
  if (p < 0.34) {
    return { offset: -1.3, opacity: 0, blur: 1, settled: 0 };
  }
  if (p < 0.58) {
    const t = easeOutCubic((p - 0.34) / 0.24);
    return {
      offset: lerp(-1.22, 0, t),
      opacity: smoothstep(0.34, 0.45, p),
      blur: lerp(1, 0, smoothstep(0.41, 0.575, p)),
      settled: smoothstep(0.44, 0.58, p),
    };
  }
  if (p <= 0.88) {
    const hold = (p - 0.58) / 0.30;
    return {
      offset: lerp(0, 0.025, hold),
      opacity: 1,
      blur: 0,
      settled: 1,
    };
  }
  const rel = smoothstep(0.88, 1.0, p);
  return {
    offset: lerp(0.025, 0.30, rel),
    opacity: 1 - rel * 0.14,
    blur: rel * 0.32,
    settled: 1 - rel * 0.35,
  };
}

export { SLIDE_CENTERS };

/* ------------------------------------------------------------------ */
/* Canvas Label Painters (high-res crisp print graphics inside glass) */
/* ------------------------------------------------------------------ */

const paintB2CWrap: Painter = (ctx, w, h) => {
  ctx.fillStyle = THEME_COLORS.creamGlow;
  ctx.fillRect(0, 0, w, h);

  // Repeating wrap pattern around the barrel
  for (const xOff of [0.06, 0.56]) {
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(w * xOff, h * 0.18, w * 0.04, h * 0.64);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = THEME_COLORS.primary;
    ctx.font = `900 ${h * 0.25}px ${FONT}`;
    ctx.fillText("QTY 1", w * (xOff + 0.065), h * 0.48);

    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.font = `800 ${h * 0.14}px ${FONT}`;
    ctx.fillText("YOUR DESIGN.", w * (xOff + 0.065), h * 0.68);

    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.55);
    ctx.font = `700 ${h * 0.085}px ${FONT}`;
    ctx.fillText("SONICPRINTS · B2C", w * (xOff + 0.065), h * 0.82);
  }
};

/* ------------------------------------------------------------------ */
/* Frosted Acrylic Materials (no heavy transmission pass needed)      */
/* ------------------------------------------------------------------ */

function createAcrylicMaterials() {
  // Outer clear frosted acrylic shell — glossy clearcoat + airy translucent body
  const frostedShell = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.creamGlow,
    roughness: 0.22,
    metalness: 0.02,
    transparent: true,
    opacity: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.5,
    iridescence: 0.35,
    iridescenceIOR: 1.32,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // Slightly thicker frosted flange / milky acrylic ring
  const milkyAcrylic = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.white,
    roughness: 0.3,
    metalness: 0.0,
    transparent: true,
    opacity: 0.62,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    depthWrite: false,
  });

  // Tinted internal refraction edge — warm burnt-amber / coral glow
  // (replaces the video's pink internal glass tint with SonicPrints' brand accent!)
  const amberEdgeGlass = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondaryBright,
    emissive: THEME_HEX.secondary,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.64,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Softer secondary coral-peach glass rim
  const peachRim = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondarySpot,
    emissive: THEME_HEX.secondaryGlow,
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.0,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Deep ink mechanical core (high contrast through the frosted shell)
  const inkCore = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.primary,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });

  // Brushed chrome hardware / rings / screws
  const chrome = new THREE.MeshPhysicalMaterial({
    color: MOCKUP_HEX.chrome,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.4,
    envMapIntensity: 1.45,
  });

  // Glossy dark glass optic center
  const opticDark = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.primaryDeep,
    roughness: 0.05,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.0,
    iridescence: 0.65,
    iridescenceIOR: 1.45,
  });

  // Domed clear front glass lens cap
  const clearOptic = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.creamGlow,
    roughness: 0.04,
    metalness: 0.05,
    transparent: true,
    opacity: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.1,
    iridescence: 0.5,
    depthWrite: false,
  });

  return { frostedShell, milkyAcrylic, amberEdgeGlass, peachRim, inkCore, chrome, opticDark, clearOptic };
}

type AcrylicMats = ReturnType<typeof createAcrylicMaterials>;

/* ------------------------------------------------------------------ */
/* Object 1 (B2B): Universal Frosted-Acrylic Executive Briefcase      */
/* Clean, iconic, zero-text sculptural B2B object built in frosted    */
/* acrylic glass, glowing burnt-amber inner rim, deep ink core, and   */
/* brushed chrome hardware (handle, clasps, seam, corner guards).     */
/* ------------------------------------------------------------------ */

function buildB2BBriefcase(mats: AcrylicMats) {
  const g = new THREE.Group();
  const W = 3.55;
  const H = 2.42;
  const D = 0.88;

  // 1. Deep forest-ink architectural inner core (gives crisp contrast through the frost)
  const innerCore = new THREE.Mesh(
    new RoundedBoxGeometry(W * 0.82, H * 0.78, D * 0.56, 4, 0.18),
    mats.inkCore,
  );
  g.add(innerCore);

  // Subtle internal vertical divider bars suggesting organized compartments inside
  const dividerMat = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondaryBright,
    emissive: THEME_HEX.secondary,
    emissiveIntensity: 0.18,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.65,
  });
  for (const dx of [-0.55, 0.55]) {
    const bar = new THREE.Mesh(new RoundedBoxGeometry(0.06, H * 0.82, D * 0.64, 2, 0.02), dividerMat);
    bar.position.x = dx;
    bar.renderOrder = 1;
    g.add(bar);
  }

  // 2. Glowing burnt-amber tinted acrylic inner liner (signature glass edge tint)
  const amberLiner = new THREE.Mesh(
    new RoundedBoxGeometry(W * 0.94, H * 0.92, D * 0.82, 5, 0.22),
    mats.amberEdgeGlass,
  );
  amberLiner.renderOrder = 2;
  g.add(amberLiner);

  // 3. Outer frosted-acrylic sculpted briefcase shell
  const outerShell = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.26), mats.frostedShell);
  outerShell.renderOrder = 3;
  g.add(outerShell);

  // 4. Sculptural minimalist ribbed grooves on front & back (luxury hard-case detail)
  for (const zSide of [-1, 1]) {
    for (const rx of [-0.95, 0, 0.95]) {
      const rib = new THREE.Mesh(
        new RoundedBoxGeometry(0.14, H * 0.72, 0.08, 3, 0.04),
        mats.milkyAcrylic,
      );
      rib.position.set(rx, -0.06, zSide * (D * 0.5 - 0.005));
      rib.renderOrder = 4;
      g.add(rib);
    }
  }

  // 5. Brushed chrome horizontal center valance / parting seam band
  const seamBand = new THREE.Mesh(
    new RoundedBoxGeometry(W + 0.06, 0.11, D + 0.06, 2, 0.04),
    mats.chrome,
  );
  seamBand.position.y = H * 0.22;
  seamBand.renderOrder = 5;
  g.add(seamBand);

  // Soft amber accent strip nestled just beneath the chrome seam
  const accentStrip = new THREE.Mesh(
    new RoundedBoxGeometry(W + 0.04, 0.04, D + 0.04, 2, 0.015),
    mats.amberEdgeGlass,
  );
  accentStrip.position.y = H * 0.145;
  accentStrip.renderOrder = 5;
  g.add(accentStrip);

  // 6. Twin precision brushed-chrome clasp latches on front upper edge
  for (const lx of [-0.88, 0.88]) {
    const latch = new THREE.Group();
    latch.position.set(lx, H * 0.22, D * 0.5 + 0.05);

    const housing = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.34, 0.11, 3, 0.03), mats.chrome);
    housing.renderOrder = 6;
    latch.add(housing);

    const lockBar = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.09, 0.13, 2, 0.02), mats.inkCore);
    lockBar.position.y = -0.03;
    lockBar.renderOrder = 7;
    latch.add(lockBar);

    const glowDot = new THREE.Mesh(
      new RoundedBoxGeometry(0.14, 0.035, 0.145, 2, 0.01),
      new THREE.MeshPhysicalMaterial({
        color: THEME_HEX.secondaryBright,
        emissive: THEME_HEX.secondary,
        emissiveIntensity: 0.5,
        roughness: 0.18,
      }),
    );
    glowDot.position.y = 0.085;
    glowDot.renderOrder = 7;
    latch.add(glowDot);

    g.add(latch);
  }

  // 7. Arched top handle anchored cleanly onto chrome brackets
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, H * 0.5 - 0.02, 0),
    new THREE.Vector3(-0.58, H * 0.5 + 0.42, 0),
    new THREE.Vector3(-0.34, H * 0.5 + 0.58, 0),
    new THREE.Vector3(0, H * 0.5 + 0.62, 0),
    new THREE.Vector3(0.34, H * 0.5 + 0.58, 0),
    new THREE.Vector3(0.58, H * 0.5 + 0.42, 0),
    new THREE.Vector3(0.62, H * 0.5 - 0.02, 0),
  ]);
  const handleTube = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 36, 0.105, 16, false), mats.inkCore);
  handleTube.renderOrder = 5;
  g.add(handleTube);

  // Subtle frosted grip sleeve along the top curve of the handle
  const gripCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, H * 0.5 + 0.57, 0),
    new THREE.Vector3(0, H * 0.5 + 0.62, 0),
    new THREE.Vector3(0.36, H * 0.5 + 0.57, 0),
  ]);
  const gripSleeve = new THREE.Mesh(new THREE.TubeGeometry(gripCurve, 20, 0.132, 16, false), mats.frostedShell);
  gripSleeve.renderOrder = 6;
  g.add(gripSleeve);

  // Chrome handle anchor brackets + subtle amber collar rings
  for (const bx of [-0.62, 0.62]) {
    const bracket = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.22, 0.34, 3, 0.04), mats.chrome);
    bracket.position.set(bx, H * 0.5 + 0.03, 0);
    bracket.renderOrder = 6;
    g.add(bracket);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 12, 24), mats.amberEdgeGlass);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, H * 0.5 + 0.15, 0);
    ring.renderOrder = 6;
    g.add(ring);
  }

  // 8. Brushed chrome corner guards on bottom corners for industrial polish
  for (const sx of [-1, 1]) {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.44, 2, 0.04), mats.chrome);
    foot.position.set(sx * (W * 0.32), -H * 0.5 - 0.02, 0);
    foot.renderOrder = 5;
    g.add(foot);
  }

  return { group: g };
}

/* ------------------------------------------------------------------ */
/* Object 2 (B2C): Frosted Acrylic Studio Print Lens / Drum           */
/* Mirrors the video's iconic translucent stepped glass lens barrel   */
/* with metallic rings, tinted inner flanges & dark optic core.       */
/* ------------------------------------------------------------------ */

function buildCustomPrintLens(mats: AcrylicMats, wrapTex: THREE.Texture) {
  const g = new THREE.Group();
  // Orient lens axis slightly forward so rings and optic face gleam right at the viewer
  const axis = new THREE.Group();
  axis.rotation.x = Math.PI / 2;
  g.add(axis);

  // Rear dark base plate
  const backCap = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.26, 48), mats.inkCore);
  backCap.position.y = -1.12;
  axis.add(backCap);

  // Rear glowing amber refraction flange ring (echoes the pink glass back flange in video 00:05)
  const rearTint = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.08, 18, 56), mats.amberEdgeGlass);
  rearTint.rotation.x = Math.PI / 2;
  rearTint.position.y = -0.94;
  rearTint.renderOrder = 2;
  axis.add(rearTint);

  // Stepped frosted acrylic outer barrel segments
  const backBarrel = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.28, 0.72, 56), mats.milkyAcrylic);
  backBarrel.position.y = -0.62;
  backBarrel.renderOrder = 3;
  axis.add(backBarrel);

  // Printed custom wrap collar ("QTY 1 · YOUR DESIGN.") visible through the frost
  const wrapMat = new THREE.MeshPhysicalMaterial({
    map: wrapTex,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.4,
    envMapIntensity: 0.4,
  });
  const wrapBand = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.66, 56, 1, true), wrapMat);
  wrapBand.position.y = -0.02;
  axis.add(wrapBand);

  // Brushed chrome inner focus ring
  const chromeRingA = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.26, 0.14, 56), mats.chrome);
  chromeRingA.position.y = -0.26;
  axis.add(chromeRingA);

  const chromeRingB = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.12, 56), mats.chrome);
  chromeRingB.position.y = 0.36;
  axis.add(chromeRingB);

  // Sculpted frosted ribbed outer grip sleeve
  const midBarrel = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.39, 0.78, 56), mats.frostedShell);
  midBarrel.position.y = 0.12;
  midBarrel.renderOrder = 4;
  axis.add(midBarrel);

  // Subtle ribbed rings around mid-barrel
  for (let i = 0; i < 6; i++) {
    const ry = -0.18 + i * 0.12;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.026, 10, 56), mats.milkyAcrylic);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    rib.renderOrder = 5;
    axis.add(rib);
  }

  // Front tinted amber acrylic lens collar
  const frontTint = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.095, 18, 56), mats.amberEdgeGlass);
  frontTint.rotation.x = Math.PI / 2;
  frontTint.position.y = 0.66;
  frontTint.renderOrder = 3;
  axis.add(frontTint);

  // Wide front frosted flare ring
  const frontBezel = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.44, 0.56, 56, 1, true), mats.frostedShell);
  frontBezel.position.y = 0.80;
  frontBezel.renderOrder = 4;
  axis.add(frontBezel);

  // Thick milky acrylic front lip torus
  const frontLip = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.11, 22, 64), mats.milkyAcrylic);
  frontLip.rotation.x = Math.PI / 2;
  frontLip.position.y = 1.06;
  frontLip.renderOrder = 5;
  axis.add(frontLip);

  // Deep dark aperture core & concentric lens baffles
  const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.9, 1.65, 48), mats.inkCore);
  coreTube.position.y = 0.05;
  axis.add(coreTube);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 16, 48), mats.chrome);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.88;
  axis.add(innerRing);

  const opticElement = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 42, 24, 0, Math.PI * 2, 0, Math.PI * 0.42),
    mats.opticDark,
  );
  opticElement.position.y = 0.36;
  axis.add(opticElement);

  // Clear glossy domed outer front glass element
  const frontDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.36, 42, 24, 0, Math.PI * 2, 0, Math.PI * 0.32),
    mats.clearOptic,
  );
  frontDome.position.y = 0.16;
  frontDome.renderOrder = 6;
  axis.add(frontDome);

  // Tiny amber index lug on top edge (signature camera-lens registration dot)
  const dot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16),
    new THREE.MeshPhysicalMaterial({
      color: THEME_HEX.secondaryBright,
      emissive: THEME_HEX.secondary,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }),
  );
  dot.position.set(0, 0.72, 1.48);
  dot.rotation.x = Math.PI / 2;
  dot.renderOrder = 6;
  axis.add(dot);

  // Little side mounting lugs catching chrome light
  const lugGeo = new THREE.BoxGeometry(0.18, 0.24, 0.16);
  for (const ang of [0.4, -0.4, Math.PI + 0.4, Math.PI - 0.4]) {
    const lug = new THREE.Mesh(lugGeo, mats.chrome);
    lug.position.set(Math.cos(ang) * 1.44, 0.76, Math.sin(ang) * 1.44);
    lug.rotation.y = -ang;
    lug.renderOrder = 5;
    axis.add(lug);
  }

  return { group: g, axis };
}

/* ------------------------------------------------------------------ */
/* GLSL Two-Pass Separable Gaussian Blur + ACES Composite Shaders     */
/* Preserves premultiplied alpha so blurred frosted edges NEVER form  */
/* dark halos on the light studio background.                         */
/* ------------------------------------------------------------------ */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 13-tap Gaussian blur pass (premultiplied RGBA in -> premultiplied RGBA out)
const BLUR_FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uDir;      // uv step per tap (0,0 = crisp single fetch)
  varying vec2 vUv;

  void main() {
    if (dot(uDir, uDir) < 1e-10) {
      gl_FragColor = texture2D(uTex, vUv);
      return;
    }
    vec4 sum = vec4(0.0);
    sum += texture2D(uTex, vUv - uDir * 6.0) * 0.0089;
    sum += texture2D(uTex, vUv - uDir * 5.0) * 0.0217;
    sum += texture2D(uTex, vUv - uDir * 4.0) * 0.0445;
    sum += texture2D(uTex, vUv - uDir * 3.0) * 0.0772;
    sum += texture2D(uTex, vUv - uDir * 2.0) * 0.1132;
    sum += texture2D(uTex, vUv - uDir * 1.0) * 0.1404;
    sum += texture2D(uTex, vUv)              * 0.1502;
    sum += texture2D(uTex, vUv + uDir * 1.0) * 0.1404;
    sum += texture2D(uTex, vUv + uDir * 2.0) * 0.1132;
    sum += texture2D(uTex, vUv + uDir * 3.0) * 0.0772;
    sum += texture2D(uTex, vUv + uDir * 4.0) * 0.0445;
    sum += texture2D(uTex, vUv + uDir * 5.0) * 0.0217;
    sum += texture2D(uTex, vUv + uDir * 6.0) * 0.0089;
    gl_FragColor = sum;
  }
`;

// Vertical blur + ACESFilmic tone mapping + linear->sRGB + premultiplied composite to screen
const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uDir;
  uniform float uOpacity;
  uniform float uExposure;
  varying vec2 vUv;

  vec3 rrtAndOdtFit(vec3 v) {
    vec3 a = v * (v + 0.0245786) - 0.000090537;
    vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
    return a / b;
  }

  vec3 acesFilmic(vec3 color) {
    const mat3 inputMat = mat3(
      vec3(0.59719, 0.07600, 0.02840),
      vec3(0.35458, 0.90834, 0.13383),
      vec3(0.04823, 0.01566, 0.83777)
    );
    const mat3 outputMat = mat3(
      vec3( 1.60475, -0.10208, -0.00327),
      vec3(-0.53108,  1.10813, -0.07276),
      vec3(-0.07367, -0.00605,  1.07602)
    );
    color *= uExposure / 0.6;
    color = inputMat * color;
    color = rrtAndOdtFit(color);
    color = outputMat * color;
    return clamp(color, 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 c) {
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  void main() {
    vec4 sum;
    if (dot(uDir, uDir) < 1e-10) {
      sum = texture2D(uTex, vUv);
    } else {
      sum = vec4(0.0);
      sum += texture2D(uTex, vUv - uDir * 6.0) * 0.0089;
      sum += texture2D(uTex, vUv - uDir * 5.0) * 0.0217;
      sum += texture2D(uTex, vUv - uDir * 4.0) * 0.0445;
      sum += texture2D(uTex, vUv - uDir * 3.0) * 0.0772;
      sum += texture2D(uTex, vUv - uDir * 2.0) * 0.1132;
      sum += texture2D(uTex, vUv - uDir * 1.0) * 0.1404;
      sum += texture2D(uTex, vUv)              * 0.1502;
      sum += texture2D(uTex, vUv + uDir * 1.0) * 0.1404;
      sum += texture2D(uTex, vUv + uDir * 2.0) * 0.1132;
      sum += texture2D(uTex, vUv + uDir * 3.0) * 0.0772;
      sum += texture2D(uTex, vUv + uDir * 4.0) * 0.0445;
      sum += texture2D(uTex, vUv + uDir * 5.0) * 0.0217;
      sum += texture2D(uTex, vUv + uDir * 6.0) * 0.0089;
    }

    float a = clamp(sum.a * uOpacity, 0.0, 1.0);
    if (a < 0.001) discard;

    vec3 straight = sum.rgb / max(sum.a, 0.0001);
    vec3 mapped = linearToSrgb(acesFilmic(straight));
    gl_FragColor = vec4(mapped * a, a);
  }
`;

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

interface Props {
  progressRef: { current: number };
  className?: string;
}

export default function AudienceScene({ progressRef, className = "" }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    return mountStage(
      host,
      ({ renderer, scene, camera, pointer, reduced }) => {
        renderer.autoClear = false;
        // Tone-mapping runs once inside our composite shader so direct & blurred frames match 100%.
        renderer.toneMapping = THREE.NoToneMapping;

        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        const setupLights = (target: THREE.Scene) => {
          target.environment = envTex;
          target.add(new THREE.HemisphereLight(THEME_HEX.white, THEME_HEX.cream, 0.62));

          const key = new THREE.DirectionalLight(THEME_HEX.creamGlow, 1.45);
          key.position.set(-4, 5.5, 7);
          target.add(key);

          const rim = new THREE.DirectionalLight(THEME_HEX.secondarySpot, 1.25);
          rim.position.set(6, -1.5, 3.5);
          target.add(rim);

          const fill = new THREE.DirectionalLight(THEME_HEX.white, 0.68);
          fill.position.set(2, 6, -4);
          target.add(fill);
        };

        // Main scene stays empty for mountStage disposal safety; we render into sub-scenes.
        const heroScene = new THREE.Scene();
        const echoScene = new THREE.Scene();
        setupLights(heroScene);
        setupLights(echoScene);

        const mats = createAcrylicMaterials();
        const b2cWrap = labelTexture(1024, 384, paintB2CWrap);

        // Hero + Echo pair for Slide 0 (B2B universal briefcase) and Slide 1 (B2C)
        const b2bHero = buildB2BBriefcase(mats);
        const b2bEcho = buildB2BBriefcase(mats);
        const b2cHero = buildCustomPrintLens(mats, b2cWrap.texture);
        const b2cEcho = buildCustomPrintLens(mats, b2cWrap.texture);

        const heroHolders = [new THREE.Group(), new THREE.Group()];
        const echoHolders = [new THREE.Group(), new THREE.Group()];
        heroHolders[0].add(b2bHero.group);
        echoHolders[0].add(b2bEcho.group);
        heroHolders[1].add(b2cHero.group);
        echoHolders[1].add(b2cEcho.group);

        heroScene.add(heroHolders[0], heroHolders[1]);
        echoScene.add(echoHolders[0], echoHolders[1]);

        document.fonts.ready
          .then(() => {
            b2cWrap.repaint();
          })
          .catch(() => {});

        // Offscreen render targets (full res for hero, half res for soft blurred echo)
        const rtOpts: THREE.RenderTargetOptions = {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
          type: THREE.UnsignedByteType,
          depthBuffer: true,
        };
        const rtFg = new THREE.WebGLRenderTarget(1, 1, rtOpts);
        const rtFgTmp = new THREE.WebGLRenderTarget(1, 1, rtOpts);
        const rtBg = new THREE.WebGLRenderTarget(1, 1, rtOpts);
        const rtBgTmp = new THREE.WebGLRenderTarget(1, 1, rtOpts);

        // Fullscreen post-processing quad
        const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const quadGeo = new THREE.PlaneGeometry(2, 2);

        const blurMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: BLUR_FRAG,
          uniforms: {
            uTex: { value: null },
            uDir: { value: new THREE.Vector2() },
          },
          depthTest: false,
          depthWrite: false,
          transparent: false,
        });

        const compositeMat = new THREE.ShaderMaterial({
          vertexShader: FULLSCREEN_VERT,
          fragmentShader: COMPOSITE_FRAG,
          uniforms: {
            uTex: { value: null },
            uDir: { value: new THREE.Vector2() },
            uOpacity: { value: 1 },
            uExposure: { value: 1.02 },
          },
          depthTest: false,
          depthWrite: false,
          transparent: true,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.OneFactor,
          blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        });

        const blurScene = new THREE.Scene();
        blurScene.add(new THREE.Mesh(quadGeo, blurMat));
        const compScene = new THREE.Scene();
        compScene.add(new THREE.Mesh(quadGeo, compositeMat));

        let viewW = 1;
        let viewH = 1;
        let layoutScale = 1;
        let isMobile = false;

        // Smooth local progress so mouse-wheel ticks glide seamlessly
        let smoothP = progressRef.current;

        const drawBlurred = (
          srcScene: THREE.Scene,
          rtA: THREE.WebGLRenderTarget,
          rtB: THREE.WebGLRenderTarget,
          blurX: number,
          blurY: number,
          opacity: number,
        ) => {
          if (opacity <= 0.008) return;

          renderer.setRenderTarget(rtA);
          renderer.setClearColor(0x000000, 0);
          renderer.clear(true, true, false);
          renderer.render(srcScene, camera);

          const texW = Math.max(1, rtA.width);
          const texH = Math.max(1, rtA.height);
          const isSharp = blurX < 0.05 && blurY < 0.05;

          if (isSharp) {
            // Fast single-fetch crisp path through identical ACES + sRGB composite
            renderer.setRenderTarget(null);
            compositeMat.uniforms.uTex.value = rtA.texture;
            compositeMat.uniforms.uDir.value.set(0, 0);
            compositeMat.uniforms.uOpacity.value = opacity;
            renderer.render(compScene, quadCam);
            return;
          }

          // Multi-pass separable Gaussian blur eliminates ghosting on high-contrast label edges.
          const heavy = Math.max(blurX, blurY) > 2.8;
          if (heavy) {
            // Pre-soften pass (H -> rtB, V -> rtA)
            renderer.setRenderTarget(rtB);
            renderer.setClearColor(0x000000, 0);
            renderer.clear(true, false, false);
            blurMat.uniforms.uTex.value = rtA.texture;
            blurMat.uniforms.uDir.value.set((blurX * 0.48) / texW, 0);
            renderer.render(blurScene, quadCam);

            renderer.setRenderTarget(rtA);
            renderer.setClearColor(0x000000, 0);
            renderer.clear(true, false, false);
            blurMat.uniforms.uTex.value = rtB.texture;
            blurMat.uniforms.uDir.value.set(0, (blurY * 0.48) / texH);
            renderer.render(blurScene, quadCam);
          }

          // Main pass: Horizontal separable blur (rtA -> rtB)
          renderer.setRenderTarget(rtB);
          renderer.setClearColor(0x000000, 0);
          renderer.clear(true, false, false);
          blurMat.uniforms.uTex.value = rtA.texture;
          blurMat.uniforms.uDir.value.set((blurX * 0.65) / texW, 0);
          renderer.render(blurScene, quadCam);

          // Main pass: Vertical separable blur + ACES + sRGB + premultiply directly to screen
          renderer.setRenderTarget(null);
          compositeMat.uniforms.uTex.value = rtB.texture;
          compositeMat.uniforms.uDir.value.set(0, (blurY * 0.65) / texH);
          compositeMat.uniforms.uOpacity.value = opacity;
          renderer.render(compScene, quadCam);
        };

        return {
          resize: (w, h) => {
            viewW = Math.max(1, w);
            viewH = Math.max(1, h);
            const dpr = Math.min(window.devicePixelRatio, 1.5);
            const fw = Math.max(1, Math.round(viewW * dpr));
            const fh = Math.max(1, Math.round(viewH * dpr));
            rtFg.setSize(fw, fh);
            rtFgTmp.setSize(fw, fh);

            // Half-res target for the soft upper-right echo (natural extra smoothness + cheap)
            const bw = Math.max(1, Math.round(fw * 0.5));
            const bh = Math.max(1, Math.round(fh * 0.5));
            rtBg.setSize(bw, bh);
            rtBgTmp.setSize(bw, bh);

            isMobile = viewW < 768;
            const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
            const halfW = halfH * (viewW / viewH);
            layoutScale = isMobile
              ? Math.min(0.68, (halfW * 2) / 5.2, (halfH * 2) / 8.5)
              : Math.min(1.16, (halfW * 2) / 11.4, (halfH * 2) / 7.2);
          },
          update: (t, dt) => {
            const targetP = progressRef.current;
            smoothP = reduced ? targetP : lerp(smoothP, targetP, 1 - Math.exp(-dt * 11));

            const k0 = getSlideKinematics(smoothP, 0);
            const k1 = getSlideKinematics(smoothP, 1);
            const ks = [k0, k1] as const;

            // Compute viewport half-extents in world units for exact placement
            const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
            const halfW = halfH * (viewW / viewH);

            for (let i = 0; i < 2; i++) {
              const k = ks[i];
              const hero = heroHolders[i];
              const echo = echoHolders[i];

              const floatY = Math.sin(t * 0.9 + i * 2.1) * 0.1;
              const px = pointer.x * 0.18;
              const py = pointer.y * 0.12;

              // Hero position: sweeps UP from bottom-right -> right-center -> streaks UP & OUT top-right
              const heroBaseX = isMobile ? halfW * 0.16 : halfW * 0.44;
              const heroBaseY = isMobile ? -halfH * 0.36 : -halfH * 0.12;
              hero.position.set(
                heroBaseX + Math.sin(k.offset * 1.4) * 0.35 + px * 0.45,
                heroBaseY + k.offset * (halfH * 1.85) + floatY + py * 0.3,
                0.25,
              );

              // Dynamic scroll-driven tilt — dramatically rotates as it enters and leaves
              if (i === 0) {
                hero.rotation.set(
                  -0.16 + k.offset * 0.58 + Math.sin(t * 0.5) * 0.04 - py * 0.35,
                  -0.52 + k.offset * 0.65 + Math.cos(t * 0.42) * 0.05 + px * 0.55,
                  0.36 - k.offset * 0.32 + Math.sin(t * 0.35) * 0.025,
                );
              } else {
                hero.rotation.set(
                  0.22 + k.offset * 0.52 + Math.sin(t * 0.46) * 0.05 - py * 0.38,
                  -0.58 + k.offset * 0.72 + Math.cos(t * 0.38) * 0.06 + px * 0.62,
                  -0.28 + k.offset * 0.26 + Math.sin(t * 0.3) * 0.03,
                );
              }

              // Slight scale punch while moving fast (mimics close camera fly-by in video 00:01 & 00:03)
              const flyScale = 1 + Math.abs(k.offset) * 0.16;
              hero.scale.setScalar(layoutScale * flyScale * (i === 1 ? 1.06 : 1.0));
              hero.visible = k.opacity > 0.008;

              // Upper-right distant companion echo object — perpetually softly blurred!
              const echoBaseX = isMobile ? halfW * 0.58 : halfW * 0.66;
              const echoBaseY = isMobile ? halfH * 0.48 : halfH * 0.56;
              echo.position.set(
                echoBaseX - k.offset * 0.5 + px * 0.22,
                echoBaseY + k.offset * (halfH * 1.15) - floatY * 0.7 + py * 0.16,
                -2.6,
              );
              echo.rotation.set(
                0.35 + k.offset * 0.4 + Math.sin(t * 0.33 + i) * 0.07,
                -0.85 - k.offset * 0.55 + t * 0.06,
                0.62 - k.offset * 0.25,
              );
              echo.scale.setScalar(layoutScale * (isMobile ? 0.36 : 0.48));
              echo.visible = k.opacity > 0.02;
            }

            // Store blur/opacity state via userData for render()
            scene.userData.k0 = k0;
            scene.userData.k1 = k1;
          },
          render: () => {
            const k0 = (scene.userData.k0 as SlideKinematics | undefined) ?? getSlideKinematics(progressRef.current, 0);
            const k1 = (scene.userData.k1 as SlideKinematics | undefined) ?? getSlideKinematics(progressRef.current, 1);
            const ks = [k0, k1] as const;

            renderer.setRenderTarget(null);
            renderer.setClearColor(0x000000, 0);
            renderer.clear(true, true, false);

            // 1. Background blurred echo objects (always soft DoF bokeh!)
            for (let i = 0; i < 2; i++) {
              const k = ks[i];
              if (k.opacity <= 0.02) continue;
              echoHolders[0].visible = i === 0;
              echoHolders[1].visible = i === 1;
              const echoFade = k.opacity * (0.42 + k.settled * 0.34);
              drawBlurred(echoScene, rtBg, rtBgTmp, 4.2 + k.blur * 3.0, 5.2 + k.blur * 4.5, echoFade);
            }

            // 2. Foreground hero objects — razor-sharp when settled, vertical motion-blurred during entry/exit!
            for (let i = 0; i < 2; i++) {
              const k = ks[i];
              if (k.opacity <= 0.008) continue;
              heroHolders[0].visible = i === 0;
              heroHolders[1].visible = i === 1;
              // Vertical blur stretches stronger than horizontal, replicating frames 00:01, 00:03, 00:04, 00:06!
              const bx = k.blur < 0.02 ? 0 : k.blur * 3.6;
              const by = k.blur < 0.02 ? 0 : k.blur * 8.2;
              drawBlurred(heroScene, rtFg, rtFgTmp, bx, by, k.opacity);
            }
          },
          dispose: () => {
            disposeTree(heroScene);
            disposeTree(echoScene);
            rtFg.dispose();
            rtFgTmp.dispose();
            rtBg.dispose();
            rtBgTmp.dispose();
            quadGeo.dispose();
            blurMat.dispose();
            compositeMat.dispose();
            envTex.dispose();
            heroScene.environment = null;
            echoScene.environment = null;
          },
        };
      },
      { fov: 36, cameraZ: 11, pointerEase: 5 },
    );
  }, [progressRef]);

  return <div ref={hostRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`} />;
}
