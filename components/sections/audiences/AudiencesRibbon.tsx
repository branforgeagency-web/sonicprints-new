"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import b2bIllustration from "@/public/images/audiences/b2b-illustration.png";
import b2cIllustration from "@/public/images/audiences/b2c-illustration.png";
import { QUOTE_SLA, whatsappLink } from "@/lib/site";

/* ------------------------------------------------------------------ */
/* Who We Print For — Ribbon-scroll editorial showcase                */
/* Replicates the sweeping curved ribbon + alternating                */
/* illustration/card scroll choreography.                             */
/* (Replaces Audiences.tsx via index.ts while leaving the previous    */
/*  3D scene files untouched in the repository.)                      */
/* ------------------------------------------------------------------ */

interface AudienceBeat {
  id: "b2b" | "b2c";
  tag: string;
  full: string;
  title: string;
  body: string;
  points: readonly string[];
  cta: { label: string; href: string };
  alt: { label: string; href: string };
  side: "card-right" | "card-left";
}

const BEATS: readonly AudienceBeat[] = [
  {
    id: "b2b",
    tag: "B2B",
    full: "Business to Business",
    title: "Your whole brand, printed at scale.",
    body: "Startups, shops, offices and franchises — whatever your brand needs printed, from cards and uniforms to packaging and signage, kept consistent across every order and every outlet.",
    points: [
      "12 ready-made kits for every stage of your brand",
      "Bulk and repeat orders with matched colours across outlets",
      "One crew handles design, proof approval, production and delivery",
      `A detailed quote within ${QUOTE_SLA}`,
    ],
    cta: { label: "Explore our services", href: "/services" },
    alt: { label: "Get a bulk quote", href: "/contact?type=b2b" },
    side: "card-right",
  },
  {
    id: "b2c",
    tag: "B2C",
    full: "Business to Consumer",
    title: "Your idea, printed on anything.",
    body: "Not a company? No problem. Bring your own design, photo or text and we'll print it on whatever you choose — apparel, bags, paper, signage or something we've never printed before.",
    points: [
      "Print on any product you choose — or bring your own",
      "Use your design, or let our designers create one for you",
      "Single pieces handled with the same care as bulk orders",
      "Share your idea on WhatsApp and get a quick quote",
    ],
    cta: { label: "Start your print", href: "/contact?type=b2c" },
    alt: { label: "Chat on WhatsApp", href: whatsappLink("Hi SonicPrints! I'd like something printed.") },
    side: "card-left",
  },
];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/* ------------------------------------------------------------------ */
/* Editorial line-art illustrations (transparent PNG cutouts layered  */
/* cleanly over the sweeping burnt-amber scroll ribbon).              */
/* ------------------------------------------------------------------ */

function B2BBrandScaleArt() {
  return (
    <Image
      src={b2bIllustration}
      alt="Two business partners shaking hands beside a growth chart, contract card, and stacked shipping boxes"
      sizes="(max-width: 1024px) 90vw, 540px"
      className="h-auto w-full max-w-[520px] select-none"
      draggable={false}
    />
  );
}

function B2CCustomPrintArt() {
  return (
    <Image
      src={b2cIllustration}
      alt="Creative person at a laptop beside a warm mug with a heart icon"
      sizes="(max-width: 1024px) 90vw, 520px"
      className="h-auto w-full max-w-[510px] select-none"
      draggable={false}
    />
  );
}

const CSS = `
.audr-root {
  background: var(--brand-cream);
  color: var(--brand-ink);
}

.audr-card {
  background: var(--brand-white);
  border: 1.5px solid color-mix(in srgb, var(--brand-accent) 50%, var(--brand-ink) 12%);
  box-shadow:
    9px 9px 0 0 var(--brand-accent),
    0 24px 48px -20px color-mix(in srgb, var(--brand-accent) 40%, transparent);
  transition:
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.audr-card:hover {
  transform: translate3d(-3px, -3px, 0);
  box-shadow:
    13px 13px 0 0 var(--brand-accent),
    0 30px 58px -20px color-mix(in srgb, var(--brand-accent) 48%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .audr-beat {
    opacity: 1 !important;
    transform: none !important;
  }
  .audr-ribbon-path {
    stroke-dashoffset: 0 !important;
  }
}
`;

export default function AudiencesRibbon() {
  const sectionRef = useRef<HTMLElement>(null);
  const ribbonWrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const artRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    const pathEl = pathRef.current;
    if (!section || !pathEl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const totalLen = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${totalLen}`;

    if (reduced) {
      pathEl.style.strokeDashoffset = "0";
      return;
    }

    let raf = 0;
    let lastTime = performance.now();
    let smoothDraw = 0;
    let initialized = false;

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min((now - lastTime) / 1000, 1 / 24);
      lastTime = now;

      const vh = window.innerHeight;
      const rect = section.getBoundingClientRect();
      // Ribbon draws smoothly as the section scrolls through view
      const targetDraw = clamp01((vh * 0.78 - rect.top) / Math.max(1, section.offsetHeight));

      if (!initialized) {
        smoothDraw = targetDraw;
        initialized = true;
      } else {
        const k = 1 - Math.exp(-dt * 6.5);
        smoothDraw += (targetDraw - smoothDraw) * k;
      }

      // 1. Draw the bold curved orange ribbon along the page (from opposite side)
      pathEl.style.strokeDashoffset = (totalLen * (1 - smoothDraw)).toFixed(2);

      // 1b. Extra scroll-linked rotational sweep & horizontal sway on the ribbon
      if (ribbonWrapRef.current) {
        const rot = -6 + smoothDraw * 13;
        const shiftX = Math.sin(smoothDraw * Math.PI * 1.6) * 28;
        const shiftY = (smoothDraw - 0.5) * -32;
        const scale = 1.06 + Math.sin(smoothDraw * Math.PI) * 0.04;
        ribbonWrapRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }

      // 2. Smooth parallax & gentle reveal for each alternating illustration + card
      for (let i = 0; i < BEATS.length; i++) {
        const card = cardRefs.current[i];
        const art = artRefs.current[i];
        if (card) {
          const cr = card.getBoundingClientRect();
          const enter = smoothstep(0.0, 0.42, clamp01((vh - cr.top) / (vh * 0.72)));
          const drift = ((cr.top + cr.height * 0.5 - vh * 0.5) / vh) * 28;
          // Reach full opacity quickly so the ribbon behind never shows through the white card
          card.style.opacity = (0.85 + enter * 0.15).toFixed(4);
          card.style.transform = `translate3d(0, ${(drift + (1 - enter) * 28).toFixed(1)}px, 0)`;
        }
        if (art) {
          const ar = art.getBoundingClientRect();
          const enter = smoothstep(0.04, 0.68, clamp01((vh - ar.top) / (vh * 0.75)));
          const drift = ((ar.top + ar.height * 0.5 - vh * 0.5) / vh) * -36;
          art.style.opacity = (0.25 + enter * 0.75).toFixed(4);
          art.style.transform = `translate3d(0, ${(drift + (1 - enter) * 26).toFixed(1)}px, 0) scale(${(0.95 + enter * 0.05).toFixed(4)})`;
        }
      }

      if (Math.abs(targetDraw - smoothDraw) > 0.0005) {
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
      id="audiences"
      aria-labelledby="audiences-title"
      ref={sectionRef}
      className="audr-root relative w-full overflow-x-clip"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* Continuous sweeping orange SVG ribbon starting from opposite (top-right) side with extra rotational curve */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden max-md:opacity-35 motion-reduce:hidden">
        <div ref={ribbonWrapRef} className="absolute -inset-x-[8%] -inset-y-[6%] will-change-transform">
          <svg
            viewBox="0 0 1440 1540"
            fill="none"
            preserveAspectRatio="xMidYMin slice"
            className="h-full w-full"
            aria-hidden="true"
          >
            <path
              ref={pathRef}
              className="audr-ribbon-path"
              d="M 1290 -80 C 1180 230, 320 40, 260 320 C 190 620, 1080 390, 1210 660 C 1350 950, 1040 1120, 820 960 C 560 770, 190 950, 240 1240 C 290 1510, 620 1460, 740 1620"
              stroke="var(--brand-accent)"
              strokeWidth="126"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Section eyebrow */}
      <div className="relative z-10 mx-auto max-w-[1360px] site-gutter pt-[clamp(72px,10vh,124px)] pb-[clamp(24px,4vh,48px)]">
        <p className="flex items-center gap-3 font-mono text-xs tracking-[0.2em] text-accent uppercase">
          <span className="h-px w-8 bg-current" />
          Who we print for
        </p>
        <h2 id="audiences-title" className="mt-3 text-[clamp(34px,5vw,64px)] leading-[0.98] font-extrabold tracking-[-0.045em] text-ink">
          For brands <span className="text-accent">&amp; individuals.</span>
        </h2>
      </div>

      {/* Alternating ribbon-linked B2B & B2C beats */}
      <div className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-[clamp(80px,14vh,170px)] site-gutter pt-[clamp(24px,4vh,48px)] pb-[clamp(88px,14vh,160px)]">
        {BEATS.map((beat, i) => {
          const cardRight = beat.side === "card-right";
          return (
            <div
              key={beat.id}
              className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
            >
              {/* Illustration column */}
              <div
                ref={(el) => {
                  artRefs.current[i] = el;
                }}
                className={`audr-beat flex justify-center will-change-transform ${
                  cardRight ? "lg:col-span-6 lg:order-1" : "lg:col-span-6 lg:order-2"
                }`}
              >
                {beat.id === "b2b" ? <B2BBrandScaleArt /> : <B2CCustomPrintArt />}
              </div>

              {/* White card with bold orange 3D offset effect */}
              <div
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`audr-beat relative z-20 will-change-transform ${
                  cardRight ? "lg:col-span-6 lg:order-2" : "lg:col-span-6 lg:order-1"
                }`}
              >
                <div className="audr-card rounded-[20px] p-7 sm:p-10">
                  <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] text-ink uppercase">
                    <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                    {beat.tag} · {beat.full}
                  </p>

                  <h3 className="text-[clamp(26px,2.8vw,40px)] leading-[1.06] font-extrabold tracking-[-0.035em] text-ink">
                    {beat.title}
                  </h3>

                  <p className="mt-4 text-[clamp(13.5px,1.05vw,15.5px)] leading-relaxed text-ink/78">
                    {beat.body}
                  </p>

                  <ul className="mt-6 grid gap-2.5">
                    {beat.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-ink/85 sm:text-sm">
                        <span aria-hidden="true" className="mt-[6px] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Link
                      href={beat.cta.href}
                      className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent"
                    >
                      {beat.cta.label} →
                    </Link>
                    <a
                      href={beat.alt.href}
                      {...(beat.alt.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="rounded-full border border-ink/25 bg-cream/60 px-5 py-2.5 text-sm font-semibold text-ink transition-colors duration-300 hover:border-accent hover:text-accent"
                    >
                      {beat.alt.label}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
