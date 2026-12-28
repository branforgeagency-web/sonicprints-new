import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/sections/landing";
import { WARRANTY_FAQS, WARRANTY_SEO, WarrantyCards } from "@/components/sections/warranty-cards";

export const metadata: Metadata = {
  title: WARRANTY_SEO.title,
  description: WARRANTY_SEO.description,
};

export default function WarrantyCardPage() {
  return (
    <main>
      <FaqJsonLd items={WARRANTY_FAQS.items} />
      <WarrantyCards />
    </main>
  );
}
