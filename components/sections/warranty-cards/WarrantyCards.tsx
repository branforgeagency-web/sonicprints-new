import { Heading, ItemGrid, LandingClose, LandingFaq, LandingHero, OptionTable, PHOTOS, Section, SpecList, SplitText, Topic } from "@/components/sections/landing";
import { BULK, CHOOSING, CLOSE, FAQS, GUARANTEE, HERO, INDUSTRIES, MANUALS, ORDER, WARRANTY } from "./content";

const BODY = "leading-relaxed text-current/75";

/** SEO landing page: Warranty Card Printing Service in Coimbatore. All text comes from `content.ts`. */
export default function WarrantyCards() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.warranty} />

      <Topic topic={WARRANTY} ground="cream" />

      <Section>
        <SplitText {...GUARANTEE} />
      </Section>

      <Section ground="cream">
        <SplitText {...MANUALS} />
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Heading title={INDUSTRIES.title} />
          <SpecList items={INDUSTRIES.items} />
        </div>
      </Section>

      <Section ground="cream">
        <SplitText title={CHOOSING.title} paragraphs={[CHOOSING.text]} />
        <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-20">
          <OptionTable columns={CHOOSING.columns} rows={CHOOSING.rows} />
          <div>
            <SpecList items={CHOOSING.items} />
            <p className={`mt-6 ${BODY}`}>{CHOOSING.note}</p>
          </div>
        </div>
      </Section>

      <Section>
        <SplitText {...BULK} />
      </Section>

      <Section ground="ink">
        <Heading title={ORDER.title} />
        <ItemGrid items={ORDER.steps.map((title) => ({ title }))} cols={3} number="plain" dark />
        <p className={`mt-12 md:text-lg ${BODY}`}>{ORDER.note}</p>
      </Section>

      <LandingFaq {...FAQS} numbered={false} />
      <LandingClose {...CLOSE} />
    </>
  );
}
