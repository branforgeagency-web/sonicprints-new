"use client";

import { useCallback, useRef, useState } from "react";
import {
  BrandShowcaseScene,
  SHOWCASE_ORDER,
  type MaterialFinish,
  type ShowcaseCategoryId,
  type ShowcaseMode,
  type ShowcaseTelemetry,
} from "@/components/three";
import { MOCKUP_COLORS, THEME_COLORS } from "@/theme";

/* ------------------------------------------------------------------ */
/* Category metadata (matches the 3D prototype)                       */
/* ------------------------------------------------------------------ */

interface ShowcaseCategoryMeta {
  id: ShowcaseCategoryId;
  label: string;
}

const CATEGORY_META: Record<ShowcaseCategoryId, ShowcaseCategoryMeta> = {
  calendar: { id: "calendar", label: "CALENDAR" },
  drinkware: { id: "drinkware", label: "DRINKWARE" },
  packaging: { id: "packaging", label: "PACKAGING" },
  stationery: { id: "stationery", label: "STATIONERY" },
  promo: { id: "promo", label: "PROMO MERCH" },
  stickers: { id: "stickers", label: "STICKERS & LABELS" },
};

const FINISH_PRESETS: { id: MaterialFinish; label: string }[] = [
  { id: "matte", label: "Matte" },
  { id: "gloss", label: "Gloss" },
  { id: "kraft", label: "Eco-Kraft" },
  { id: "engraved", label: "Laser" },
];

const MODES: { id: ShowcaseMode; label: string }[] = [
  { id: "orbital", label: "3D ORBITAL" },
  { id: "explode", label: "EXPLODE VIEW" },
  { id: "material", label: "MATERIAL LAB" },
];

/* ------------------------------------------------------------------ */
/* Minimal crisp SVG icons matching the prototype                     */
/* ------------------------------------------------------------------ */

function CategoryIcon({ id }: { id: ShowcaseCategoryId }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-4 w-4 shrink-0",
    "aria-hidden": true,
  };
  switch (id) {
    case "calendar":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M8 3v4M16 3v4M4 10h16" />
          <path d="M9 14h2M13 14h2M9 17h2" />
        </svg>
      );
    case "drinkware":
      return (
        <svg {...common}>
          <path d="M8 5h8l-1 15H9L8 5Z" />
          <path d="M7 5h10" />
          <path d="M10 3h4v2h-4z" />
        </svg>
      );
    case "packaging":
      return (
        <svg {...common}>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" />
        </svg>
      );
    case "stationery":
      return (
        <svg {...common}>
          <rect x="6" y="3" width="12" height="18" rx="2" />
          <path d="M9 8h6M9 12h6M9 16h4" />
        </svg>
      );
    case "promo":
      return (
        <svg {...common}>
          <path d="M7 7h10l1 13H6L7 7Z" />
          <path d="M9 7V5a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case "stickers":
      return (
        <svg {...common}>
          <path d="M19 13a7 7 0 1 1-6-6.92" />
          <path d="M13 3v6h6" />
        </svg>
      );
  }
}

/** Mini studio preview artwork for the bottom thumbnail carousel. */
function ThumbnailPreview({ id }: { id: ShowcaseCategoryId }) {
  const tileBg = THEME_COLORS.studioTile;
  switch (id) {
    case "calendar":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <path d="M18 35 24 12h16l6 23H18Z" fill={MOCKUP_COLORS.steelDark} />
          <rect x="21" y="12" width="22" height="20" rx="2" fill={MOCKUP_COLORS.paper} />
          <rect x="21" y="12" width="22" height="5" rx="1.5" fill={MOCKUP_COLORS.red} />
          <circle cx="32" cy="24" r="2.2" fill={MOCKUP_COLORS.red} />
        </svg>
      );
    case "drinkware":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <rect x="17" y="18" width="14" height="16" rx="2" fill={MOCKUP_COLORS.paper} />
          <path d="M17 22h-4v8h4" stroke={MOCKUP_COLORS.paper} strokeWidth="2.5" fill="none" />
          <circle cx="24" cy="26" r="3.5" fill={MOCKUP_COLORS.terracotta} />
          <rect x="35" y="10" width="11" height="24" rx="3" fill={MOCKUP_COLORS.aluminium} />
          <rect x="38" y="6" width="5" height="4" rx="1" fill={MOCKUP_COLORS.ink} />
          <rect x="35" y="18" width="11" height="4" fill={MOCKUP_COLORS.blue} />
        </svg>
      );
    case "packaging":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <path d="M16 20 32 14l16 6v14l-16 6-16-6V20Z" fill={MOCKUP_COLORS.kraftPlain} />
          <path d="M16 20 28 8l18 6-14 6-16 0Z" fill={MOCKUP_COLORS.kraftLight} />
          <rect x="34" y="24" width="10" height="5" rx="1" fill={MOCKUP_COLORS.ink} opacity="0.65" />
        </svg>
      );
    case "stationery":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <rect x="14" y="14" width="14" height="20" rx="2" fill={MOCKUP_COLORS.folderBlue} transform="rotate(-10 21 24)" />
          <rect x="25" y="9" width="17" height="25" rx="2.5" fill={MOCKUP_COLORS.leather} />
          <rect x="37" y="9" width="2" height="25" fill={MOCKUP_COLORS.leatherShadow} />
          <rect x="46" y="11" width="2.5" height="22" rx="1" fill={MOCKUP_COLORS.chrome} />
        </svg>
      );
    case "promo":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <path d="M24 14c0-5 16-5 16 0" stroke={MOCKUP_COLORS.canvasDeep} strokeWidth="2.2" fill="none" />
          <rect x="20" y="14" width="24" height="22" rx="2" fill={MOCKUP_COLORS.canvas} />
          <circle cx="32" cy="25" r="4.5" fill={MOCKUP_COLORS.blue} />
        </svg>
      );
    case "stickers":
      return (
        <svg viewBox="0 0 64 44" className="h-full w-full" aria-hidden="true">
          <rect width="64" height="44" rx="4" fill={tileBg} />
          <circle cx="36" cy="21" r="10" fill={MOCKUP_COLORS.paperSoft} />
          <circle cx="36" cy="21" r="4.5" fill={MOCKUP_COLORS.tapeCore} />
          <path d="M36 31c-10 3-18 0-24-4" stroke={MOCKUP_COLORS.paperSoft} strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="28" r="3" fill={MOCKUP_COLORS.skyBlue} />
          <circle cx="29" cy="30" r="2.6" fill={MOCKUP_COLORS.coral} />
        </svg>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Main Section Component                                             */
/* ------------------------------------------------------------------ */

export default function Showcase() {
  const [activeId, setActiveId] = useState<ShowcaseCategoryId>("drinkware");
  const [mode, setMode] = useState<ShowcaseMode>("orbital");
  const [materialFinish, setMaterialFinish] = useState<MaterialFinish>("matte");

  /** Shared mutable yaw reference synced bidirectionally between 3D canvas drag & scrubber. */
  const targetYawRef = useRef(0);
  const scrubberRef = useRef<HTMLInputElement>(null);

  const onTelemetry = useCallback((t: ShowcaseTelemetry) => {
    if (scrubberRef.current && document.activeElement !== scrubberRef.current) {
      scrubberRef.current.value = String(t.rotationDeg);
    }
  }, []);

  const stepCategory = (delta: number) => {
    const idx = SHOWCASE_ORDER.indexOf(activeId);
    const next = SHOWCASE_ORDER[(idx + delta + SHOWCASE_ORDER.length) % SHOWCASE_ORDER.length];
    setActiveId(next);
  };

  const handleScrub = (deg: number) => {
    const currentTurns = Math.floor(targetYawRef.current / (Math.PI * 2));
    targetYawRef.current = currentTurns * Math.PI * 2 + (deg * Math.PI) / 180;
  };

  return (
    <section
      id="showcase"
      aria-label="Interactive 3D Brand Showcase"
      className="relative overflow-hidden border-y border-white/10 bg-[var(--studio-bg)] text-cream"
    >
      {/* Layered emerald & warm-amber studio backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(circle at 54% 44%, color-mix(in srgb, var(--studio-glow) 14%, transparent), transparent 44%)",
            "radial-gradient(ellipse 74% 62% at 54% 44%, color-mix(in srgb, var(--studio-haze) 88%, transparent), color-mix(in srgb, var(--studio-floor-center) 65%, transparent) 46%, transparent 80%)",
            "radial-gradient(circle at 68% 36%, color-mix(in srgb, var(--brand-accent) 28%, transparent), transparent 54%)",
            "linear-gradient(to top, color-mix(in srgb, var(--studio-floor-edge) 58%, transparent) 0%, transparent 34%)",
          ].join(", "),
        }}
      />

      {/* Main Studio Stage Viewport */}
      <div className="relative min-h-[680px] w-full lg:h-svh lg:min-h-[640px] lg:max-h-[960px]">
        {/* Live 3D WebGL Canvas */}
        <div className="absolute inset-0">
          <BrandShowcaseScene
            activeId={activeId}
            mode={mode}
            materialFinish={materialFinish}
            targetYawRef={targetYawRef}
            onTelemetry={onTelemetry}
            onSelectCategory={setActiveId}
          />
        </div>

        {/* Left HUD: Category Selector Rail */}
        <aside
          aria-label="Product categories"
          className="relative z-20 flex gap-2 overflow-x-auto px-4 pt-4 pb-2 lg:absolute lg:top-1/2 lg:left-6 lg:w-[220px] lg:-translate-y-1/2 lg:flex-col lg:overflow-visible lg:p-0"
        >
          {SHOWCASE_ORDER.map((id) => {
            const meta = CATEGORY_META[id];
            const selected = id === activeId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveId(id)}
                aria-pressed={selected}
                className={`flex shrink-0 items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left font-mono text-[11px] tracking-[0.12em] uppercase backdrop-blur-md transition-all duration-300 ${
                  selected
                    ? "border-[var(--studio-glow)]/75 bg-[var(--studio-glow)]/[0.12] text-cream shadow-[0_0_24px_-6px_color-mix(in_srgb,var(--brand-accent)_55%,transparent)]"
                    : "border-cream/15 bg-[var(--studio-surface)]/65 text-cream/70 hover:border-cream/35 hover:bg-white/[0.06] hover:text-cream"
                }`}
              >
                <span className={selected ? "text-[var(--studio-glow)]" : "text-cream/60"}>
                  <CategoryIcon id={id} />
                </span>
                <span className="whitespace-nowrap">{meta.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Bottom HUD Bar: Interactive Modes | Scrubber + Thumbnails */}
        <div className="relative z-20 mt-4 flex flex-col items-center gap-4 px-4 pb-5 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-5 lg:mt-0 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-end lg:px-6 lg:pb-0">
          {/* Bottom-Left: Interactive Modes */}
          <div className="pointer-events-auto w-full justify-self-start rounded-xl border border-cream/15 bg-[var(--studio-surface)]/75 px-3.5 py-2.5 backdrop-blur-md lg:w-auto">
            <p className="font-mono text-[10px] tracking-[0.14em] text-cream/55 uppercase">
              INTERACTIVE MODES:
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
              {MODES.map((m, idx) => (
                <span key={m.id} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span className="text-cream/25">/</span>}
                  <button
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`rounded px-1.5 py-0.5 transition-colors ${
                      mode === m.id
                        ? "bg-accent/25 font-semibold text-[var(--studio-glow)]"
                        : "text-cream/75 hover:text-cream"
                    }`}
                  >
                    {m.label}
                  </button>
                </span>
              ))}
            </div>

            {mode === "material" && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-cream/10 pt-2">
                {FINISH_PRESETS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMaterialFinish(f.id)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase transition-colors ${
                      materialFinish === f.id
                        ? "border-[var(--studio-glow)] bg-accent/25 text-cream"
                        : "border-cream/15 bg-white/[0.03] text-cream/65 hover:text-cream"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bottom-Center: Rotation Scrubber & Category Thumbnail Carousel */}
          <div className="pointer-events-auto flex flex-col items-center gap-2.5 justify-self-center">
            <div className="flex w-[260px] flex-col items-center gap-1.5 sm:w-[320px]">
              <input
                ref={scrubberRef}
                type="range"
                min={0}
                max={359}
                defaultValue={0}
                aria-label="Rotate 3D showcase"
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="h-[2px] w-full cursor-pointer appearance-none rounded-full bg-cream/25 accent-[var(--studio-glow)]"
              />
              <span className="font-mono text-[10px] tracking-[0.2em] text-cream/55 uppercase">
                DRAG TO ROTATE • SCROLL TO EXPLORE
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepCategory(-1)}
                aria-label="Previous category"
                className="grid h-10 w-8 place-items-center rounded-lg border border-cream/15 bg-[var(--studio-surface)]/75 text-cream/75 backdrop-blur-md transition-colors hover:border-cream/40 hover:text-cream"
              >
                ‹
              </button>

              <div className="flex items-center gap-2">
                {SHOWCASE_ORDER.map((id) => {
                  const selected = id === activeId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveId(id)}
                      aria-label={`Focus ${CATEGORY_META[id].label}`}
                      className={`h-12 w-16 overflow-hidden rounded-lg border transition-all duration-300 sm:h-13 sm:w-20 ${
                        selected
                          ? "scale-105 border-[var(--studio-glow)] ring-1 ring-[var(--studio-glow)]/40"
                          : "border-cream/15 opacity-70 hover:border-cream/40 hover:opacity-100"
                      }`}
                    >
                      <ThumbnailPreview id={id} />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepCategory(1)}
                aria-label="Next category"
                className="grid h-10 w-8 place-items-center rounded-lg border border-cream/15 bg-[var(--studio-surface)]/75 text-cream/75 backdrop-blur-md transition-colors hover:border-cream/40 hover:text-cream"
              >
                ›
              </button>
            </div>
          </div>

          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
