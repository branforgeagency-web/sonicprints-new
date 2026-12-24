"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { MOCKUP_COLORS, MOCKUP_HEX, THEME_COLORS, THEME_HEX, withAlpha } from "@/theme";
import { disposeTree, mountStage } from "./stage";
import { FONT, labelTexture } from "./textures";

/* ------------------------------------------------------------------ */
/* Types & public contract                                            */
/* ------------------------------------------------------------------ */

export type ShowcaseCategoryId =
  | "calendar"
  | "drinkware"
  | "packaging"
  | "stationery"
  | "promo"
  | "stickers";

export type ShowcaseMode = "orbital" | "explode" | "material";

export type MaterialFinish = "matte" | "gloss" | "kraft" | "engraved";

export interface ProjectedAnchor {
  id: ShowcaseCategoryId;
  /** Normalised container coordinates (0..1). */
  x: number;
  y: number;
  visible: boolean;
  isHero: boolean;
}

export interface ShowcaseTelemetry {
  rotationDeg: number;
  assemblyPct: number;
  anchors: Record<ShowcaseCategoryId, ProjectedAnchor>;
}

export const SHOWCASE_ORDER: ShowcaseCategoryId[] = [
  "calendar",
  "drinkware",
  "packaging",
  "stationery",
  "promo",
  "stickers",
];

interface BrandShowcaseSceneProps {
  activeId: ShowcaseCategoryId;
  mode: ShowcaseMode;
  materialFinish: MaterialFinish;
  /** External yaw target in radians (e.g. from the bottom scrubber). */
  targetYawRef: { current: number };
  /** Callback invoked per frame with live projected 2D coordinates and rotation telemetry. */
  onTelemetry: (data: ShowcaseTelemetry) => void;
  /** Called when the user clicks a 3D product assembly in the stage. */
  onSelectCategory: (id: ShowcaseCategoryId) => void;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Procedural SonicPrints canvas textures (matching prototype art)    */
/* ------------------------------------------------------------------ */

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

function drawSonicPrintsMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  textColor: string,
  sparkleColor: string = MOCKUP_COLORS.sparkle,
  align: CanvasTextAlign = "center",
) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;
  ctx.fillText("SonicPrints", x, y);
  const w = ctx.measureText("SonicPrints").width;
  const sx = align === "center" ? x + w * 0.54 : x + w + size * 0.28;
  drawSparkle(ctx, sx, y - size * 0.34, size * 0.24, sparkleColor);
  ctx.restore();
}

function makeSubtleGrain(baseHex: string, specks = 600, alpha = 0.05) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < specks; i++) {
      const x = ((i * 7919) % 1000) / 1000 * w;
      const y = ((i * 6271) % 1000) / 1000 * h;
      ctx.fillStyle = i % 2 === 0 ? withAlpha(THEME_COLORS.white, alpha) : withAlpha(MOCKUP_COLORS.grainDark, alpha * 1.3);
      ctx.fillRect(x, y, 2, 2);
    }
  };
}

/* ------------------------------------------------------------------ */
/* Geometry & product assembly builders                               */
/* ------------------------------------------------------------------ */

interface ExplodePart {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
  baseRot: THREE.Euler;
  rotOffset: THREE.Euler;
}

interface Assembly {
  id: ShowcaseCategoryId;
  root: THREE.Group;
  /** Local anchor point for the floating HUD callout leader line. */
  anchorLocal: THREE.Vector3;
  explodeParts: ExplodePart[];
  /** Physical materials affected by Material Lab finish switches. */
  labMaterials: { mat: THREE.MeshPhysicalMaterial; baseRoughness: number; baseMetalness: number; baseClearcoat: number }[];
  /** Optional custom per-frame animation (e.g. lid hinge). */
  animate?: (t: number, explode: number) => void;
}

function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createCalendarAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];

  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  /* 1. A-Frame Spiral Desk Calendar */
  const calendar = new THREE.Group();

  // Hollow triangular A-frame easel stand
  const standShape = new THREE.Shape();
  standShape.moveTo(-0.56, -0.68);
  standShape.lineTo(0.56, -0.68);
  standShape.lineTo(0.0, 0.62);
  standShape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.4, -0.58);
  hole.lineTo(0.4, -0.58);
  hole.lineTo(0.0, 0.36);
  hole.closePath();
  standShape.holes.push(hole);

  const standGeo = new THREE.ExtrudeGeometry(standShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  standGeo.translate(0, 0, -0.78);
  standGeo.rotateY(Math.PI / 2);

  const standMat = registerLab(
    new THREE.MeshPhysicalMaterial({
      color: MOCKUP_HEX.steelDark,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const stand = new THREE.Mesh(standGeo, standMat);
  stand.castShadow = true;
  calendar.add(stand);

  // Calendar front monthly page
  const pageTex = tex(640, 560, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paper, 650, 0.015)(ctx, w, h);

    // Classic calendar crimson-red header
    ctx.fillStyle = MOCKUP_COLORS.red;
    ctx.fillRect(0, 0, w, h * 0.22);

    // Punch holes along top binding
    ctx.fillStyle = MOCKUP_COLORS.graphite;
    for (let i = 0; i < 9; i++) {
      const hx = w * (0.12 + i * 0.095);
      ctx.beginPath();
      ctx.arc(hx, h * 0.05, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSonicPrintsMark(ctx, w * 0.1, h * 0.145, 28, MOCKUP_COLORS.paper, MOCKUP_COLORS.sparkleWarm, "left");
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.paper, 0.92);
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText("DEC · 2026", w * 0.9, h * 0.145);

    // Weekday labels
    const days = ["S", "M", "T", "W", "T", "F", "S"];
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = "center";
    for (let c = 0; c < 7; c++) {
      ctx.fillStyle = c === 0 ? MOCKUP_COLORS.red : withAlpha(MOCKUP_COLORS.ink, 0.55);
      ctx.fillText(days[c], w * (0.14 + c * 0.12), h * 0.31);
    }

    // Calendar date grid
    ctx.font = `600 18px ${FONT}`;
    let day = 1;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 7; c++) {
        if (r === 0 && c < 2) continue;
        if (day > 31) break;
        const dx = w * (0.14 + c * 0.12);
        const dy = h * (0.41 + r * 0.105);
        if (day === 14) {
          ctx.fillStyle = MOCKUP_COLORS.red;
          ctx.beginPath();
          ctx.arc(dx, dy - 1, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = MOCKUP_COLORS.paper;
        } else {
          ctx.fillStyle = c === 0 ? MOCKUP_COLORS.red : MOCKUP_COLORS.ink;
        }
        ctx.fillText(String(day), dx, dy);
        day++;
      }
    }

    // Subtle paper corner mark
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.steelDark, 0.06);
    ctx.beginPath();
    ctx.arc(w * 0.88, h * 0.92, 46, 0, Math.PI * 2);
    ctx.fill();
  });

  const pageMat = registerLab(
    new THREE.MeshPhysicalMaterial({
      map: pageTex,
      roughness: 0.55,
      metalness: 0.0,
    }),
  );
  const backingPageMat = new THREE.MeshStandardMaterial({ color: THEME_HEX.creamMuted, roughness: 0.72 });

  const pageStack = new THREE.Group();
  const frontPage = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.24, 0.02), pageMat);
  const midPage = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.24, 0.015), backingPageMat);
  midPage.position.z = -0.022;
  const backPage = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.24, 0.015), backingPageMat);
  backPage.position.z = -0.042;
  pageStack.add(frontPage, midPage, backPage);

  // Tilt the page stack along the front A-frame slope
  pageStack.position.set(0, -0.02, 0.31);
  pageStack.rotation.x = -0.39;
  calendar.add(pageStack);

  // Back-side calendar sheet so spinning 360° shows finished artwork on the reverse slope too
  const backSlopePage = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.24, 0.02), pageMat);
  backSlopePage.position.set(0, -0.02, -0.31);
  backSlopePage.rotation.set(-0.39, Math.PI, 0);
  backSlopePage.rotation.order = "YXZ";
  calendar.add(backSlopePage);

  explodeParts.push({
    obj: frontPage,
    basePos: frontPage.position.clone(),
    offset: new THREE.Vector3(0, 0.16, 0.42),
    baseRot: frontPage.rotation.clone(),
    rotOffset: new THREE.Euler(-0.35, 0, 0),
  });
  explodeParts.push({
    obj: midPage,
    basePos: midPage.position.clone(),
    offset: new THREE.Vector3(0, 0.08, 0.18),
    baseRot: midPage.rotation.clone(),
    rotOffset: new THREE.Euler(-0.15, 0, 0),
  });

  // Metallic silver twin-wire spiral binding rings along top ridge
  const wireMat = new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.chrome, metalness: 0.88, roughness: 0.2 });
  const wireGroup = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 20), wireMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-0.56 + i * 0.14, 0.62, 0.02);
    wireGroup.add(ring);
  }
  calendar.add(wireGroup);
  explodeParts.push({
    obj: wireGroup,
    basePos: wireGroup.position.clone(),
    offset: new THREE.Vector3(0, 0.38, 0.05),
    baseRot: wireGroup.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0, 0),
  });

  calendar.position.set(0, 0.04, 0.08);
  calendar.rotation.set(0.08, 0, 0);
  root.add(calendar);

  /* 2. Companion Printed Cork & Sandstone Coasters (Left-Front) */
  const coasterTex = tex(256, 256, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paperWarm, 400, 0.02)(ctx, w, h);
    ctx.strokeStyle = MOCKUP_COLORS.slateBlue;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = MOCKUP_COLORS.clay;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.34, 10, 0, Math.PI * 2);
    ctx.fill();
    drawSonicPrintsMark(ctx, w / 2, h * 0.54, 24, MOCKUP_COLORS.graphite, MOCKUP_COLORS.clay);
  });
  const coasterTopMat = registerLab(new THREE.MeshPhysicalMaterial({ map: coasterTex, roughness: 0.45 }));
  const corkMat = new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.cork, roughness: 0.9 });

  const coasters = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 36), [
      corkMat,
      coasterTopMat,
      corkMat,
    ]);
    disc.position.set(i * 0.08, i * 0.065, -i * 0.05);
    disc.rotation.y = i * 0.45;
    disc.castShadow = true;
    coasters.add(disc);
  }
  coasters.position.set(-0.9, -0.58, 0.48);
  coasters.rotation.set(0.28, 0.2, 0.08);
  root.add(coasters);
  explodeParts.push({
    obj: coasters,
    basePos: coasters.position.clone(),
    offset: new THREE.Vector3(-0.38, -0.15, 0.32),
    baseRot: coasters.rotation.clone(),
    rotOffset: new THREE.Euler(0.15, 0.25, 0),
  });

  /* 3. Natural Walnut Desk Card Holder + Crisp Ivory Visiting Cards (Right-Front) */
  const cardStand = new THREE.Group();
  const baseBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.14, 0.34),
    registerLab(new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.leatherTan, roughness: 0.68 })),
  );
  const deskCardTex = tex(512, 320, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paper, 400, 0.015)(ctx, w, h);
    ctx.fillStyle = MOCKUP_COLORS.graphite;
    ctx.fillRect(0, h * 0.84, w, h * 0.16);
    ctx.fillStyle = MOCKUP_COLORS.brass;
    ctx.fillRect(0, h * 0.81, w, h * 0.03);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.42, 38, MOCKUP_COLORS.ink, MOCKUP_COLORS.brass);
  });
  const deskCardMat = registerLab(new THREE.MeshPhysicalMaterial({ map: deskCardTex, roughness: 0.35, clearcoat: 0.25 }));
  for (let i = 0; i < 2; i++) {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.015), deskCardMat);
    card.position.set(i * 0.03, 0.21, -0.03 + i * 0.045);
    card.rotation.x = -0.14;
    card.rotation.z = (i - 0.5) * 0.08;
    cardStand.add(card);
  }
  cardStand.add(baseBlock);
  cardStand.position.set(0.92, -0.5, 0.34);
  cardStand.rotation.set(0.1, -0.35, 0);
  root.add(cardStand);
  explodeParts.push({
    obj: cardStand,
    basePos: cardStand.position.clone(),
    offset: new THREE.Vector3(0.42, -0.12, 0.28),
    baseRot: cardStand.rotation.clone(),
    rotOffset: new THREE.Euler(0, -0.2, 0),
  });

  return {
    id: "calendar",
    root,
    anchorLocal: new THREE.Vector3(0, 0.75, 0.2),
    explodeParts,
    labMaterials,
  };
}

function createDrinkwareAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];
  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  /* 1. Brushed Stainless Steel Insulated Flask (Hero Right-Center) */
  const flask = new THREE.Group();
  const flaskMap = tex(1024, 880, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.aluminium, 1200, 0.035)(ctx, w, h);
    // Clean minimalist steel-blue accent band & wave behind the logo
    ctx.fillStyle = MOCKUP_COLORS.blue;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.45);
    ctx.bezierCurveTo(w * 0.42, h * 0.36, w * 0.58, h * 0.36, w * 0.66, h * 0.45);
    ctx.bezierCurveTo(w * 0.58, h * 0.5, w * 0.42, h * 0.5, w * 0.34, h * 0.45);
    ctx.closePath();
    ctx.fill();
    drawSparkle(ctx, w * 0.5, h * 0.35, 13, MOCKUP_COLORS.blue);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.56, 42, MOCKUP_COLORS.ink, MOCKUP_COLORS.blue);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.ink, 0.68);
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("INSULATED · 750ML", w * 0.5, h * 0.63);
  });
  flaskMap.wrapS = THREE.RepeatWrapping;

  const flaskMat = registerLab(
    new THREE.MeshPhysicalMaterial({
      map: flaskMap,
      roughness: 0.34,
      metalness: 0.55,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
    }),
  );
  const darkMetal = new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.ink, roughness: 0.42, metalness: 0.35 });

  // Bottle body profile via LatheGeometry (with linear height-based V mapping so logo is crisp and undistorted)
  const bottlePts = [
    new THREE.Vector2(0.0, -1.35),
    new THREE.Vector2(0.42, -1.35),
    new THREE.Vector2(0.48, -1.26),
    new THREE.Vector2(0.48, 0.65),
    new THREE.Vector2(0.44, 0.88),
    new THREE.Vector2(0.28, 1.08),
    new THREE.Vector2(0.28, 1.24),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 48);
  {
    const uv = bottleGeo.attributes.uv as THREE.BufferAttribute;
    const pos = bottleGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, (pos.getY(i) + 1.35) / 2.59);
    }
    uv.needsUpdate = true;
  }
  const bottleMesh = new THREE.Mesh(bottleGeo, flaskMat);
  bottleMesh.rotation.y = Math.PI;
  bottleMesh.castShadow = true;
  flask.add(bottleMesh);

  // Steel collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.08, 36), new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.chrome, metalness: 0.88, roughness: 0.2 }));
  collar.position.y = 1.2;
  flask.add(collar);
  explodeParts.push({
    obj: collar,
    basePos: collar.position.clone(),
    offset: new THREE.Vector3(0, 0.36, 0),
    baseRot: collar.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.4, 0),
  });

  // Screw cap + carry loop
  const capGroup = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.3, 36), darkMetal);
  capBody.position.y = 1.38;
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 1.44, 0),
    new THREE.Vector3(0.46, 1.56, 0),
    new THREE.Vector3(0.36, 1.72, 0),
    new THREE.Vector3(0.05, 1.55, 0),
  ]);
  const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 24, 0.055, 12, false), darkMetal);
  capGroup.add(capBody, loopMesh);
  flask.add(capGroup);
  explodeParts.push({
    obj: capGroup,
    basePos: capGroup.position.clone(),
    offset: new THREE.Vector3(0, 0.72, 0),
    baseRot: capGroup.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.8, 0),
  });

  flask.position.set(0.55, 0.1, 0.12);
  flask.rotation.z = -0.1;
  root.add(flask);
  explodeParts.push({
    obj: flask,
    basePos: flask.position.clone(),
    offset: new THREE.Vector3(0.45, 0.14, 0.1),
    baseRot: flask.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0, -0.05),
  });

  /* 2. Glossy White Ceramic Mug (Hero Left-Center) */
  const mug = new THREE.Group();
  const mugMap = tex(1024, 512, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paper, 500, 0.015)(ctx, w, h);
    // Clean minimalist horizon stripes & warm terracotta accent
    ctx.fillStyle = MOCKUP_COLORS.terracotta;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.38, 44, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = MOCKUP_COLORS.blue;
    ctx.fillRect(w * 0.34, h * 0.41, w * 0.32, 7);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.58, 46, MOCKUP_COLORS.ink, MOCKUP_COLORS.terracotta);
  });

  const mugOuterMat = registerLab(
    new THREE.MeshPhysicalMaterial({
      map: mugMap,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    }),
  );
  const mugInnerMat = new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.paperSoft, roughness: 0.18, clearcoat: 0.75 });

  const mugOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.57, 1.32, 48, 1, true), mugOuterMat);
  mugOuter.rotation.y = Math.PI;
  mugOuter.castShadow = true;
  const mugInner = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.51, 1.24, 48, 1, true), mugInnerMat);
  mugInner.material.side = THREE.BackSide;
  mugInner.position.y = 0.03;
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.585, 0.036, 14, 48), mugInnerMat);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.655;
  const mugFloor = new THREE.Mesh(new THREE.CircleGeometry(0.57, 48), mugInnerMat);
  mugFloor.rotation.x = Math.PI / 2;
  mugFloor.position.y = -0.66;
  const mugInsideFloor = new THREE.Mesh(new THREE.CircleGeometry(0.51, 48), mugInnerMat);
  mugInsideFloor.rotation.x = -Math.PI / 2;
  mugInsideFloor.position.y = -0.58;

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, 0.38, 0),
    new THREE.Vector3(-0.96, 0.42, 0),
    new THREE.Vector3(-1.02, 0.0, 0),
    new THREE.Vector3(-0.92, -0.4, 0),
    new THREE.Vector3(-0.56, -0.38, 0),
  ]);
  const mugHandle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.075, 14, false), mugInnerMat);
  mugHandle.castShadow = true;

  mug.add(mugOuter, mugInner, mugRim, mugFloor, mugInsideFloor, mugHandle);
  mug.position.set(-0.68, -0.35, 0.42);
  mug.rotation.set(0.14, 0.25, 0.08);
  root.add(mug);

  explodeParts.push({
    obj: mug,
    basePos: mug.position.clone(),
    offset: new THREE.Vector3(-0.55, -0.1, 0.25),
    baseRot: mug.rotation.clone(),
    rotOffset: new THREE.Euler(0.05, -0.35, 0.08),
  });

  return {
    id: "drinkware",
    root,
    anchorLocal: new THREE.Vector3(0.45, 0.75, 0.45),
    explodeParts,
    labMaterials,
  };
}

function createPackagingAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];
  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  const kraftTex = tex(512, 512, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.kraft, 1400, 0.045)(ctx, w, h);
    // Crisp matte black flexo shipping stamp & clean frame
    ctx.strokeStyle = withAlpha(MOCKUP_COLORS.ink, 0.45);
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.12, h * 0.18, w * 0.76, h * 0.64);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.ink, 0.12);
    ctx.fillRect(w * 0.16, h * 0.24, w * 0.24, h * 0.06);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.52, 36, MOCKUP_COLORS.ink, MOCKUP_COLORS.ink);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.ink, 0.58);
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("CUSTOM CORRUGATED MAILER", w * 0.5, h * 0.63);
  });

  const kraftPlainTex = tex(256, 256, makeSubtleGrain(MOCKUP_COLORS.kraftPlain, 900, 0.045));
  const kraftMat = registerLab(new THREE.MeshPhysicalMaterial({ map: kraftTex, roughness: 0.85, metalness: 0.0 }));
  const kraftInnerMat = registerLab(new THREE.MeshPhysicalMaterial({ map: kraftPlainTex, roughness: 0.9, metalness: 0.0 }));

  /* 1. Main Open Mailer Box */
  const mailer = new THREE.Group();
  const W = 1.85;
  const D = 1.45;
  const H = 0.76;
  const T = 0.045;

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), kraftInnerMat);
  bottom.position.y = -H / 2;
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), kraftMat);
  frontWall.position.set(0, 0, D / 2);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), kraftInnerMat);
  backWall.position.set(0, 0, -D / 2);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), kraftMat);
  leftWall.position.set(-W / 2, 0, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), kraftMat);
  rightWall.position.set(W / 2, 0, 0);
  mailer.add(bottom, frontWall, backWall, leftWall, rightWall);

  // Inner tissue wrap + seal sticker
  const tissueGroup = new THREE.Group();
  const tissueMat = new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.paperSoft, roughness: 0.88, sheen: 0.4 });
  const tissue = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.28, D - 0.14), tissueMat);
  tissue.position.y = -0.14;
  const sealTex = tex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.ink;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = MOCKUP_COLORS.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.41, 0, Math.PI * 2);
    ctx.stroke();
    drawSonicPrintsMark(ctx, w / 2, h / 2, 26, MOCKUP_COLORS.paper, MOCKUP_COLORS.gold);
  });
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.015, 32),
    new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.35 }),
  );
  seal.position.set(0, 0.015, 0);
  tissueGroup.add(tissue, seal);
  mailer.add(tissueGroup);
  explodeParts.push({
    obj: tissueGroup,
    basePos: tissueGroup.position.clone(),
    offset: new THREE.Vector3(0, 0.68, 0),
    baseRot: tissueGroup.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.12, 0),
  });

  // Peeling natural paper packing tape strip on front-left corner
  const tapeTex = tex(256, 512, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paperWarm, 300, 0.02)(ctx, w, h);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.ink, 0.12);
    ctx.fillRect(0, 0, w * 0.08, h);
    ctx.fillRect(w * 0.92, 0, w * 0.08, h);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.48);
    ctx.rotate(-Math.PI / 2);
    drawSonicPrintsMark(ctx, 0, 0, 32, MOCKUP_COLORS.ink, MOCKUP_COLORS.coolGray);
    ctx.restore();
  });
  const tapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-W * 0.34, H * 0.45, D / 2 + 0.03),
    new THREE.Vector3(-W * 0.36, 0.0, D / 2 + 0.04),
    new THREE.Vector3(-W * 0.42, -0.45, D / 2 + 0.14),
    new THREE.Vector3(-W * 0.52, -0.72, D / 2 + 0.28),
  ]);
  const tape = new THREE.Mesh(
    new THREE.TubeGeometry(tapeCurve, 16, 0.11, 4, false),
    new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.35 }),
  );
  tape.scale.set(1, 1, 0.12);
  mailer.add(tape);

  // Hinged Lid (45% open by default, opens wider in Explode View)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H / 2, -D / 2);
  const lidTop = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), kraftMat);
  lidTop.position.set(0, 0, D / 2);
  lidTop.castShadow = true;
  const lidLip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.18, T), kraftInnerMat);
  lidLip.position.set(0, -0.09, D);
  lidPivot.add(lidTop, lidLip);
  lidPivot.rotation.x = -0.82; // ~45% open
  mailer.add(lidPivot);

  mailer.position.set(-0.22, -0.1, 0.22);
  mailer.rotation.set(0.14, 0.42, 0);
  root.add(mailer);

  /* 2. Natural Oat-Kraft Padded Shipping Pouch (Right-Back) */
  const pouchMap = tex(512, 640, (ctx, w, h) => {
    makeSubtleGrain(THEME_COLORS.creamMuted, 900, 0.03)(ctx, w, h);
    ctx.fillStyle = MOCKUP_COLORS.paper;
    ctx.fillRect(w * 0.14, h * 0.24, w * 0.72, h * 0.46);
    ctx.strokeStyle = MOCKUP_COLORS.steelDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.14, h * 0.24, w * 0.72, h * 0.46);
    ctx.fillStyle = MOCKUP_COLORS.blue;
    ctx.fillRect(w * 0.14, h * 0.24, w * 0.72, h * 0.07);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.48, 38, MOCKUP_COLORS.ink, MOCKUP_COLORS.blue);
  });
  const pouchMat = registerLab(new THREE.MeshPhysicalMaterial({ map: pouchMap, roughness: 0.72, metalness: 0.0 }));
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.32, 0.28), pouchMat);
  pouch.position.set(1.08, 0.25, -0.42);
  pouch.rotation.set(0.08, -0.3, -0.05);
  pouch.castShadow = true;
  root.add(pouch);
  explodeParts.push({
    obj: pouch,
    basePos: pouch.position.clone(),
    offset: new THREE.Vector3(0.45, 0.35, -0.25),
    baseRot: pouch.rotation.clone(),
    rotOffset: new THREE.Euler(0, -0.15, -0.08),
  });

  /* 3. Small Ivory Rigid Gift Box (Front-Right) */
  const giftBox = new THREE.Group();
  const giftBaseMat = registerLab(new THREE.MeshPhysicalMaterial({ color: THEME_HEX.creamMuted, roughness: 0.78 }));
  const giftLidMat = registerLab(new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.paperWarm, roughness: 0.65 }));
  const gBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.75), giftBaseMat);
  const gLid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.75), giftLidMat);
  gLid.position.set(0, 0.38, -0.22);
  gLid.rotation.x = -0.9;
  const gCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.02, 0.58),
    new THREE.MeshStandardMaterial({ color: THEME_HEX.cream, roughness: 0.5 }),
  );
  gCard.position.y = 0.17;
  giftBox.add(gBase, gLid, gCard);
  giftBox.position.set(1.18, -0.58, 0.52);
  giftBox.rotation.set(0.18, -0.48, 0);
  root.add(giftBox);
  explodeParts.push({
    obj: giftBox,
    basePos: giftBox.position.clone(),
    offset: new THREE.Vector3(0.52, -0.25, 0.35),
    baseRot: giftBox.rotation.clone(),
    rotOffset: new THREE.Euler(0.1, 0.2, 0),
  });

  return {
    id: "packaging",
    root,
    anchorLocal: new THREE.Vector3(0.35, 1.05, -0.05),
    explodeParts,
    labMaterials,
    animate: (t, explode) => {
      const breathe = Math.sin(t * 1.4) * 0.04;
      lidPivot.rotation.x = -0.82 - explode * 0.65 + breathe;
    },
  };
}

function makeRoundedSlab(w: number, h: number, r: number, depth: number) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

function createStationeryAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];
  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  /* 1. Primary Hardcover Executive Book (warm cognac leather cover, blind-debossed border, gold foil stamp) */
  const coverTex = tex(512, 700, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.leather, 950, 0.04)(ctx, w, h);

    // Subtle debossed border frame
    ctx.strokeStyle = withAlpha(MOCKUP_COLORS.leatherCrease, 0.38);
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.08, h * 0.06, w * 0.84, h * 0.88);

    // Subtle gold-foil bottom corner rule
    ctx.fillStyle = MOCKUP_COLORS.goldLight;
    ctx.fillRect(w * 0.24, h * 0.45, w * 0.48, 2.5);

    drawSonicPrintsMark(ctx, w * 0.48, h * 0.34, 42, MOCKUP_COLORS.foilCream, MOCKUP_COLORS.goldLight);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.foilCream, 0.78);
    ctx.font = `500 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("EXECUTIVE JOURNAL · A5", w * 0.48, h * 0.41);
  });

  const spineTex = tex(128, 512, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.leatherDark, 300, 0.035)(ctx, w, h);
    ctx.fillStyle = MOCKUP_COLORS.goldLight;
    ctx.fillRect(0, h * 0.14, w, h * 0.015);
    ctx.fillRect(0, h * 0.84, w, h * 0.015);
  });

  const pagesTex = tex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.paperWarm;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = withAlpha(MOCKUP_COLORS.paperShadow, 0.08);
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 1.5, h);
    }
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1.2);
    }
  });

  const coverMat = registerLab(new THREE.MeshPhysicalMaterial({ map: coverTex, roughness: 0.56, metalness: 0.04 }));
  const spineMat = registerLab(new THREE.MeshPhysicalMaterial({ map: spineTex, roughness: 0.58, metalness: 0.04 }));
  const backCoverMat = registerLab(new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.leatherDeep, roughness: 0.58, metalness: 0.04 }));
  const pagesMat = new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.88 });

  const notebook = new THREE.Group();
  // Recessed cream page block with paper-edge grain
  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.62, 0.21), pagesMat);
  pages.position.set(0.01, 0, 0);

  // Rounded beveled front & back covers with overhang
  const coverGeo = makeRoundedSlab(1.22, 1.72, 0.07, 0.026);
  const frontCover = new THREE.Mesh(coverGeo, coverMat);
  frontCover.position.set(0.02, 0, 0.125);
  frontCover.castShadow = true;

  const backCover = new THREE.Mesh(coverGeo, backCoverMat);
  backCover.position.set(0.02, 0, -0.125);

  // Properly oriented left-facing curved spine bridging -z back cover to +z front cover
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.142, 0.142, 1.72, 24, 1, false, Math.PI, Math.PI),
    spineMat,
  );
  spine.position.set(-0.56, 0, 0);

  // Clean wrap-around dark espresso elastic band
  const band = new THREE.Mesh(
    makeRoundedSlab(0.068, 1.74, 0.015, 0.285),
    new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.leatherShadow, roughness: 0.65 }),
  );
  band.position.set(0.38, 0, 0);

  // Satin burgundy ribbon bookmark peeking cleanly from bottom edge
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, -0.78, 0.01),
    new THREE.Vector3(0.14, -0.94, 0.04),
    new THREE.Vector3(0.18, -1.06, 0.08),
  ]);
  const ribbon = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurve, 12, 0.018, 4, false),
    new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.maroon, roughness: 0.45 }),
  );
  ribbon.scale.set(1.4, 1, 0.35);

  notebook.add(pages, frontCover, backCover, spine, band, ribbon);
  notebook.position.set(0.12, 0.08, 0.1);
  notebook.rotation.set(0.16, -0.3, 0.05);
  root.add(notebook);

  explodeParts.push({
    obj: frontCover,
    basePos: frontCover.position.clone(),
    offset: new THREE.Vector3(0, 0, 0.42),
    baseRot: frontCover.rotation.clone(),
    rotOffset: new THREE.Euler(0, -0.22, 0),
  });
  explodeParts.push({
    obj: band,
    basePos: band.position.clone(),
    offset: new THREE.Vector3(0.45, 0, 0.22),
    baseRot: band.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0, 0),
  });

  /* 2. Companion Slate-Blue Linen Pocket Book (stacked behind-left for a clean 2-book set) */
  const pocketBook = new THREE.Group();
  const pocketCoverTex = tex(384, 512, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.folderBlue, 700, 0.025)(ctx, w, h);
    ctx.fillStyle = MOCKUP_COLORS.slate;
    ctx.fillRect(0, 0, w * 0.18, h);
    drawSonicPrintsMark(ctx, w * 0.58, h * 0.44, 30, MOCKUP_COLORS.paperSoft, MOCKUP_COLORS.gold);
  });
  const pocketCoverMat = registerLab(new THREE.MeshPhysicalMaterial({ map: pocketCoverTex, roughness: 0.65 }));
  const pocketSlab = makeRoundedSlab(0.86, 1.2, 0.05, 0.022);
  const pPages = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.12, 0.14), pagesMat);
  const pFront = new THREE.Mesh(pocketSlab, pocketCoverMat);
  pFront.position.set(0.01, 0, 0.085);
  const pBack = new THREE.Mesh(pocketSlab, new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.folderBlueDark, roughness: 0.7 }));
  pBack.position.set(0.01, 0, -0.085);
  const pSpine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.098, 0.098, 1.2, 18, 1, false, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.slate, roughness: 0.65 }),
  );
  pSpine.position.set(-0.4, 0, 0);
  pocketBook.add(pPages, pFront, pBack, pSpine);
  pocketBook.position.set(-0.76, -0.18, -0.24);
  pocketBook.rotation.set(0.14, 0.28, -0.12);
  root.add(pocketBook);
  explodeParts.push({
    obj: pocketBook,
    basePos: pocketBook.position.clone(),
    offset: new THREE.Vector3(-0.48, 0.12, -0.2),
    baseRot: pocketBook.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.18, -0.08),
  });

  /* 3. Matte Black & Chrome Executive Pen */
  const pen = new THREE.Group();
  const barrelMat = registerLab(new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.ink, roughness: 0.28, metalness: 0.65, clearcoat: 0.5 }));
  const chromeMat = new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.chrome, metalness: 0.9, roughness: 0.18 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 1.42, 24), barrelMat);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 24), chromeMat);
  tip.position.y = -0.8;
  tip.rotation.x = Math.PI;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.4, 0.03), chromeMat);
  clip.position.set(0.055, 0.44, 0);
  pen.add(barrel, tip, clip);
  pen.position.set(0.96, -0.04, 0.24);
  pen.rotation.z = -0.22;
  root.add(pen);
  explodeParts.push({
    obj: pen,
    basePos: pen.position.clone(),
    offset: new THREE.Vector3(0.55, 0.15, 0.28),
    baseRot: pen.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.4, -0.15),
  });

  /* 4. Rounded-Corner Fanned Crisp Cotton Business Cards */
  const cardTex = tex(512, 320, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.paper, 350, 0.015)(ctx, w, h);
    ctx.fillStyle = MOCKUP_COLORS.graphite;
    ctx.fillRect(0, h * 0.85, w, h * 0.15);
    ctx.fillStyle = MOCKUP_COLORS.brass;
    ctx.fillRect(0, h * 0.82, w, h * 0.03);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.44, 38, MOCKUP_COLORS.ink, MOCKUP_COLORS.brass);
  });
  const cardMat = registerLab(new THREE.MeshPhysicalMaterial({ map: cardTex, roughness: 0.35, clearcoat: 0.25 }));
  const cardGeo = makeRoundedSlab(0.88, 0.52, 0.04, 0.01);
  for (let i = 0; i < 2; i++) {
    const c = new THREE.Mesh(cardGeo, cardMat);
    c.position.set(-0.56 + i * 0.14, -0.68 - i * 0.06, 0.42 - i * 0.05);
    c.rotation.set(-0.22, 0.32, -0.12 + i * 0.2);
    root.add(c);
    explodeParts.push({
      obj: c,
      basePos: c.position.clone(),
      offset: new THREE.Vector3(-0.35 - i * 0.15, -0.25, 0.35),
      baseRot: c.rotation.clone(),
      rotOffset: new THREE.Euler(0, 0, i * 0.2),
    });
  }

  return {
    id: "stationery",
    root,
    anchorLocal: new THREE.Vector3(0.35, 0.82, 0.25),
    explodeParts,
    labMaterials,
  };
}

function createPromoAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];
  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  /* 1. Unbleached Natural Canvas Tote Bag */
  const toteTex = tex(512, 600, (ctx, w, h) => {
    makeSubtleGrain(MOCKUP_COLORS.canvas, 1100, 0.04)(ctx, w, h);
    // Clean screen-printed graphic circle & horizon accent
    ctx.fillStyle = MOCKUP_COLORS.blue;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.58, w * 0.21, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = MOCKUP_COLORS.clayRed;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.62, w * 0.12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = MOCKUP_COLORS.ink;
    ctx.fillRect(w * 0.24, h * 0.59, w * 0.52, 5);
    drawSonicPrintsMark(ctx, w * 0.5, h * 0.34, 36, MOCKUP_COLORS.ink, MOCKUP_COLORS.clayRed);
  });
  const canvasMat = registerLab(new THREE.MeshPhysicalMaterial({ color: MOCKUP_HEX.canvasDeep, roughness: 0.94, sheen: 0.5 }));
  const toteFrontMat = registerLab(new THREE.MeshPhysicalMaterial({ map: toteTex, roughness: 0.9, sheen: 0.45 }));

  const tote = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.58, 0.24), [
    canvasMat,
    canvasMat,
    canvasMat,
    canvasMat,
    toteFrontMat,
    canvasMat,
  ]);
  body.castShadow = true;
  tote.add(body);

  for (const zOff of [-0.08, 0.08]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.76, zOff),
      new THREE.Vector3(-0.28, 1.32, zOff * 1.1),
      new THREE.Vector3(0.28, 1.32, zOff * 1.1),
      new THREE.Vector3(0.34, 0.76, zOff),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 24, 0.042, 10, false), canvasMat);
    tote.add(strap);
    explodeParts.push({
      obj: strap,
      basePos: strap.position.clone(),
      offset: new THREE.Vector3(0, 0.38, zOff * 2.2),
      baseRot: strap.rotation.clone(),
      rotOffset: new THREE.Euler(0, 0, 0),
    });
  }
  tote.rotation.y = 0.2;
  root.add(tote);

  /* 2. White PVC Event ID Badge beside Tote */
  const badgeTex = tex(256, 360, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.paper;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = MOCKUP_COLORS.blueDeep;
    ctx.fillRect(0, 0, w, h * 0.24);
    ctx.fillStyle = MOCKUP_COLORS.chrome;
    ctx.fillRect(w * 0.2, h * 0.72, w * 0.6, 8);
    ctx.fillRect(w * 0.28, h * 0.78, w * 0.44, 6);
    drawSonicPrintsMark(ctx, w / 2, h * 0.5, 24, MOCKUP_COLORS.ink, MOCKUP_COLORS.blueDeep);
  });
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.82, 0.03),
    registerLab(new THREE.MeshPhysicalMaterial({ map: badgeTex, roughness: 0.3, clearcoat: 0.4 })),
  );
  badge.position.set(0.95, -0.25, 0.32);
  badge.rotation.set(0.1, -0.3, -0.1);
  root.add(badge);
  explodeParts.push({
    obj: badge,
    basePos: badge.position.clone(),
    offset: new THREE.Vector3(0.45, -0.1, 0.35),
    baseRot: badge.rotation.clone(),
    rotOffset: new THREE.Euler(0, 0.3, 0),
  });

  return {
    id: "promo",
    root,
    anchorLocal: new THREE.Vector3(0.0, 0.9, 0.2),
    explodeParts,
    labMaterials,
  };
}

function createStickersAssembly(tex: (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.Texture): Assembly {
  const root = new THREE.Group();
  const explodeParts: ExplodePart[] = [];
  const labMaterials: Assembly["labMaterials"] = [];
  const registerLab = (mat: THREE.MeshPhysicalMaterial) => {
    labMaterials.push({
      mat,
      baseRoughness: mat.roughness,
      baseMetalness: mat.metalness,
      baseClearcoat: mat.clearcoat,
    });
    return mat;
  };

  /* 1. Unrolling Custom Printed Sticker / Label Tape Roll */
  const stickerPalettes = [
    { top: MOCKUP_COLORS.coral, bot: MOCKUP_COLORS.blue },
    { top: MOCKUP_COLORS.skyBlue, bot: MOCKUP_COLORS.mustard },
    { top: MOCKUP_COLORS.teal, bot: MOCKUP_COLORS.navyInk },
    { top: MOCKUP_COLORS.mustard, bot: MOCKUP_COLORS.redSoft },
  ];
  const stripTex = tex(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = MOCKUP_COLORS.paperSoft;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.125 + i * 0.25);
      const cy = h * 0.5;
      const pal = stickerPalettes[i];
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.39, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = THEME_COLORS.white;
      ctx.fillRect(cx - h * 0.4, 0, h * 0.8, h);
      ctx.fillStyle = pal.top;
      ctx.beginPath();
      ctx.arc(cx + 26, cy - 18, h * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.bot;
      ctx.beginPath();
      ctx.arc(cx - 24, cy + 28, h * 0.21, 0, Math.PI * 2);
      ctx.fill();
      drawSonicPrintsMark(ctx, cx, cy, 20, MOCKUP_COLORS.ink, pal.top);
      ctx.restore();
      // Sticker die-cut outline
      ctx.strokeStyle = withAlpha(MOCKUP_COLORS.ink, 0.18);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.39, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  stripTex.wrapS = THREE.RepeatWrapping;

  const stickerMat = registerLab(
    new THREE.MeshPhysicalMaterial({
      map: stripTex,
      roughness: 0.28,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15,
      side: THREE.DoubleSide,
    }),
  );
  const coreMat = new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.tapeCore, roughness: 0.88 });

  const rollGroup = new THREE.Group();
  const outerRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.62, 42, 1, true), stickerMat);
  outerRoll.rotation.x = Math.PI / 2;
  const sideRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.62, 42), new THREE.MeshStandardMaterial({ color: THEME_HEX.creamMuted, roughness: 0.7, side: THREE.DoubleSide }));
  const sideRingBack = sideRing.clone();
  sideRing.position.z = 0.31;
  sideRingBack.position.z = -0.31;
  const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.64, 36, 1, true), coreMat);
  innerCore.rotation.x = Math.PI / 2;
  innerCore.material.side = THREE.DoubleSide;
  rollGroup.add(outerRoll, sideRing, sideRingBack, innerCore);

  // Peeling curved ribbon strip
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -0.51, 0),
    new THREE.Vector3(-0.85, -0.66, 0.08),
    new THREE.Vector3(-1.32, -0.45, 0.25),
    new THREE.Vector3(-1.68, -0.58, 0.36),
  ]);
  const ribbonFrames = ribbonCurve.computeFrenetFrames(32, false);
  const ribbonGeo = new THREE.BufferGeometry();
  const pts = ribbonCurve.getPoints(32);
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const halfW = 0.28;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const b = new THREE.Vector3(0, 0, 1);
    const p0 = p.clone().addScaledVector(b, -halfW);
    const p1 = p.clone().addScaledVector(b, halfW);
    pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    const u = i / (pts.length - 1);
    uvs.push(u, 0, u, 1);
    if (i < pts.length - 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  void ribbonFrames;
  ribbonGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  ribbonGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  ribbonGeo.setIndex(idx);
  ribbonGeo.computeVertexNormals();
  const ribbon = new THREE.Mesh(ribbonGeo, stickerMat);
  rollGroup.add(ribbon);

  rollGroup.position.set(0.32, 0.08, 0.15);
  rollGroup.rotation.set(0.28, -0.42, 0.14);
  root.add(rollGroup);

  /* 2. Floating Die-Cut Circular Stickers (vibrant full-color vinyl prints) */
  const discVariants = [
    { bg: THEME_COLORS.white, accentA: MOCKUP_COLORS.skyBlue, accentB: MOCKUP_COLORS.mustard, text: MOCKUP_COLORS.ink },
    { bg: THEME_COLORS.white, accentA: MOCKUP_COLORS.coral, accentB: MOCKUP_COLORS.teal, text: MOCKUP_COLORS.ink },
  ];
  for (let i = 0; i < 2; i++) {
    const v = discVariants[i];
    const discTex = tex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = v.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = v.accentA;
      ctx.beginPath();
      ctx.arc(w * 0.62, h * 0.36, w * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = v.accentB;
      ctx.beginPath();
      ctx.arc(w * 0.36, h * 0.68, w * 0.18, 0, Math.PI * 2);
      ctx.fill();
      drawSonicPrintsMark(ctx, w / 2, h / 2, 26, v.text, v.accentA);
    });
    const discMat = registerLab(new THREE.MeshPhysicalMaterial({ map: discTex, roughness: 0.25, clearcoat: 0.8 }));
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 36), [
      new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.paperSoft }),
      discMat,
      new THREE.MeshStandardMaterial({ color: MOCKUP_HEX.paperSoft }),
    ]);
    disc.rotation.set(Math.PI / 2 - 0.25, 0.25 * (i === 0 ? 1 : -1), 0.2);
    disc.position.set(-0.75 + i * 0.45, 0.65 - i * 0.38, 0.35 + i * 0.12);
    root.add(disc);
    explodeParts.push({
      obj: disc,
      basePos: disc.position.clone(),
      offset: new THREE.Vector3(-0.35 + i * 0.2, 0.35 + i * 0.18, 0.45),
      baseRot: disc.rotation.clone(),
      rotOffset: new THREE.Euler(0.2, 0.3, 0),
    });
  }

  return {
    id: "stickers",
    root,
    anchorLocal: new THREE.Vector3(0.2, -0.58, 0.35),
    explodeParts,
    labMaterials,
  };
}

/* ------------------------------------------------------------------ */
/* Stage slot layout relative to the currently focused category       */
/* ------------------------------------------------------------------ */

interface SlotPose {
  pos: THREE.Vector3;
  scale: number;
  rotY: number;
}

const HERO_SLOT_DESKTOP: SlotPose = { pos: new THREE.Vector3(0.55, -0.05, 1.85), scale: 1.2, rotY: 0 };
const HERO_SLOT_MOBILE: SlotPose = { pos: new THREE.Vector3(0.0, 0.1, 1.4), scale: 1.04, rotY: 0 };

/** Spacious circular arc for the 5 non-focused categories at full previous sizes. */
const FLANK_SLOTS_DESKTOP: SlotPose[] = [
  { pos: new THREE.Vector3(-2.65, 0.14, -0.65), scale: 0.84, rotY: 0.32 },
  { pos: new THREE.Vector3(-1.35, 1.75, -2.0), scale: 0.66, rotY: 0.2 },
  { pos: new THREE.Vector3(2.85, 1.72, -2.0), scale: 0.68, rotY: -0.22 },
  { pos: new THREE.Vector3(5.35, 0.35, -0.75), scale: 0.84, rotY: -0.4 },
  { pos: new THREE.Vector3(3.75, -0.95, 0.05), scale: 0.86, rotY: -0.3 },
];

const FLANK_SLOTS_MOBILE: SlotPose[] = [
  { pos: new THREE.Vector3(-2.5, 0.12, -0.8), scale: 0.68, rotY: 0.3 },
  { pos: new THREE.Vector3(2.4, 0.35, -0.9), scale: 0.68, rotY: -0.3 },
  { pos: new THREE.Vector3(2.8, -0.55, -1.4), scale: 0.6, rotY: -0.38 },
  { pos: new THREE.Vector3(-2.1, -0.65, -1.7), scale: 0.54, rotY: 0.35 },
  { pos: new THREE.Vector3(1.4, -0.95, -2.0), scale: 0.5, rotY: -0.26 },
];

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

export default function BrandShowcaseScene({
  activeId,
  mode,
  materialFinish,
  targetYawRef,
  onTelemetry,
  onSelectCategory,
  className = "",
}: BrandShowcaseSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(activeId);
  const modeRef = useRef(mode);
  const finishRef = useRef(materialFinish);
  const telemetryRef = useRef(onTelemetry);
  const selectRef = useRef(onSelectCategory);

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    finishRef.current = materialFinish;
  }, [materialFinish]);
  useEffect(() => {
    telemetryRef.current = onTelemetry;
  }, [onTelemetry]);
  useEffect(() => {
    selectRef.current = onSelectCategory;
  }, [onSelectCategory]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const cleanup = mountStage(
      host,
      ({ scene, camera, pointer, renderer, reduced }) => {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        /* Studio lighting (neutral true-to-color product illumination, no floor hotspots) */
        scene.add(new THREE.HemisphereLight(MOCKUP_HEX.lightSky, MOCKUP_HEX.lightGround, 1.45));

        const keyLight = new THREE.DirectionalLight(THEME_HEX.creamGlow, 2.35);
        keyLight.position.set(-4.5, 7.5, 8.5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.radius = 6;
        keyLight.shadow.camera.near = 2;
        keyLight.shadow.camera.far = 22;
        keyLight.shadow.camera.left = -6;
        keyLight.shadow.camera.right = 6;
        keyLight.shadow.camera.top = 5;
        keyLight.shadow.camera.bottom = -4;
        scene.add(keyLight);

        const rimWarm = new THREE.DirectionalLight(MOCKUP_HEX.lightRimWarm, 0.95);
        rimWarm.position.set(5.4, 3.2, -3.5);
        scene.add(rimWarm);

        const rimCool = new THREE.DirectionalLight(MOCKUP_HEX.lightRimCool, 0.7);
        rimCool.position.set(-5.2, 2.5, -3.2);
        scene.add(rimCool);

        /* Softly feathered matte studio floor blending into the CSS stage gradient */
        const floorTex = labelTexture(512, 512, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w * 0.54, h * 0.5, 16, w * 0.54, h * 0.5, w * 0.5);
          g.addColorStop(0, withAlpha(THEME_COLORS.studioHaze, 0.48));
          g.addColorStop(0.45, withAlpha(THEME_COLORS.studioFloorCenter, 0.34));
          g.addColorStop(0.8, withAlpha(THEME_COLORS.studioFloorMid, 0.14));
          g.addColorStop(1, withAlpha(THEME_COLORS.studioFloorEdge, 0));
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(34, 26),
          new THREE.MeshStandardMaterial({
            map: floorTex.texture,
            transparent: true,
            depthWrite: false,
            roughness: 0.96,
            metalness: 0.0,
          }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(1.0, -1.92, -0.5);
        floor.receiveShadow = true;
        scene.add(floor);

        /* Soft contact shadow blobs on the floor */
        const shadowDiscTex = labelTexture(128, 128, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
          g.addColorStop(0, withAlpha(THEME_COLORS.black, 0.65));
          g.addColorStop(0.55, withAlpha(THEME_COLORS.black, 0.22));
          g.addColorStop(1, withAlpha(THEME_COLORS.black, 0));
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });

        /* Atmospheric floating dust motes */
        const dustCount = 180;
        const dustPos = new Float32Array(dustCount * 3);
        for (let i = 0; i < dustCount; i++) {
          dustPos[i * 3] = (Math.random() - 0.5) * 14;
          dustPos[i * 3 + 1] = Math.random() * 5.2 - 1.5;
          dustPos[i * 3 + 2] = (Math.random() - 0.5) * 9;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
        const dustMat = new THREE.PointsMaterial({
          color: THEME_HEX.creamDust,
          size: 0.032,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        });
        const dust = new THREE.Points(dustGeo, dustMat);
        scene.add(dust);

        /* Build all 6 product assemblies */
        const repaints: (() => void)[] = [];
        const tex = (w: number, h: number, fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
          const t = labelTexture(w, h, fn);
          repaints.push(t.repaint);
          return t.texture;
        };

        const assemblies: Record<ShowcaseCategoryId, Assembly> = {
          calendar: createCalendarAssembly(tex),
          drinkware: createDrinkwareAssembly(tex),
          packaging: createPackagingAssembly(tex),
          stationery: createStationeryAssembly(tex),
          promo: createPromoAssembly(tex),
          stickers: createStickersAssembly(tex),
        };

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        const holders: Record<
          ShowcaseCategoryId,
          {
            holder: THREE.Group;
            shadow: THREE.Mesh;
            assembly: Assembly;
          }
        > = {} as never;

        for (const id of SHOWCASE_ORDER) {
          const assembly = assemblies[id];
          assembly.root.userData.categoryId = id;
          const holder = new THREE.Group();
          holder.add(assembly.root);
          stageGroup.add(holder);

          const shadow = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, 1.5),
            new THREE.MeshBasicMaterial({
              map: shadowDiscTex.texture,
              transparent: true,
              opacity: 0.7,
              depthWrite: false,
            }),
          );
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.y = -1.9;
          shadow.raycast = () => {};
          stageGroup.add(shadow);

          holders[id] = { holder, shadow, assembly };
        }

        document.fonts?.ready.then(() => repaints.forEach((r) => r())).catch(() => {});

        /* Drag-to-orbit + raycast click-to-select */
        let dragging = false;
        let downX = 0;
        let downY = 0;
        let lastX = 0;
        let lastY = 0;
        let prevActive: ShowcaseCategoryId = activeRef.current;
        let yaw = targetYawRef.current;
        let pitch = 0;
        let targetPitch = 0;
        let explodeBlend = 0;

        /** Tracks which flank slot each non-active object sits in so clicking swaps only two objects instead of swirling all 6. */
        const flankSlotOf = {} as Record<ShowcaseCategoryId, number>;
        {
          let f = 0;
          for (const id of SHOWCASE_ORDER) {
            if (id === prevActive) flankSlotOf[id] = -1;
            else flankSlotOf[id] = f++;
          }
        }

        const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();

        const onPointerDown = (e: PointerEvent) => {
          dragging = true;
          downX = e.clientX;
          downY = e.clientY;
          lastX = e.clientX;
          lastY = e.clientY;
          host.setPointerCapture?.(e.pointerId);
        };
        const onPointerMove = (e: PointerEvent) => {
          if (!dragging) return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          // Ignore tiny micro-movements during clicks so clicking never spins the object
          if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) {
            targetYawRef.current += dx * 0.0085;
            targetPitch = Math.max(-0.28, Math.min(0.28, targetPitch + dy * 0.004));
          }
        };
        const onPointerUp = (e: PointerEvent) => {
          if (!dragging) return;
          dragging = false;
          host.releasePointerCapture?.(e.pointerId);
          // Treat crisp tap (< 10px movement) as a 3D object click
          if (Math.hypot(e.clientX - downX, e.clientY - downY) < 10) {
            const r = host.getBoundingClientRect();
            ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
            raycaster.setFromCamera(ndc, camera);
            const hits = raycaster.intersectObjects(stageGroup.children, true);
            for (const hit of hits) {
              let curr: THREE.Object3D | null = hit.object;
              while (curr) {
                const cat = curr.userData?.categoryId as ShowcaseCategoryId | undefined;
                if (cat) {
                  if (cat !== activeRef.current) selectRef.current(cat);
                  return;
                }
                curr = curr.parent;
              }
            }
          }
        };

        host.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);

        const tmpVec = new THREE.Vector3();
        const tmpPos = new THREE.Vector3();

        return {
          resize: (w, h) => {
            const narrow = w < 768;
            camera.fov = narrow ? 44 : 38;
            camera.position.set(narrow ? 0 : 0.25, narrow ? 0.55 : 0.45, narrow ? 13.0 : 12.2);
            camera.lookAt(narrow ? 0 : 0.45, -0.04, 0);
            camera.updateProjectionMatrix();
            void h;
          },
          update: (elapsed, dt) => {
            const active = activeRef.current;
            const currentMode = modeRef.current;
            const finish = finishRef.current;
            const narrow = host.clientWidth < 768;

            // Swap only the outgoing hero and newly clicked object cleanly — no swirling or auto-spin
            if (active !== prevActive) {
              const freedSlot = flankSlotOf[active];
              flankSlotOf[prevActive] = freedSlot >= 0 ? freedSlot : 0;
              flankSlotOf[active] = -1;

              const prevHolder = holders[prevActive]?.holder;
              if (prevHolder) prevHolder.rotation.y = wrapAngle(prevHolder.rotation.y);
              prevActive = active;
              targetYawRef.current = 0;
              yaw = holders[active].holder.rotation.y;
              targetPitch = 0;
              pitch = holders[active].holder.rotation.x;
            }

            const smooth = 1 - Math.exp(-dt * 6.5);
            yaw += (targetYawRef.current - yaw) * smooth;
            pitch += (targetPitch - pitch) * smooth;

            const targetExplode = currentMode === "explode" ? 1 : 0;
            explodeBlend += (targetExplode - explodeBlend) * (1 - Math.exp(-dt * 5.2));

            // Camera subtle mouse parallax
            const baseCamX = narrow ? 0 : 0.25;
            const baseLookX = narrow ? 0 : 0.45;
            const camX = baseCamX + pointer.x * 0.32;
            const camY = (narrow ? 0.55 : 0.45) + pointer.y * 0.16;
            camera.position.x += (camX - camera.position.x) * (1 - Math.exp(-dt * 4));
            camera.position.y += (camY - camera.position.y) * (1 - Math.exp(-dt * 4));
            camera.lookAt(baseLookX, -0.04, 0);

            // Subtle dust drift
            dust.rotation.y = elapsed * 0.025;

            // Material Lab & slot positions
            const heroSlot = narrow ? HERO_SLOT_MOBILE : HERO_SLOT_DESKTOP;
            const flankSlots = narrow ? FLANK_SLOTS_MOBILE : FLANK_SLOTS_DESKTOP;

            const anchors = {} as Record<ShowcaseCategoryId, ProjectedAnchor>;

            for (let i = 0; i < SHOWCASE_ORDER.length; i++) {
              const id = SHOWCASE_ORDER[i];
              const isHero = id === active;
              const slot = isHero ? heroSlot : flankSlots[flankSlotOf[id]];
              const item = holders[id];

              // Float offset
              const bob = reduced ? 0 : Math.sin(elapsed * 1.35 + i * 1.1) * (isHero ? 0.08 : 0.055);
              tmpPos.set(slot.pos.x, slot.pos.y + bob, slot.pos.z);

              item.holder.position.lerp(tmpPos, smooth);
              const s = item.holder.scale.x + (slot.scale - item.holder.scale.x) * smooth;
              item.holder.scale.setScalar(s);

              // Rotation: hero spins only when the user drags/scrubs; flanks hold a gentle posed angle
              const targetRotY = isHero ? yaw : slot.rotY;
              const targetRotX = isHero ? pitch : 0.04;
              item.holder.rotation.y += (targetRotY - item.holder.rotation.y) * smooth;
              item.holder.rotation.x += (targetRotX - item.holder.rotation.x) * smooth;

              // Shadow tracks ground position under assembly
              item.shadow.position.x = item.holder.position.x;
              item.shadow.position.z = item.holder.position.z;
              item.shadow.scale.setScalar(isHero ? 1.15 : slot.scale * 0.95);
              (item.shadow.material as THREE.MeshBasicMaterial).opacity = isHero ? 0.72 : 0.42;

              // Explode sub-parts on the hero assembly
              const partExplode = isHero ? explodeBlend : 0;
              for (const part of item.assembly.explodeParts) {
                part.obj.position.lerpVectors(
                  part.basePos,
                  part.basePos.clone().add(part.offset),
                  partExplode,
                );
                part.obj.rotation.set(
                  part.baseRot.x + part.rotOffset.x * partExplode,
                  part.baseRot.y + part.rotOffset.y * partExplode,
                  part.baseRot.z + part.rotOffset.z * partExplode,
                );
              }
              item.assembly.animate?.(elapsed, partExplode);

              // Material Lab live sheen/finish tweaks on hero
              for (const lm of item.assembly.labMaterials) {
                let targetR = lm.baseRoughness;
                let targetM = lm.baseMetalness;
                let targetC = lm.baseClearcoat;
                if (isHero && currentMode === "material") {
                  if (finish === "gloss") {
                    targetR = 0.14;
                    targetC = 0.95;
                    targetM = 0.06;
                  } else if (finish === "matte") {
                    targetR = 0.86;
                    targetC = 0.0;
                    targetM = 0.02;
                  } else if (finish === "kraft") {
                    targetR = 0.94;
                    targetC = 0.0;
                    targetM = 0.0;
                  } else if (finish === "engraved") {
                    targetR = 0.28;
                    targetM = 0.65;
                    targetC = 0.35;
                  }
                }
                lm.mat.roughness += (targetR - lm.mat.roughness) * smooth;
                lm.mat.metalness += (targetM - lm.mat.metalness) * smooth;
                lm.mat.clearcoat += (targetC - lm.mat.clearcoat) * smooth;
              }

              // Project 3D anchor point to normalized 2D screen coords for HUD callout lines
              tmpVec.copy(item.assembly.anchorLocal);
              item.assembly.root.localToWorld(tmpVec);
              tmpVec.project(camera);
              const nx = (tmpVec.x + 1) * 0.5;
              const ny = (-tmpVec.y + 1) * 0.5;
              anchors[id] = {
                id,
                x: nx,
                y: ny,
                visible: tmpVec.z < 1 && nx > 0.04 && nx < 0.96 && ny > 0.08 && ny < 0.92,
                isHero,
              };
            }

            // Highlight rim light warmth in Material Lab
            const targetWarm = currentMode === "material" ? 1.35 : 0.95;
            rimWarm.intensity += (targetWarm - rimWarm.intensity) * smooth;

            // Publish telemetry (degrees normalized 0..359)
            const deg = ((Math.round((yaw * 180) / Math.PI) % 360) + 360) % 360;
            telemetryRef.current({
              rotationDeg: deg,
              assemblyPct: Math.round(45 + explodeBlend * 55),
              anchors,
            });
          },
          dispose: () => {
            host.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
            disposeTree(scene);
          },
        };
      },
      { fov: 36, cameraZ: 11.1, pointerEase: 5 },
    );

    return cleanup;
  }, [targetYawRef]);

  return (
    <div
      ref={hostRef}
      className={`relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D SonicPrints product showcase — drag to rotate or click an item to focus"
    />
  );
}
