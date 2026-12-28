/* eslint-disable @next/next/no-img-element */

import type { ReactNode } from "react";
import { Reveal } from "@/components/ui";
import { Heading, PAD } from "./parts";
import type { Photo } from "./photos";

export interface Item {
  title: string;
  text?: string;
}

const COLS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 xl:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
} as const;

const GROUND = { white: "bg-white text-ink", cream: "bg-cream text-ink", ink: "bg-ink text-cream" } as const;

export function Section({ ground = "white", id, children }: { ground?: keyof typeof GROUND; id?: string; children: ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-20 ${GROUND[ground]} ${PAD}`}>
      {children}
    </section>
  );
}

/** Headline on the left, copy on the right. */
export function SplitText({ title, lead, paragraphs }: { title: string; lead?: string; paragraphs: readonly string[] }) {
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-20">
      <Heading title={title} lead={lead} />
      <Reveal delay={80} className="flex max-w-2xl flex-col gap-5 text-base leading-relaxed text-current/75 md:text-lg">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </Reveal>
    </div>
  );
}

/** One statement, set large on the brand colour. */
export function Statement({ title, text, spaced = false }: { title: string; text: string | readonly string[]; /** Add space above, when the section before is not white. */ spaced?: boolean }) {
  return (
    <section className={`site-gutter bg-white pb-[clamp(56px,6.5vw,104px)] ${spaced ? "pt-[clamp(56px,6.5vw,104px)]" : ""}`}>
      <div className="grid gap-8 rounded-[clamp(24px,3vw,40px)] bg-accent p-[clamp(28px,5vw,80px)] text-cream lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <Heading title={title} />
        <Reveal delay={80} className="flex flex-col gap-5 text-[clamp(18px,1.6vw,24px)] leading-[1.5]">
          {(typeof text === "string" ? [text] : text).map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/** Services as large photos with a title and text underneath. Seven items run 3 + 4, others in threes. */
export function PhotoGrid({ items, photos }: { items: readonly Item[]; photos: readonly Photo[] }) {
  const seven = items.length === 7;
  return (
    <ul className="mt-12 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-12">
      {items.map((item, i) => (
        <Reveal
          as="li"
          key={item.title}
          delay={(i % 3) * 80}
          y={24}
          className={`group ${seven && i > 2 ? "lg:col-span-3" : "lg:col-span-4"} ${seven && i === 6 ? "sm:max-lg:col-span-2" : ""}`}
        >
          <div className="aspect-[4/3] overflow-hidden rounded-[24px] bg-cream">
            <img
              src={photos[i].src}
              alt={photos[i].alt}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none"
            />
          </div>
          <h3 className="mt-6 text-[clamp(20px,1.7vw,26px)] leading-snug font-semibold tracking-[-0.025em]">{item.title}</h3>
          <p className="mt-2 leading-relaxed text-current/70">{item.text}</p>
        </Reveal>
      ))}
    </ul>
  );
}

const TILE_NUMBER = "block text-[clamp(44px,4vw,64px)] leading-none font-bold tracking-[-0.05em] text-accent";

/** Tiles that lift on hover. `number` adds "1. " or "01. " above the title; "plain" is decorative only. */
export function ItemGrid({ items, cols, number, dark = false }: { items: readonly Item[]; cols: keyof typeof COLS; number?: "inline" | "step" | "plain"; dark?: boolean }) {
  const List = number ? "ol" : "ul";
  const tile = dark ? "bg-cream/[0.07] hover:bg-cream/[0.12]" : "bg-white hover:shadow-[0_30px_60px_-36px_color-mix(in_srgb,var(--brand-ink)_55%,transparent)]";
  return (
    <List className={`mt-12 grid gap-4 lg:mt-14 ${COLS[cols]}`}>
      {items.map((item, i) => (
        <Reveal as="li" key={item.title} delay={(i % 4) * 70} y={24}>
          <div
            className={`flex h-full flex-col rounded-[24px] p-7 transition-[transform,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 motion-reduce:transition-none sm:p-8 ${tile}`}
          >
            <h3 className="text-xl leading-snug font-semibold tracking-[-0.02em]">
              {number && (
                <span aria-hidden={number === "plain" || undefined} className={`mb-10 ${TILE_NUMBER}`}>
                  {number === "step" ? `${String(i + 1).padStart(2, "0")}. ` : number === "inline" ? `${i + 1}. ` : i + 1}
                </span>
              )}
              {item.title}
            </h3>
            {item.text && <p className="mt-3 leading-relaxed text-current/70">{item.text}</p>}
          </div>
        </Reveal>
      ))}
    </List>
  );
}

/** Two-column comparison table. */
export function OptionTable({ columns, rows }: { columns: readonly string[]; rows: readonly (readonly [string, string])[] }) {
  return (
    <table className="w-full self-start text-left">
      <thead>
        <tr className="border-b border-current">
          {columns.map((c) => (
            <th key={c} scope="col" className="pr-4 pb-4 font-semibold">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([item, options]) => (
          <tr key={item} className="border-b border-current/15 align-top">
            <th scope="row" className="w-[42%] py-5 pr-4 font-semibold">
              {item}
            </th>
            <td className="py-5 leading-relaxed text-current/70">{options}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Term and description rows. */
export function SpecList({ items }: { items: readonly Item[] }) {
  return (
    <dl className="border-t border-current/15">
      {items.map((d) => (
        <div key={d.title} className="grid gap-1.5 border-b border-current/15 py-5 sm:grid-cols-[1fr_1.5fr] sm:gap-8">
          <dt className="font-semibold">{d.title}</dt>
          <dd className="leading-relaxed text-current/70">{d.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface TopicItem {
  /** Bold label in front of the text, e.g. "A4 (210 × 297 mm):". */
  term?: string;
  text: string;
}

export interface TopicContent {
  id: string;
  title: string;
  intro: string[];
  listTitle?: string;
  items: TopicItem[];
  outro: string[];
}

/** Heading and intro on the left; checklist and closing advice on the right. */
export function Topic({ topic, ground, photo, flip = false }: { topic: TopicContent; ground: "white" | "cream"; photo?: Photo; flip?: boolean }) {
  return (
    <Section id={topic.id} ground={ground}>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
        <div className={flip ? "lg:order-2" : ""}>
          <Heading title={topic.title} />
          <div className="mt-5 flex max-w-xl flex-col gap-4 text-base leading-relaxed text-current/75 md:text-lg">
            {topic.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {photo && (
            <Reveal delay={80} className="mt-10 aspect-[4/3] overflow-hidden rounded-[24px]">
              <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
            </Reveal>
          )}
        </div>
        <div className={photo ? "lg:self-center" : ""}>
          {topic.listTitle && <h3 className="mb-4 text-xl font-semibold tracking-[-0.02em]">{topic.listTitle}</h3>}
          <ul className="border-t border-current/15">
            {topic.items.map((item) => (
              <li key={item.text} className="border-b border-current/15 py-4 leading-relaxed text-current/80">
                {item.term && <strong className="font-semibold">{item.term} </strong>}
                {item.text}
              </li>
            ))}
          </ul>
          {topic.outro.map((p) => (
            <p key={p} className="mt-6 leading-relaxed text-current/75">
              {p}
            </p>
          ))}
        </div>
      </div>
    </Section>
  );
}
