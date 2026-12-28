"use client";

import localFont from "next/font/local";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ElasticLettering } from "@/components/animations";
import { HERO_INTRO } from "@/components/three";
import SilkReliefScene from "./SilkReliefScene";
// Alternate hero option preserved:
// import LiquidGlassScene from "./LiquidGlassScene";

/* ------------------------------------------------------------------ */
/* Hero V2 — Centered Scroll-Driven Liquid Glass & Chrome Hero        */
/* Keeps the original Hero + PressScene untouched (unlinked in        */
/* app/page.tsx). Uses a pinned 300svh runway so About's sheet        */
/* (-100svh margin-top) glides up over the final third seamlessly.    */
/* ------------------------------------------------------------------ */

const poppins = localFont({
  src: [
    { path: "../../../app/public/fonts/Poppins/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../app/public/fonts/Poppins/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../../app/public/fonts/Poppins/Poppins-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
  declarations: [{ prop: "font-family", value: "Poppins" }],
  variable: "--font-poppins",
  display: "swap",
});

// "anything." comes first so the full headline is what loads (and what search engines read).
const WORDS = ["anything.", "cards.", "mugs.", "tees.", "boxes.", "banners."] as const;
const WORD_MS = 1900;
const LOADER_MS = 1400;

const FACTS = [
  { value: "12", label: "ready-made kits" },
  { value: "2 hr", label: "quote turnaround" },
  { value: "1", label: "price for everyone" },
] as const;

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export default function HeroV2() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const copy1Ref = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  const [wordIdx, setWordIdx] = useState(0);
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">(() => (HERO_INTRO.played ? "done" : "loading"));
  const [count, setCount] = useState(0);

  // Rotate headline word cleanly
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setWordIdx((i) => (i + 1) % WORDS.length), WORD_MS);
    return () => window.clearInterval(id);
  }, []);

  // Scroll-driven choreography for centered Phase 1 & Phase 2 beats
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;

    const apply = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const run = Math.max(1, r.height - window.innerHeight);
      const p = clamp01(-r.top / run);
      progressRef.current = p;

      // Phase 1 centered hero copy lifts & blurs away smoothly as About rises over the hero
      if (copy1Ref.current) {
        const out = smoothstep(0.10, 0.58, p);
        copy1Ref.current.style.opacity = (1 - out).toFixed(4);
        copy1Ref.current.style.transform = `translate3d(0, ${(-out * 72).toFixed(1)}px, 0) scale(${(1 - out * 0.06).toFixed(4)})`;
        copy1Ref.current.style.filter = out > 0.02 ? `blur(${(out * 10).toFixed(2)}px)` : "none";
        copy1Ref.current.style.pointerEvents = out < 0.55 ? "auto" : "none";
      }

      if (hintRef.current) {
        hintRef.current.style.opacity = (1 - smoothstep(0.0, 0.16, p)).toFixed(4);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // Preserve the existing dark SonicPrints loader curtain (with white "Sonic")
  useEffect(() => {
    if (phase !== "loading") {
      HERO_INTRO.started = true;
      return;
    }
    HERO_INTRO.played = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    let fontsReady = false;
    document.fonts?.ready.then(() => {
      fontsReady = true;
    });

    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, now - start) / (reduced ? 1 : LOADER_MS));
      const eased = 1 - Math.pow(1 - k, 3);
      const ready = fontsReady || now - start > LOADER_MS + 1500;
      setCount(Math.round(eased * (ready ? 100 : 99)));
      if (k >= 1 && ready) {
        setPhase("leaving");
        HERO_INTRO.started = true;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const id = setTimeout(() => setPhase("done"), 1100);
    return () => clearTimeout(id);
  }, [phase]);

  return (
    <section
      ref={sectionRef}
      id="home"
      data-intro={phase === "loading" ? "loading" : "ready"}
      className={`relative h-[200svh] w-full bg-white font-[family-name:var(--font-poppins)] motion-reduce:h-svh ${poppins.variable}`}
    >
      <div className="sticky top-0 h-svh min-h-[640px] w-full overflow-hidden bg-white">
        {/* Photorealistic domain-warped cotton-paper & satin-silk relief shader */}
        <SilkReliefScene progressRef={progressRef} />

        {/* Light radial readability veil keeping vibrant multi-colour visible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 52% 48% at 50% 50%, color-mix(in srgb, var(--brand-white) 56%, transparent) 0%, color-mix(in srgb, var(--brand-white) 22%, transparent) 55%, transparent 100%)",
          }}
        />

        {/* Phase 1: Centered hero content */}
        <div
          ref={copy1Ref}
          className="relative z-10 flex h-full flex-col items-center justify-center px-6 pt-20 pb-14 text-center will-change-[transform,opacity,filter]"
        >
          <p className="mb-5 flex items-center gap-3 text-xs font-medium tracking-[0.22em] text-accent uppercase">
            <span className="h-px w-7 bg-current" />
            Custom printing · Coimbatore
            <span className="h-px w-7 bg-current" />
          </p>

          <h1 className="max-w-4xl text-[clamp(42px,6.8vw,108px)] leading-[0.94] font-extrabold tracking-[-0.045em] text-ink">
            <ElasticLettering
              text="Print your brand"
              align="center"
              color="var(--brand-ink)"
              activeColor="var(--brand-accent)"
              hint={phase === "done"}
            />
            <span className="mt-1 inline-flex flex-wrap items-baseline justify-center">
              <ElasticLettering
                text="on"
                inline
                color="var(--brand-ink)"
                activeColor="var(--brand-accent)"
                className="mr-[0.26em]"
              />
              <span className="relative inline-block align-bottom">
                <span
                  key={WORDS[wordIdx]}
                  className="inline-block animate-[hero-word_0.7s_cubic-bezier(0.22,1,0.36,1)_both] text-accent motion-reduce:animate-none"
                >
                  <ElasticLettering
                    text={WORDS[wordIdx]}
                    inline
                    color="var(--brand-accent)"
                    activeColor="var(--brand-ink)"
                  />
                </span>
              </span>
            </span>
            <span className="sr-only">Print your brand on anything.</span>
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ink/70 md:text-base">
            Cards, mugs, tees, boxes, banners — grouped into twelve ready-made kits, so your brand looks the same everywhere it shows up.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/contact"
              className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-accent py-2 pr-2 pl-6 font-medium text-cream"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-0 translate-y-full rounded-full bg-ink transition-transform duration-500 ${EASE} group-hover:translate-y-0`}
              />
              <span className="relative transition-colors duration-500 group-hover:text-cream">Get a Quote</span>
              <span
                aria-hidden="true"
                className={`relative grid h-10 w-10 place-items-center rounded-full bg-ink text-cream transition-all duration-500 ${EASE} group-hover:-rotate-45 group-hover:bg-cream group-hover:text-ink`}
              >
                →
              </span>
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center rounded-full border border-ink/20 bg-white/75 px-6 py-3 font-medium text-ink backdrop-blur-sm transition-colors duration-300 hover:border-accent hover:text-accent"
            >
              Explore our services
            </Link>
          </div>

          <dl className="mt-10 hidden items-center justify-center gap-10 border-t border-ink/12 pt-6 sm:flex">
            {FACTS.map((f) => (
              <div key={f.label} className="text-center">
                <dt className="sr-only">{f.label}</dt>
                <dd className="text-2xl font-extrabold tracking-[-0.03em] text-ink">{f.value}</dd>
                <dd className="text-xs text-ink/55">{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Scroll hint */}
        <div
          ref={hintRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-1/2 z-20 -translate-x-1/2 motion-reduce:hidden"
        >
          <div className="flex flex-col items-center gap-2.5 font-mono text-[10px] tracking-[0.28em] text-ink/50 uppercase">
            Scroll to explore
            <span className="relative h-9 w-px overflow-hidden bg-ink/15">
              <span className="hero-hint-dot absolute inset-x-0 top-0 h-3 bg-accent" />
            </span>
          </div>
        </div>
      </div>

      {/* Preserved dark loader curtain (pure white "Sonic" + orange "Prints") */}
      {phase !== "done" && (
        <div
          aria-hidden="true"
          className={`hero-loader fixed inset-0 z-[90] flex flex-col justify-between bg-ink p-[clamp(20px,4vw,56px)] text-cream ${phase === "leaving" ? "is-leaving" : ""}`}
        >
          <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.25em] text-cream/50 uppercase">
            <span>SonicPrints · Coimbatore</span>
            <span>Loading the press</span>
          </div>
          <div>
            <p className="hero-loader-word text-[clamp(44px,11vw,180px)] leading-[0.9] font-black tracking-[-0.05em]">
              <span className="hero-loader-ghost">SonicPrints</span>
              <span className="hero-loader-fill" style={{ clipPath: `inset(0 ${100 - count}% 0 0)` }}>
                Sonic<span className="text-accent">Prints</span>
              </span>
            </p>
            <div className="mt-6 flex items-end justify-between gap-6">
              <p className="max-w-xs text-sm text-cream/55">We don&apos;t just print. We build brands.</p>
              <p className="font-mono text-[clamp(36px,6vw,88px)] leading-none font-bold tabular-nums">
                {String(count).padStart(3, "0")}
                <span className="text-accent">%</span>
              </p>
            </div>
            <div className="mt-5 h-[2px] w-full bg-cream/10">
              <div className="h-full bg-accent" style={{ width: `${count}%` }} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
