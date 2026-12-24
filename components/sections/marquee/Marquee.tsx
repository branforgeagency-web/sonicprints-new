"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/* ------------------------------------------------------------------ */
/* Dual-Track Kinetic Press Marquee                                   */
/* Counter-scrolling headline & spec ribbons driven by scroll         */
/* velocity, pointer drag momentum, and spinning registration marks.  */
/* ------------------------------------------------------------------ */

const SPEC_ITEMS = [
  { label: "BUSINESS CARDS", pill: "350 GSM" },
  { label: "DRINKWARE", pill: null },
  { label: "CUSTOM PACKAGING", pill: "DIE-CUT" },
  { label: "APPAREL & TOTES", pill: null },
  { label: "STICKERS & LABELS", pill: "WATERPROOF" },
  { label: "DESK CALENDARS", pill: null },
  { label: "EVENT SIGNAGE", pill: "2-HR QUOTE" },
] as const;

function RegistrationMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={`h-6 w-6 shrink-0 sm:h-7 sm:w-7 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <circle cx="14" cy="14" r="9" />
      <circle cx="14" cy="14" r="3" />
      <path d="M14 1v26M1 14h26" />
    </svg>
  );
}

function PrimaryPhrase() {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6 sm:gap-9 sm:pr-9">
      <span className="text-[clamp(26px,3.8vw,50px)] leading-none font-black tracking-[-0.03em] text-cream uppercase">
        Sonic<span className="text-accent">Prints</span>
      </span>

      <RegistrationMark className="marquee-spin text-accent" />

      <span
        className="text-[clamp(26px,3.8vw,50px)] leading-none font-black tracking-[-0.03em] uppercase transition-colors duration-300 hover:[color:var(--brand-cream)]"
        style={{ WebkitTextStroke: "1.5px var(--brand-cream)", color: "transparent" }}
      >
        Print Anything
      </span>

      <span aria-hidden="true" className="text-xl text-accent sm:text-2xl">
        ✦
      </span>

      <span className="text-[clamp(26px,3.8vw,50px)] leading-none font-black tracking-[-0.03em] text-cream uppercase">
        Build Your Brand
      </span>

      <span className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/[0.06] px-3.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.2em] text-cream/80 uppercase sm:text-[11px]">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        12 Ready-Made Kits
      </span>

      <RegistrationMark className="marquee-spin text-cream/45" />
    </div>
  );
}

function SpecPhrase() {
  return (
    <div className="flex shrink-0 items-center gap-5 pr-5 sm:gap-7 sm:pr-7">
      {SPEC_ITEMS.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-3">
          <span className="font-mono text-[11px] font-extrabold tracking-[0.18em] text-ink uppercase sm:text-xs">
            {item.label}
          </span>
          {item.pill && (
            <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.16em] text-cream uppercase sm:text-[10px]">
              {item.pill}
            </span>
          )}
          <span aria-hidden="true" className="text-ink/55">
            ✦
          </span>
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  const rootRef = useRef<HTMLElement>(null);
  const topTrackRef = useRef<HTMLDivElement>(null);
  const botTrackRef = useRef<HTMLDivElement>(null);

  const hoverRef = useRef(false);
  const dragRef = useRef(false);
  const lastXRef = useRef(0);
  const dragVelRef = useRef(0);
  const topXRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    const topEl = topTrackRef.current;
    const botEl = botTrackRef.current;
    if (!root || !topEl || !botEl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let scrollBoost = 0;
    let dir = -1; // -1 moves left, +1 moves right
    let botX = 0;
    let spinDeg = 0;

    const wrap = (x: number, halfWidth: number) => {
      if (halfWidth <= 0) return 0;
      let v = x % halfWidth;
      if (v > 0) v -= halfWidth;
      return v;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sy = window.scrollY;
      const dy = sy - lastScrollY;
      lastScrollY = sy;

      if (dy !== 0) {
        dir = dy > 0 ? -1 : 1;
        scrollBoost += Math.min(480, Math.abs(dy) * 12) * 0.28;
      }
      scrollBoost *= Math.exp(-dt * 4.5);
      dragVelRef.current *= Math.exp(-dt * 5.0);

      const brake = hoverRef.current ? 0.25 : 1;
      const baseSpeed = 58; // px/s
      const speed = (baseSpeed + scrollBoost) * brake;

      const topHalf = topEl.scrollWidth / 2;
      const botHalf = botEl.scrollWidth / 2;

      if (!dragRef.current) {
        topXRef.current = wrap(topXRef.current + (dir * speed + dragVelRef.current) * dt, topHalf);
      } else {
        topXRef.current = wrap(topXRef.current, topHalf);
      }
      botX = wrap(botX - dir * speed * 0.78 * dt, botHalf);

      // Subtle lean with scroll/drag speed
      const skew = Math.max(-7, Math.min(7, (dir * scrollBoost + dragVelRef.current) * 0.015));
      topEl.style.transform = `translate3d(${topXRef.current.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      botEl.style.transform = `translate3d(${botX.toFixed(2)}px, 0, 0)`;

      // Spin registration marks with track motion
      spinDeg = (spinDeg + (speed * 0.22 + Math.abs(dragVelRef.current) * 0.1) * dt * -dir) % 360;
      root.style.setProperty("--marquee-spin", `${spinDeg.toFixed(1)}deg`);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragRef.current = true;
    lastXRef.current = e.clientX;
    dragVelRef.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !topTrackRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    dragVelRef.current = dx * 24;

    const half = topTrackRef.current.scrollWidth / 2 || 1;
    let next = (topXRef.current + dx) % half;
    if (next > 0) next -= half;
    topXRef.current = next;
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <section
      ref={rootRef}
      aria-label="SonicPrints capabilities marquee"
      onPointerEnter={() => {
        hoverRef.current = true;
      }}
      onPointerLeave={() => {
        hoverRef.current = false;
      }}
      className="relative overflow-hidden border-y border-cream/10 bg-ink select-none"
    >
      {/* Primary press headline ribbon (interactive drag + scroll momentum) */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="cursor-grab py-4 [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] active:cursor-grabbing sm:py-5"
      >
        <div
          ref={topTrackRef}
          className="flex w-max items-center will-change-transform [&_.marquee-spin]:[transform:rotate(var(--marquee-spin,0deg))]"
        >
          <PrimaryPhrase />
          <PrimaryPhrase />
          <PrimaryPhrase />
          <PrimaryPhrase />
        </div>
      </div>

      {/* Counter-scrolling burnt-amber press spec tape */}
      <div className="border-t border-ink/15 bg-accent py-2.5 [mask-image:linear-gradient(to_right,transparent,#000_4%,#000_96%,transparent)]">
        <div ref={botTrackRef} className="flex w-max items-center will-change-transform">
          <SpecPhrase />
          <SpecPhrase />
          <SpecPhrase />
          <SpecPhrase />
        </div>
      </div>
    </section>
  );
}
