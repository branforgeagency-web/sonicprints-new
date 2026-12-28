import type { Metadata } from "next";
import { FaqJsonLd } from "@/components/sections/landing";
import { STICKER_FAQS, STICKER_SEO, Stickers } from "@/components/sections/stickers";

export const metadata: Metadata = {
  title: STICKER_SEO.title,
  description: STICKER_SEO.description,
};

export default function StickerPrintingPage() {
  return (
    <main>
      <FaqJsonLd items={STICKER_FAQS.items} />
      <Stickers />
    </main>
  );
}
