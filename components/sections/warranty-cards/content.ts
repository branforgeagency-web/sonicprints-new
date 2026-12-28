import type { TopicContent } from "@/components/sections/landing";

/* ------------------------------------------------------------------ */
/* Warranty Card & User Manual landing page copy — SEO-approved text.  */
/* Keep the wording exactly as supplied.                               */
/* ------------------------------------------------------------------ */

export const SEO = {
  title: "Warranty Card Printing Service in Coimbatore | Sonic Prints",
  description:
    "Warranty card, guarantee card and user manual printing in Coimbatore for product makers. Call Sonic Prints, Gandhipuram, on 93845 56755.",
} as const;

export const HERO = {
  title: "Warranty Card Printing Service in Coimbatore with User Manuals",
  text: [
    "Sonic Prints offers a warranty card printing service in Coimbatore for businesses that make or sell products. We also handle guarantee card printing, user manual printing and manual book printing, with in-house design, printing and finishing.",
    "Based in Coimbatore, we welcome enquiries from businesses across India. Share your location, and we'll confirm delivery options and charges.",
  ],
  cta: "Get a Printing Quote",
} as const;

export const WARRANTY: TopicContent = {
  id: "warranty-cards",
  title: "Warranty Card Printing for Your Products",
  intro: [
    "A warranty card tells your customer what's covered, for how long and whom to contact. Our warranty card printing service in Coimbatore can include:",
  ],
  items: [
    { text: "Your brand name and logo" },
    { text: "Product name and model" },
    { text: "Space for serial number and purchase date" },
    { text: "Dealer's seal and signature space" },
    { text: "Warranty period and terms" },
    { text: "Service contact details" },
  ],
  outro: [],
};

export const GUARANTEE = {
  title: "Guarantee Card Printing",
  paragraphs: [
    "A guarantee card sets out the promise you make about a product, such as replacement or repair. With guarantee card printing, clear wording matters as much as the design.",
    "Send us your approved terms, including the period, conditions and how to make a claim. Check that the card matches the promise you actually offer.",
  ],
} as const;

export const MANUALS = {
  title: "User Manual Printing",
  paragraphs: [
    "A good manual helps your customer use a product correctly from the first day. Our user manual printing can bring together installation steps, operating instructions, safety notes, troubleshooting and service details.",
    "Manual book printing suits products that need several pages of instructions. A single folded sheet may be enough for a simple item.",
  ],
} as const;

export const INDUSTRIES = {
  title: "Industries We Can Help",
  items: [
    { title: "Pumps and motors:", text: "installation guides and warranty cards" },
    { title: "Wet grinders and home appliances:", text: "care instructions and service details" },
    { title: "Electrical and electronic goods:", text: "safety notes and user guides" },
    { title: "Tools and machinery:", text: "operating and maintenance manuals" },
    { title: "Dealers and distributors:", text: "guarantee card printing for products they stand behind" },
  ],
} as const;

export const CHOOSING = {
  title: "Choosing Size, Paper, Folding and Binding",
  text: "Start with your product box, so the card or manual fits without awkward bending.",
  columns: ["Item", "Common options"],
  rows: [
    ["Warranty or guarantee card", "A6 or A5, on 250 to 300 GSM board"],
    ["Folded instruction sheet", "A4 or A3, on 80 to 130 GSM paper"],
    ["Multi-page manual", "A5 or A4, on 70 to 100 GSM inner pages"],
  ],
  items: [
    { title: "Paper:", text: "choose an uncoated or matte surface if dealers will write on it." },
    { title: "Binding:", text: "for manual book printing, centre pin suits thinner booklets, while perfect binding suits thicker books." },
    { title: "Languages:", text: "tell us which languages you need, and check every translation on the proof." },
  ],
  note: "We'll confirm the available options with your quotation.",
} as const;

export const BULK = {
  title: "Bulk and Repeat Orders",
  paragraphs: [
    "Our warranty card printing service in Coimbatore handles bulk orders for product batches. For guarantee card printing across several models, list the quantity and terms for each one.",
    "Reordering manuals? Tell us about changes to parts, instructions or phone numbers before manual book printing begins.",
  ],
} as const;

export const ORDER = {
  title: "How to Order",
  steps: [
    "Tell us your product type, quantity and required date.",
    "Share the size, page count and folding or binding you prefer.",
    "Send your artwork, or your text, logo and drawings for design.",
    "Check the proof, especially terms, model numbers and contacts.",
    "Approve the design and quotation.",
    "Collect your order in Gandhipuram, or ask about delivery to your location in India.",
  ],
  note: "For user manual printing, send a print-ready PDF with 3 mm bleed.",
} as const;

export const FAQS = {
  title: "Frequently Asked Questions",
  items: [
    {
      q: "What is the difference between a warranty card and a guarantee card?",
      a: "A warranty usually covers repair under set conditions, while a guarantee often promises replacement or a stated result. For cards printed by Sonic Prints, your approved written terms decide what the customer gets.",
    },
    {
      q: "What should I send for a warranty card printing service in Coimbatore?",
      a: "Send Sonic Prints your logo, product details, warranty terms, size and quantity.",
    },
    {
      q: "Can Sonic Prints design my manual?",
      a: "Yes. The in-house team at Sonic Prints can lay out your text, images and drawings for user manual printing.",
    },
    {
      q: "Can I combine the warranty card and manual?",
      a: "Yes. Sonic Prints can include your warranty information as a page in the manual. A separate card is easier if the dealer needs to fill it in.",
    },
    {
      q: "Which format suits manual book printing?",
      a: "It depends on the page count and box size. Share both with Sonic Prints, and we'll discuss suitable options.",
    },
    {
      q: "Do you take guarantee card printing orders in bulk?",
      a: "Yes. Sonic Prints accepts bulk guarantee card orders. Send us the quantity and design for each product.",
    },
  ],
} as const;

export const CLOSE = {
  title: "Contact Sonic Prints",
  paragraphs: [
    "For warranty card printing service in Coimbatore, guarantee card printing, user manual printing or manual book printing, speak with our team.",
  ],
  callLabel: "Call: 093845 56755",
  whatsapp: "https://wa.me/916385054514",
  /** No heading was supplied above the address. */
  visitTitle: "",
} as const;
