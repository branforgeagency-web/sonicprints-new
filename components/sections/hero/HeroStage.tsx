"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HERO_INTRO } from "@/components/three";

/* ------------------------------------------------------------------ */
/* Pinned hero: the section is taller than the screen and its stage    */
/* sticks while you scroll, so scrolling drives the 3D journey.        */
/* Publishes progress as --hp (0..1) for the copy to fade with.        */
/* Also owns the first-load intro (ink counter → curtain lift).        */
/* ------------------------------------------------------------------ */

const LOADER_MS = 1500;

export default function HeroStage({ className = "", children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Only the first page load of the session plays the intro; client-side returns skip it.
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">(() => (HERO_INTRO.played ? "done" : "loading"));
  const [count, setCount] = useState(0);

  /* scroll → --hp */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / run));
      el.style.setProperty("--hp", p.toFixed(4));
      // second half of the pin (0..1): the About sheet rising over the press
      el.style.setProperty("--hp2", Math.max(0, p * 2 - 1).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  /* intro: count up while fonts load, then lift the curtain and start the fly-in */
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
    document.fonts?.ready.then(() => (fontsReady = true));
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, now - start) / (reduced ? 1 : LOADER_MS));
      const eased = 1 - Math.pow(1 - k, 3);
      // hold at 99 until fonts are in (max +1.5s)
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
      ref={ref}
      id="home"
      data-intro={phase === "loading" ? "loading" : "ready"}
      className={`relative h-[300svh] w-full bg-white motion-reduce:h-svh ${className}`}
    >
      <div className="sticky top-0 h-svh min-h-[640px] w-full overflow-hidden bg-white">
        <div className="hero-depth absolute inset-0">{children}</div>
        <div aria-hidden="true" className="hero-shade pointer-events-none absolute inset-0 bg-white" />
      </div>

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
