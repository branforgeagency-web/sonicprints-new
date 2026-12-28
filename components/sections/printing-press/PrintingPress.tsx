import { Heading, ItemGrid, LandingClose, LandingFaq, LandingHero, PHOTOS, Section, Topic } from "@/components/sections/landing";
import { CLOSE, FAQS, FILES, FORMATS, HERO, ORDER, PRICE, PRODUCTS, WHY } from "./content";

/** One photo per format guide, in the same order as PRODUCTS. */
const TOPIC_PHOTOS = [PHOTOS.catalogue, PHOTOS.brochure, PHOTOS.booklet, PHOTOS.leaflet];

/** SEO landing page: Printing Press in Coimbatore. All text comes from `content.ts`. */
export default function PrintingPress() {
  return (
    <>
      <LandingHero {...HERO} photo={PHOTOS.press} />

      {/* Format comparison — stacks into blocks on phones */}
      <Section>
        <Heading title={FORMATS.title} />
        <table className="mt-10 w-full text-left max-sm:block">
          <thead className="max-sm:sr-only">
            <tr className="border-b border-ink">
              {FORMATS.columns.map((c) => (
                <th key={c} scope="col" className="py-4 pr-6 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-sm:block">
            {FORMATS.rows.map(({ id, cells: [format, bestFor, when] }) => (
              <tr key={id} className="border-b border-ink/15 max-sm:block max-sm:py-5">
                <th scope="row" className="py-5 pr-6 text-xl font-semibold tracking-[-0.02em] max-sm:block max-sm:py-0">
                  <a href={`#${id}`} className="transition-colors hover:text-accent">
                    {format}
                  </a>
                </th>
                {[bestFor, when].map((text, i) => (
                  <td
                    key={text}
                    data-label={FORMATS.columns[i + 1]}
                    className="py-5 pr-6 leading-relaxed text-ink/75 max-sm:mt-3 max-sm:block max-sm:p-0 max-sm:before:block max-sm:before:text-sm max-sm:before:font-semibold max-sm:before:text-ink max-sm:before:content-[attr(data-label)]"
                  >
                    {text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-8 max-w-3xl leading-relaxed text-ink/75">{FORMATS.note}</p>
      </Section>

      {[...PRODUCTS, PRICE, FILES].map((topic, i) => (
        <Topic key={topic.id} topic={topic} ground={i % 2 === 0 ? "cream" : "white"} photo={TOPIC_PHOTOS[i]} flip={i % 2 === 1} />
      ))}

      <Section ground="cream">
        <Heading title={WHY.title} />
        <ItemGrid items={WHY.items.map((w) => ({ title: w.term, text: w.text }))} cols={4} />
        <div className="mt-12 grid gap-5 text-base leading-relaxed text-ink/75 md:text-lg lg:grid-cols-2 lg:gap-20">
          {WHY.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </Section>

      <Section ground="ink">
        <Heading title={ORDER.title} />
        <ItemGrid items={ORDER.steps.map((title) => ({ title }))} cols={3} number="plain" dark />
      </Section>

      <LandingFaq {...FAQS} numbered={false} />
      <LandingClose {...CLOSE} />
    </>
  );
}
