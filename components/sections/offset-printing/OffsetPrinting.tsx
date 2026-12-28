import { Heading, ItemGrid, LandingClose, LandingFaq, LandingHero, PHOTOS, PhotoGrid, Section, SpecList, SplitText, Statement } from "@/components/sections/landing";
import { BENEFITS, BUSINESS, CLOSE, DECIDE, FAQS, HERO, SERVICES, STEPS, WHO, WHY } from "./content";

/** SEO landing page: Offset Printing in Coimbatore. All text comes from `content.ts`. */
export default function OffsetPrinting() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.offset} />

      <Section>
        <SplitText {...BUSINESS} />
      </Section>

      <Section>
        <Heading title={SERVICES.title} lead={SERVICES.lead} />
        <PhotoGrid
          items={SERVICES.items}
          photos={[PHOTOS.brochure, PHOTOS.catalogue, PHOTOS.leaflet, PHOTOS.profile, PHOTOS.booklet, PHOTOS.poster]}
        />
      </Section>

      <Section ground="cream">
        <SplitText title={BENEFITS.title} paragraphs={[BENEFITS.lead]} />
        <ItemGrid items={BENEFITS.items} cols={4} />
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <Heading title={DECIDE.title} />
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/75 md:text-lg">{DECIDE.text}</p>
          </div>
          <SpecList items={DECIDE.items} />
        </div>
      </Section>

      <Section ground="cream">
        <Heading title={WHY.title} lead={WHY.lead} />
        <ItemGrid items={WHY.items} cols={3} />
      </Section>

      <Statement {...WHO} spaced />

      <Section ground="ink">
        <Heading title={STEPS.title} lead={STEPS.lead} />
        <ItemGrid items={STEPS.items} cols={5} number="step" dark />
      </Section>

      <LandingFaq {...FAQS} />
      <LandingClose {...CLOSE} />
    </>
  );
}
