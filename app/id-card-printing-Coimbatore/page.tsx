import type { Metadata } from "next";
import { ID_CARD_FAQS, ID_CARD_SEO, IdCards } from "@/components/sections/id-cards";
import { FaqJsonLd } from "@/components/sections/landing";

export const metadata: Metadata = {
  title: ID_CARD_SEO.title,
  description: ID_CARD_SEO.description,
};

export default function IdCardPage() {
  return (
    <main>
      <FaqJsonLd items={ID_CARD_FAQS.items} />
      <IdCards />
    </main>
  );
}
