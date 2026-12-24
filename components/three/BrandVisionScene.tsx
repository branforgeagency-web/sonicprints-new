"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MOCKUP_COLORS, MOCKUP_HEX, THEME_COLORS, THEME_HEX, withAlpha } from "@/theme";
import { disposeTree, mountStage } from "./stage";
import { FONT, labelTexture } from "./textures";

/* ------------------------------------------------------------------ */
/* Brand Vision 3D Parade Scene                                       */
/* Scroll-driven horizontal showcase of SonicPrints bottles, cups,    */
/* boxes, and print products on a clean white stage.                  */
/* ------------------------------------------------------------------ */

interface BrandVisionSceneProps {
  progressRef: { current: number };
  className?: string;
}

interface ParadeItem {
  id: string;
  root: THREE.Group;
  baseRot: THREE.Euler;
  bobAmp: number;
  bobPhase: number;
  slot: number;
  baseY: number;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(t: number, overshoot = 2.1) {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

/* ------------------------------------------------------------------ */
/* Shared Materials & SonicPrints Label Painters                      */
/* ------------------------------------------------------------------ */

function createMaterials() {
  const amberMetal = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondary,
    roughness: 0.24,
    metalness: 0.65,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });

  const amberGloss = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondaryBright,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });

  const forestInk = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.primary,
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.45,
  });

  const warmCream = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.creamSand,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
  });

  const matteCream = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.paperCard,
    roughness: 0.68,
    metalness: 0.0,
    sheen: 0.15,
  });

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: MOCKUP_HEX.aluminium,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.3,
  });

  const kraftBoard = new THREE.MeshPhysicalMaterial({
    color: MOCKUP_HEX.kraft,
    roughness: 0.82,
    metalness: 0.0,
  });

  const darkRubber = new THREE.MeshPhysicalMaterial({
    color: MOCKUP_HEX.ink,
    roughness: 0.68,
    metalness: 0.05,
  });

  const clearGlass = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.creamMist,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });

  return {
    amberMetal,
    amberGloss,
    forestInk,
    warmCream,
    matteCream,
    brushedSteel,
    kraftBoard,
    darkRubber,
    clearGlass,
  };
}

type Mats = ReturnType<typeof createMaterials>;

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSonicBrand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  inkColor: string,
  accentColor: string,
  align: CanvasTextAlign = "center",
) {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "middle";
  const w1 = ctx.measureText("Sonic").width;
  const w2 = ctx.measureText("Prints").width;
  const total = w1 + w2;
  const startX = align === "center" ? x - total / 2 : x;
  ctx.textAlign = "left";
  ctx.fillStyle = inkColor;
  ctx.fillText("Sonic", startX, y);
  ctx.fillStyle = accentColor;
  ctx.fillText("Prints", startX + w1, y);
  drawSparkle(ctx, startX + total + size * 0.24, y - size * 0.32, size * 0.2, accentColor);
  ctx.restore();
}

function drawQrBlock(ctx: CanvasRenderingContext2D, qx: number, qy: number, size: number, color: string) {
  const cells = 9;
  const cell = size / cells;
  ctx.fillStyle = color;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const corner = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      const hash = ((r * 13 + c * 29 + r * c) % 5) < 2;
      if (corner || hash) {
        ctx.fillRect(qx + c * cell, qy + r * cell, cell * 0.86, cell * 0.86);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* 1. Branded Ceramic Mug (Cup)                                       */
/* ------------------------------------------------------------------ */

function buildCeramicMug(mats: Mats, registerTex: (t: THREE.Texture) => void, scale = 1): THREE.Group {
  const g = new THREE.Group();

  const { texture } = labelTexture(1280, 450, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.creamSand;
    ctx.fillRect(0, 0, w, h);

    // Burnt-amber geometric horizon band
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.37, 44, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = THEME_COLORS.primary;
    ctx.fillRect(w * 0.36, h * 0.4, w * 0.28, 7);

    drawSonicBrand(ctx, w * 0.5, h * 0.57, 42, THEME_COLORS.primary, THEME_COLORS.secondary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.62);
    ctx.font = `600 14px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("CUSTOM DRINKWARE · 325 ML", w * 0.5, h * 0.7);
  });
  registerTex(texture);

  const outerMat = new THREE.MeshPhysicalMaterial({
    map: texture,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });

  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 1.44, 48, 1, true), outerMat);
  outer.rotation.y = Math.PI;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.55, 1.36, 48, 1, true), mats.amberGloss);
  inner.material.side = THREE.BackSide;
  inner.position.y = 0.03;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.04, 14, 48), mats.amberGloss);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.72;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.06, 48), mats.warmCream);
  base.position.y = -0.7;

  const insideFloor = new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), mats.amberGloss);
  insideFloor.rotation.x = -Math.PI / 2;
  insideFloor.position.y = -0.64;

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 0.42, 0),
    new THREE.Vector3(1.04, 0.46, 0),
    new THREE.Vector3(1.1, 0.0, 0),
    new THREE.Vector3(1.0, -0.44, 0),
    new THREE.Vector3(0.59, -0.42, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.082, 14, false), mats.amberGloss);

  g.add(outer, inner, rim, base, insideFloor, handle);
  g.scale.setScalar(scale);
  return g;
}

/* ------------------------------------------------------------------ */
/* 2. Insulated Water Bottle (Bottle)                                 */
/* ------------------------------------------------------------------ */

function buildInsulatedBottle(
  mats: Mats,
  registerTex: (t: THREE.Texture) => void,
  variant: "steel" | "forest" = "steel",
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const isForest = variant === "forest";

  const { texture } = labelTexture(1024, 880, (ctx, w, h) => {
    ctx.fillStyle = isForest ? THEME_COLORS.primary : MOCKUP_COLORS.aluminium;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic bands
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(0, h * 0.42, w, h * 0.06);

    drawSonicBrand(
      ctx,
      w * 0.5,
      h * 0.56,
      42,
      isForest ? THEME_COLORS.cream : THEME_COLORS.primary,
      THEME_COLORS.secondary,
    );
    ctx.fillStyle = withAlpha(isForest ? THEME_COLORS.cream : THEME_COLORS.primary, 0.68);
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("INSULATED FLASK · 750 ML", w * 0.5, h * 0.635);
  });
  registerTex(texture);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: texture,
    roughness: isForest ? 0.42 : 0.28,
    metalness: isForest ? 0.15 : 0.65,
    clearcoat: isForest ? 0.2 : 0.4,
  });

  const pts = [
    new THREE.Vector2(0.0, -1.35),
    new THREE.Vector2(0.42, -1.35),
    new THREE.Vector2(0.48, -1.25),
    new THREE.Vector2(0.48, 0.64),
    new THREE.Vector2(0.44, 0.88),
    new THREE.Vector2(0.28, 1.08),
    new THREE.Vector2(0.28, 1.24),
  ];
  const bottleGeo = new THREE.LatheGeometry(pts, 48);
  const uv = bottleGeo.attributes.uv as THREE.BufferAttribute;
  const pos = bottleGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, (pos.getY(i) + 1.35) / 2.59);
  }
  uv.needsUpdate = true;

  const body = new THREE.Mesh(bottleGeo, bodyMat);
  body.rotation.y = Math.PI;
  g.add(body);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.08, 36), mats.brushedSteel);
  collar.position.y = 1.2;
  g.add(collar);

  const capBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.305, 0.31, 0.3, 36),
    isForest ? mats.amberMetal : mats.forestInk,
  );
  capBody.position.y = 1.38;

  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 1.44, 0),
    new THREE.Vector3(0.46, 1.56, 0),
    new THREE.Vector3(0.36, 1.72, 0),
    new THREE.Vector3(0.05, 1.55, 0),
  ]);
  const loopMesh = new THREE.Mesh(
    new THREE.TubeGeometry(loopCurve, 24, 0.052, 12, false),
    isForest ? mats.amberMetal : mats.forestInk,
  );

  g.add(capBody, loopMesh);
  g.scale.setScalar(scale);
  return g;
}

/* ------------------------------------------------------------------ */
/* 3. Custom Corrugated Mailer Box (Box)                              */
/* ------------------------------------------------------------------ */

function buildMailerBox(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const { texture: frontTex } = labelTexture(780, 280, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.kraft;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = withAlpha(THEME_COLORS.primary, 0.55);
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(14, 14, w - 28, 22);
    drawSonicBrand(ctx, w * 0.5, h * 0.52, 42, THEME_COLORS.primary, THEME_COLORS.secondary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.68);
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("CUSTOM CORRUGATED MAILER", w * 0.5, h * 0.74);
  });
  registerTex(frontTex);

  const { texture: lidTex } = labelTexture(780, 600, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.kraft;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = withAlpha(THEME_COLORS.primary, 0.55);
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(20, 20, w - 40, 38);
    drawSonicBrand(ctx, w * 0.5, h * 0.5, 48, THEME_COLORS.primary, THEME_COLORS.secondary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.68);
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("SONICPRINTS · PACKAGING", w * 0.5, h * 0.64);
  });
  registerTex(lidTex);

  const W = 1.95;
  const D = 1.5;
  const H = 0.82;
  const T = 0.05;

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), mats.kraftBoard);
  bottom.position.y = -H / 2;
  const front = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), mats.kraftBoard);
  front.position.set(0, 0, D / 2);
  const frontStamp = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 0.86, H * 0.72),
    new THREE.MeshPhysicalMaterial({ map: frontTex, roughness: 0.78 }),
  );
  frontStamp.position.set(0, 0, D / 2 + T / 2 + 0.002);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), mats.kraftBoard);
  back.position.set(0, 0, -D / 2);
  const left = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), mats.kraftBoard);
  left.position.set(-W / 2, 0, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), mats.kraftBoard);
  right.position.set(W / 2, 0, 0);

  // Inner cream tissue wrap + SonicPrints seal
  const tissue = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.28, D - 0.14), mats.matteCream);
  tissue.position.y = -0.14;
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 32), mats.amberMetal);
  seal.position.y = 0.02;

  // Hinged lid angled open
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H / 2, -D / 2);
  const lidTop = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), mats.kraftBoard);
  lidTop.position.set(0, 0, D / 2);
  const lidStamp = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 0.84, D * 0.82),
    new THREE.MeshPhysicalMaterial({ map: lidTex, roughness: 0.78 }),
  );
  lidStamp.rotation.x = -Math.PI / 2;
  lidStamp.position.set(0, T / 2 + 0.002, D / 2);
  const lidLip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, T), mats.amberGloss);
  lidLip.position.set(0, -0.1, D);
  lidPivot.add(lidTop, lidStamp, lidLip);
  lidPivot.rotation.x = -0.78;

  g.add(bottom, front, frontStamp, back, left, right, tissue, seal, lidPivot);
  return g;
}

/* ------------------------------------------------------------------ */
/* 4. Travel Tumbler & Coffee Cup (Cups)                              */
/* ------------------------------------------------------------------ */

function buildTumblerAndCup(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const { texture } = labelTexture(910, 640, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.creamSand;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(0, h * 0.28, w, h * 0.26);
    drawSonicBrand(ctx, w * 0.5, h * 0.41, 42, THEME_COLORS.cream, THEME_COLORS.primary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.7);
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("BRANDED TRAVEL TUMBLER", w * 0.5, h * 0.65);
  });
  registerTex(texture);

  const tumblerMat = new THREE.MeshPhysicalMaterial({
    map: texture,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.6,
  });

  // Tall stainless travel tumbler
  const tumbler = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 1.86, 42), tumblerMat);
  body.rotation.y = Math.PI;
  const steelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.355, 0.14, 36), mats.brushedSteel);
  steelBase.position.y = -0.95;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.49, 0.22, 40), mats.forestInk);
  lid.position.y = 1.02;
  const sipper = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.12, 0.22, 3, 0.03), mats.amberMetal);
  sipper.position.set(0, 1.15, 0.22);
  tumbler.add(body, steelBase, lid, sipper);
  tumbler.position.set(-0.34, 0.08, 0);
  tumbler.rotation.z = 0.08;
  g.add(tumbler);

  // Companion double-wall espresso / coffee cup with branded sleeve
  const { texture: sleeveTex } = labelTexture(760, 240, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.secondaryBright;
    ctx.fillRect(0, 0, w, h);
    drawSonicBrand(ctx, w * 0.5, h * 0.5, 36, THEME_COLORS.cream, THEME_COLORS.primary);
  });
  registerTex(sleeveTex);

  const cup = new THREE.Group();
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.31, 1.12, 38), mats.warmCream);
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.418, 0.356, 0.56, 38, 1, true),
    new THREE.MeshPhysicalMaterial({ map: sleeveTex, roughness: 0.45 }),
  );
  sleeve.rotation.y = Math.PI;
  sleeve.position.y = -0.04;
  const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.465, 0.16, 38), mats.forestInk);
  cupLid.position.y = 0.62;
  cup.add(cupBody, sleeve, cupLid);
  cup.position.set(0.62, -0.34, 0.26);
  cup.rotation.z = -0.06;
  g.add(cup);

  return g;
}

/* ------------------------------------------------------------------ */
/* 5. Clear Glass Bottle with SonicPrints Label (Bottle)              */
/* ------------------------------------------------------------------ */

function buildGlassBottle(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const { texture } = labelTexture(680, 330, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.cream;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = THEME_COLORS.secondary;
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    drawSonicBrand(ctx, w * 0.5, h * 0.42, 46, THEME_COLORS.primary, THEME_COLORS.secondary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.68);
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("CUSTOM BOTTLE LABELS · WATERPROOF", w * 0.5, h * 0.68);
  });
  registerTex(texture);

  const pts = [
    new THREE.Vector2(0.0, -1.45),
    new THREE.Vector2(0.42, -1.45),
    new THREE.Vector2(0.48, -1.3),
    new THREE.Vector2(0.48, -0.75),
    new THREE.Vector2(0.44, -0.32),
    new THREE.Vector2(0.46, 0.2),
    new THREE.Vector2(0.4, 0.58),
    new THREE.Vector2(0.24, 0.98),
    new THREE.Vector2(0.18, 1.38),
    new THREE.Vector2(0.2, 1.46),
  ];
  const glassMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), mats.clearGlass);
  g.add(glassMesh);

  // Amber beverage / botanical extract fill inside the clear glass
  const liquidPts = [
    new THREE.Vector2(0.0, -1.34),
    new THREE.Vector2(0.42, -1.34),
    new THREE.Vector2(0.43, -0.75),
    new THREE.Vector2(0.39, -0.32),
    new THREE.Vector2(0.41, 0.2),
    new THREE.Vector2(0.35, 0.54),
    new THREE.Vector2(0.24, 0.78),
    new THREE.Vector2(0.0, 0.78),
  ];
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: THEME_HEX.secondaryDeep,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.9,
  });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(liquidPts, 36), liquidMat));

  // Front-facing curved wraparound label (aspect matches 680x330 cleanly)
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.468, 0.452, 0.68, 42, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
    new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.35 }),
  );
  label.position.y = -0.08;
  g.add(label);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.16, 20), mats.amberMetal);
  cap.position.y = 1.48;
  g.add(cap);

  return g;
}

/* ------------------------------------------------------------------ */
/* 6. Rigid Presentation Box & Gift Packaging (Box)                   */
/* ------------------------------------------------------------------ */

function buildRigidGiftBox(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const { texture: lidTopTex } = labelTexture(640, 550, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.primary;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = THEME_COLORS.secondaryGold;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    drawSonicBrand(ctx, w * 0.5, h * 0.45, 50, THEME_COLORS.cream, THEME_COLORS.secondaryGlow);
    ctx.fillStyle = THEME_COLORS.secondaryGold;
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("RIGID FOIL-STAMPED BOX", w * 0.5, h * 0.6);
  });
  registerTex(lidTopTex);

  const { texture: lidEdgeTex } = labelTexture(700, 120, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.primary;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = THEME_COLORS.secondaryGold;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    drawSonicBrand(ctx, w * 0.5, h * 0.52, 40, THEME_COLORS.cream, THEME_COLORS.secondaryGlow);
  });
  registerTex(lidEdgeTex);

  const { texture: tuckTex } = labelTexture(440, 620, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.cream;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = THEME_COLORS.secondary;
    ctx.fillRect(0, 0, w, h * 0.14);
    drawSonicBrand(ctx, w * 0.5, h * 0.44, 38, THEME_COLORS.primary, THEME_COLORS.secondary);
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.68);
    ctx.font = `600 16px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("PRODUCT CARTON", w * 0.5, h * 0.58);
  });
  registerTex(tuckTex);

  // Two-piece rigid presentation box (left) — clean matte tray + inner dark shoulder + tilted foil lid
  const rigidBox = new THREE.Group();
  const baseTray = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.72, 1.52, 4, 0.05), mats.matteCream);
  baseTray.position.y = -0.34;
  const shoulderLip = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.16, 1.44, 3, 0.03), mats.forestInk);
  shoulderLip.position.y = 0.04;

  const ribbon = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.74, 1.55, 3, 0.02), mats.amberMetal);
  ribbon.position.y = -0.34;

  // Lid with solid forest-ink geometry and crisp non-distorted PlaneGeometry plates
  const lidGroup = new THREE.Group();
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.3, 1.6, 4, 0.05), mats.forestInk);
  const lidTopPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 1.3),
    new THREE.MeshPhysicalMaterial({ map: lidTopTex, roughness: 0.36, clearcoat: 0.35 }),
  );
  lidTopPlate.rotation.x = -Math.PI / 2;
  lidTopPlate.position.y = 0.152;
  const lidFrontBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.22),
    new THREE.MeshPhysicalMaterial({ map: lidEdgeTex, roughness: 0.36, clearcoat: 0.35 }),
  );
  lidFrontBadge.position.z = 0.802;
  lidGroup.add(lidMesh, lidTopPlate, lidFrontBadge);
  lidGroup.position.set(-0.04, 0.28, -0.06);
  lidGroup.rotation.set(-0.18, 0.12, 0.06);

  rigidBox.add(baseTray, shoulderLip, ribbon, lidGroup);
  rigidBox.position.set(-0.36, -0.04, 0);
  g.add(rigidBox);

  // Companion custom product tuck box cleanly separated to the right (no intersection!)
  const tuckBox = new THREE.Group();
  const tuckMesh = new THREE.Mesh(new RoundedBoxGeometry(0.76, 1.24, 0.58, 4, 0.04), mats.amberGloss);
  const tuckLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.88),
    new THREE.MeshPhysicalMaterial({ map: tuckTex, roughness: 0.35 }),
  );
  tuckLabel.position.z = 0.292;
  tuckBox.add(tuckMesh, tuckLabel);
  tuckBox.position.set(1.06, -0.08, 0.24);
  tuckBox.rotation.set(0.08, -0.34, 0.03);
  g.add(tuckBox);

  g.scale.setScalar(0.92);
  return g;
}

/* ------------------------------------------------------------------ */
/* 7. Stand-Up Pouch & Branded Paper Bag (Packaging / Boxes)          */
/* ------------------------------------------------------------------ */

function buildPouchAndBag(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const { texture: stickerTex } = labelTexture(640, 440, (ctx, w, h) => {
    ctx.fillStyle = THEME_COLORS.cream;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = withAlpha(THEME_COLORS.primary, 0.16);
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    drawSonicBrand(ctx, w * 0.09, h * 0.28, 38, THEME_COLORS.primary, THEME_COLORS.secondary, "left");
    ctx.fillStyle = withAlpha(THEME_COLORS.primary, 0.7);
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText("Custom Packaging", w * 0.09, h * 0.48);
    ctx.fillText("& Pouches", w * 0.09, h * 0.6);
    drawQrBlock(ctx, w * 0.68, h * 0.48, h * 0.34, THEME_COLORS.primary);
  });
  registerTex(stickerTex);

  // Stand-up pouch (left-front)
  const pouch = new THREE.Group();
  const pouchGeo = new RoundedBoxGeometry(1.28, 1.85, 0.48, 6, 0.14);
  const pos = pouchGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 0.925) / 1.85;
    pos.setX(i, pos.getX(i) * (1 - t * 0.06));
    pos.setZ(i, pos.getZ(i) * (1 - t * 0.76));
  }
  pouchGeo.computeVertexNormals();
  pouch.add(new THREE.Mesh(pouchGeo, mats.amberGloss));

  const pouchLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.72),
    new THREE.MeshPhysicalMaterial({ map: stickerTex, roughness: 0.38 }),
  );
  pouchLabel.position.set(0, -0.14, 0.195);
  pouchLabel.rotation.x = -0.1;
  pouch.add(pouchLabel);
  pouch.position.set(-0.55, -0.12, 0.28);
  pouch.rotation.y = 0.24;
  g.add(pouch);

  // Branded Paper Shopping Bag (right-back)
  const bag = new THREE.Group();
  const bagBody = new THREE.Mesh(new RoundedBoxGeometry(1.24, 1.56, 0.58, 3, 0.03), mats.matteCream);
  const bagStripe = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.34, 0.59), mats.forestInk);
  bagStripe.position.y = -0.46;
  const bagLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.62),
    new THREE.MeshPhysicalMaterial({ map: stickerTex, roughness: 0.45 }),
  );
  bagLabel.position.set(0, 0.18, 0.295);

  for (const side of [-1, 1]) {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.78, side * 0.16),
      new THREE.Vector3(-0.2, 1.12, side * 0.16),
      new THREE.Vector3(0.2, 1.12, side * 0.16),
      new THREE.Vector3(0.24, 0.78, side * 0.16),
    ]);
    bag.add(new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.025, 8, false), mats.amberMetal));
  }
  bag.add(bagBody, bagStripe, bagLabel);
  bag.position.set(0.78, 0.12, -0.32);
  bag.rotation.y = -0.28;
  g.add(bag);

  return g;
}

/* ------------------------------------------------------------------ */
/* 8. Branded Sport Bottle & Tumbler Duo (Bottles & Cups)             */
/* ------------------------------------------------------------------ */

function buildBottleCupDuo(mats: Mats, registerTex: (t: THREE.Texture) => void): THREE.Group {
  const g = new THREE.Group();

  const forestBottle = buildInsulatedBottle(mats, registerTex, "forest", 0.88);
  forestBottle.position.set(-0.56, 0.08, 0);
  forestBottle.rotation.set(0.06, 0.2, 0.08);
  g.add(forestBottle);

  const cup = buildCeramicMug(mats, registerTex, 0.82);
  cup.position.set(0.62, -0.45, 0.35);
  cup.rotation.set(0.12, -0.35, -0.05);
  g.add(cup);

  return g;
}

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

export default function BrandVisionScene({ progressRef, className = "" }: BrandVisionSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    return mountStage(
      host,
      ({ renderer, scene, camera, pointer, reduced }) => {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;

        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.62;

        // Crisp sculptural studio lighting tuned for white background contrast
        const ambient = new THREE.AmbientLight(THEME_HEX.white, 0.35);
        const keyLight = new THREE.DirectionalLight(MOCKUP_HEX.lightRimWarm, 2.3);
        keyLight.position.set(5, 7, 7);
        const fillLight = new THREE.DirectionalLight(MOCKUP_HEX.lightRimCool, 0.75);
        fillLight.position.set(-6, -1.5, 5);
        const rimLight = new THREE.PointLight(THEME_HEX.secondaryGlow, 4.0, 22, 1.5);
        rimLight.position.set(-3.5, 3.5, -4);
        scene.add(ambient, keyLight, fillLight, rimLight);

        const mats = createMaterials();
        const extraTextures: THREE.Texture[] = [];
        const registerTex = (t: THREE.Texture) => extraTextures.push(t);

        const paradeGroup = new THREE.Group();
        scene.add(paradeGroup);

        const items: ParadeItem[] = [
          {
            id: "ceramic-mug",
            root: buildCeramicMug(mats, registerTex),
            baseRot: new THREE.Euler(0.16, -0.42, 0.06),
            bobAmp: 0.12,
            bobPhase: 0,
            slot: 0,
            baseY: 0.14,
          },
          {
            id: "insulated-bottle",
            root: buildInsulatedBottle(mats, registerTex, "steel"),
            baseRot: new THREE.Euler(0.08, 0.24, -0.14),
            bobAmp: 0.12,
            bobPhase: 1.0,
            slot: 1,
            baseY: -0.18,
          },
          {
            id: "mailer-box",
            root: buildMailerBox(mats, registerTex),
            baseRot: new THREE.Euler(0.24, -0.48, 0.04),
            bobAmp: 0.11,
            bobPhase: 2.0,
            slot: 2,
            baseY: 0.16,
          },
          {
            id: "tumbler-cup",
            root: buildTumblerAndCup(mats, registerTex),
            baseRot: new THREE.Euler(0.12, -0.26, 0.02),
            bobAmp: 0.12,
            bobPhase: 3.0,
            slot: 3,
            baseY: -0.14,
          },
          {
            id: "glass-bottle",
            root: buildGlassBottle(mats, registerTex),
            baseRot: new THREE.Euler(0.08, 0.2, -0.12),
            bobAmp: 0.12,
            bobPhase: 4.0,
            slot: 4,
            baseY: 0.18,
          },
          {
            id: "rigid-gift-box",
            root: buildRigidGiftBox(mats, registerTex),
            baseRot: new THREE.Euler(0.22, -0.35, -0.03),
            bobAmp: 0.11,
            bobPhase: 5.0,
            slot: 5,
            baseY: -0.15,
          },
          {
            id: "pouch-and-bag",
            root: buildPouchAndBag(mats, registerTex),
            baseRot: new THREE.Euler(0.1, -0.22, 0.02),
            bobAmp: 0.11,
            bobPhase: 5.8,
            slot: 6,
            baseY: 0.14,
          },
          {
            id: "bottle-cup-duo",
            root: buildBottleCupDuo(mats, registerTex),
            baseRot: new THREE.Euler(0.1, -0.2, 0.04),
            bobAmp: 0.12,
            bobPhase: 6.5,
            slot: 7,
            baseY: -0.1,
          },
        ];

        for (const item of items) {
          paradeGroup.add(item.root);
        }

        // Underdamped harmonic spring so scrolling gives a lively, bouncy settle
        let springP = progressRef.current;
        let springVel = 0;

        const SPACING = 3.9;
        const START_X = 6.2;
        const TOTAL_TRAVEL = START_X + (items.length - 1) * SPACING + 6.4;

        const update = (elapsed: number, dt: number) => {
          const target = reduced ? 0.96 : progressRef.current;
          if (reduced) {
            springP = target;
            springVel = 0;
          } else {
            const step = Math.min(Math.max(dt, 0.001), 0.033);
            const stiffness = 135;
            const damping = 15;
            const force = (target - springP) * stiffness;
            springVel += (force - springVel * damping) * step;
            springP += springVel * step;
          }

          const paradeT = clamp01((springP - 0.04) / 0.94);
          const cameraOffset = paradeT * TOTAL_TRAVEL;

          camera.position.x = pointer.x * 0.25;
          camera.position.y = pointer.y * 0.18;
          camera.lookAt(0, 0, 0);

          for (const item of items) {
            const x = START_X + item.slot * SPACING - cameraOffset;
            const visible = Math.abs(x) < 11.5;
            item.root.visible = visible;
            if (!visible) continue;

            // Active bouncy entrance as each product enters from the right edge
            const enterT = clamp01((6.6 - x) / 4.4);
            const enterPop = reduced ? 1 : easeOutBack(enterT, 2.2);
            const bounceScale = reduced ? 1 : 0.45 + 0.55 * enterPop;
            const hopY = reduced ? 0 : (1 - enterPop) * -1.15;
            const momentumTilt = reduced ? 0 : THREE.MathUtils.clamp(-springVel * 0.42, -0.28, 0.28);

            item.root.scale.setScalar(bounceScale);
            item.root.position.set(
              x,
              item.baseY + hopY + Math.sin(elapsed * 2.1 + item.bobPhase) * item.bobAmp,
              -Math.min(1.5, Math.abs(x) * 0.08),
            );
            item.root.rotation.set(
              item.baseRot.x + pointer.y * 0.08 + (1 - enterT) * 0.24,
              item.baseRot.y + Math.sin(elapsed * 0.95 + item.bobPhase) * 0.3 + x * 0.05 + pointer.x * 0.14,
              item.baseRot.z + momentumTilt + (1 - enterT) * -0.22,
            );
          }
        };

        return {
          update,
          dispose: () => {
            disposeTree(scene);
            for (const t of extraTextures) t.dispose();
            envRT.dispose();
            pmrem.dispose();
          },
        };
      },
      { fov: 38, cameraZ: 8.6, pointerEase: 4 },
    );
  }, [progressRef]);

  return <div ref={hostRef} className={`relative h-full w-full ${className}`} aria-hidden="true" />;
}
