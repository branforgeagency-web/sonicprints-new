"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* ShatterType — Interactive glass-shard fracture & reassembly text    */
/* Faithful recreation of React Bits Pro "Shatter Type":               */
/*   • Crisp headline rasterized onto a high-DPI offscreen mask        */
/*   • Watertight irregular triangular shard mesh sliced from letters  */
/*   • Hover reveals subtle hairline fracture seams near the cursor    */
/*   • Click triggers a propagating blast wave with 3D tumbling shards */
/*   • Front face shows letterform, grazing angles shade mid-tone,     */
/*     back face flashes accentColor as shards spin in 3D space        */
/*   • Shards magnetically reassemble back into seamless solid text    */
/* ------------------------------------------------------------------ */

export interface ShatterTypeHandle {
  shatter: (originX?: number, originY?: number) => void;
  reassemble: () => void;
}

export interface ShatterTypeProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "div" | "span";
  /** Primary intact text color (hex, rgb, or CSS var). */
  color?: string;
  /** Back-face flash color shown when shards flip in 3D. */
  accentColor?: string;
  /** Mid-angle shaded color shown at grazing tilt angles. */
  shadeColor?: string;
  /** Approximate shard grid columns across the text width. */
  shardCols?: number;
  /** Approximate shard grid rows across the text height. */
  shardRows?: number;
  /** Outward blast impulse multiplier. */
  blastForce?: number;
  /** Seconds shards drift before starting magnetic reassembly. */
  holdDuration?: number;
  /** Seconds for each shard to fly back and lock flat. */
  reassembleDuration?: number;
  /** Show faint hairline fracture cracks under the cursor on hover. */
  hoverCracks?: boolean;
  /** Canvas bleed padding in px around the text box so shards fly freely. */
  bleed?: number;
  /** Keep container inline (for use inside an existing heading). */
  inline?: boolean;
  fontFamily?: string;
  fontWeight?: number | string;
  letterSpacing?: number;
  lineHeight?: number;
  className?: string;
}

type Vec2 = { x: number; y: number };
type RGB = [number, number, number];

interface Shard {
  // Triangle vertices in text-box local coords (px, relative to textBox origin)
  p0: Vec2;
  p1: Vec2;
  p2: Vec2;
  // Triangle centroid in text-box local coords
  cx: number;
  cy: number;
  // Sprite bounding box in text-box local coords
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  // Local coords of vertices relative to sprite top-left (for exact affine mapping)
  lp0: Vec2;
  lp1: Vec2;
  lp2: Vec2;
  // Pre-baked sprites
  front: HTMLCanvasElement;
  shade: HTMLCanvasElement;
  back: HTMLCanvasElement;
  // Dynamic physics state
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  delay: number;
  reassembleDelay: number;
  broken: boolean;
  // Return start snapshot
  retX: number;
  retY: number;
  retZ: number;
  retRX: number;
  retRY: number;
  retRZ: number;
  retT: number;
}

function hashSeed(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function parseColor(input: string | undefined, el: HTMLElement | null, fallback: string): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (trimmed.startsWith("var(") && el) {
    const varName = trimmed.slice(4, -1).split(",")[0].trim();
    const cssVal = getComputedStyle(el).getPropertyValue(varName).trim();
    if (cssVal) return cssVal;
  }
  return trimmed;
}

function toRGB(css: string): RGB {
  if (typeof document === "undefined") return [0, 0, 0];
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return [0, 0, 0];
  ctx.fillStyle = "#000000";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function mixColor(a: RGB, b: RGB, t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

/** Projects a local offset around a shard centroid with simple 3D Euler rotation + perspective. */
function projectVertex(
  vx: number,
  vy: number,
  cx: number,
  cy: number,
  ox: number,
  oy: number,
  oz: number,
  cosX: number,
  sinX: number,
  cosY: number,
  sinY: number,
  cosZ: number,
  sinZ: number,
  fov: number,
): Vec2 {
  // Local relative to centroid
  let x = vx - cx;
  let y = vy - cy;
  let z = 0;

  // Rotate Z
  const x1 = x * cosZ - y * sinZ;
  const y1 = x * sinZ + y * cosZ;
  x = x1;
  y = y1;

  // Rotate X
  const y2 = y * cosX - z * sinX;
  const z2 = y * sinX + z * cosX;
  y = y2;
  z = z2;

  // Rotate Y
  const x3 = x * cosY + z * sinY;
  const z3 = -x * sinY + z * cosY;
  x = x3;
  z = z3;

  const worldZ = z + oz;
  const scale = fov / Math.max(120, fov - worldZ);
  return {
    x: cx + ox + x * scale,
    y: cy + oy + y * scale,
  };
}

/**
 * Draws a pre-baked sprite warped by the exact affine transform mapping
 * triangle (p0, p1, p2) -> (q0, q1, q2).
 */
function drawAffineTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  q0: Vec2,
  q1: Vec2,
  q2: Vec2,
) {
  const denom = p0.x * (p1.y - p2.y) + p1.x * (p2.y - p0.y) + p2.x * (p0.y - p1.y);
  if (Math.abs(denom) < 0.01) return;

  const inv = 1 / denom;
  const a = (q0.x * (p1.y - p2.y) + q1.x * (p2.y - p0.y) + q2.x * (p0.y - p1.y)) * inv;
  const b = (q0.y * (p1.y - p2.y) + q1.y * (p2.y - p0.y) + q2.y * (p0.y - p1.y)) * inv;
  const c = (q0.x * (p2.x - p1.x) + q1.x * (p0.x - p2.x) + q2.x * (p1.x - p0.x)) * inv;
  const d = (q0.y * (p2.x - p1.x) + q1.y * (p0.x - p2.x) + q2.y * (p1.x - p0.x)) * inv;
  const e = (q0.x * (p1.x * p2.y - p2.x * p1.y) + q1.x * (p2.x * p0.y - p0.x * p2.y) + q2.x * (p0.x * p1.y - p1.x * p0.y)) * inv;
  const f = (q0.y * (p1.x * p2.y - p2.x * p1.y) + q1.y * (p2.x * p0.y - p0.x * p2.y) + q2.y * (p0.x * p1.y - p1.x * p0.y)) * inv;

  ctx.save();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function easeInOutQuart(t: number) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

const ShatterType = forwardRef<ShatterTypeHandle, ShatterTypeProps>(function ShatterType(
  {
    text,
    as = "span",
    color,
    accentColor = "var(--brand-accent)",
    shadeColor,
    shardCols = 18,
    shardRows = 5,
    blastForce = 1,
    holdDuration = 1.25,
    reassembleDuration = 1.15,
    hoverCracks = true,
    bleed = 220,
    inline = false,
    fontFamily,
    fontWeight,
    letterSpacing,
    lineHeight,
    className = "",
  },
  ref,
) {
  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const triggerRef = useRef<(ox?: number, oy?: number) => void>(() => {});
  const reassembleRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);

  const propsRef = useRef({
    color,
    accentColor,
    shadeColor,
    shardCols,
    shardRows,
    blastForce,
    holdDuration,
    reassembleDuration,
    hoverCracks,
    bleed,
    fontFamily,
    fontWeight,
    letterSpacing,
    lineHeight,
  });

  useEffect(() => {
    propsRef.current = {
      color,
      accentColor,
      shadeColor,
      shardCols,
      shardRows,
      blastForce,
      holdDuration,
      reassembleDuration,
      hoverCracks,
      bleed,
      fontFamily,
      fontWeight,
      letterSpacing,
      lineHeight,
    };
  }, [color, accentColor, shadeColor, shardCols, shardRows, blastForce, holdDuration, reassembleDuration, hoverCracks, bleed, fontFamily, fontWeight, letterSpacing, lineHeight]);

  useImperativeHandle(
    ref,
    () => ({
      shatter(originX, originY) {
        triggerRef.current(originX, originY);
      },
      reassemble() {
        reassembleRef.current();
      },
    }),
    [],
  );

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let boxW = 1;
    let boxH = 1;
    let canvasW = 1;
    let canvasH = 1;
    let bleedPx = propsRef.current.bleed;

    // Master intact text canvases (colored front + shade + accent)
    const masterFront = document.createElement("canvas");
    const masterShade = document.createElement("canvas");
    const masterBack = document.createElement("canvas");

    let shards: Shard[] = [];
    let phase: "idle" | "shattering" | "reassembling" = "idle";
    let phaseTime = 0;
    let hoverPos: Vec2 | null = null;
    let raf = 0;
    let lastTime = performance.now();
    let alive = true;

    const resolveColors = () => {
      const p = propsRef.current;
      const computed = getComputedStyle(wrap);
      const frontCss = parseColor(p.color, wrap, computed.color || "#000000");
      const backCss = parseColor(p.accentColor, wrap, "#BD5501");
      const fRGB = toRGB(frontCss);
      const shadeCss = p.shadeColor
        ? parseColor(p.shadeColor, wrap, frontCss)
        : mixColor(fRGB, [160, 160, 160], 0.52);
      return { frontCss, shadeCss, backCss };
    };

    const drawMaster = (target: HTMLCanvasElement, fillStyle: string, w: number, h: number, scale: number) => {
      target.width = Math.max(1, Math.round(w * scale));
      target.height = Math.max(1, Math.round(h * scale));
      const mctx = target.getContext("2d");
      if (!mctx) return;
      mctx.clearRect(0, 0, target.width, target.height);

      const computed = getComputedStyle(wrap);
      const fam = propsRef.current.fontFamily || computed.fontFamily;
      const wt = propsRef.current.fontWeight ?? computed.fontWeight;
      let fsize = parseFloat(computed.fontSize) * scale;
      const lsRaw = propsRef.current.letterSpacing;
      let ls = lsRaw !== undefined ? lsRaw * fsize : (parseFloat(computed.letterSpacing) || 0) * scale;

      const chars = [...text];
      mctx.font = `${wt} ${fsize}px ${fam}`;
      let widths = chars.map((ch) => mctx.measureText(ch).width);
      let totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * ls;

      // Keep long headlines unclipped on narrow viewports
      const maxW = target.width * 0.98;
      if (totalW > maxW && totalW > 0) {
        const fit = maxW / totalW;
        fsize *= fit;
        ls *= fit;
        mctx.font = `${wt} ${fsize}px ${fam}`;
        widths = chars.map((ch) => mctx.measureText(ch).width);
        totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * ls;
      }

      mctx.fillStyle = fillStyle;
      mctx.textBaseline = "alphabetic";
      mctx.textAlign = "left";

      const metrics = mctx.measureText(text || "M");
      const ascent = metrics.actualBoundingBoxAscent || fsize * 0.78;
      const descent = metrics.actualBoundingBoxDescent || fsize * 0.16;
      const baselineY = (target.height + ascent - descent) * 0.5;

      let x = (target.width - totalW) * 0.5;
      for (let i = 0; i < chars.length; i++) {
        mctx.fillText(chars[i], x, baselineY);
        x += widths[i] + ls;
      }
    };

    const buildShards = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      bleedPx = propsRef.current.bleed;
      boxW = Math.ceil(rect.width);
      boxH = Math.ceil(rect.height);
      canvasW = boxW + bleedPx * 2;
      canvasH = boxH + bleedPx * 2;

      canvas.width = Math.round(canvasW * dpr);
      canvas.height = Math.round(canvasH * dpr);
      canvas.style.left = `${-bleedPx}px`;
      canvas.style.top = `${-bleedPx}px`;
      canvas.style.width = `${canvasW}px`;
      canvas.style.height = `${canvasH}px`;

      const { frontCss, shadeCss, backCss } = resolveColors();
      drawMaster(masterFront, frontCss, boxW, boxH, dpr);
      drawMaster(masterShade, shadeCss, boxW, boxH, dpr);
      drawMaster(masterBack, backCss, boxW, boxH, dpr);

      const mctx = masterFront.getContext("2d", { willReadFrequently: true });
      if (!mctx) return;
      const pixels = mctx.getImageData(0, 0, masterFront.width, masterFront.height).data;
      const mw = masterFront.width;
      const mh = masterFront.height;

      const cols = Math.max(4, Math.min(34, Math.round(propsRef.current.shardCols)));
      const rows = Math.max(2, Math.min(12, Math.round(propsRef.current.shardRows)));

      // Generate perturbed watertight grid of vertices
      const grid: Vec2[][] = [];
      for (let r = 0; r <= rows; r++) {
        const row: Vec2[] = [];
        for (let c = 0; c <= cols; c++) {
          let x = (c / cols) * boxW;
          let y = (r / rows) * boxH;
          const seed = r * 97 + c * 31 + 13;
          if (c > 0 && c < cols) x += (hashSeed(seed) - 0.5) * (boxW / cols) * 0.82;
          if (r > 0 && r < rows) y += (hashSeed(seed + 7) - 0.5) * (boxH / rows) * 0.82;
          row.push({ x, y });
        }
        grid.push(row);
      }

      const triList: [Vec2, Vec2, Vec2][] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tl = grid[r][c];
          const tr = grid[r][c + 1];
          const bl = grid[r + 1][c];
          const br = grid[r + 1][c + 1];
          if (hashSeed(r * 53 + c * 19) > 0.5) {
            triList.push([tl, tr, br], [tl, br, bl]);
          } else {
            triList.push([tl, tr, bl], [tr, br, bl]);
          }
        }
      }

      // Check whether a triangle contains any visible letterform pixels
      const hasInk = (sx: number, sy: number, sw: number, sh: number, p0: Vec2, p1: Vec2, p2: Vec2): boolean => {
        const x0 = Math.max(0, Math.floor(sx * dpr));
        const y0 = Math.max(0, Math.floor(sy * dpr));
        const x1 = Math.min(mw - 1, Math.ceil((sx + sw) * dpr));
        const y1 = Math.min(mh - 1, Math.ceil((sy + sh) * dpr));
        const step = Math.max(1, Math.floor(Math.max(x1 - x0, y1 - y0) / 14));
        const denom = (p1.y - p2.y) * (p0.x - p2.x) + (p2.x - p1.x) * (p0.y - p2.y);
        if (Math.abs(denom) < 0.01) return false;
        for (let py = y0; py <= y1; py += step) {
          for (let px = x0; px <= x1; px += step) {
            if (pixels[(py * mw + px) * 4 + 3] < 24) continue;
            const wx = px / dpr;
            const wy = py / dpr;
            const a = ((p1.y - p2.y) * (wx - p2.x) + (p2.x - p1.x) * (wy - p2.y)) / denom;
            const b = ((p2.y - p0.y) * (wx - p2.x) + (p0.x - p2.x) * (wy - p2.y)) / denom;
            const c = 1 - a - b;
            if (a >= -0.05 && b >= -0.05 && c >= -0.05) return true;
          }
        }
        return false;
      };

      const sliceSprite = (master: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number, lp0: Vec2, lp1: Vec2, lp2: Vec2) => {
        const sc = document.createElement("canvas");
        sc.width = Math.max(1, Math.ceil(sw * dpr));
        sc.height = Math.max(1, Math.ceil(sh * dpr));
        const sctx = sc.getContext("2d");
        if (!sctx) return sc;
        sctx.scale(dpr, dpr);
        sctx.beginPath();
        sctx.moveTo(lp0.x, lp0.y);
        sctx.lineTo(lp1.x, lp1.y);
        sctx.lineTo(lp2.x, lp2.y);
        sctx.closePath();
        sctx.clip();
        sctx.drawImage(
          master,
          sx * dpr,
          sy * dpr,
          sw * dpr,
          sh * dpr,
          0,
          0,
          sw,
          sh,
        );
        return sc;
      };

      const next: Shard[] = [];
      for (const [p0, p1, p2] of triList) {
        const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)) - 1);
        const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)) - 1);
        const maxX = Math.min(boxW, Math.ceil(Math.max(p0.x, p1.x, p2.x)) + 1);
        const maxY = Math.min(boxH, Math.ceil(Math.max(p0.y, p1.y, p2.y)) + 1);
        const sw = maxX - minX;
        const sh = maxY - minY;
        if (sw < 2 || sh < 2) continue;
        if (!hasInk(minX, minY, sw, sh, p0, p1, p2)) continue;

        const lp0 = { x: p0.x - minX, y: p0.y - minY };
        const lp1 = { x: p1.x - minX, y: p1.y - minY };
        const lp2 = { x: p2.x - minX, y: p2.y - minY };
        const cx = (p0.x + p1.x + p2.x) / 3;
        const cy = (p0.y + p1.y + p2.y) / 3;

        next.push({
          p0,
          p1,
          p2,
          cx,
          cy,
          sx: minX,
          sy: minY,
          sw,
          sh,
          lp0,
          lp1,
          lp2,
          front: sliceSprite(masterFront, minX, minY, sw, sh, lp0, lp1, lp2),
          shade: sliceSprite(masterShade, minX, minY, sw, sh, lp0, lp1, lp2),
          back: sliceSprite(masterBack, minX, minY, sw, sh, lp0, lp1, lp2),
          ox: 0,
          oy: 0,
          oz: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          vrx: 0,
          vry: 0,
          vrz: 0,
          delay: 0,
          reassembleDelay: 0,
          broken: false,
          retX: 0,
          retY: 0,
          retZ: 0,
          retRX: 0,
          retRY: 0,
          retRZ: 0,
          retT: 0,
        });
      }

      shards = next;
      phase = "idle";
      phaseTime = 0;
      setReady(true);
      render();
    };

    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvasW, canvasH);
      ctx.translate(bleedPx, bleedPx);

      if (phase === "idle") {
        // Draw razor-sharp intact text (zero triangle seam hairlines)
        ctx.drawImage(masterFront, 0, 0, boxW, boxH);

        // Subtle hairline fracture crack overlay near cursor on hover
        if (hoverPos && propsRef.current.hoverCracks && shards.length > 0) {
          const { frontCss } = resolveColors();
          const radius = Math.max(95, boxH * 1.15);
          ctx.save();
          // Clip crack lines strictly inside the letterforms!
          ctx.strokeStyle = frontCss;
          ctx.globalCompositeOperation = "destination-out";
          ctx.lineWidth = 1.15;
          for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            const dist = Math.hypot(s.cx - hoverPos.x, s.cy - hoverPos.y);
            if (dist > radius) continue;
            const alpha = (1 - dist / radius) * 0.42;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(s.p0.x, s.p0.y);
            ctx.lineTo(s.p1.x, s.p1.y);
            ctx.lineTo(s.p2.x, s.p2.y);
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        }
        return;
      }

      const fov = 760;

      // Sort slightly back-to-front by Z for clean overlap
      const sorted = shards.slice().sort((a, b) => a.oz - b.oz);
      for (let i = 0; i < sorted.length; i++) {
        const s = sorted[i];
        if (!s.broken && phase === "shattering") {
          // Intact waiting shard in the wave
          ctx.drawImage(s.front, s.sx, s.sy, s.sw, s.sh);
          continue;
        }

        const cosX = Math.cos(s.rx);
        const sinX = Math.sin(s.rx);
        const cosY = Math.cos(s.ry);
        const sinY = Math.sin(s.ry);
        const cosZ = Math.cos(s.rz);
        const sinZ = Math.sin(s.rz);

        const q0 = projectVertex(s.p0.x, s.p0.y, s.cx, s.cy, s.ox, s.oy, s.oz, cosX, sinX, cosY, sinY, cosZ, sinZ, fov);
        const q1 = projectVertex(s.p1.x, s.p1.y, s.cx, s.cy, s.ox, s.oy, s.oz, cosX, sinX, cosY, sinY, cosZ, sinZ, fov);
        const q2 = projectVertex(s.p2.x, s.p2.y, s.cx, s.cy, s.ox, s.oy, s.oz, cosX, sinX, cosY, sinY, cosZ, sinZ, fov);

        // Rotated normal Z determines front/shade/accent back-face flash
        const nz = cosX * cosY;
        const sprite = nz < -0.05 ? s.back : nz < 0.48 ? s.shade : s.front;

        drawAffineTriangle(ctx, sprite, s.lp0, s.lp1, s.lp2, q0, q1, q2);
      }
    };

    const startShatter = (originClientX?: number, originClientY?: number) => {
      if (reduced || shards.length === 0) return;
      const rect = wrap.getBoundingClientRect();
      const ox = originClientX !== undefined ? originClientX - rect.left : rect.width * 0.28;
      const oy = originClientY !== undefined ? originClientY - rect.top : rect.height * 0.5;
      const maxDist = Math.max(boxW, 180);
      const force = propsRef.current.blastForce;

      phase = "shattering";
      phaseTime = 0;

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const dx = s.cx - ox;
        const dy = s.cy - oy;
        const dist = Math.hypot(dx, dy);
        const nx = dist > 1 ? dx / dist : (Math.random() - 0.5) * 2;
        const ny = dist > 1 ? dy / dist : (Math.random() - 0.5) * 2;
        const spread = 0.55 + Math.random() * 1.15;
        const speed = (170 + Math.random() * 340 + (1 - Math.min(1, dist / maxDist)) * 180) * force;

        s.ox = 0;
        s.oy = 0;
        s.oz = 0;
        s.rx = 0;
        s.ry = 0;
        s.rz = 0;
        s.vx = nx * speed * spread + (Math.random() - 0.5) * 180 * force;
        s.vy = ny * speed * spread + (Math.random() - 0.5) * 210 * force - 35 * force;
        s.vz = (Math.random() - 0.35) * 280 * force;
        s.vrx = (Math.random() - 0.5) * 11;
        s.vry = (Math.random() - 0.5) * 11;
        s.vrz = (Math.random() - 0.5) * 6.5;
        // Propagating crack wave from impact origin across the headline
        s.delay = Math.min(0.65, (dist / maxDist) * 0.62);
        s.reassembleDelay = (s.cx / Math.max(1, boxW)) * 0.48;
        s.broken = false;
      }
      wake();
    };

    const startReassemble = () => {
      if (phase === "idle" || shards.length === 0) return;
      phase = "reassembling";
      phaseTime = 0;
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        s.retX = s.ox;
        s.retY = s.oy;
        s.retZ = s.oz;
        s.retRX = s.rx;
        s.retRY = s.ry;
        s.retRZ = s.rz;
        s.retT = 0;
        s.broken = true;
      }
      wake();
    };

    triggerRef.current = startShatter;
    reassembleRef.current = startReassemble;

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;

      if (phase === "shattering") {
        phaseTime += dt;
        const drag = Math.exp(-dt * 1.9);
        const rotDrag = Math.exp(-dt * 0.9);
        for (let i = 0; i < shards.length; i++) {
          const s = shards[i];
          if (!s.broken && phaseTime >= s.delay) {
            s.broken = true;
          }
          if (!s.broken) continue;
          s.ox += s.vx * dt;
          s.oy += s.vy * dt;
          s.oz += s.vz * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;
          s.vx *= drag;
          s.vy *= drag;
          s.vz *= drag;
          s.vrx *= rotDrag;
          s.vry *= rotDrag;
          s.vrz *= rotDrag;
          // Gentle gravity pull so shards feel physical while floating
          s.vy += 45 * dt;
        }
        render();
        if (phaseTime >= propsRef.current.holdDuration + 0.65) {
          startReassemble();
        } else {
          raf = requestAnimationFrame(tick);
        }
        return;
      }

      if (phase === "reassembling") {
        phaseTime += dt;
        const dur = Math.max(0.35, propsRef.current.reassembleDuration);
        let done = true;
        for (let i = 0; i < shards.length; i++) {
          const s = shards[i];
          const local = phaseTime - s.reassembleDelay;
          if (local <= 0) {
            // Keep drifting softly until its magnetic wave arrives
            s.ox += s.vx * dt * 0.4;
            s.oy += s.vy * dt * 0.4;
            s.rx += s.vrx * dt * 0.35;
            s.ry += s.vry * dt * 0.35;
            s.retX = s.ox;
            s.retY = s.oy;
            s.retZ = s.oz;
            s.retRX = s.rx;
            s.retRY = s.ry;
            s.retRZ = s.rz;
            done = false;
            continue;
          }
          const t = Math.min(1, local / dur);
          const e = easeInOutQuart(t);
          s.ox = s.retX * (1 - e);
          s.oy = s.retY * (1 - e);
          s.oz = s.retZ * (1 - e);
          s.rx = s.retRX * (1 - e);
          s.ry = s.retRY * (1 - e);
          s.rz = s.retRZ * (1 - e);
          if (t < 1) done = false;
        }
        render();
        if (done) {
          phase = "idle";
          phaseTime = 0;
          render();
        } else {
          raf = requestAnimationFrame(tick);
        }
        return;
      }

      render();
    };

    const wake = () => {
      if (!raf && alive) {
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      hoverPos = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (phase === "idle" && propsRef.current.hoverCracks) render();
    };
    const onPointerLeave = () => {
      hoverPos = null;
      if (phase === "idle") render();
    };
    const onClick = (e: MouseEvent) => {
      if (phase === "shattering") startReassemble();
      else startShatter(e.clientX, e.clientY);
    };

    wrap.addEventListener("pointermove", onPointerMove, { passive: true });
    wrap.addEventListener("pointerleave", onPointerLeave, { passive: true });
    wrap.addEventListener("click", onClick);

    buildShards();
    document.fonts?.ready.then(() => {
      if (alive) buildShards();
    });

    const ro = new ResizeObserver(() => {
      if (alive) buildShards();
    });
    ro.observe(wrap);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      wrap.removeEventListener("click", onClick);
    };
  }, [text]);

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={wrapRef}
      aria-label={text}
      className={`relative ${inline ? "inline-block" : "block"} cursor-pointer select-none ${className}`}
      style={{
        fontFamily,
        fontWeight,
        letterSpacing: letterSpacing !== undefined ? `${letterSpacing}em` : undefined,
        lineHeight,
      }}
    >
      {/* Keeps exact box sizing & accessible text; hidden once canvas takes over */}
      <span className={ready ? "invisible" : "visible"} aria-hidden={ready || undefined}>
        {text}
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute"
      />
    </Tag>
  );
});

export default ShatterType;
