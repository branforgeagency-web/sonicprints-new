/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/ui";
import { mapsEmbed, mapsLink } from "@/lib/site";
import type { Photo } from "./photos";

/* ------------------------------------------------------------------ */
/* Shared pieces for the SEO landing pages (digital / offset printing) */
/* ------------------------------------------------------------------ */

/** Phone number supplied for the landing pages. */
export const PHONE = { label: "093845 56755", href: "tel:+919384556755" } as const;

export const VISIT = {
  title: "Visit Sonic Prints in Coimbatore",
  company: "Sonic Prints India Pvt. Ltd.",
  address: "Jay Enclave, 1086, 3rd Street, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu – 641012.",
  cta: "Get Directions",
} as const;

export interface FaqEntry {
  q: string;
  a: string;
}

export const PAD = "site-gutter py-[clamp(56px,6.5vw,104px)]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const BTN = `inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-center font-medium transition-colors duration-300 ${FOCUS}`;

export function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <Reveal y={16}>
      <h2 className="max-w-3xl text-[clamp(30px,3.9vw,58px)] leading-[1.04] font-bold tracking-[-0.04em] text-balance">{title}</h2>
      {lead && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-current/70">{lead}</p>}
    </Reveal>
  );
}

function QuoteLink({ children, className }: { children: ReactNode; className: string }) {
  return (
    <Link href="/contact" className={`${BTN} ${className}`}>
      {children}
    </Link>
  );
}

function CallLink({ className, label = `Call ${PHONE.label}` }: { className: string; label?: string }) {
  return (
    <a href={PHONE.href} className={`${BTN} ${className}`}>
      {label}
    </a>
  );
}

interface HeroProps {
  title: string;
  /** Line above the text; without it the headline is treated as a long one and set smaller. */
  lead?: string;
  text: string | readonly string[];
  cta: string;
  callLabel?: string;
  photo: Photo;
  /** Use the smaller headline size even though there is a lead. */
  compact?: boolean;
}

export function LandingHero({ title, lead, text, cta, callLabel, photo, compact = !lead }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-cream text-ink">
      <div className="site-gutter flex flex-col justify-center pt-28 pb-10 lg:min-h-[clamp(640px,90svh,820px)] lg:pt-32 lg:pb-16">
        <div className="lg:w-[41%]">
          <h1 className={`leading-[1.03] font-bold tracking-[-0.045em] text-balance ${compact ? "text-[clamp(34px,3.7vw,60px)]" : "text-[clamp(40px,5vw,80px)]"}`}>
            {title}
          </h1>
          {lead && <p className="mt-6 max-w-xl text-xl leading-snug font-medium">{lead}</p>}
          {(typeof text === "string" ? [text] : text).map((p) => (
            <p key={p} className="mt-5 max-w-xl text-base leading-relaxed text-ink/75 md:text-lg">
              {p}
            </p>
          ))}
          <div className="mt-8 flex flex-wrap gap-3">
            <QuoteLink className="bg-accent text-cream hover:bg-ink">{cta}</QuoteLink>
            <CallLink className="border border-ink/25 hover:border-ink hover:bg-ink hover:text-cream" label={callLabel} />
          </div>
        </div>
      </div>
      {/* Photo runs to the edge of the screen on desktop */}
      <div className="relative mx-4 mb-4 aspect-[4/3] overflow-hidden rounded-[24px] sm:mx-6 sm:mb-6 lg:absolute lg:inset-y-0 lg:right-0 lg:m-0 lg:aspect-auto lg:w-[55%] lg:rounded-none lg:rounded-bl-[72px]">
        <img
          src={photo.src}
          alt={photo.alt}
          fetchPriority="high"
          className="h-full w-full animate-[landing-photo_1.6s_cubic-bezier(0.22,1,0.36,1)_both] object-cover motion-reduce:animate-none"
        />
      </div>
    </section>
  );
}

/** Native <details>, so every answer is in the page HTML. */
export function LandingFaq({ title, items, numbered = true }: { title: string; items: readonly FaqEntry[]; numbered?: boolean }) {
  return (
    <section className={`bg-cream text-ink ${PAD}`}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <Heading title={title} />
        <div className="border-t border-ink/15">
          {items.map((f, i) => (
            <details key={f.q} open={i === 0} className="group border-b border-ink/15">
              <summary className={`flex cursor-pointer list-none items-start gap-5 py-6 [&::-webkit-details-marker]:hidden ${FOCUS}`}>
                <h3 className="flex-1 text-lg leading-snug font-semibold tracking-[-0.02em] transition-colors group-open:text-accent group-hover:text-accent sm:text-xl">
                  {numbered && `${i + 1}. `}
                  {f.q}
                </h3>
                <span aria-hidden="true" className="text-2xl leading-none font-light transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-7 leading-relaxed text-ink/70">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

interface CloseProps {
  title: string;
  paragraphs: readonly string[];
  /** Label of the quote button; omit to leave it out. */
  cta?: string;
  callLabel?: string;
  /** wa.me link for a WhatsApp button. */
  whatsapp?: string;
  whatsappLabel?: string;
  /** Also list the phone number and WhatsApp link under the address. */
  showContacts?: boolean;
  /** Replaces the standard address heading ("" for none); the phone line is then left out too. */
  visitTitle?: string;
}

/** Closing call-to-action next to the shop's map and address. */
export function LandingClose({ title, paragraphs, cta, callLabel, whatsapp, whatsappLabel = "WhatsApp", showContacts = false, visitTitle }: CloseProps) {
  return (
    <section className="bg-cream site-gutter pb-[clamp(64px,8vw,120px)] text-ink">
      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal className="flex flex-col justify-between gap-12 rounded-[24px] bg-ink p-[clamp(28px,4vw,56px)] text-cream">
          <div>
            <h2 className="text-[clamp(30px,3.6vw,52px)] leading-[1.05] font-bold tracking-[-0.04em]">{title}</h2>
            {paragraphs.map((p) => (
              <p key={p} className="mt-5 max-w-xl text-lg leading-relaxed text-cream/80">
                {p}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <CallLink className="bg-accent text-cream hover:bg-cream hover:text-ink" label={callLabel} />
            {cta && <QuoteLink className="border border-cream/40 hover:bg-cream hover:text-ink">{cta}</QuoteLink>}
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${BTN} border border-cream/40 hover:bg-cream hover:text-ink`}>
                {whatsappLabel}
              </a>
            )}
          </div>
        </Reveal>

        <Reveal delay={100} className="flex flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-ink/[0.06]">
          <iframe
            src={mapsEmbed}
            title="Map showing Sonic Prints in Gandhipuram, Coimbatore"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-56 w-full border-0 grayscale"
          />
          <div className="p-[clamp(28px,3vw,44px)]">
            {visitTitle !== "" && (
              <h2 className="text-[clamp(24px,2.2vw,32px)] leading-[1.1] font-bold tracking-[-0.03em]">{visitTitle ?? VISIT.title}</h2>
            )}
            <address className={`leading-relaxed text-ink/75 not-italic ${visitTitle === "" ? "" : "mt-5"}`}>
              <strong className={`block text-ink ${visitTitle === "" ? "mb-3 text-2xl font-bold tracking-[-0.03em]" : "font-semibold"}`}>{VISIT.company}</strong>
              {VISIT.address}
              {visitTitle === undefined && (
                <span className="mt-2 block">
                  Phone:{" "}
                  <a href={PHONE.href} className="font-semibold text-ink hover:text-accent">
                    {PHONE.label}
                  </a>
                </span>
              )}
              {showContacts && (
                <span className="mt-3 block">
                  Call:{" "}
                  <a href={PHONE.href} className="font-semibold text-ink hover:text-accent">
                    {PHONE.label}
                  </a>
                  <br />
                  WhatsApp:{" "}
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:text-accent">
                    {whatsapp}
                  </a>
                </span>
              )}
            </address>
            <a href={mapsLink} target="_blank" rel="noopener noreferrer" className={`${BTN} mt-7 bg-ink text-cream hover:bg-accent`}>
              {VISIT.cta}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** FAQPage structured data so search engines can read the answers directly. */
export function FaqJsonLd({ items }: { items: readonly FaqEntry[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />;
}
