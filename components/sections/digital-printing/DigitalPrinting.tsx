import { Heading, ItemGrid, LandingClose, LandingFaq, LandingHero, PHOTOS, PhotoGrid, Section, SpecList, SplitText, Statement } from "@/components/sections/landing";
import { AUDIENCE, FAQS, HERO, LOCAL, READY, SERVICES, SOLUTIONS, STEPS, WHY } from "./content";

/** SEO landing page: Digital Printing Service in Coimbatore. All text comes from `content.ts`. */
export default function DigitalPrinting() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.digital} />

      <Section>
        <SplitText {...SOLUTIONS} />
      </Section>

      <Section>
        <Heading title={SERVICES.title} lead={SERVICES.lead} />
        <PhotoGrid
          items={SERVICES.items}
          photos={[PHOTOS.card, PHOTOS.brochure, PHOTOS.catalogue, PHOTOS.leaflet, PHOTOS.sticker, PHOTOS.label, PHOTOS.poster]}
        />
      </Section>

      <Statement {...LOCAL} />

      <Section ground="cream">
        <Heading title={WHY.title} lead={WHY.lead} />
        <ItemGrid items={WHY.items} cols={3} number="inline" />
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Heading title={AUDIENCE.title} lead={AUDIENCE.lead} />
          <SpecList items={AUDIENCE.items} />
        </div>
      </Section>

      <Section ground="ink">
        <Heading title={STEPS.title} lead={STEPS.lead} />
        <ItemGrid items={STEPS.items} cols={4} number="step" dark />
      </Section>

      <LandingFaq {...FAQS} />
      <LandingClose {...READY} />
    </>
  );
}
