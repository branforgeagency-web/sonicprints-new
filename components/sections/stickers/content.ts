import type { TopicContent } from "@/components/sections/landing";

/* ------------------------------------------------------------------ */
/* Sticker Printing landing page copy — SEO-approved text.             */
/* Keep the wording exactly as supplied.                               */
/* ------------------------------------------------------------------ */

export const SEO = {
  title: "Sticker Printing Coimbatore | Sonic Prints",
  description:
    "Custom stickers and product labels from Sonic Prints, Gandhipuram, including waterproof and transparent options. Call 93845 56755.",
} as const;

export const HERO = {
  title: "Sticker Printing Coimbatore: Custom Stickers and Product Labels",
  text: "Looking for sticker printers in Coimbatore? Sonic Prints makes custom stickers for bottles, jars, boxes, packaging and promotions. We also handle label printing, with our own printing machinery, finishing facilities and in-house design team.",
  cta: "Get a Printing Quote",
} as const;

export const BUSINESSES: TopicContent = {
  id: "businesses",
  title: "Sticker Printing Coimbatore for Different Businesses",
  intro: [
    "A sticker on a gift box has a different job from one on a cold bottle. As sticker printers in Coimbatore, we start by asking where yours will be used.",
  ],
  items: [
    { term: "Food and beverage:", text: "bottles, jars, containers and food packets." },
    { term: "Retail shops:", text: "price, product and packaging stickers." },
    { term: "Manufacturers:", text: "boxes, containers and packaged goods." },
    { term: "Beauty and personal care:", text: "cosmetic bottles, jars and cartons." },
    { term: "Events and promotions:", text: "logos, event names and offers." },
  ],
  outro: [],
};

export const LABELS: TopicContent = {
  id: "labels",
  title: "Product Label Printing for Bottles, Boxes and Packaging",
  intro: ["A clear label tells customers what they're buying and helps them remember your brand. Our label printing covers:"],
  items: [
    { term: "Bottles:", text: "beverages, oils and other liquids." },
    { term: "Jars:", text: "foods, creams and other packed products." },
    { term: "Boxes and cartons:", text: "brand names and product information." },
    { term: "Packets:", text: "names, ingredients and usage details." },
  ],
  outro: [
    "Tell us what's inside the pack and what surface the label will stick to. For food and cosmetic products, check all legally required details before approving your proof.",
  ],
};

export const WATERPROOF: TopicContent = {
  id: "waterproof",
  title: "Waterproof Sticker Printing",
  intro: ["Ordinary paper stickers can smudge or peel when wet. Waterproof sticker printing is useful for:"],
  items: [
    { text: "Bottles handled with wet hands." },
    { text: "Food containers that collect condensation." },
    { text: "Personal care products kept in bathrooms." },
    { text: "Packaging that may get damp during handling." },
  ],
  outro: [
    "How well a sticker resists water depends on its material, adhesive and finish. Before we quote for waterproof sticker printing, tell us whether it will face splashes, refrigeration, oil, soaking or sunlight.",
  ],
};

export const TRANSPARENT = {
  title: "Transparent Sticker Printing",
  paragraphs: [
    "Clear stickers let your bottle, jar or product show through around the design. Transparent sticker printing works well when you want the packaging to remain part of the look.",
    "Colours can appear different on clear material, especially over dark contents. Before choosing transparent sticker printing, share a photo or bring your container, and check how your text will stand out.",
  ],
} as const;

export const WHERE = {
  title: "Where Will Your Sticker Be Used?",
  paragraphs: [
    "Think about what happens to your product after it leaves your hands. A label on a shop shelf may stay dry for weeks, while one on a juice bottle may face condensation within minutes. Stickers on delivery boxes can rub against other parcels, and labels on cosmetic bottles may be touched with wet or oily fingers.",
    "Tell us about these conditions before ordering. It's also helpful to mention whether the surface is glass, plastic, metal or cardboard, and whether it's flat or curved.",
  ],
} as const;

export const CHOOSING = {
  title: "Choosing Sticker Material, Finish, Size and Shape",
  text: "Good sticker printers in Coimbatore should ask about the surface and conditions before suggesting a material.",
  columns: ["Option", "Consider it for"],
  rows: [
    ["Paper", "Dry indoor packaging and short promotions"],
    ["Vinyl", "Stickers that are handled often or may get wet"],
    ["Waterproof sticker printing", "Bottles and packs exposed to moisture"],
    ["Transparent sticker printing", "Designs where the pack should show through"],
  ],
  items: [
    { title: "Finish:", text: "matte reduces glare and keeps small text readable. Gloss gives colours a shinier look." },
    {
      title: "Size and shape:",
      text: "choose round, square, rectangular or custom-cut. Measure the flat area of your pack and leave a small margin, especially on curved bottles.",
    },
  ],
} as const;

export const PROOF = {
  title: "See Your Sticker Design Before We Print",
  text: [
    "You get to check a proof of your design before the full order is printed. It's your chance to see the text, colours, logo and layout, and ask for changes.",
    "Take a quick look at names, phone numbers and product details. If your sticker has a QR code, give it a scan. Once you're happy, approve the design and we'll start printing.",
  ],
} as const;

export const BULK = {
  title: "Bulk Sticker Printing Coimbatore: Large and Repeat Orders",
  paragraphs: [
    "We handle bulk orders for manufacturers, food businesses, retailers and distributors. For label printing across several products, list each design with its size, shape, material and quantity.",
    "Reordering? Check prices, ingredients and contact details, and tell us about any changes before we print.",
  ],
} as const;

export const ORDER = {
  title: "Sticker Printing Coimbatore: How to Order and Prepare Artwork",
  steps: [
    "Tell us what the stickers are for and how many you need.",
    "Choose the material, finish, size and shape.",
    "Send your design, or ask our team to create one.",
    "Check the text, logo, colours and size on the proof.",
    "Approve the design and quotation.",
    "Collect your order in Gandhipuram, or ask about delivery.",
  ],
  tipsTitle: "Artwork tips",
  tips: [
    "Send a print-ready PDF in CMYK, or ask us about other file types.",
    "Use images of about 300 DPI at final size.",
    "Add bleed around the cut line. Ask us how much is needed.",
    "Keep text and logos safely inside the cut line.",
  ],
} as const;

export const FAQS = {
  title: "Frequently Asked Questions",
  items: [
    {
      q: "What should I ask sticker printers in Coimbatore before ordering?",
      a: "Ask which material suits your product, how it handles moisture and whether you can check a proof.",
    },
    {
      q: "Do you offer label printing for small jars?",
      a: "Share the jar size and label dimensions, and we'll discuss what fits and the order quantity.",
    },
    {
      q: "Is waterproof sticker printing suitable for refrigerated products?",
      a: "It can be, but the adhesive matters too. Tell us the storage temperature and when the sticker will be applied.",
    },
    {
      q: "Will transparent sticker printing look the same on every bottle?",
      a: "No. The colour of the bottle and its contents can change how the design appears.",
    },
    {
      q: "Can Sonic Prints design my stickers?",
      a: "Yes. The in-house design team at Sonic Prints can prepare your sticker artwork using your text, logo and images.",
    },
    {
      q: "How do I get a sticker printing Coimbatore quotation?",
      a: "Send us the material, size, shape, quantity and design, or call 093845 56755.",
    },
    {
      q: "Where can I meet sticker printers in Coimbatore in person?",
      a: "Visit Sonic Prints at Jay Enclave, 1086, 3rd Street, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu – 641012. Bring a sample bottle or container if you have one, or call 093845 56755 before you visit.",
    },
  ],
} as const;

export const CLOSE = {
  title: "Contact Sonic Prints for Sticker Printing Coimbatore",
  paragraphs: [
    "Speak with sticker printers in Coimbatore about your next order. Ask us about label printing, waterproof sticker printing or transparent sticker printing.",
  ],
  callLabel: "Call Now",
  whatsapp: "https://wa.me/916385054514",
  whatsappLabel: "WhatsApp Us",
  /** Print the phone number and WhatsApp link under the address. */
  showContacts: true,
  /** No heading was supplied above the address. */
  visitTitle: "",
} as const;
