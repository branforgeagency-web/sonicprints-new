"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PRESS_COLOR_CHIPS, THEME_COLORS, THEME_HEX, withAlpha } from "@/theme";
import { createHeroFx, HERO_INTRO } from "./heroFx";
import { BRAND, disposeTree, mountStage } from "./stage";
import { FONT, labelTexture, type Painter } from "./textures";

/* ------------------------------------------------------------------ */
/* Home hero — "The Paper Run".                                        */
/* One continuous paper web falls between two press rollers: it goes   */
/* in blank and comes out printed with SonicPrints work. The paper     */
/* ripples, bends away from the cursor, and on scroll the camera       */
/* glides down onto the fresh print until paper fills the frame.       */
/* ------------------------------------------------------------------ */

const PAPER_W = 3.0; // across the web
const TILE = 12; // world length of one repeat of the print artwork (4096px at 1024px / 3 units)
const SPEED = 0.24; // calm, readable web feed speed (units per second)
const ROLLER_R = 0.24;
const SEG_L = 520;
const SEG_W = 40;

const PAPER = THEME_COLORS.cream;
const INK = THEME_COLORS.primary;
const ACCENT = THEME_COLORS.secondary;

/* the web's route: from inside the printer chassis, out the front slot, curving gracefully toward the viewer */
const SLOT_EXIT = new THREE.Vector3(0, -0.1, 1.18);
const ROUTE = [
  [0, 0.25, -1.0],
  [0, 0.02, 0.2],
  [0, -0.1, 1.18],
  [0, -0.32, 2.05],
  [0, -0.88, 2.95],
  [0, -1.52, 3.75],
  [0, -1.42, 4.45],
  [0, -2.15, 5.8],
  [0, -2.55, 7.6],
  [0, -2.65, 9.8],
  [0, -2.85, 12.2],
] as const;

/* ------------------------------------------------------------------ */
/* Print artwork: four panels on one long sheet (1024 × 4096)          */
/* ------------------------------------------------------------------ */

function cropMarks(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.strokeStyle = withAlpha(THEME_COLORS.ink, 0.55);
  ctx.lineWidth = 2;
  const m = 18;
  const l = 34;
  for (const [cx, cy, sx, sy] of [
    [x, y, -1, -1],
    [x + w, y, 1, -1],
    [x, y + h, -1, 1],
    [x + w, y + h, 1, 1],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * m, cy);
    ctx.lineTo(cx + sx * (m + l), cy);
    ctx.moveTo(cx, cy + sy * m);
    ctx.lineTo(cx, cy + sy * (m + l));
    ctx.stroke();
  }
}

function registration(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = withAlpha(THEME_COLORS.ink, 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.moveTo(x - r * 1.6, y);
  ctx.lineTo(x + r * 1.6, y);
  ctx.moveTo(x, y - r * 1.6);
  ctx.lineTo(x, y + r * 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.stroke();
}

function wordmark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fg: string, align: CanvasTextAlign = "left") {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  const ws = ctx.measureText("Sonic").width;
  const wp = ctx.measureText("Prints").width;
  const x0 = align === "center" ? x - (ws + wp) / 2 : x;
  ctx.textAlign = "left";
  ctx.fillStyle = fg;
  ctx.fillText("Sonic", x0, y);
  ctx.fillStyle = ACCENT;
  ctx.fillText("Prints", x0 + ws, y);
}

const printSheet: Painter = (ctx, w, h) => {
  const P = h / 4; // panel height (1024)
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);

  const mx = 96; // print area inset
  const iw = w - mx * 2;

  for (let i = 0; i < 4; i++) {
    const top = i * P;
    const y = top + 110;
    const ih = P - 220;

    /* trim marks, registration targets and a colour bar, like a real press sheet */
    cropMarks(ctx, mx, y, iw, ih);
    registration(ctx, mx / 2, top + P / 2, 14);
    registration(ctx, w - mx / 2, top + P / 2, 14);
    const bars = PRESS_COLOR_CHIPS;
    bars.forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.fillRect(mx + k * 30, top + 42, 26, 18);
    });
    ctx.fillStyle = withAlpha(THEME_COLORS.ink, 0.45);
    ctx.font = `500 15px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(`SONICPRINTS · SHEET 0${i + 1} · GANDHIPURAM PRESS`, w - mx, top + 58);
    ctx.textAlign = "left";

    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, y, iw, ih);
    ctx.clip();

    if (i === 0) {
      /* brand board */
      ctx.fillStyle = INK;
      ctx.fillRect(mx, y, iw, ih);
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(mx + iw - 120, y + 150, 260, 0, Math.PI * 2);
      ctx.fill();
      wordmark(ctx, mx + 60, y + ih * 0.62, 132, PAPER);
      ctx.fillStyle = withAlpha(THEME_COLORS.cream, 0.7);
      ctx.font = `500 30px ${FONT}`;
      ctx.fillText("WE DON'T JUST PRINT. WE BUILD BRANDS.", mx + 64, y + ih * 0.62 + 70);
      ctx.fillStyle = withAlpha(THEME_COLORS.cream, 0.35);
      ctx.fillRect(mx + 64, y + ih - 90, iw - 128, 2);
      ctx.font = `500 22px ${FONT}`;
      ctx.fillStyle = withAlpha(THEME_COLORS.cream, 0.6);
      ctx.fillText("CUSTOM PRINTING · COIMBATORE", mx + 64, y + ih - 50);
    } else if (i === 1) {
      /* business cards, 2 × 3 */
      const gap = 28;
      const cw = (iw - gap) / 2;
      const ch = (ih - gap * 2) / 3;
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 2; c++) {
          const x = mx + c * (cw + gap);
          const yy = y + r * (ch + gap);
          const dark = (r + c) % 2 === 0;
          ctx.fillStyle = dark ? INK : THEME_COLORS.creamWarm;
          ctx.fillRect(x, yy, cw, ch);
          wordmark(ctx, x + 34, yy + ch * 0.48, 46, dark ? PAPER : INK);
          ctx.fillStyle = dark ? withAlpha(THEME_COLORS.cream, 0.6) : withAlpha(THEME_COLORS.ink, 0.55);
          ctx.font = `500 17px ${FONT}`;
          ctx.fillText("info@sonicprints.in  ·  +91 73387 53815", x + 36, yy + ch - 34);
          ctx.fillStyle = ACCENT;
          ctx.fillRect(x + cw - 56, yy + 30, 24, 24);
        }
    } else if (i === 2) {
      /* poster */
      ctx.fillStyle = ACCENT;
      ctx.fillRect(mx, y, iw, ih);
      ctx.fillStyle = INK;
      ctx.font = `900 150px ${FONT}`;
      ctx.fillText("PRINT", mx + 50, y + 210);
      ctx.fillText("YOUR", mx + 50, y + 360);
      ctx.fillText("BRAND", mx + 50, y + 510);
      ctx.fillStyle = PAPER;
      ctx.font = `900 64px ${FONT}`;
      ctx.fillText("ON ANYTHING.", mx + 56, y + 610);
      ctx.fillStyle = withAlpha(THEME_COLORS.ink, 0.75);
      ctx.font = `500 22px ${FONT}`;
      ctx.fillText("12 READY-MADE KITS  ·  QUOTE IN 2 WORKING HOURS", mx + 56, y + ih - 46);
    } else if (i === 3) {
      /* clean cream sheet with centered burnt-orange PRINT YOUR BRAND banner (first out of the slot) */
      ctx.fillStyle = ACCENT;
      const bw = iw * 0.84;
      const bh = 230;
      const bx = mx + (iw - bw) / 2;
      const by = y + ih * 0.36;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = PAPER;
      ctx.font = `800 58px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PRINT YOUR BRAND", mx + iw / 2, by + bh / 2 + 2);
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = withAlpha(THEME_COLORS.ink, 0.55);
      ctx.font = `500 22px ${FONT}`;
      ctx.fillText("CUSTOM PRINTING  ·  12 READY-MADE KITS", mx + iw / 2, by + bh + 72);
      wordmark(ctx, mx + iw / 2, y + ih - 52, 54, INK, "center");
      ctx.textAlign = "left";
    }
    ctx.restore();
  }
};

/* ------------------------------------------------------------------ */
/* Paper web geometry: a strip along the route, width along world X    */
/* uv = (across 0..1, arc length)                                      */
/* ------------------------------------------------------------------ */

function buildWeb(curve: THREE.CatmullRomCurve3) {
  const pts = curve.getSpacedPoints(SEG_L);
  const length = curve.getLength();
  const pos = new Float32Array((SEG_L + 1) * (SEG_W + 1) * 3);
  const nor = new Float32Array(pos.length);
  const uv = new Float32Array((SEG_L + 1) * (SEG_W + 1) * 2);
  const X = new THREE.Vector3(1, 0, 0);
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= SEG_L; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(SEG_L, i + 1)];
    t.subVectors(b, a).normalize();
    n.crossVectors(t, X).normalize();
    const s = (i / SEG_L) * length;
    for (let j = 0; j <= SEG_W; j++) {
      const u = j / SEG_W;
      const k = i * (SEG_W + 1) + j;
      pos.set([(u - 0.5) * PAPER_W, pts[i].y, pts[i].z], k * 3);
      nor.set([n.x, n.y, n.z], k * 3);
      uv.set([u, s], k * 2);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < SEG_L; i++)
    for (let j = 0; j < SEG_W; j++) {
      const a = i * (SEG_W + 1) + j;
      const b = a + SEG_W + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  // arc length of the slot exit (closest sample to SLOT_EXIT)
  let nip = 0;
  let best = Infinity;
  pts.forEach((p, i) => {
    const d = p.distanceToSquared(SLOT_EXIT);
    if (d < best) {
      best = d;
      nip = (i / SEG_L) * length;
    }
  });
  return { geo, length, nip };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

function heroProgress(host: HTMLElement) {
  const section = host.closest("section") ?? host;
  const r = section.getBoundingClientRect();
  const run = r.height - window.innerHeight;
  if (run < 8) return clamp01(window.scrollY / Math.max(1, window.innerHeight));
  return clamp01(-r.top / run);
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, withAlpha(THEME_COLORS.white, 0.8));
  g.addColorStop(0.4, withAlpha(THEME_COLORS.white, 0.18));
  g.addColorStop(1, withAlpha(THEME_COLORS.white, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function PressScene({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    return mountStage(
      host,
      ({ scene, camera, pointer, renderer, reduced }) => {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.92;
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
        scene.environment = envTex;
        scene.environmentIntensity = 0.5;
        scene.fog = new THREE.Fog(THEME_HEX.studioFloorMid, 16, 36);

        /* Lush dark forest-emerald studio backdrop so the hero reads green, not flat black */
        const bgTex = labelTexture(1024, 1024, (ctx, w, h) => {
          ctx.fillStyle = THEME_COLORS.studioBg;
          ctx.fillRect(0, 0, w, h);

          const emerald = ctx.createRadialGradient(w * 0.62, h * 0.44, 24, w * 0.56, h * 0.48, w * 0.7);
          emerald.addColorStop(0, THEME_COLORS.studioHaze);
          emerald.addColorStop(0.45, THEME_COLORS.studioFloorCenter);
          emerald.addColorStop(0.8, THEME_COLORS.studioFloorMid);
          emerald.addColorStop(1, THEME_COLORS.studioBg);
          ctx.fillStyle = emerald;
          ctx.fillRect(0, 0, w, h);

          const warm = ctx.createRadialGradient(w * 0.68, h * 0.4, 10, w * 0.68, h * 0.4, w * 0.36);
          warm.addColorStop(0, withAlpha(THEME_COLORS.secondary, 0.2));
          warm.addColorStop(1, withAlpha(THEME_COLORS.secondary, 0));
          ctx.fillStyle = warm;
          ctx.fillRect(0, 0, w, h);
        });
        scene.background = bgTex.texture;

        /* lights: soft key from upper left, warm rim from behind, cool fill */
        scene.add(new THREE.HemisphereLight(THEME_HEX.creamMist, THEME_HEX.primary, 0.32));
        const key = new THREE.DirectionalLight(THEME_HEX.creamKey, 1.25);
        key.position.set(-4, 8, 6);
        const rim = new THREE.DirectionalLight(THEME_HEX.secondaryRim, 1.3);
        rim.position.set(3, 2, -7);
        const fill = new THREE.DirectionalLight(THEME_HEX.mintFill, 0.45);
        fill.position.set(7, -1, 4);
        scene.add(key, rim, fill);

        const world = new THREE.Group();
        scene.add(world);

        /* paper web */
        const curve = new THREE.CatmullRomCurve3(ROUTE.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "centripetal");
        const web = buildWeb(curve);
        const sheet = labelTexture(1024, 4096, printSheet);
        sheet.texture.wrapT = THREE.RepeatWrapping;
        sheet.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        let alive = true;
        document.fonts?.ready.then(() => alive && sheet.repaint());

        const u = {
          uTime: { value: 0 },
          uOffset: { value: 0 },
          uFlutter: { value: 1 },
          uNip: { value: web.nip },
          uReveal: { value: reduced ? 1e3 : 0 },
          uPointer: { value: new THREE.Vector3(0, 0, 99) },
          uPush: { value: 0 },
          uBlank: { value: new THREE.Color(PAPER) },
          uInkLine: { value: new THREE.Color(THEME_HEX.secondaryGlow) },
        };
        const paperMat = new THREE.MeshStandardMaterial({
          map: sheet.texture,
          roughness: 0.86,
          metalness: 0,
          envMapIntensity: 0.18,
          side: THREE.DoubleSide,
          flatShading: true,
        });
        paperMat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, u);
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <common>",
              /* glsl */ `#include <common>
              uniform float uTime, uOffset, uFlutter, uNip, uPush;
              uniform vec3 uPointer;
              varying float vS;`,
            )
            .replace(
              "#include <begin_vertex>",
              /* glsl */ `
              float s = uv.y;
              vS = s;
              float down = smoothstep(uNip + 0.6, uNip + 4.5, s);
              float up = 1.0 - smoothstep(uNip - 4.0, uNip - 0.8, s);
              float amp = (0.06 * down + 0.035 * up) * uFlutter;
              float across = uv.x - 0.5;
              float d = sin(s * 1.2 - uTime * 1.05 + across * 1.4) * amp
                      + sin(s * 0.5 - uTime * 0.5) * amp * 0.65
                      + across * across * 0.14 * down * uFlutter;
              // the cursor presses a soft dent into the sheet
              vec3 q = position - uPointer;
              d -= exp(-dot(q, q) / 0.55) * 0.42 * uPush;
              vec3 transformed = position + normal * d;`,
            )
            .replace(
              "#include <uv_vertex>",
              /* glsl */ `#include <uv_vertex>
              #ifdef USE_MAP
                vMapUv = vec2(uv.x, (uOffset - uv.y) / ${TILE.toFixed(1)});
              #endif`,
            );
          shader.fragmentShader = shader.fragmentShader
            .replace(
              "#include <common>",
              /* glsl */ `#include <common>
              uniform float uNip, uReveal;
              uniform vec3 uBlank, uInkLine;
              varying float vS;`,
            )
            .replace(
              "#include <map_fragment>",
              /* glsl */ `
              if (vS > uReveal) discard;
              float printed = smoothstep(uNip - 0.05, uNip + 0.35, vS) * (gl_FrontFacing ? 1.0 : 0.0);
              #ifdef USE_MAP
                vec4 texel = texture2D(map, vMapUv);
                diffuseColor.rgb *= mix(uBlank, texel.rgb, printed);
              #endif
              // fibre: a faint, fixed paper grain
              diffuseColor.rgb *= 0.985 + 0.03 * fract(sin(dot(floor(vMapUv * vec2(900.0, 3600.0)), vec2(12.9898, 78.233))) * 43758.5453);`,
            )
            .replace(
              "#include <emissivemap_fragment>",
              /* glsl */ `#include <emissivemap_fragment>
              // a thin glint of wet ink right where the sheet leaves the printer slot
              float wet = exp(-pow((vS - uNip - 0.14) / 0.06, 2.0));
              totalEmissiveRadiance += uInkLine * wet * 0.22 * (gl_FrontFacing ? 1.0 : 0.0);`,
            );
        };
        const paper = new THREE.Mesh(web.geo, paperMat);
        paper.frustumCulled = false;
        world.add(paper);

        /* sleek charcoal-and-orange desktop/studio printer chassis around the output slot */
        const press = new THREE.Group();
        world.add(press);

        const chassisMat = new THREE.MeshPhysicalMaterial({
          color: THEME_HEX.rollerGraphite,
          roughness: 0.42,
          metalness: 0.25,
          clearcoat: 0.24,
          clearcoatRoughness: 0.35,
        });
        const orangeGlossMat = new THREE.MeshPhysicalMaterial({
          color: BRAND.accent,
          roughness: 0.18,
          metalness: 0.12,
          clearcoat: 0.92,
          clearcoatRoughness: 0.08,
        });
        const darkCavityMat = new THREE.MeshStandardMaterial({
          color: THEME_HEX.primary,
          roughness: 0.85,
          metalness: 0.05,
        });
        const ledMat = new THREE.MeshStandardMaterial({
          color: THEME_HEX.secondaryPeach,
          emissive: THEME_HEX.secondaryGlow,
          emissiveIntensity: 1.55,
          roughness: 0.2,
        });

        // Main rounded printer body (upper shell + lower base, leaving front output slot open)
        const upperShell = new THREE.Mesh(new RoundedBoxGeometry(3.88, 0.94, 2.38, 6, 0.28), chassisMat);
        upperShell.position.set(0, 0.48, 0.02);
        press.add(upperShell);

        const lowerBase = new THREE.Mesh(new RoundedBoxGeometry(3.82, 0.44, 2.28, 5, 0.18), chassisMat);
        lowerBase.position.set(0, -0.44, 0.02);
        press.add(lowerBase);

        const rearWall = new THREE.Mesh(new RoundedBoxGeometry(3.72, 0.65, 1.35, 4, 0.16), chassisMat);
        rearWall.position.set(0, -0.05, -0.46);
        press.add(rearWall);

        // Recessed black paper-output slot cavity
        const slotCavity = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.28, 0.55), darkCavityMat);
        slotCavity.position.set(0, -0.1, 0.96);
        press.add(slotCavity);

        // Sleek horizontal glowing orange LED bar right above the output slot
        const ledBar = new THREE.Mesh(new RoundedBoxGeometry(3.04, 0.036, 0.05, 3, 0.015), ledMat);
        ledBar.position.set(0, 0.06, 1.19);
        press.add(ledBar);

        // Top recessed dark tray bezel + glossy burnt-orange raised top dome
        const topBezel = new THREE.Mesh(new RoundedBoxGeometry(2.44, 0.12, 1.24, 4, 0.05), darkCavityMat);
        topBezel.position.set(0, 0.92, -0.02);
        press.add(topBezel);

        const topDome = new THREE.Mesh(new RoundedBoxGeometry(2.22, 0.26, 0.98, 5, 0.11), orangeGlossMat);
        topDome.position.set(0, 1.0, -0.02);
        press.add(topDome);

        // Glossy burnt-orange wraparound side accents + beveled hexagonal dark end-caps
        const hexShape = new THREE.Shape();
        const hw = 0.72;
        const hh = 0.46;
        const ch = 0.22;
        hexShape.moveTo(-hw + ch, -hh);
        hexShape.lineTo(hw - ch, -hh);
        hexShape.lineTo(hw, -hh + ch);
        hexShape.lineTo(hw, hh - ch);
        hexShape.lineTo(hw - ch, hh);
        hexShape.lineTo(-hw + ch, hh);
        hexShape.lineTo(-hw, hh - ch);
        hexShape.lineTo(-hw, -hh + ch);
        hexShape.closePath();
        const endCapGeo = new THREE.ExtrudeGeometry(hexShape, {
          depth: 0.12,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.035,
          bevelSegments: 3,
        });
        endCapGeo.center();
        endCapGeo.rotateY(Math.PI / 2);

        for (const side of [-1, 1] as const) {
          const shoulder = new THREE.Mesh(new RoundedBoxGeometry(0.32, 1.04, 1.72, 5, 0.14), orangeGlossMat);
          shoulder.position.set(side * 1.84, -0.04, 0.04);
          press.add(shoulder);

          const frontLip = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.42, 0.26, 4, 0.1), orangeGlossMat);
          frontLip.position.set(side * 1.72, -0.22, 1.06);
          press.add(frontLip);

          const endCap = new THREE.Mesh(endCapGeo, chassisMat);
          endCap.position.set(side * 2.02, -0.04, 0.04);
          press.add(endCap);
        }

        // Internal spinning rollers tucked neatly inside the output slot
        const rollerGeo = new THREE.CylinderGeometry(0.24, 0.24, 3.06, 48, 1);
        rollerGeo.rotateZ(Math.PI / 2);
        const inkRoller = new THREE.Mesh(rollerGeo, orangeGlossMat);
        inkRoller.position.set(0, 0.14, 0.72);
        const chromeRoller = new THREE.Mesh(
          rollerGeo,
          new THREE.MeshStandardMaterial({ color: THEME_HEX.rollerChrome, metalness: 1, roughness: 0.18 }),
        );
        chromeRoller.position.set(0, -0.34, 0.72);
        press.add(inkRoller, chromeRoller);

        // Soft warm slot glow right at the output mouth
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTexture(),
            color: THEME_HEX.secondaryGlow,
            transparent: true,
            opacity: 0.09,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        glow.position.set(0, 0.04, 1.35);
        glow.scale.set(4.8, 2.2, 1);
        world.add(glow);

        /* a few paper flecks drifting in the light */
        const FLECKS = window.innerWidth < 640 ? 40 : 80;
        const fleckPos = new Float32Array(FLECKS * 3);
        const fleckSeed = new Float32Array(FLECKS);
        for (let i = 0; i < FLECKS; i++) {
          fleckPos.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, -6 + Math.random() * 12], i * 3);
          fleckSeed[i] = Math.random() * 10;
        }
        const fleckGeo = new THREE.BufferGeometry();
        fleckGeo.setAttribute("position", new THREE.BufferAttribute(fleckPos, 3));
        const flecks = new THREE.Points(
          fleckGeo,
          new THREE.PointsMaterial({
            color: THEME_HEX.creamFleck,
            size: 0.045,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          }),
        );
        scene.add(flecks);

        /* post-processing: gentle bloom (only real highlights), ink trail, grain, dissolve */
        const fx = createHeroFx(renderer, scene, camera, { bloom: window.innerWidth >= 640, bloomStrength: 0.12, bloomThreshold: 1.45 });

        /* camera rig: opening shot → hovering over the fresh print */
        const camFrom = new THREE.Vector3();
        const camTo = new THREE.Vector3(0.0, 0.15, 5.25);
        const lookFrom = new THREE.Vector3(0.15, -0.35, 1.5);
        const lookTo = new THREE.Vector3(0, -2.35, 4.75);
        const camPos = new THREE.Vector3();
        const look = new THREE.Vector3();

        const raycaster = new THREE.Raycaster();
        const plane = new THREE.Plane();
        const hit = new THREE.Vector3();
        const ndc = new THREE.Vector2();
        const mouseUv = new THREE.Vector2(0.5, 0.5);

        let W = 1;
        let H = 1;
        let narrow = false;
        let prog = 0;
        let lastProg = 0;
        let introAt = reduced ? -10 : Infinity;
        let offset = 0;

        const place = (dive: number, fly: number) => {
          const e = easeInOut(dive);
          camPos.lerpVectors(camFrom, camTo, e);
          camPos.x += pointer.x * 0.35 * (1 - e);
          camPos.y += pointer.y * 0.2 * (1 - e) + (1 - fly) * 1.2;
          camPos.z += (1 - fly) * 3.5;
          camera.position.copy(camPos);
          look.lerpVectors(lookFrom, lookTo, e);
          camera.lookAt(look);
          // beside the copy at first, then centred as the copy leaves
          const side = 1 - clamp01(dive / 0.45);
          if (narrow) camera.setViewOffset(W, H, 0, H * 0.22 * side, W, H);
          else if (W / H < 1.25) camera.setViewOffset(W, H, 0, H * 0.12 * side, W, H);
          else camera.setViewOffset(W, H, -W * 0.19 * side, 0, W, H);
        };

        return {
          resize(w, h) {
            W = w;
            H = h;
            narrow = w / h < 0.8;
            if (narrow) camFrom.set(4.8, 2.3, 12.2);
            else camFrom.set(5.4, 2.05, 8.6);
            fx.setSize(w, h);
            place(prog, reduced ? 1 : 0);
          },
          update(t, dt) {
            if (!Number.isFinite(introAt) && HERO_INTRO.started) introAt = t;
            const since = t - introAt;
            const fly = reduced ? 1 : easeOutCubic(clamp01(since / 4.4));

            const target = heroProgress(host);
            prog += (target - prog) * (reduced ? 1 : 1 - Math.exp(-dt * 2.8));
            const speed = dt > 0 ? Math.abs(prog - lastProg) / dt : 0;
            lastProg = prog;
            // smooth glide onto the freshly printed sheet across the first 62% of scroll
            const dive = clamp01(prog / 0.62);
            place(dive, fly);

            /* the web unrolls calmly through the printer slot on arrival, then feeds steadily */
            if (!reduced) u.uReveal.value = since > 0 ? easeInOut(clamp01(since / 5.0)) * (web.length + 0.5) : 0;
            offset += dt * SPEED * (0.45 + 0.55 * fly);
            u.uOffset.value = offset;
            u.uTime.value = t;
            u.uFlutter.value = 1 - easeInOut(dive) * 0.75;
            const spin = (offset / ROLLER_R) % (Math.PI * 2);
            inkRoller.rotation.x = -spin;
            chromeRoller.rotation.x = spin;

            /* cursor → a point on a plane through the press, facing the camera */
            ndc.set(pointer.x, pointer.y);
            raycaster.setFromCamera(ndc, camera);
            camera.getWorldDirection(hit);
            plane.setFromNormalAndCoplanarPoint(hit.negate(), look);
            const onPlane = raycaster.ray.intersectPlane(plane, hit);
            if (onPlane) world.worldToLocal(u.uPointer.value.copy(hit));
            const inside = Math.abs(pointer.x) < 1 && Math.abs(pointer.y) < 1 ? 1 : 0;
            u.uPush.value += (inside * (reduced ? 0 : 1) - u.uPush.value) * Math.min(1, dt * 3);

            world.rotation.y = pointer.x * 0.05 * (1 - dive);
            world.rotation.x = -pointer.y * 0.025 * (1 - dive);

            const arr = fleckGeo.attributes.position.array as Float32Array;
            for (let i = 0; i < FLECKS; i++) {
              arr[i * 3 + 1] -= dt * (0.08 + (fleckSeed[i] % 1) * 0.1);
              arr[i * 3] += Math.sin(t * 0.5 + fleckSeed[i]) * dt * 0.06;
              if (arr[i * 3 + 1] < -5) arr[i * 3 + 1] = 5;
            }
            fleckGeo.attributes.position.needsUpdate = true;

            mouseUv.set(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5);
            const aberr = 0.0008 + Math.min(0.003, speed * 0.005);
            const dissolve = 0;
            fx.update(t, reduced ? 0 : dt, mouseUv, aberr, dissolve);
          },
          render: () => fx.render(),
          dispose() {
            alive = false;
            fx.dispose();
            bgTex.texture.dispose();
            sheet.texture.dispose();
            disposeTree(scene);
            envTex.dispose();
          },
        };
      },
      { fov: 34, clearColor: BRAND.ink },
    );
  }, []);

  return <div ref={hostRef} aria-hidden="true" className={`absolute inset-0 ${className}`} />;
}
