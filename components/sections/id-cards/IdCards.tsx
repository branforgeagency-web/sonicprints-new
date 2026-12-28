import { Heading, ItemGrid, LandingClose, LandingFaq, LandingHero, PHOTOS, Section, SpecList, SplitText, Topic } from "@/components/sections/landing";
import { BULK, CLOSE, FAQS, HERO, OPTIONS, ORGANISATIONS, PREPARE, PRICE, STEPS } from "./content";

const BODY = "leading-relaxed text-current/75";

/** SEO landing page: ID Card & Lanyard Printing in Coimbatore. All text comes from `content.ts`. */
export default function IdCards() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.idCards} compact />

      <Topic topic={ORGANISATIONS} ground="cream" />

      <Section>
        <SplitText title={OPTIONS.title} paragraphs={[OPTIONS.text]} />
        <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
          {OPTIONS.groups.map((g) => (
            <div key={g.title}>
              <h3 className="text-2xl font-semibold tracking-[-0.025em]">{g.title}</h3>
              <div className={`mt-3 mb-6 flex flex-col gap-3 ${BODY}`}>
                {g.intro.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <SpecList items={g.items} />
              {g.outro.map((p) => (
                <p key={p} className={`mt-6 ${BODY}`}>
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      </Section>

      <Section ground="cream">
        <SplitText {...PREPARE} />
      </Section>

      <Section>
        <SplitText {...BULK} />
      </Section>

      <Topic topic={PRICE} ground="cream" />

      <Section ground="ink">
        <Heading title={STEPS.title} />
        <ItemGrid items={STEPS.items} cols={3} number="plain" dark />
        <div className={`mt-12 grid gap-5 md:text-lg lg:grid-cols-2 lg:gap-20 ${BODY}`}>
          {STEPS.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </Section>

      <LandingFaq {...FAQS} />
      <LandingClose {...CLOSE} />
    </>
  );
}
