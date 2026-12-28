import type { TopicContent } from "@/components/sections/landing";

/* ------------------------------------------------------------------ */
/* Printing Press landing page copy — SEO-approved text.               */
/* Keep the wording exactly as supplied.                               */
/* ------------------------------------------------------------------ */

export const SEO = {
  title: "Printing Press in Coimbatore | Sonic Prints",
  description:
    "Printing press in Coimbatore for catalogue, brochure, pamphlet and leaflet printing, with in-house design and finishing. Get a quote from Sonic Prints.",
} as const;

const CALL_LABEL = "Call Now-93845 56755";

export const HERO = {
  title: "Printing Press in Coimbatore for Catalogue, Brochure, Pamphlet and Leaflet Printing",
  text: "Sonic Prints is a printing press in Coimbatore offering catalogue printing, brochure printing, pamphlet printing and leaflet printing. We have the equipment to print your job in-house, along with a design and finishing department, so your job can be completed from start to finish here. We also do large quantity printing.",
  cta: "Get a Quote",
  callLabel: CALL_LABEL,
} as const;

export const FORMATS = {
  title: "Which Print Format Do You Need?",
  columns: ["Format", "Best for", "Choose it when"],
  rows: [
    { id: "catalogue", cells: ["Catalogue", "A product range", "Buyers need to compare models and specifications"] },
    { id: "brochure", cells: ["Brochure", "A company or service introduction", "You want to leave something behind after a meeting"] },
    { id: "pamphlet", cells: ["Pamphlet", "Information and campaigns", "You need to explain an offer, course or event"] },
    { id: "leaflet", cells: ["Leaflet", "One short message", "People should understand it at a glance"] },
  ],
  note: "These names often overlap. Tell us how you plan to use the printed material, and our team can help you choose a suitable format.",
} as const;

export const PRODUCTS: TopicContent[] = [
  {
    id: "catalogue",
    title: "Catalogue Printing in Coimbatore",
    intro: [
      "A good catalogue helps customers find the right product without contacting your business for every detail. Catalogue printing is suitable for manufacturers, distributors and showrooms that need to present product information in one organised document.",
    ],
    listTitle: "Plan your catalogue:",
    items: [
      { text: "Group products by category and give each one a code." },
      { text: "Keep specifications in the same order on every page." },
      { text: "For centre pin binding, make the page count a multiple of four." },
      { text: "Use a thicker cover if the catalogue will be handled frequently." },
    ],
    outro: [
      "Before ordering, share your page count, size, quantity and product photos. Our in-house design team can help arrange the layout. You can also discuss paper selection and finishing options for your catalogue printing requirements.",
    ],
  },
  {
    id: "brochure",
    title: "Brochure Printing in Coimbatore",
    intro: [
      "A brochure presents your business clearly to clients, visitors and dealers. Brochure printing is useful for company profiles, product launches, exhibitions, admissions and project presentations.",
    ],
    listTitle: "Choose your format:",
    items: [
      { text: "A half fold gives four panels and suits simple business profiles." },
      { text: "A tri-fold gives six panels and suits services listed section by section." },
      { text: "A multi-page booklet suits detailed company information." },
    ],
    outro: [
      "Put your strongest message on the front and your contact details where readers can find them easily. For brochure printing, send us your logo, text and images, along with a sample if you have one. Our team can discuss fold and paper options before you confirm the order.",
    ],
  },
  {
    id: "pamphlet",
    title: "Pamphlet Printing in Coimbatore",
    intro: [
      "Pamphlets help businesses communicate information to a wider audience. Shops, schools, training centres and event organisers use pamphlet printing for offers, admissions, announcements and awareness campaigns.",
    ],
    listTitle: "Make your pamphlet work:",
    items: [
      { text: "Lead with one clear headline." },
      { text: "Use short sections and readable text." },
      { text: "Include the date, location and contact number." },
      { text: "Check Tamil and English text carefully at the proof stage." },
    ],
    outro: [
      "Choose your pamphlet printing quantity based on where and how you'll distribute it. A targeted area may need fewer copies than a citywide campaign. Share your content and quantity to receive a quotation.",
    ],
  },
  {
    id: "leaflet",
    title: "Leaflet Printing in Coimbatore",
    intro: [
      "A leaflet has only a few seconds to get attention. Leaflet printing works well for new openings, festival offers, local services and newspaper inserts.",
    ],
    listTitle: "Common sizes to consider:",
    items: [
      { term: "A4 (210 × 297 mm):", text: "Menus, price lists and detailed offers." },
      { term: "A5 (148 × 210 mm):", text: "A handy size for general promotion." },
      { term: "DL (99 × 210 mm):", text: "A slim format for counters and envelopes." },
    ],
    outro: [
      `For leaflet printing, decide whether you need one side or two. Keep the offer large, the text brief and the next step obvious, such as "Call", "Visit" or "WhatsApp".`,
    ],
  },
];

export const PRICE: TopicContent = {
  id: "price",
  title: "Printing Price and Turnaround Time",
  intro: [
    "Looking for pamphlet printing cost before placing an order? The final price depends on the quantity, size, paper GSM, printing colours and whether you need single-sided or double-sided printing.",
    "Paper selection can also be discussed based on the purpose of the printed material and finishing requirements.",
  ],
  listTitle: "To get an accurate quotation from Sonic Prints, share:",
  items: [
    { text: "The printing material you need." },
    { text: "Size and paper preference." },
    { text: "Number of copies." },
    { text: "Single-sided or double-sided printing requirement." },
    { text: "Your design, or the content to be designed." },
    { text: "Your required completion date." },
  ],
  outro: ["For event or festival work, contact us early to allow time for design, proofing and finishing."],
};

export const FILES: TopicContent = {
  id: "file",
  title: "Prepare Your File for Printing",
  intro: ["If you already have a design, these checks can help avoid delays:"],
  items: [
    { text: "Send a print-ready PDF in CMYK colour." },
    { text: "Use images of about 300 DPI at final size." },
    { text: "Add 3 mm bleed on all sides." },
    { text: "Keep important text away from the trim edge." },
    { text: "Embed fonts or convert them to curves." },
  ],
  outro: ["No design yet? Send us your text, logo and photos. Our in-house design team can help prepare the artwork."],
};

export const WHY = {
  title: "Why Choose Sonic Prints?",
  items: [
    { term: "Our own machinery:", text: "We manage the printing work directly." },
    { term: "In-house design:", text: "Discuss artwork changes with the team preparing your job." },
    { term: "In-house finishing:", text: "Printing and finishing facilities are available under one roof." },
    { term: "Bulk capacity:", text: "We handle large business and campaign orders." },
  ],
  paragraphs: [
    "Printing services are provided to many types of businesses, including manufacturing, retail, education, health care, and service industries.",
    "If you are comparing a printing press in Coimbatore, you can discuss your requirements directly with our team and understand the available options before placing an order.",
  ],
} as const;

export const ORDER = {
  title: "How to Order",
  steps: [
    "Share your printing requirements.",
    "Discuss paper, size, quantity and finishing.",
    "Receive your quotation.",
    "Check and approve the proof.",
    "We print and finish your order.",
    "Collect it or receive delivery as agreed.",
  ],
} as const;

export const FAQS = {
  title: "Frequently Asked Questions",
  items: [
    {
      q: "What is the difference between a pamphlet and a leaflet?",
      a: "A leaflet is usually a single sheet with a short message. A pamphlet often carries more information and may be folded or have several pages.",
    },
    {
      q: "How much does leaflet printing cost in Coimbatore?",
      a: "It depends on quantity, size, paper and printed sides. Send us these details for a quotation.",
    },
    {
      q: "Can Sonic Prints help with catalogue printing and design?",
      a: "Yes. Our in-house design team can help prepare your catalogue using your text and product photos.",
    },
    {
      q: "Which is better for my business, a brochure or a catalogue?",
      a: "Choose a brochure to introduce your business. Choose a catalogue to show multiple products with their details.",
    },
    {
      q: "Do you accept bulk pamphlet printing orders?",
      a: "Yes. Share your quantity and specifications so our team can prepare a quotation.",
    },
    {
      q: "How long does a printing order take?",
      a: "It depends on quantity, design readiness and finishing. We'll confirm the expected completion date when we review your order.",
    },
    {
      q: "What should I check before choosing a printing press in Coimbatore?",
      a: "Check the printing facilities, design support, paper options, finishing capabilities and ability to handle your required quantity.",
    },
    {
      q: "How much does pamphlet printing cost in Coimbatore?",
      a: "Pamphlet printing cost depends on the size, paper GSM, printing colours, number of printed sides and order quantity. Share your specifications with Sonic Prints to get a quotation for your requirement.",
    },
  ],
} as const;

export const CLOSE = {
  title: "Talk to a Local Printing Press in Coimbatore",
  paragraphs: [
    "Whether you need catalogue printing, brochure printing, pamphlet printing or leaflet printing, share your requirements, quantity and preferred completion date with our team.",
    "Contact Sonic Prints to discuss the available options and get a quotation.",
  ],
  cta: "Get a Quote",
  callLabel: CALL_LABEL,
} as const;
