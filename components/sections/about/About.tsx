"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useRef, type SyntheticEvent } from "react";
import { InkImage } from "@/components/three";
import { CATEGORIES, PRODUCTS } from "@/lib/products";
import { KITS, POSITIONING, QUOTE_SLA } from "@/lib/site";
import { PRESS_COLOR_CHIPS, THEME_COLORS } from "@/theme";

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const TITLE = ["About", "Us"];
const LABEL = "Custom printing for brands, teams, events & individuals in Coimbatore";
const LEAD = {
  bold: "Print Anything:",
  text: "From digital printing Coimbatore businesses rely on to customised bags, caps, standees, apparel, packaging, ID cards and signage — we deliver sharp prints with consistent colours and professional finishing.",
};
const SOLUTIONS =
  "Our printing solutions include digital printing, offset printing Coimbatore businesses need for bulk production, and advanced custom printing techniques.";
const METHODS_LABEL = "Printing Technologies:";
const METHODS = ["Offset", "Digital", "Screen", "DTF", "Sublimation", "Foil & UV"];
const HEADING = ["Built Around", "Your Brand"];
const BODY =
  "At SonicPrints, we provide customised printing solutions for everything from single custom gifts to bulk brand rollouts. Whether you need digital printing press in Coimbatore for quick printing requirements or offset printing for large-volume projects, our team handles design, proof approval, production, quality checks and doorstep delivery.";
const PILLARS = [
  "Free layout help & proof approval before printing",
  "Consistent brand colours across every repeat order",
  "3-point quality check & doorstep delivery with photo proof",
];
const STATS = [
  { value: String(KITS.length), label: "Ready-made kits" },
  { value: String(CATEGORIES.length), label: "Print categories" },
  { value: `${PRODUCTS.length}+`, label: "Products" },
  { value: QUOTE_SLA, label: "Quote turnaround" },
] as const;
const INDEX = `SonicPrints / Coimbatore · ${KITS.length} Kits`;
/** Colour-bar chips on the sheet's top edge — same as the press sheets in the hero. */
const PRESS_CHIPS = PRESS_COLOR_CHIPS;

const IMAGES = {
  main: {
    src: "https://images.unsplash.com/photo-1663433541063-ddab084d1126?auto=format&fit=crop&w=1800&q=90",
    alt: "A printer pulling a squeegee across a screen on a carousel press in a busy print shop",
  },
  side: {
    src: "https://images.unsplash.com/photo-1663433567177-9f94be0bff4c?auto=format&fit=crop&w=1200&q=90",
    alt: "Close-up of hands dragging orange ink across a print screen onto a black t-shirt",
  },
  fallback: "https://images.unsplash.com/photo-1456456496250-d5e7c0a9b44d?auto=format&fit=crop&w=1600&q=90",
};

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const CSS = `
.nf-root {
  --mouse-x: 0;
  --mouse-y: 0;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-reveal: cubic-bezier(0.77, 0, 0.18, 1);
  --r-main: clamp(24px, 3.15vw, 46px);
  --r-side: clamp(25px, 3.2vw, 46px);
  position: relative;
  isolation: isolate;
  /* Grows with the copy; never shorter than the screen so it covers the pinned hero. */
  display: grid;
  grid-template-columns: minmax(250px, 23%) minmax(0, 1fr) minmax(280px, 26%);
  grid-template-rows: auto minmax(300px, 1fr) auto;
  grid-template-areas:
    "title title aside"
    "left main aside"
    "left stats aside";
  column-gap: clamp(24px, 2.8vw, 52px);
  width: 100%;
  min-height: 100svh;
  overflow: hidden;
  margin: 0;
  padding: clamp(76px, 10svh, 112px) 3.65% 76px;
  border: 0;
  background: ${THEME_COLORS.paper};
  color: var(--brand-ink);
  font-family: var(--font-sans);
}

/* The About page is the next sheet off the press: it rides up over the pinned hero. */
.nf-root.nf-sheet {
  --sheet-r: clamp(26px, 3vw, 48px);
  z-index: 10;
  margin-top: -100svh;
  border-radius: var(--sheet-r) var(--sheet-r) 0 0;
  box-shadow: 0 -30px 80px -10px color-mix(in srgb, var(--brand-black) 55%, transparent), 0 -1px 0 color-mix(in srgb, var(--brand-white) 60%, transparent) inset;
}
.nf-press {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 6;
  height: 46px;
  pointer-events: none;
  color: color-mix(in srgb, var(--brand-ink) 45%, transparent);
}
.nf-press-crop {
  position: absolute;
  top: 16px;
  width: 22px;
  height: 22px;
  border-color: color-mix(in srgb, var(--brand-ink) 40%, transparent);
  border-style: solid;
  border-width: 0;
}
.nf-press-crop.l {
  left: 2.2%;
  border-top-width: 1px;
  border-left-width: 1px;
}
.nf-press-crop.r {
  right: 2.2%;
  border-top-width: 1px;
  border-right-width: 1px;
}
.nf-press-bar {
  position: absolute;
  top: 19px;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 14px;
  transform: translateX(-50%);
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  white-space: nowrap;
}
.nf-press-chips {
  display: flex;
  gap: 3px;
}
.nf-press-chips i {
  display: block;
  width: 12px;
  height: 8px;
}
.nf-press-reg {
  width: 13px;
  height: 13px;
  border: 1px solid currentColor;
  border-radius: 50%;
  background:
    linear-gradient(currentColor, currentColor) center / 1px 100% no-repeat,
    linear-gradient(currentColor, currentColor) center / 100% 1px no-repeat;
}
@media (prefers-reduced-motion: reduce) {
  .nf-root.nf-sheet {
    margin-top: 0;
  }
}
@media (max-width: 620px) {
  .nf-press-bar .nf-press-label {
    display: none;
  }
}

/* Title */
.nf-title {
  position: relative;
  grid-area: title;
  z-index: 5;
  margin: 0 0 clamp(20px, 3.6vh, 40px);
  font-family: var(--font-sans);
  font-size: clamp(48px, 6.4vw, 104px);
  font-weight: 800;
  line-height: 0.95;
  letter-spacing: -0.045em;
  color: var(--brand-ink);
  pointer-events: none;
}
.nf-title-mask {
  display: block;
  overflow: hidden;
  padding-right: 0.09em;
  padding-bottom: 0.1em;
}
.nf-title-line {
  display: block;
  transform: translateY(115%);
}
.nf-root.is-in .nf-title-line {
  animation: nf-rise 1.05s var(--ease-out) both;
}
.nf-root.is-in .nf-title-mask:nth-child(2) .nf-title-line {
  animation-delay: 100ms;
}
/* Second line in the accent, like the other section headlines. */
.nf-title-mask:nth-child(2) .nf-title-line,
.nf-heading span:nth-child(2) {
  color: var(--brand-accent);
}

/* Left copy */
.nf-left {
  position: relative;
  grid-area: left;
  z-index: 4;
}
.nf-copy {
  margin: 0;
  font-size: clamp(13px, 0.95vw, 15px);
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: -0.01em;
  opacity: 0;
  transform: translateY(18px);
}
.nf-label {
  margin-bottom: clamp(14px, 2.8vh, 26px);
  color: color-mix(in srgb, var(--brand-ink) 72%, transparent);
}
.nf-pos {
  margin-bottom: clamp(14px, 2.4vh, 24px);
  font-size: clamp(15px, 1.15vw, 18px);
  font-weight: 700;
  line-height: 1.32;
  color: var(--brand-ink);
}
.nf-copy strong {
  font-weight: 600;
}
.nf-solutions {
  margin-top: 12px;
}
.nf-methods-label {
  margin-top: clamp(14px, 2.4vh, 22px);
  font-weight: 600;
}
.nf-methods {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 9px;
  opacity: 0;
  transform: translateY(14px);
}
.nf-methods span {
  padding: 3px 8px;
  border: 1px solid color-mix(in srgb, var(--brand-ink) 16%, transparent);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: color-mix(in srgb, var(--brand-ink) 72%, transparent);
}
.nf-root.is-in .nf-label {
  animation: nf-fade-18 800ms var(--ease-out) 660ms both;
}
.nf-root.is-in .nf-pos {
  animation: nf-fade-18 800ms var(--ease-out) 750ms both;
}
.nf-root.is-in .nf-lead {
  animation: nf-fade-18 800ms var(--ease-out) 830ms both;
}
.nf-root.is-in .nf-methods {
  animation: nf-fade-14 800ms var(--ease-out) 940ms both;
}

/* Images (shared) */
.nf-figure {
  margin: 0;
  overflow: hidden;
}
.nf-figure img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.3s var(--ease-out);
  will-change: transform;
}
/* WebGL takes over the photo once its texture is on screen (InkImage) */
.nf-figure img {
  transition: transform 1.3s var(--ease-out), opacity 0.4s ease;
}
.nf-figure[data-gl-ready] img {
  opacity: 0;
}
.nf-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(115deg, color-mix(in srgb, var(--brand-white) 13%, transparent), transparent 38%, color-mix(in srgb, var(--brand-black) 4%, transparent));
  mix-blend-mode: soft-light;
}

/* Main image */
.nf-main {
  --scale: 1.055;
  position: relative;
  grid-area: main;
  min-height: 300px;
  z-index: 2;
  background: ${THEME_COLORS.paperCard};
  border-radius: var(--r-main);
  clip-path: inset(0 100% 0 0 round var(--r-main));
}
.nf-main .nf-overlay {
  border-radius: var(--r-main);
}
.nf-main img {
  position: absolute;
  inset: 0;
  object-position: center 58%;
  transform: translate3d(calc(var(--mouse-x) * -8px), calc(var(--mouse-y) * -6px), 0) scale(var(--scale));
}
.nf-main:hover {
  --scale: 1.095;
}
.nf-root.is-in .nf-main {
  animation: nf-reveal-main 1.25s var(--ease-reveal) 280ms both;
}

/* Stats strip below the main image */
.nf-stats {
  position: relative;
  grid-area: stats;
  z-index: 4;
  align-self: start;
  margin-top: 26px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(10px, 1.4vw, 22px);
  padding-top: 16px;
  border-top: 1px solid color-mix(in srgb, var(--brand-ink) 14%, transparent);
  opacity: 0;
  transform: translateY(14px);
}
.nf-stat-val {
  display: block;
  font-size: clamp(18px, 1.8vw, 28px);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.04em;
  color: var(--brand-ink);
}
.nf-stat-lbl {
  display: block;
  margin-top: 4px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--brand-ink) 56%, transparent);
}
.nf-root.is-in .nf-stats {
  animation: nf-fade-14 800ms var(--ease-out) 1.02s both;
}

/* Right panel */
.nf-aside {
  position: relative;
  grid-area: aside;
  z-index: 3;
}
.nf-side {
  --scale: 1.075;
  position: relative;
  width: 100%;
  height: clamp(104px, 19.5vh, 175px);
  background: ${THEME_COLORS.paperCardAlt};
  border-radius: var(--r-side);
  clip-path: inset(0 0 0 100% round var(--r-side));
}
.nf-side .nf-overlay {
  border-radius: var(--r-side);
}
.nf-side img {
  object-position: center 57%;
  transform: translate3d(calc(var(--mouse-x) * 7px), calc(var(--mouse-y) * 5px), 0) scale(var(--scale));
}
.nf-side:hover {
  --scale: 1.13;
}
.nf-root.is-in .nf-side {
  animation: nf-reveal-side 1.15s var(--ease-reveal) 440ms both;
}

.nf-right-text {
  padding-top: clamp(14px, 3vh, 26px);
}
.nf-heading-mask {
  overflow: hidden;
  padding-bottom: 0.08em;
}
.nf-heading {
  margin: 0;
  font-family: var(--font-sans);
  font-size: clamp(24px, 2.5vw, 42px);
  font-weight: 800;
  line-height: 0.98;
  letter-spacing: -0.045em;
  color: var(--brand-ink);
  transform: translateY(115%);
}
.nf-heading span {
  display: block;
}
.nf-root.is-in .nf-heading {
  animation: nf-rise 900ms var(--ease-out) 810ms both;
}
.nf-body {
  margin: clamp(12px, 2.2vh, 20px) 0 0;
  font-size: clamp(13px, 0.95vw, 15px);
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: -0.01em;
  color: color-mix(in srgb, var(--brand-ink) 80%, transparent);
  opacity: 0;
  transform: translateY(14px);
}
.nf-pillars {
  list-style: none;
  margin: clamp(12px, 2vh, 18px) 0 0;
  padding: 0;
  display: grid;
  gap: 7px;
  opacity: 0;
  transform: translateY(14px);
}
.nf-pillars li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: clamp(12px, 0.86vw, 14px);
  line-height: 1.38;
  color: color-mix(in srgb, var(--brand-ink) 85%, transparent);
}
.nf-pillars li::before {
  content: "";
  width: 5px;
  height: 5px;
  margin-top: 5px;
  flex-shrink: 0;
  background: var(--brand-accent);
  transform: rotate(45deg);
}
.nf-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: clamp(14px, 2.4vh, 22px);
  opacity: 0;
  transform: translateY(14px);
}
.nf-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  background: var(--brand-ink);
  color: var(--brand-cream);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.25s ease, transform 0.25s ease;
}
.nf-btn-primary:hover {
  background: var(--brand-accent);
  transform: translateY(-1px);
}
.nf-btn-ghost {
  display: inline-flex;
  align-items: center;
  padding: 7px 15px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--brand-ink) 22%, transparent);
  color: var(--brand-ink);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
  transition: border-color 0.25s ease, color 0.25s ease;
}
.nf-btn-ghost:hover {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}
.nf-root.is-in .nf-body {
  animation: nf-fade-14 800ms var(--ease-out) 940ms both;
}
.nf-root.is-in .nf-pillars {
  animation: nf-fade-14 800ms var(--ease-out) 1.04s both;
}
.nf-root.is-in .nf-actions {
  animation: nf-fade-14 800ms var(--ease-out) 1.12s both;
}

/* Index */
.nf-index {
  position: absolute;
  right: 2.3%;
  bottom: 3%;
  display: flex;
  align-items: center;
  gap: 9px;
  color: color-mix(in srgb, var(--brand-ink) 50%, transparent);
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(18px);
}
.nf-index::before {
  content: "";
  width: 28px;
  height: 1px;
  background: currentColor;
}
.nf-root.is-in .nf-index {
  animation: nf-fade-18 700ms var(--ease-out) 1.15s both;
}

/* Keyframes */
@keyframes nf-rise {
  from { transform: translateY(115%); }
  to { transform: translateY(0); }
}
@keyframes nf-fade-18 {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes nf-fade-14 {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes nf-reveal-main {
  from { clip-path: inset(0 100% 0 0 round var(--r-main)); }
  to { clip-path: inset(0 0 0 0 round var(--r-main)); }
}
@keyframes nf-reveal-side {
  from { clip-path: inset(0 0 0 100% round var(--r-side)); }
  to { clip-path: inset(0 0 0 0 round var(--r-side)); }
}

/* Tablet */
@media (max-width: 900px) {
  .nf-root {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto;
    grid-template-areas:
      "title title"
      "main main"
      "stats stats"
      "left aside";
    column-gap: 36px;
    padding: 64px 24px 56px;
  }
  .nf-title {
    font-size: clamp(48px, 10vw, 84px);
  }
  .nf-main {
    height: 390px;
  }
  .nf-left,
  .nf-aside {
    margin-top: 44px;
  }
  .nf-copy,
  .nf-body {
    font-size: 14px;
  }
  .nf-pos {
    font-size: 17px;
  }
  .nf-index {
    display: none;
  }
}

/* Mobile */
@media (max-width: 620px) {
  .nf-root {
    --r-main: 27px;
    --r-side: 27px;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "title"
      "main"
      "stats"
      "left"
      "aside";
    padding: 56px 16px 48px;
  }
  .nf-title {
    font-size: clamp(44px, 14vw, 66px);
  }
  .nf-main {
    height: min(70vw, 330px);
    min-height: 0;
  }
  .nf-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .nf-left {
    margin-top: 32px;
  }
  .nf-side {
    height: min(51vw, 245px);
  }
  .nf-heading {
    font-size: clamp(34px, 10vw, 53px);
  }
  .nf-copy,
  .nf-body {
    font-size: 15px;
  }
  .nf-pillars li {
    font-size: 14px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .nf-root *,
  .nf-root *::before {
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
  }
  .nf-figure img {
    transition: none;
  }
}
`;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/** Swap a broken image for the shared fallback (only once, to avoid loops). */
const handleImageError = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.dataset.fallback) return;
  img.dataset.fallback = "1";
  img.src = IMAGES.fallback;
};

export default function About() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Play the entrance sequence when the section scrolls into view.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          root.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    io.observe(root);

    // Subtle cursor parallax: normalized -1..1 from the section centre, written once per frame.
    let raf = 0;
    let x = 0;
    let y = 0;
    const flush = () => {
      raf = 0;
      root.style.setProperty("--mouse-x", x.toFixed(4));
      root.style.setProperty("--mouse-y", y.toFixed(4));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      schedule();
    };
    const onLeave = () => {
      x = 0;
      y = 0;
      schedule();
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section id="about" ref={rootRef} className="nf-root nf-sheet" aria-labelledby="about-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* press-sheet marks: ties this page to the sheets printed in the hero */}
      <div className="nf-press" aria-hidden="true">
        <span className="nf-press-crop l" />
        <span className="nf-press-crop r" />
        <div className="nf-press-bar">
          <span className="nf-press-reg" />
          <span className="nf-press-chips">
            {PRESS_CHIPS.map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
          </span>
          <span className="nf-press-label">SonicPrints · Sheet 05 · About</span>
          <span className="nf-press-reg" />
        </div>
      </div>

      <h2 id="about-title" className="nf-title">
        {TITLE.map((line) => (
          <span key={line} className="nf-title-mask">
            <span className="nf-title-line">{line} </span>
          </span>
        ))}
      </h2>

      <figure className="nf-figure nf-main">
        <img src={IMAGES.main.src} alt={IMAGES.main.alt} onError={handleImageError} draggable={false} />
        <InkImage src={IMAGES.main.src} focusY={0.58} zoom={1.08} />
        <span className="nf-overlay" aria-hidden="true" />
      </figure>

      <div className="nf-stats">
        {STATS.map((s) => (
          <div key={s.label}>
            <span className="nf-stat-val">{s.value}</span>
            <span className="nf-stat-lbl">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="nf-left">
        <p className="nf-copy nf-label">{LABEL}</p>
        <p className="nf-copy nf-pos">{POSITIONING}</p>
        <p className="nf-copy nf-lead">
          <strong>{LEAD.bold}</strong> {LEAD.text}
        </p>
        <p className="nf-copy nf-lead nf-solutions">{SOLUTIONS}</p>
        <p id="about-methods" className="nf-copy nf-lead nf-methods-label">
          {METHODS_LABEL}
        </p>
        <div className="nf-methods" role="group" aria-labelledby="about-methods">
          {METHODS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>

      <aside className="nf-aside">
        <figure className="nf-figure nf-side">
          <img src={IMAGES.side.src} alt={IMAGES.side.alt} onError={handleImageError} draggable={false} />
          <InkImage src={IMAGES.side.src} focusY={0.57} zoom={1.12} />
          <span className="nf-overlay" aria-hidden="true" />
        </figure>
        <div className="nf-right-text">
          <div className="nf-heading-mask">
            <h3 className="nf-heading">
              {HEADING.map((line) => (
                <span key={line}>{line} </span>
              ))}
            </h3>
          </div>
          <p className="nf-body">{BODY}</p>
          <ul className="nf-pillars">
            {PILLARS.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          <div className="nf-actions">
            <Link href="/how-it-works" className="nf-btn-primary">
              How it works →
            </Link>
            <Link href="/contact" className="nf-btn-ghost">
              Get a quote
            </Link>
          </div>
        </div>
      </aside>

      <div className="nf-index" aria-hidden="true">
        {INDEX}
      </div>
    </section>
  );
}
