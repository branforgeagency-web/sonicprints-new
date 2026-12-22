"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CategoryVideo } from "@/components/ui";
import { CATEGORY_VIDEOS, FINALE_VIDEO } from "@/lib/category-videos";
import { CATEGORIES, PRODUCTS } from "@/lib/products";

/* ------------------------------------------------------------------ */
/* Print on anything — Staggered dark editorial parallax showcase     */
/* Replicates the exact reference choreography with SonicPrints data: */
/*   • Deep forest-ink canvas with diagonal atmospheric motion streaks*/
/*   • Sticky viewfinder reticle (+ crosshairs & corner L-brackets)   */
/*     framing centered "print on / anything." with staggered         */
/*     optical blur-to-sharp entrance                                 */
/*   • Asymmetric 3-column staggered vertical card field gliding up   */
/*     over the pinned headline at varied parallax depths             */
/*   • Crisp square editorial cards with offset tinted backing slab,  */
/*     empty image slots (ready to populate later), bold titles, and  */
/*     vertical hairline ruler-tick print-method metadata             */
/* ------------------------------------------------------------------ */

interface CardLayout {
  /** Desktop 12-col placement */
  col: string;
  /** Vertical stagger offset */
  offset: string;
  /** Image frame aspect ratio */
  aspect: string;
  /** Scroll parallax multiplier (negative = moves faster, positive = drifts slower) */
  speed: number;
}

const CARD_LAYOUTS: readonly CardLayout[] = [
  // Row 1 (01, 02, 03)
  { col: "lg:col-start-1 lg:col-span-4", offset: "lg:mt-[6vh]", aspect: "aspect-[16/10]", speed: 0.08 },
  { col: "lg:col-start-5 lg:col-span-4", offset: "lg:mt-[-4vh]", aspect: "aspect-[16/10]", speed: -0.1 },
  { col: "lg:col-start-9 lg:col-span-4", offset: "lg:mt-[16vh]", aspect: "aspect-[4/3]", speed: 0.14 },
  // Row 2 (04, 05, 06)
  { col: "lg:col-start-1 lg:col-span-4", offset: "lg:mt-[4vh]", aspect: "aspect-[16/10]", speed: -0.09 },
  { col: "lg:col-start-5 lg:col-span-4", offset: "lg:mt-[20vh]", aspect: "aspect-[16/10]", speed: 0.12 },
  { col: "lg:col-start-9 lg:col-span-4", offset: "lg:mt-[-8vh]", aspect: "aspect-[4/3]", speed: -0.13 },
  // Row 3 (07, 08, 09)
  { col: "lg:col-start-1 lg:col-span-4", offset: "lg:mt-[10vh]", aspect: "aspect-[4/3]", speed: 0.13 },
  { col: "lg:col-start-5 lg:col-span-4", offset: "lg:mt-[-2vh]", aspect: "aspect-[16/10]", speed: -0.1 },
  { col: "lg:col-start-9 lg:col-span-4", offset: "lg:mt-[14vh]", aspect: "aspect-[16/10]", speed: 0.09 },
  // Row 4 (10 + finale card with open center gap revealing "print on / anything.")
  { col: "lg:col-start-2 lg:col-span-4", offset: "lg:mt-[4vh]", aspect: "aspect-[16/10]", speed: -0.08 },
  // Finale card ("Browse all")
  { col: "lg:col-start-8 lg:col-span-4", offset: "lg:mt-[16vh]", aspect: "aspect-[16/10]", speed: 0.07 },
];

/** Shortens "Offset printing" -> "OFFSET" cleanly for compact ruler-tick tags. */
function formatMethodTag(method: string) {
  return method.replace(/\s+printing$/i, "").toUpperCase();
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

const CSS = `
.prd-root {
  background: var(--brand-white);
  color: var(--brand-ink);
}

.prd-streaks {
  background-image:
    repeating-linear-gradient(
      -34deg,
      transparent 0px,
      transparent 38px,
      color-mix(in srgb, var(--brand-ink) 2.8%, transparent) 38px,
      color-mix(in srgb, var(--brand-ink) 2.8%, transparent) 44px,
      transparent 44px,
      transparent 96px,
      color-mix(in srgb, var(--brand-accent) 4.2%, transparent) 96px,
      color-mix(in srgb, var(--brand-accent) 4.2%, transparent) 106px
    ),
    radial-gradient(ellipse 70% 55% at 62% 38%, color-mix(in srgb, var(--brand-accent) 5%, transparent), transparent 68%),
    radial-gradient(ellipse 65% 50% at 28% 72%, color-mix(in srgb, var(--brand-cream) 75%, transparent), transparent 70%);
  filter: blur(18px);
}

.prd-tick {
  position: relative;
  padding-top: 12px;
}
.prd-tick::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 8px;
  background: color-mix(in srgb, var(--brand-ink) 50%, transparent);
}

.prd-tick-dark {
  position: relative;
  padding-top: 12px;
}
.prd-tick-dark::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 8px;
  background: color-mix(in srgb, var(--brand-cream) 45%, transparent);
}

.prd-card-back {
  background: color-mix(in srgb, var(--brand-accent) 78%, var(--brand-white));
  opacity: 0;
  transform: translate3d(0, 0, 0);
  box-shadow:
    0 0 18px color-mix(in srgb, var(--brand-accent) 55%, transparent),
    0 0 42px color-mix(in srgb, var(--brand-accent) 28%, transparent);
  will-change: transform, opacity;
}

.prd-card-back-finale {
  background: color-mix(in srgb, var(--brand-ink) 80%, var(--brand-accent));
  opacity: 0;
  transform: translate3d(0, 0, 0);
  box-shadow:
    0 0 18px color-mix(in srgb, var(--brand-accent) 45%, transparent),
    0 0 42px color-mix(in srgb, var(--brand-ink) 22%, transparent);
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .prd-title-line {
    opacity: 1 !important;
    filter: none !important;
    transform: none !important;
  }
  .prd-card-wrap {
    transform: none !important;
  }
}
`;

export default function Products() {
  const sectionRef = useRef<HTMLElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const backRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let smoothP = 0;
    let smoothVel = 0; // signed normalized scroll velocity
    let energy = 0; // 0 = at rest, 1 = actively scrolling (neo light glow!)
    const smoothCardY = new Float32Array(CARD_LAYOUTS.length);
    let initialized = false;

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min((now - lastTime) / 1000, 1 / 24);
      lastTime = now;

      const curScrollY = window.scrollY;
      const rawDelta = curScrollY - lastScrollY;
      lastScrollY = curScrollY;

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = Math.max(1, section.offsetHeight - vh);
      const targetP = clamp01(-rect.top / total);

      // Compute instant scroll speed and decay smoothly so the neo light trails & fades gracefully
      const instVel = dt > 0 ? Math.max(-1.6, Math.min(1.6, rawDelta / (dt * 1400))) : 0;
      const rawEnergy = Math.min(1, Math.abs(instVel) * 1.45);
      smoothVel += (instVel - smoothVel) * (1 - Math.exp(-dt * 9));
      energy += (rawEnergy - energy) * (1 - Math.exp(-dt * (rawEnergy > energy ? 16 : 4.2)));

      if (!initialized) {
        smoothP = targetP;
        initialized = true;
      } else {
        smoothP += (targetP - smoothP) * (1 - Math.exp(-dt * 8));
      }

      // 1. Staggered optical blur-to-sharp entrance for "print on / anything."
      const enterRaw = clamp01((vh - rect.top) / (vh * 0.95));
      const f1 = smoothstep(0.18, 0.72, enterRaw);
      const f2 = smoothstep(0.40, 0.98, enterRaw);
      const exitFade = smoothstep(0.88, 1.0, smoothP);

      if (line1Ref.current) {
        const b1 = (1 - f1) * 16 + exitFade * 10;
        const o1 = (0.3 + f1 * 0.7) * (1 - exitFade * 0.65);
        const s1 = 1.06 - f1 * 0.06;
        line1Ref.current.style.filter = b1 > 0.08 ? `blur(${b1.toFixed(2)}px)` : "none";
        line1Ref.current.style.opacity = o1.toFixed(4);
        line1Ref.current.style.transform = `scale(${s1.toFixed(4)}) translate3d(0, ${((1 - f1) * 14).toFixed(1)}px, 0)`;
      }

      if (line2Ref.current) {
        const b2 = (1 - f2) * 20 + exitFade * 12;
        const o2 = (0.25 + f2 * 0.75) * (1 - exitFade * 0.65);
        const s2 = 1.08 - f2 * 0.08;
        line2Ref.current.style.filter = b2 > 0.08 ? `blur(${b2.toFixed(2)}px)` : "none";
        line2Ref.current.style.opacity = o2.toFixed(4);
        line2Ref.current.style.transform = `scale(${s2.toFixed(4)}) translate3d(0, ${((1 - f2) * 22).toFixed(1)}px, 0)`;
      }

      if (reticleRef.current) {
        reticleRef.current.style.opacity = (smoothstep(0.2, 0.85, enterRaw) * (1 - exitFade * 0.8)).toFixed(4);
      }

      // 2. Diagonal background atmospheric motion-streak drift
      if (streakRef.current) {
        const sx = (smoothP - 0.5) * -9;
        const sy = (smoothP - 0.5) * 7;
        streakRef.current.style.transform = `translate3d(${sx.toFixed(2)}%, ${sy.toFixed(2)}%, 0) scale(1.22)`;
      }

      // 3. Top progress hairline inside the pinned frame
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${smoothP.toFixed(4)})`;
      }

      // 4. Silky damped per-card vertical parallax + scroll-only neo-light offset shadow
      const isDesktop = window.innerWidth >= 1024;
      let maxDiff = Math.abs(targetP - smoothP);
      const trailDir = smoothVel >= 0 ? 1 : -1;

      for (let i = 0; i < cardRefs.current.length; i++) {
        const el = cardRefs.current[i];
        const back = backRefs.current[i];

        if (el) {
          if (!isDesktop) {
            smoothCardY[i] = 0;
            el.style.transform = "";
          } else {
            const cr = el.parentElement!.getBoundingClientRect();
            const off = (cr.top + cr.height * 0.5 - vh * 0.5) / vh;
            const speed = CARD_LAYOUTS[i]?.speed ?? 0.08;
            const targetY = off * vh * speed * 1.5;
            smoothCardY[i] += (targetY - smoothCardY[i]) * (1 - Math.exp(-dt * 7.2));
            maxDiff = Math.max(maxDiff, Math.abs(targetY - smoothCardY[i]) * 0.01);
            // Tiny velocity tilt/lag for tactile inertia while keeping cards razor-crisp
            const lagShift = smoothVel * (speed < 0 ? -10 : 10);
            el.style.transform = `translate3d(0, ${(smoothCardY[i] + lagShift).toFixed(2)}px, 0)`;
          }
        }

        // Scroll-only neo-light offset backing slab: hidden at rest, glows & trails on scroll
        if (back) {
          const e = energy;
          if (e < 0.008) {
            back.style.opacity = "0";
            back.style.transform = "translate3d(0, 0, 0)";
          } else {
            const tx = 11 * e;
            const ty = (11 + Math.abs(smoothVel) * 9) * e * trailDir;
            back.style.opacity = Math.min(0.95, e * 1.15).toFixed(3);
            back.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          }
        }
      }

      // Keep running only while motion or neo-light glow is still settling (0% idle CPU)
      if (maxDiff > 0.0005 || energy > 0.006 || Math.abs(smoothVel) > 0.004) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <section
      id="products"
      ref={sectionRef}
      aria-labelledby="products-title"
      className="prd-root relative w-full overflow-x-clip"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* Pinned sticky backdrop: diagonal streaks + viewfinder reticle + giant "print on / anything." */}
      <div className="sticky top-0 z-0 h-svh min-h-[600px] w-full overflow-hidden">
        {/* Diagonal atmospheric light-streak texture */}
        <div ref={streakRef} aria-hidden="true" className="prd-streaks pointer-events-none absolute -inset-[12%] will-change-transform" />

        {/* Subtle section progress hairline at very top */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-ink/10">
          <span ref={barRef} className="block h-full w-full origin-left bg-accent will-change-transform" style={{ transform: "scaleX(0)" }} />
        </div>

        {/* Top-left editorial index label (matches reference "003 —— WORK") */}
        <div className="pointer-events-none absolute top-[clamp(24px,4vh,42px)] left-[clamp(16px,3.5vw,48px)] z-20 flex items-center gap-3 font-mono text-[10px] font-semibold tracking-[0.2em] text-ink/60 uppercase sm:text-[11px]">
          <span className="tabular-nums text-ink/45">03</span>
          <span className="h-px w-10 bg-ink/30" />
          <span>What we print</span>
        </div>

        {/* Top-right compact services shortcut */}
        <Link
          href="/services#services"
          className="absolute top-[clamp(20px,3.5vh,38px)] right-[clamp(16px,3.5vw,48px)] z-30 inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.18em] text-ink/70 uppercase transition-colors duration-300 hover:text-accent sm:text-[11px]"
        >
          <span>View all ({PRODUCTS.length}+)</span>
          <span aria-hidden="true">→</span>
        </Link>

        {/* Centered viewfinder reticle framing the pinned display wordmark */}
        <div
          ref={reticleRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6 transition-opacity duration-300"
        >
          <div className="relative h-[min(58svh,520px)] w-[min(86vw,680px)]">
            {/* 4 crisp corner L-brackets */}
            <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-ink/25" />
            <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-ink/25" />
            <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-ink/25" />
            <span className="absolute right-0 bottom-0 h-5 w-5 border-r border-b border-ink/25" />

            {/* 4 tiny crosshair + ticks (exact match to reference viewfinder) */}
            <span className="absolute top-[10%] left-[12%] font-mono text-[11px] leading-none text-ink/30">+</span>
            <span className="absolute top-[10%] right-[12%] font-mono text-[11px] leading-none text-ink/30">+</span>
            <span className="absolute bottom-[10%] left-[12%] font-mono text-[11px] leading-none text-ink/30">+</span>
            <span className="absolute right-[12%] bottom-[10%] font-mono text-[11px] leading-none text-ink/30">+</span>
          </div>
        </div>

        {/* Pinned giant centered 2-line display wordmark */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center select-none">
          <h2
            id="products-title"
            className="text-[clamp(66px,13.5vw,210px)] leading-[0.86] font-black tracking-[-0.055em] lowercase"
          >
            <span
              ref={line1Ref}
              className="prd-title-line block text-accent will-change-[transform,filter,opacity]"
              style={{ opacity: 0.35 }}
            >
              print on
            </span>
            <span
              ref={line2Ref}
              className="prd-title-line block text-black will-change-[transform,filter,opacity]"
              style={{ opacity: 0.28 }}
            >
              anything.
            </span>
          </h2>
        </div>
      </div>

      {/* Scrolling staggered 3-column card layer gliding straight UP over the pinned title */}
      <div className="relative z-20 mx-auto -mt-[14svh] max-w-[1460px] site-gutter pb-[clamp(140px,22svh,240px)]">
        <div className="grid grid-cols-1 gap-y-12 md:grid-cols-2 md:gap-x-10 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-24">
          {CATEGORIES.map((c, i) => {
            const layout = CARD_LAYOUTS[i] ?? CARD_LAYOUTS[0];
            const methodTags = (c.products[0]?.printMethods ?? []).slice(0, 2).map(formatMethodTag);
            const ticks = [`${c.products.length} PRODUCTS`, ...methodTags];
            const videoSrc = CATEGORY_VIDEOS[c.slug];

            return (
              <div
                key={c.slug}
                className={`${layout.col} ${layout.offset} pr-3 pb-3`}
              >
                <div
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="prd-card-wrap will-change-transform"
                >
                  <Link
                    href={`/categories/${c.slug}`}
                    className="group relative block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    {/* Scroll-only neo-light offset backing plate (hidden when idle) */}
                    <span
                      ref={(el) => {
                        backRefs.current[i] = el;
                      }}
                      aria-hidden="true"
                      className="prd-card-back pointer-events-none absolute inset-0"
                    />

                    {/* Crisp square editorial foreground card */}
                    <article className="relative flex h-full flex-col bg-white p-3.5 text-ink ring-1 ring-ink/10 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5 group-hover:-translate-y-1.5 sm:p-4">
                      {/* Category preview video (smart lookahead preload + viewport playback) */}
                      <div
                        className={`relative w-full ${layout.aspect} overflow-hidden bg-[var(--surface-muted)] ring-1 ring-inset ring-ink/[0.06]`}
                      >
                        {videoSrc && (
                          <CategoryVideo
                            src={videoSrc}
                            label={c.name}
                            priority={i < 3}
                            className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-2.5 right-2.5 bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-ink/75 tabular-nums backdrop-blur-sm"
                        >
                          {c.number}
                        </span>
                      </div>

                      {/* Category title & tagline */}
                      <div className="flex flex-1 flex-col pt-5 pb-1 sm:pt-6">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="text-[clamp(21px,1.9vw,28px)] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink">
                            {c.name}
                          </h3>
                          <span
                            aria-hidden="true"
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/20 text-ink/75 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:border-accent group-hover:bg-accent group-hover:text-cream"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M7 17L17 7M9 7h8v8" />
                            </svg>
                          </span>
                        </div>
                        <p className="mt-2.5 text-[12px] leading-relaxed text-ink/65 sm:text-[13px]">
                          {c.tagline}
                        </p>

                        {/* Ruler-tick category count & print methods metadata */}
                        <ul className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-6 sm:pt-8">
                          {ticks.map((tag) => (
                            <li
                              key={tag}
                              className="prd-tick font-mono text-[9px] font-semibold tracking-[0.14em] text-ink/65 uppercase sm:text-[10px]"
                            >
                              {tag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  </Link>
                </div>
              </div>
            );
          })}

          {/* 11th staggered finale tile: browse all 10 categories / 124+ products */}
          <div className={`${CARD_LAYOUTS[10].col} ${CARD_LAYOUTS[10].offset} pr-3 pb-3`}>
            <div
              ref={(el) => {
                cardRefs.current[CATEGORIES.length] = el;
              }}
              className="prd-card-wrap will-change-transform"
            >
              <Link
                href="/services#services"
                className="group relative block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                {/* Scroll-only neo-light offset backing plate */}
                <span
                  ref={(el) => {
                    backRefs.current[CATEGORIES.length] = el;
                  }}
                  aria-hidden="true"
                  className="prd-card-back-finale pointer-events-none absolute inset-0"
                />
                <article className="relative flex h-full flex-col bg-accent p-4 text-cream transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5 group-hover:-translate-y-1.5 sm:p-5">
                  <div className={`relative w-full ${CARD_LAYOUTS[10].aspect} overflow-hidden bg-ink/25 ring-1 ring-inset ring-cream/15`}>
                    <CategoryVideo
                      src={FINALE_VIDEO}
                      label="And a lot more"
                      className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent"
                    />
                    <span className="pointer-events-none absolute bottom-3 left-3 font-mono text-[10px] font-semibold tracking-[0.2em] text-cream/90 uppercase">
                      {CATEGORIES.length} categories · {PRODUCTS.length}+ products
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col pt-5 pb-1 sm:pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-[clamp(24px,2.2vw,34px)] leading-[0.98] font-extrabold tracking-[-0.04em]">
                        And a lot more.
                      </h3>
                      <span
                        aria-hidden="true"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-cream/40 text-cream transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:border-cream group-hover:bg-cream group-hover:text-ink"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M7 17L17 7M9 7h8v8" />
                        </svg>
                      </span>
                    </div>
                    <ul className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-7 sm:pt-9">
                      <li className="prd-tick-dark font-mono text-[9px] font-semibold tracking-[0.14em] text-cream/85 uppercase sm:text-[10px]">
                        BROWSE SERVICES
                      </li>
                      <li className="prd-tick-dark font-mono text-[9px] font-semibold tracking-[0.14em] text-cream/85 uppercase sm:text-[10px]">
                        FULL RANGE
                      </li>
                    </ul>
                  </div>
                </article>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
