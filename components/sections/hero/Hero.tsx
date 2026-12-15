import localFont from "next/font/local";
import { PressScene } from "@/components/three";
import HeroCopy from "./HeroCopy";
import HeroStage from "./HeroStage";

// Poppins is used on the hero only; the rest of the site uses Roboto.
const poppins = localFont({
  src: [
    { path: "../../../app/public/fonts/Poppins/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../app/public/fonts/Poppins/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../../app/public/fonts/Poppins/Poppins-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
  // Fixed family name so the hero's canvas can reference "Poppins" directly.
  declarations: [{ prop: "font-family", value: "Poppins" }],
  variable: "--font-poppins",
  display: "swap",
});

/**
 * Immersive hero: a pinned WebGL stage. Paper runs through a press; scrolling glides the camera down onto
 * the fresh print, the copy drifts away, and the frame settles into the About section's paper.
 */
export default function Hero() {
  return (
    <HeroStage className={`font-[family-name:var(--font-poppins)] ${poppins.variable}`}>
      <PressScene />
      <div
        aria-hidden="true"
        className="hero-scrim pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--brand-ink)_95%,transparent)_25%,transparent_65%)] md:bg-[radial-gradient(ellipse_at_left,color-mix(in_srgb,var(--brand-ink)_85%,transparent),transparent_60%)]"
      />
      <div className="hero-copy absolute inset-0">
        <HeroCopy />
      </div>
      <div aria-hidden="true" className="hero-hint pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2">
        <div className="flex animate-[hero-rise_1s_cubic-bezier(0.22,1,0.36,1)_1.2s_both] flex-col items-center gap-3 font-mono text-[10px] tracking-[0.3em] text-cream/55 uppercase">
          Scroll to dive in
          <span className="relative h-10 w-px overflow-hidden bg-cream/15">
            <span className="hero-hint-dot absolute inset-x-0 top-0 h-3 bg-accent" />
          </span>
        </div>
      </div>
    </HeroStage>
  );
}
