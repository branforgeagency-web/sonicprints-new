import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/sections/landing";
import { PRINTING_PRESS_FAQS, PRINTING_PRESS_SEO, PrintingPress } from "@/components/sections/printing-press";

export const metadata: Metadata = {
  title: PRINTING_PRESS_SEO.title,
  description: PRINTING_PRESS_SEO.description,
};

export default function PrintingPressPage() {
  return (
    <main>
      <FaqJsonLd items={PRINTING_PRESS_FAQS.items} />
      <PrintingPress />
    </main>
  );
}
