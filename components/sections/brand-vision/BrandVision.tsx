"use client";

import { useEffect, useRef, useState } from "react";
import { BrandVisionScene } from "@/components/three";

/* ------------------------------------------------------------------ */
/* Brand Vision — Scroll-Driven 3D Product Showcase                   */
/* Pinned white studio stage that transitions the headline into a     */
/* subtle watermark, parades SonicPrints bottles, cups, and boxes,    */
/* and settles into "Extraordinary".                                  */
/* ------------------------------------------------------------------ */

const CAPTIONS = [
  "Our expertise in custom print & packaging enables us to bring your brand to life across every item.",
  "Allowing you to showcase your bottles, cups, and boxes in a way that truly captivates your audience.",
  "And empowers you to highlight the unique strengths of your business and be..",
] as const;

const CSS = `
@keyframes bv-title-bounce {
  0% {
    opacity: 0;
    transform: translate3d(0, 56px, 0) scale(0.86);
  }
  65% {
    opacity: 1;
    transform: translate3d(0, -8px, 0) scale(1.04);
  }
  84% {
    transform: translate3d(0, 3px, 0) scale(0.99);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes bv-caption-pop {
  0% {
    opacity: 0;
    transform: translateY(12px) scale(0.94);
  }
  68% {
    opacity: 1;
    transform: translateY(-2px) scale(1.02);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.bv-title-line {
  opacity: 0;
  transform: translate3d(0, 56px, 0) scale(0.86);
}
.bv-root.is-in .bv-title-line {
  animation: bv-title-bounce 820ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.bv-root.is-in .bv-title-line:nth-child(2) {
  animation-delay: 110ms;
}

@media (prefers-reduced-motion: reduce) {
  .bv-title-line {
    opacity: 1;
    transform: none;
    animation: none !important;
  }
}
`;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutBack(t: number, overshoot = 1.70158) {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export default function BrandVision() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const extraRef = useRef<HTMLParagraphElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const [captionIdx, setCaptionIdx] = useState(0);
  const captionIdxRef = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const applyVisuals = (p: number) => {
      progressRef.current = p;

      // 1. "Illustrate Your / Brand Vision": crisp ink at p=0 -> subtle 0.075 watermark during parade
      if (titleRef.current) {
        const dimT = smoothstep(0.03, 0.12, p);
        const opacity = 1 - dimT * 0.925;
        const scale = 1 - dimT * 0.04;
        titleRef.current.style.opacity = opacity.toFixed(4);
        titleRef.current.style.transform = `scale(${scale.toFixed(4)})`;
      }

      // 2. Bottom pill caption bar pops in with elastic bounce after the intro title dims
      if (pillRef.current) {
        const pillT = clamp01((p - 0.05) / 0.09);
        const pillPop = easeOutBack(pillT, 1.9);
        pillRef.current.style.opacity = clamp01(pillT * 1.4).toFixed(4);
        pillRef.current.style.transform = `translate3d(0, ${((1 - pillPop) * 26).toFixed(2)}px, 0) scale(${(0.86 + pillPop * 0.14).toFixed(4)})`;
      }

      // 3. Discrete narrative caption index
      const nextIdx = p < 0.36 ? 0 : p < 0.68 ? 1 : 2;
      if (nextIdx !== captionIdxRef.current) {
        captionIdxRef.current = nextIdx;
        setCaptionIdx(nextIdx);
      }

      // 4. "Extraordinary" finale headline pops in with bouncy scale overshoot
      if (extraRef.current) {
        const extraT = clamp01((p - 0.84) / 0.11);
        const extraPop = easeOutBack(extraT, 2.0);
        const scale = 0.78 + extraPop * 0.22;
        const blur = (1 - clamp01(extraT * 1.3)) * 8;
        extraRef.current.style.opacity = clamp01(extraT * 1.5).toFixed(4);
        extraRef.current.style.transform = `translate3d(0, ${((1 - extraPop) * 18).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        extraRef.current.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          section.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(section);

    if (reduced) {
      section.classList.add("is-in");
      applyVisuals(0.96);
      return () => io.disconnect();
    }

    const measure = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / travel);
      applyVisuals(p);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="brand-vision"
      aria-label="Illustrate Your Brand Vision 3D Showcase"
      className="bv-root relative h-[320svh] w-full bg-white text-ink select-none motion-reduce:h-svh"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="sticky top-0 h-svh min-h-[620px] w-full overflow-hidden bg-white">
        {/* Soft white-studio radial warmth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: [
              "radial-gradient(ellipse 68% 54% at 50% 48%, color-mix(in srgb, var(--brand-accent) 7%, transparent), transparent 72%)",
              "radial-gradient(circle at 50% 100%, color-mix(in srgb, var(--brand-cream) 80%, transparent), transparent 55%)",
            ].join(", "),
          }}
        />

        {/* Background Title -> Watermark */}
        <div className="pointer-events-none absolute inset-0 z-0 grid place-items-center px-6 text-center">
          <h2
            ref={titleRef}
            className="max-w-5xl text-[clamp(36px,7vw,98px)] leading-[1.06] font-bold tracking-[-0.03em] text-ink will-change-transform"
          >
            <span className="bv-title-line block">Illustrate Your</span>
            <span className="bv-title-line block text-accent">Brand Vision</span>
          </h2>
        </div>

        {/* Live 3D WebGL Parade */}
        <div className="absolute inset-0 z-10">
          <BrandVisionScene progressRef={progressRef} />
        </div>

        {/* Finale Headline: "Extraordinary" */}
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-6 text-center">
          <p
            ref={extraRef}
            style={{ opacity: 0 }}
            className="text-[clamp(34px,5.4vw,76px)] leading-none font-bold tracking-[-0.03em] text-ink drop-shadow-[0_10px_28px_color-mix(in_srgb,var(--brand-white)_95%,transparent)] will-change-transform"
          >
            Extraordinary
          </p>
        </div>

        {/* Bottom Floating Narrative Pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[clamp(22px,4.8vh,46px)] z-30 flex justify-center px-4">
          <div
            ref={pillRef}
            style={{
              opacity: 0,
              backgroundImage:
                "linear-gradient(90deg, color-mix(in srgb, var(--brand-cream) 94%, var(--brand-white)) 0%, color-mix(in srgb, var(--brand-accent) 18%, var(--brand-white)) 100%)",
            }}
            className="w-full max-w-[min(92vw,740px)] rounded-full border border-ink/12 px-5 py-3 text-center shadow-[0_16px_42px_-16px_color-mix(in_srgb,var(--brand-ink)_22%,transparent)] backdrop-blur-md will-change-transform sm:px-9 sm:py-3.5"
          >
            <p
              key={captionIdx}
              className="animate-[bv-caption-pop_520ms_cubic-bezier(0.34,1.56,0.64,1)_both] text-[12px] leading-snug font-medium tracking-[-0.01em] text-ink/85 sm:text-sm"
            >
              {CAPTIONS[captionIdx]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
