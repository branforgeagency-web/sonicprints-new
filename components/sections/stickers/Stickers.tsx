import {
  Heading,
  ItemGrid,
  LandingClose,
  LandingFaq,
  LandingHero,
  OptionTable,
  PHOTOS,
  Section,
  SpecList,
  SplitText,
  Statement,
  Topic,
} from "@/components/sections/landing";
import { BULK, BUSINESSES, CHOOSING, CLOSE, FAQS, HERO, LABELS, ORDER, PROOF, TRANSPARENT, WATERPROOF, WHERE } from "./content";

/** SEO landing page: Sticker Printing Coimbatore. All text comes from `content.ts`. */
export default function Stickers() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.stickers} />

      <Topic topic={BUSINESSES} ground="white" photo={PHOTOS.sticker} />
      <Topic topic={LABELS} ground="cream" photo={PHOTOS.label} flip />
      <Topic topic={WATERPROOF} ground="white" />

      <Section ground="cream">
        <SplitText {...TRANSPARENT} />
      </Section>

      <Section>
        <SplitText {...WHERE} />
      </Section>

      <Section ground="cream">
        <SplitText title={CHOOSING.title} paragraphs={[CHOOSING.text]} />
        <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-20">
          <OptionTable columns={CHOOSING.columns} rows={CHOOSING.rows} />
          <SpecList items={CHOOSING.items} />
        </div>
      </Section>

      <Statement {...PROOF} spaced />

      <Section ground="cream">
        <SplitText {...BULK} />
      </Section>

      <Section ground="ink">
        <Heading title={ORDER.title} />
        <ItemGrid items={ORDER.steps.map((title) => ({ title }))} cols={3} number="plain" dark />
        <div className="mt-16 grid gap-8 lg:grid-cols-2 lg:gap-20">
          <h3 className="text-[clamp(24px,2.4vw,36px)] leading-tight font-semibold tracking-[-0.03em]">{ORDER.tipsTitle}</h3>
          <ul className="border-t border-current/15">
            {ORDER.tips.map((t) => (
              <li key={t} className="border-b border-current/15 py-4 leading-relaxed text-current/80">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <LandingFaq {...FAQS} numbered={false} />
      <LandingClose {...CLOSE} />
    </>
  );
}
