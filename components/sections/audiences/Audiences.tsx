"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AudienceScene } from "@/components/three";
import { getSlideKinematics, SLIDE_CENTERS } from "@/components/three/AudienceScene";
import { QUOTE_SLA, whatsappLink } from "@/lib/site";

/* ------------------------------------------------------------------ */
/* Who We Print For — Scroll-driven editorial showcase                */
/* Replicates the exact reference choreography:                       */
/*   • Left-edge vertical rotated nav rail tracking the active item   */
/*   • Giant tight-tracked uppercase display wordmarks with staggered */
/*     optical blur-to-sharp reveal (focus wipe)                      */
/*   • Growing vertical accent bar beside crisp stacked copy lines    */
/*   • Horizontal ruler-tick capability row with vertical ticks above */
/*   • Right-side frosted-acrylic 3D objects + upper-right blurred    */
/*     companion echo sweeping upward with directional motion blur    */
/*   • Subtle drifting dark anchor dot on the lower-right             */
/* ------------------------------------------------------------------ */

interface SlideData {
  tag: string;
  chars: readonly string[];
  full: string;
  lines: readonly string[];
  punch: readonly [string, string];
  points: readonly string[];
  ticks: readonly string[];
  cta: { label: string; href: string };
  alt: { label: string; href: string };
}

const SLIDES: readonly SlideData[] = [
  {
    tag: "B2B",
    chars: ["B", "2", "B"],
    full: "Business to Business",
    lines: [
      "Startups, shops, offices and franchises — whatever your brand needs",
      "printed, from cards and uniforms to packaging and signage,",
      "kept consistent across every order, every team and every outlet.",
    ],
    punch: ["Your whole brand,", "printed at scale."],
    points: [
      "12 ready-made kits for every stage of your brand",
      "Bulk and repeat orders with matched colours across outlets",
      "One crew handles design, proof approval, production and delivery",
      `A detailed quote within ${QUOTE_SLA}`,
    ],
    ticks: ["12 READY KITS", "MATCHED COLOURS", "BULK & REPEAT", `QUOTE IN ${QUOTE_SLA.toUpperCase()}`],
    cta: { label: "Explore our services", href: "/services" },
    alt: { label: "Get a bulk quote", href: "/contact?type=b2b" },
  },
  {
    tag: "B2C",
    chars: ["B", "2", "C"],
    full: "Business to Consumer",
    lines: [
      "Not a company? No problem. Bring your own design, photo or text",
      "and we'll print it on whatever you choose — apparel, bags, paper,",
      "signage or something we've never printed before.",
    ],
    punch: ["Your idea,", "printed on anything."],
    points: [
      "Print on any product you choose — or bring your own",
      "Use your design, or let our designers create one for you",
      "Single pieces handled with the same care as bulk orders",
      "Share your idea on WhatsApp and get a quick quote",
    ],
    ticks: ["SINGLE OR BULK", "YOUR DESIGN", "CUSTOM ITEMS", "QUICK QUOTE"],
    cta: { label: "Start your print", href: "/contact?type=b2c" },
    alt: { label: "Chat on WhatsApp", href: whatsappLink("Hi SonicPrints! I'd like something printed.") },
  },
];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

const CSS = `
.aud-root {
  background: var(--surface-muted);
  color: var(--brand-ink);
}

.aud-rail {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.aud-slide-title {
  font-size: clamp(82px, 16vw, 240px);
  line-height: 0.84;
  letter-spacing: -0.06em;
  font-weight: 900;
}

.aud-tick-item {
  position: relative;
  padding-top: 16px;
}
.aud-tick-item::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 11px;
  background: color-mix(in srgb, var(--brand-ink) 55%, transparent);
}

@media (max-width: 767px) {
  .aud-slide-title {
    font-size: clamp(64px, 21vw, 128px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .aud-sticky {
    position: relative !important;
    height: auto !important;
    overflow: visible !important;
    padding-block: 72px;
  }
  .aud-slide-layer {
    position: relative !important;
    inset: auto !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    pointer-events: auto !important;
    margin-block: 48px;
  }
}
`;

export default function Audiences() {
  const sectionRef = useRef<HTMLElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const charRefs = useRef<(HTMLSpanElement | null)[][]>([[], []]);
  const punchRefs = useRef<(HTMLSpanElement | null)[][]>([[], []]);
  const metaRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [active, setActive] = useState<0 | 1>(0);
  const activeRef = useRef<0 | 1>(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let pointerX = 0;
    let pointerY = 0;

    const applyVisuals = (p: number) => {
      progressRef.current = p;

      const nextActive: 0 | 1 = p < 0.41 ? 0 : 1;
      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActive(nextActive);
      }

      // 1. Subtle drifting anchor dot (lower-right, matches reference signature dot)
      if (dotRef.current) {
        const driftY = Math.sin(p * Math.PI * 2) * 18;
        const driftX = Math.cos(p * Math.PI * 1.5) * 12;
        dotRef.current.style.transform = `translate3d(${(driftX + pointerX * 14).toFixed(1)}px, ${(driftY + pointerY * 10).toFixed(1)}px, 0)`;
      }

      // 3. Apply per-slide vertical sweep, vertical growing bar & staggered optical blur reveal
      const vh = window.innerHeight;
      for (let i = 0; i < 2; i++) {
        const idx = i as 0 | 1;
        const k = getSlideKinematics(p, idx);
        const slideEl = slideRefs.current[i];

        if (slideEl) {
          // Slight slower vertical speed than the 3D object creates rich depth parallax
          const yPx = -k.offset * vh * 0.56;
          slideEl.style.transform = `translate3d(0, ${yPx.toFixed(1)}px, 0)`;
          slideEl.style.opacity = k.opacity.toFixed(4);
          slideEl.style.pointerEvents = k.settled > 0.38 ? "auto" : "none";
          slideEl.style.visibility = k.opacity > 0.01 ? "visible" : "hidden";
        }

        // Staggered character-by-character blur-to-sharp focus wipe on the giant wordmark
        // (B2B starts sharp like FILM at 00:00; B2C & exits use staggered PRODU/CTION optical blur)
        const chars = charRefs.current[i];
        const isEntering = k.offset <= 0.04;
        for (let c = 0; c < chars.length; c++) {
          const el = chars[c];
          if (!el) continue;
          const lag = c * 0.17;
          const focus =
            i === 0 && isEntering
              ? 1
              : isEntering
                ? smoothstep(lag, Math.min(1, lag + 0.56), k.settled)
                : 1 - k.blur * (0.7 + c * 0.12);
          const f = clamp01(focus);
          const blurPx = (1 - f) * (isEntering ? 14 : 11);
          const shiftY = (1 - f) * (isEntering ? 22 : -14);
          el.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
          el.style.opacity = (0.32 + f * 0.68).toFixed(4);
          el.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
        }

        // Vertical left accent bar grows from a crisp square (0.14) into a tall bar (1.0)
        // (replicates frame 00:04 -> 00:05)
        const barEl = barRefs.current[i];
        if (barEl) {
          const grow = smoothstep(0.08, 0.92, k.settled);
          const scaleY = 0.14 + grow * 0.86;
          barEl.style.transform = `scaleY(${scaleY.toFixed(4)})`;
          barEl.style.opacity = (0.35 + grow * 0.65).toFixed(4);
        }

        // Copy + ruler-tick meta block settles softly behind the giant title
        const metaEl = metaRefs.current[i];
        if (metaEl) {
          const m = smoothstep(0.14, 0.92, k.settled);
          const blurPx = (1 - m) * 7;
          metaEl.style.opacity = m.toFixed(4);
          metaEl.style.transform = `translate3d(0, ${((1 - m) * 26).toFixed(1)}px, 0)`;
          metaEl.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
        }

        // Staggered two-line punchline sharpen
        const punches = punchRefs.current[i];
        for (let l = 0; l < punches.length; l++) {
          const el = punches[l];
          if (!el) continue;
          const start = 0.22 + l * 0.22;
          const f = smoothstep(start, Math.min(1, start + 0.52), k.settled);
          const blurPx = (1 - f) * 10;
          el.style.opacity = (0.28 + f * 0.72).toFixed(4);
          el.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
          el.style.transform = `translate3d(0, ${((1 - f) * 14).toFixed(1)}px, 0)`;
        }
      }
    };

    if (reduced) {
      progressRef.current = SLIDE_CENTERS[0];
      return;
    }

    const measure = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / travel);
      applyVisuals(p);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    const onPointer = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      pointerY = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
      schedule();
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    section.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      section.removeEventListener("pointermove", onPointer);
    };
  }, []);

  const scrollToSlide = (idx: 0 | 1) => {
    const section = sectionRef.current;
    if (!section) return;
    const top = window.scrollY + section.getBoundingClientRect().top;
    const travel = Math.max(0, section.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: top + travel * SLIDE_CENTERS[idx],
      behavior: "smooth",
    });
  };

  return (
    <section
      id="audiences"
      aria-labelledby="audiences-title"
      ref={sectionRef}
      className="aud-root relative h-[260svh] w-full select-none motion-reduce:h-auto"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <h2 id="audiences-title" className="sr-only">
        Who we print for — businesses and individuals
      </h2>

      <div className="aud-sticky sticky top-0 h-svh min-h-[600px] w-full overflow-hidden">
        {/* Left-edge vertical rotated index rail (matches reference rail) */}
        <nav
          aria-label="Who we print for navigation"
          className="aud-rail absolute top-[clamp(56px,10vh,96px)] left-[clamp(12px,1.8vw,28px)] z-40 flex items-center gap-5 text-[10px] font-semibold tracking-[0.18em] uppercase motion-reduce:hidden"
        >
          {/* Reversed order so B2B sits at the top edge after rotate(180deg) */}
          {([1, 0] as const).map((idx) => {
            const isActive = active === idx;
            return (
              <button
                key={SLIDES[idx].tag}
                type="button"
                aria-current={isActive ? "true" : undefined}
                onClick={() => scrollToSlide(idx)}
                className={`flex items-center gap-1.5 whitespace-nowrap transition-colors duration-300 ${
                  isActive ? "text-ink" : "text-ink/40 hover:text-ink/75"
                }`}
              >
                {isActive && <span aria-hidden="true" className="text-accent">/</span>}
                <span>{SLIDES[idx].tag}</span>
              </button>
            );
          })}
        </nav>

        {/* Full-stage 3D frosted acrylic canvas (hero + blurred upper-right echo) */}
        <div className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden">
          <AudienceScene progressRef={progressRef} />
        </div>

        {/* Floating editorial dark anchor dot (lower-right zone) */}
        <div
          ref={dotRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[clamp(48px,11vh,112px)] left-[72%] z-30 h-3 w-3 rounded-full bg-ink will-change-transform max-md:hidden motion-reduce:hidden"
        />

        {/* Scroll-linked audience panels */}
        {SLIDES.map((slide, i) => (
          <div
            key={slide.tag}
            ref={(el) => {
              slideRefs.current[i] = el;
            }}
            className="aud-slide-layer absolute inset-0 z-20 flex flex-col justify-center pr-[clamp(20px,5vw,72px)] pl-[clamp(44px,6.5vw,108px)] will-change-transform max-md:justify-start max-md:pt-[clamp(86px,13vh,130px)]"
            style={{
              opacity: i === 0 ? 1 : 0,
              visibility: i === 0 ? "visible" : "hidden",
            }}
          >
            <div className="max-w-[56vw] max-md:max-w-full">
              {/* Giant Display Wordmark with staggered blur-to-sharp chars */}
              <div className="mb-[clamp(14px,3vh,30px)] flex items-baseline gap-4">
                <h3 className="aud-slide-title flex text-ink" aria-label={`${slide.tag} — ${slide.full}`}>
                  {slide.chars.map((ch, c) => (
                    <span
                      key={c}
                      ref={(el) => {
                        charRefs.current[i][c] = el;
                      }}
                      className="inline-block will-change-[transform,filter,opacity]"
                    >
                      {ch}
                    </span>
                  ))}
                </h3>
                <span className="hidden font-mono text-[11px] font-semibold tracking-[0.2em] text-ink/45 uppercase sm:inline">
                  {slide.full}
                </span>
              </div>

              {/* Description block with left growing vertical accent bar */}
              <div
                ref={(el) => {
                  metaRefs.current[i] = el;
                }}
                className="flex items-start gap-[clamp(18px,3.2vw,48px)] will-change-[transform,filter,opacity]"
              >
                <span
                  ref={(el) => {
                    barRefs.current[i] = el;
                  }}
                  aria-hidden="true"
                  className="mt-1 h-[clamp(96px,16vh,164px)] w-[4px] shrink-0 origin-top bg-ink will-change-transform"
                />

                <div className="max-w-[520px]">
                  <p className="text-[clamp(12px,1.02vw,15px)] leading-[1.52] tracking-[-0.015em] text-ink/80">
                    {slide.lines.map((line, l) => (
                      <span key={l} className="block">
                        {line}
                      </span>
                    ))}
                  </p>

                  {/* Staggered two-line bold punchline */}
                  <p className="mt-3.5 text-[clamp(14px,1.2vw,18px)] leading-[1.3] font-bold tracking-[-0.02em] text-ink">
                    {slide.punch.map((seg, l) => (
                      <span
                        key={l}
                        ref={(el) => {
                          punchRefs.current[i][l] = el;
                        }}
                        className={`block will-change-[transform,filter,opacity] ${l === 1 ? "text-accent" : ""}`}
                      >
                        {seg}
                      </span>
                    ))}
                  </p>

                  {/* Key points list (restored from original B2B / B2C highlights) */}
                  <ul className="mt-4 grid gap-2">
                    {slide.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[clamp(12px,0.96vw,14px)] leading-snug text-ink/80">
                        <span aria-hidden="true" className="mt-[6px] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Ruler-tick capability row (vertical hairlines above each tag) */}
                  <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 sm:gap-x-8">
                    {slide.ticks.map((tick) => (
                      <li
                        key={tick}
                        className="aud-tick-item font-mono text-[10px] font-semibold tracking-[0.14em] text-ink/75 uppercase sm:text-[11px]"
                      >
                        {tick}
                      </li>
                    ))}
                  </ul>

                  {/* Existing SonicPrints actions — cleanly integrated */}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href={slide.cta.href}
                      className="rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-cream transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent sm:text-sm"
                    >
                      {slide.cta.label} →
                    </Link>
                    <a
                      href={slide.alt.href}
                      {...(slide.alt.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="rounded-full border border-ink/25 px-5 py-2.5 text-xs font-semibold text-ink transition-colors duration-300 hover:border-accent hover:text-accent sm:text-sm"
                    >
                      {slide.alt.label}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
