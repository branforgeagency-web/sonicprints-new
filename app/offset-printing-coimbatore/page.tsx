import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/sections/landing";
import { OFFSET_PRINTING_FAQS, OFFSET_PRINTING_HERO, OffsetPrinting } from "@/components/sections/offset-printing";

export const metadata: Metadata = {
  title: `${OFFSET_PRINTING_HERO.title} | Sonic Prints`,
  description:
    "Looking for reliable offset printing in Coimbatore? Sonic Prints offers bulk brochure, catalogue and pamphlet printing for businesses.",
};

export default function OffsetPrintingPage() {
  return (
    <main>
      <FaqJsonLd items={OFFSET_PRINTING_FAQS.items} />
      <OffsetPrinting />
    </main>
  );
}
