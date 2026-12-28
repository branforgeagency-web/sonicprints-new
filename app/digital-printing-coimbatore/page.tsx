import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/sections/landing";
import { DIGITAL_PRINTING_FAQS, DIGITAL_PRINTING_HERO, DigitalPrinting } from "@/components/sections/digital-printing";

export const metadata: Metadata = {
  title: `${DIGITAL_PRINTING_HERO.title} | Sonic Prints`,
  description:
    "Looking for reliable digital printing in Coimbatore? Sonic Prints offers business cards, brochures, catalogs, stickers and labels.",
};

export default function DigitalPrintingPage() {
  return (
    <main>
      <FaqJsonLd items={DIGITAL_PRINTING_FAQS.items} />
      <DigitalPrinting />
    </main>
  );
}
