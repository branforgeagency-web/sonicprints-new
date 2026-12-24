"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";

/* ------------------------------------------------------------------ */
/* ElasticLettering — Coupled spring-chain interactive typography      */
/* Faithful recreation of React Bits Pro "Elastic Lettering":          */
/*   • Every letter rides on a coupled elastic spring chain            */
/*   • Drag any letter in any direction — neighbors curve & follow     */
/*   • Letters rotate organically along the stretched arc tangent      */
/*   • Color shifts smoothly from baseColor -> activeColor by stretch  */
/*   • Release / flick carries pointer velocity into the spring        */
/*   • Hover brush subtly lifts nearby letters                         */
/*   • Click plucks a letter with a bouncy ripple wave                 */
/*   • Optional gentle tug hint when entering the viewport             */
/* ------------------------------------------------------------------ */

export interface ElasticLetteringHandle {
  pluck: (index?: number, strength?: number) => void;
}

export interface ElasticLetteringProps {
  text: string;
  /** Semantic element to render. Defaults to "div". */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "div" | "span";
  /** Resting text color (supports hex, rgb, or CSS custom property like "var(--brand-ink)"). */
  color?: string;
  /** Peak stretched/active text color (supports hex, rgb, or CSS custom property). */
  activeColor?: string;
  /** Spring stiffness pulling each letter back to rest. */
  stiffness?: number;
  /** Viscous damping (lower = bouncier overshoot). */
  damping?: number;
  /** Coupling strength connecting each letter to its left/right neighbors. */
  coupling?: number;
  /** Maximum drag offset in pixels. */
  maxDrag?: number;
  /** Distance in pixels at which text fully reaches activeColor. */
  colorRange?: number;
  /** Gentle hover displacement in pixels (0 disables hover brush). */
  hoverLift?: number;
  /** Hover influence radius in pixels. */
  hoverRadius?: number;
  /** Carry release pointer velocity into the spring. */
  throwable?: boolean;
  /** Pluck the clicked letter when releasing without dragging. */
  pluckOnClick?: boolean;
  /** Impulse strength for click plucks (px/s). */
  pluckStrength?: number;
  /** Subtly tug a letter once when visible/ready. */
  hint?: boolean;
  /** Keep layout inline (ideal inside an existing <h1> or sentence). */
  inline?: boolean;
  fontSize?: string;
  fontWeight?: number | string;
  letterSpacing?: string;
  lineHeight?: number | string;
  align?: "left" | "center" | "right";
  className?: string;
}

interface GlyphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  restX: number;
  restY: number;
}

type RGB = [number, number, number];

function parseCssColor(input: string | undefined, el: HTMLElement | null, fallback: RGB): RGB {
  if (!input || typeof document === "undefined") return fallback;
  let resolved = input.trim();
  if (resolved.startsWith("var(") && el) {
    const varName = resolved.slice(4, -1).split(",")[0].trim();
    const cssVal = getComputedStyle(el).getPropertyValue(varName).trim();
    if (cssVal) resolved = cssVal;
  }
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = "#000000";
  ctx.fillStyle = resolved;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

const ElasticLettering = forwardRef<ElasticLetteringHandle, ElasticLetteringProps>(function ElasticLettering(
  {
    text,
    as = "span",
    color,
    activeColor = "var(--brand-accent)",
    stiffness = 220,
    damping = 10.5,
    coupling = 110,
    maxDrag = 190,
    colorRange = 54,
    hoverLift = 16,
    hoverRadius = 110,
    throwable = true,
    pluckOnClick = true,
    pluckStrength = 1050,
    hint = false,
    inline = false,
    fontSize,
    fontWeight,
    letterSpacing,
    lineHeight,
    align,
    className = "",
  },
  ref,
) {
  const rootRef = useRef<HTMLElement>(null);
  const glyphElsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const nodesRef = useRef<GlyphNode[]>([]);
  const wakeRef = useRef<() => void>(() => {});
  const hintedRef = useRef(false);

  const propsRef = useRef({
    color,
    activeColor,
    stiffness,
    damping,
    coupling,
    maxDrag,
    colorRange,
    hoverLift,
    hoverRadius,
    throwable,
    pluckOnClick,
    pluckStrength,
  });

  useEffect(() => {
    propsRef.current = {
      color,
      activeColor,
      stiffness,
      damping,
      coupling,
      maxDrag,
      colorRange,
      hoverLift,
      hoverRadius,
      throwable,
      pluckOnClick,
      pluckStrength,
    };
  }, [color, activeColor, stiffness, damping, coupling, maxDrag, colorRange, hoverLift, hoverRadius, throwable, pluckOnClick, pluckStrength]);

  // Group characters into words so lines wrap cleanly without breaking mid-word.
  const tokens = useMemo(() => {
    const out: { type: "word" | "space"; chars: { ch: string; idx: number }[] }[] = [];
    let idx = 0;
    const parts = text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      const chars = [...part].map((ch) => ({ ch, idx: idx++ }));
      out.push({ type: isSpace ? "space" : "word", chars });
    }
    return out;
  }, [text]);

  const charCount = useMemo(() => [...text].length, [text]);

  // Programmatic pluck handle
  useImperativeHandle(
    ref,
    () => ({
      pluck(index, strength) {
        const nodes = nodesRef.current;
        if (!nodes.length) return;
        const targetIdx = clamp(index ?? Math.floor(nodes.length * 0.5), 0, nodes.length - 1);
        const impulse = strength ?? propsRef.current.pluckStrength;
        const n = nodes[targetIdx];
        if (!n) return;
        n.vy += impulse;
        if (targetIdx > 0) nodes[targetIdx - 1].vy += impulse * 0.42;
        if (targetIdx < nodes.length - 1) nodes[targetIdx + 1].vy += impulse * 0.42;
        wakeRef.current();
      },
    }),
    [],
  );

  // Sync physics node array whenever text changes
  useEffect(() => {
    nodesRef.current = Array.from({ length: charCount }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      restX: 0,
      restY: 0,
    }));
    glyphElsRef.current.length = charCount;
  }, [charCount]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let baseRGB: RGB = [10, 20, 12];
    let activeRGB: RGB = [189, 85, 1];
    const refreshColors = () => {
      const p = propsRef.current;
      const fallbackColor = p.color ?? getComputedStyle(root).color;
      baseRGB = parseCssColor(fallbackColor, root, [0, 20, 8]);
      activeRGB = parseCssColor(p.activeColor, root, [189, 85, 1]);
    };
    refreshColors();

    const measureRest = () => {
      const nodes = nodesRef.current;
      const els = glyphElsRef.current;
      const rr = root.getBoundingClientRect();
      for (let i = 0; i < nodes.length; i++) {
        const el = els[i];
        if (!el) continue;
        const prev = el.style.transform;
        el.style.transform = "none";
        const r = el.getBoundingClientRect();
        nodes[i].restX = r.left - rr.left + r.width * 0.5;
        nodes[i].restY = r.top - rr.top + r.height * 0.5;
        el.style.transform = prev;
      }
    };
    measureRest();

    let raf = 0;
    let lastTime = performance.now();
    let draggingIdx = -1;
    let dragPointerId = -1;
    let dragMoved = 0;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastMoveTime = 0;
    let pointerVX = 0;
    let pointerVY = 0;

    let hovering = false;
    let hoverX = 0;
    let hoverY = 0;

    const findNearest = (clientX: number, clientY: number): number => {
      measureRest();
      const rr = root.getBoundingClientRect();
      const lx = clientX - rr.left;
      const ly = clientY - rr.top;
      const nodes = nodesRef.current;
      const chars = [...text];
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        if (/\s/.test(chars[i] ?? "")) continue;
        const dx = lx - (nodes[i].restX + nodes[i].x);
        const dy = ly - (nodes[i].restY + nodes[i].y);
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;

      const p = propsRef.current;
      const nodes = nodesRef.current;
      const els = glyphElsRef.current;
      const n = nodes.length;
      if (n === 0) return;

      // Sub-step physics twice per frame for crisp high-stiffness stability
      const subSteps = 2;
      const h = dt / subSteps;
      const dampFactor = Math.exp(-p.damping * h);

      for (let s = 0; s < subSteps; s++) {
        for (let i = 0; i < n; i++) {
          if (i === draggingIdx) continue;
          const node = nodes[i];

          // Base restoring spring
          let fx = -p.stiffness * node.x;
          let fy = -p.stiffness * node.y;

          // Coupled elastic string neighbors
          if (i > 0) {
            fx += p.coupling * (nodes[i - 1].x - node.x);
            fy += p.coupling * (nodes[i - 1].y - node.y);
          }
          if (i < n - 1) {
            fx += p.coupling * (nodes[i + 1].x - node.x);
            fy += p.coupling * (nodes[i + 1].y - node.y);
          }

          // Gentle hover proximity brush lift
          if (hovering && draggingIdx === -1 && p.hoverLift > 0) {
            const dx = node.restX - hoverX;
            const dy = node.restY - hoverY;
            const dist = Math.hypot(dx, dy);
            if (dist < p.hoverRadius && dist > 0.001) {
              const t = 1 - dist / p.hoverRadius;
              const pull = t * t * p.hoverLift;
              // Gently lift upward / away from the cursor along the band
              const dirY = dy >= 0 ? 1 : -1;
              const dirX = dx / dist;
              fy += (dirY * pull * 0.85 - pull * 0.25) * 40;
              fx += dirX * pull * 16;
            }
          }

          node.vx = (node.vx + fx * h) * dampFactor;
          node.vy = (node.vy + fy * h) * dampFactor;
          node.x += node.vx * h;
          node.y += node.vy * h;
        }

        // Direct smooth chain propagation while dragging so arc feels lush & rubbery
        if (draggingIdx >= 0) {
          const anchor = nodes[draggingIdx];
          for (let i = 0; i < n; i++) {
            if (i === draggingIdx) continue;
            const deltaIdx = Math.abs(i - draggingIdx);
            const influence = Math.exp(-deltaIdx * 0.58);
            const pullX = anchor.x * influence * 0.24;
            const pullY = anchor.y * influence * 0.34;
            nodes[i].x += (pullX - nodes[i].x) * Math.min(1, h * 9.5);
            nodes[i].y += (pullY - nodes[i].y) * Math.min(1, h * 11.5);
          }
        }
      }

      // Apply transforms, arc-tangent rotation, and stretch color interpolation
      let activeEnergy = draggingIdx >= 0 || hovering ? 1 : 0;
      const chars = [...text];
      for (let i = 0; i < n; i++) {
        const el = els[i];
        const node = nodes[i];
        if (!el) continue;

        if (!/\s/.test(chars[i] ?? "")) {
          // Estimate local curve slope for natural elastic rotation along the string
          const left = i > 0 ? nodes[i - 1] : node;
          const right = i < n - 1 ? nodes[i + 1] : node;
          const spanX = Math.max(18, Math.abs(right.restX - left.restX) + (right.x - left.x) * 0.25);
          const slopeAngle = Math.atan2((right.y - left.y) * 0.85, spanX);
          const targetRot = clamp(slopeAngle + node.x * 0.0014, -0.82, 0.82);
          node.rot += (targetRot - node.rot) * Math.min(1, dt * 22);

          const dist = Math.hypot(node.x, node.y);
          const speed = Math.hypot(node.vx, node.vy);
          activeEnergy = Math.max(activeEnergy, dist, speed * 0.08, Math.abs(node.rot) * 18);

          if (dist < 0.05 && speed < 0.4 && Math.abs(node.rot) < 0.002 && draggingIdx === -1) {
            node.x = 0;
            node.y = 0;
            node.vx = 0;
            node.vy = 0;
            node.rot = 0;
            el.style.transform = "";
            el.style.color = "";
          } else {
            const stretchScale = 1 + Math.min(0.14, dist / 620);
            el.style.transform = `translate3d(${node.x.toFixed(2)}px, ${node.y.toFixed(2)}px, 0) rotate(${node.rot.toFixed(4)}rad) scaleY(${stretchScale.toFixed(3)})`;
            const cT = smoothstep(0.08, 1.0, dist / Math.max(12, p.colorRange));
            if (cT > 0.01) {
              const r = Math.round(baseRGB[0] + (activeRGB[0] - baseRGB[0]) * cT);
              const g = Math.round(baseRGB[1] + (activeRGB[1] - baseRGB[1]) * cT);
              const b = Math.round(baseRGB[2] + (activeRGB[2] - baseRGB[2]) * cT);
              el.style.color = `rgb(${r}, ${g}, ${b})`;
            } else {
              el.style.color = "";
            }
          }
        }
      }

      if (activeEnergy > 0.05) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      refreshColors();
      const idx = findNearest(e.clientX, e.clientY);
      if (idx < 0) return;

      draggingIdx = idx;
      dragPointerId = e.pointerId;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      lastMoveTime = performance.now();
      dragMoved = 0;
      pointerVX = 0;
      pointerVY = 0;

      const node = nodesRef.current[idx];
      const rr = root.getBoundingClientRect();
      grabOffsetX = e.clientX - rr.left - (node.restX + node.x);
      grabOffsetY = e.clientY - rr.top - (node.restY + node.y);

      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      root.style.cursor = "grabbing";
      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rr = root.getBoundingClientRect();
      hoverX = e.clientX - rr.left;
      hoverY = e.clientY - rr.top;
      hovering = true;

      if (draggingIdx >= 0 && e.pointerId === dragPointerId) {
        const now = performance.now();
        const dt = Math.max(1, now - lastMoveTime) / 1000;
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        dragMoved += Math.hypot(dx, dy);

        // Smooth velocity estimate for throwable release
        const ivx = dx / dt;
        const ivy = dy / dt;
        pointerVX = pointerVX * 0.45 + ivx * 0.55;
        pointerVY = pointerVY * 0.45 + ivy * 0.55;

        lastClientX = e.clientX;
        lastClientY = e.clientY;
        lastMoveTime = now;

        const node = nodesRef.current[draggingIdx];
        const rawX = e.clientX - rr.left - grabOffsetX - node.restX;
        const rawY = e.clientY - rr.top - grabOffsetY - node.restY;
        const dist = Math.hypot(rawX, rawY);
        const cap = propsRef.current.maxDrag;
        // Soft rubber-band resistance beyond maxDrag
        if (dist > cap) {
          const eased = cap + (dist - cap) * 0.18;
          const s = eased / dist;
          node.x = rawX * s;
          node.y = rawY * s;
        } else {
          node.x = rawX;
          node.y = rawY;
        }
        node.vx = 0;
        node.vy = 0;
      }

      wake();
    };

    const finishDrag = (e: PointerEvent) => {
      if (draggingIdx < 0 || e.pointerId !== dragPointerId) return;
      const idx = draggingIdx;
      const node = nodesRef.current[idx];
      const p = propsRef.current;

      draggingIdx = -1;
      dragPointerId = -1;
      root.style.cursor = "grab";
      try {
        root.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }

      if (node) {
        if (dragMoved < 6 && p.pluckOnClick) {
          // Quick tap/click plucks the letter and ripples neighbors
          const imp = p.pluckStrength;
          node.vy += imp;
          if (idx > 0) nodesRef.current[idx - 1].vy += imp * 0.42;
          if (idx < nodesRef.current.length - 1) nodesRef.current[idx + 1].vy += imp * 0.42;
        } else if (p.throwable) {
          // Carry throw velocity into the spring release
          node.vx = clamp(pointerVX * 0.55, -2200, 2200);
          node.vy = clamp(pointerVY * 0.55, -2200, 2200);
        }
      }
      wake();
    };

    const onPointerLeave = () => {
      if (draggingIdx === -1) {
        hovering = false;
        wake();
      }
    };

    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) measureRest();
    });

    const onResize = () => {
      measureRest();
      refreshColors();
    };

    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerup", finishDrag);
    root.addEventListener("pointercancel", finishDrag);
    root.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", onResize);

    // Subtle viewport-entry hint tug
    let hintTimer: number | undefined;
    if (hint && !hintedRef.current) {
      hintedRef.current = true;
      hintTimer = window.setTimeout(() => {
        const nodes = nodesRef.current;
        const mid = Math.floor(nodes.length * 0.52);
        if (nodes[mid]) {
          nodes[mid].vy = 640;
          if (mid > 0) nodes[mid - 1].vy = 260;
          if (mid < nodes.length - 1) nodes[mid + 1].vy = 260;
          wake();
        }
      }, 420);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (hintTimer !== undefined) window.clearTimeout(hintTimer);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", finishDrag);
      root.removeEventListener("pointercancel", finishDrag);
      root.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [text, hint]);

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={rootRef}
      aria-label={text}
      className={`${inline ? "inline-flex" : "flex"} flex-wrap items-baseline select-none cursor-grab touch-pan-y ${
        align === "center" ? "justify-center" : align === "right" ? "justify-end" : align === "left" ? "justify-start" : ""
      } ${className}`}
      style={{
        fontSize,
        fontWeight,
        letterSpacing,
        lineHeight,
        color,
      }}
    >
      {tokens.map((tok, ti) =>
        tok.type === "space" ? (
          <span key={`s-${ti}`} aria-hidden="true" className="inline-block whitespace-pre">
            {tok.chars.map((c) => (
              <span
                key={c.idx}
                ref={(el) => {
                  glyphElsRef.current[c.idx] = el;
                }}
                className="inline-block"
              >
                {"\u00A0"}
              </span>
            ))}
          </span>
        ) : (
          <span key={`w-${ti}`} aria-hidden="true" className="inline-flex whitespace-nowrap">
            {tok.chars.map((c) => (
              <span
                key={c.idx}
                ref={(el) => {
                  glyphElsRef.current[c.idx] = el;
                }}
                className="inline-block will-change-[transform,color]"
              >
                {c.ch}
              </span>
            ))}
          </span>
        ),
      )}
    </Tag>
  );
});

export default ElasticLettering;
