import type { TopicContent } from "@/components/sections/landing";

/* ------------------------------------------------------------------ */
/* ID Card & Lanyard Printing landing page copy — SEO-approved text.   */
/* Keep the wording exactly as supplied.                               */
/* ------------------------------------------------------------------ */

export const SEO = {
  title: "ID Card Printing in Coimbatore | Sonic Prints",
  description:
    "Looking for ID card printing in Coimbatore? Get PVC, plastic and paper ID cards with customised lanyards for schools, colleges and businesses at Sonic Prints.",
} as const;

export const HERO = {
  title: "ID Card Printing in Coimbatore & Lanyard Printing",
  lead: "ID Cards and Matching Lanyards for Schools, Colleges and Businesses",
  text: "Looking for ID card printing in Coimbatore? Sonic Prints makes PVC ID cards, plastic ID cards and paper ID cards for students, employees and event participants. You can also order printed lanyards featuring your organisation's logo, so you can get both in one place.",
  cta: "Get a Printing Quote",
} as const;

export const ORGANISATIONS: TopicContent = {
  id: "organisations",
  title: "ID Cards and Lanyards for Different Organisations",
  intro: ["Each organisation needs different details on its cards. Sonic Prints provides ID Card Printing in Coimbatore to suit how your cards will be used."],
  items: [
    { term: "Schools and colleges:", text: "Student ID cards with photographs, names, admission numbers and institution details." },
    { term: "Companies and offices:", text: "Employee ID cards with photographs, designations, departments and company logos." },
    { term: "Hospitals and healthcare centres:", text: "Staff ID cards for doctors, nurses and support teams." },
    { term: "Events and exhibitions:", text: "Cards for organisers, participants, visitors and staff." },
  ],
  outro: [
    "Matching lanyards make ID cards easier to wear and help identify members of your organisation. Each ID card rope can carry your organisation's name or logo, depending on your requirements.",
  ],
};

export const OPTIONS = {
  title: "Choosing the Right ID Card and Lanyard Options",
  text: "Start by considering how long the ID card will be used and how often it will be handled. This will help you choose a suitable card type and matching lanyard for your organisation.",
  groups: [
    {
      title: "ID Card Options",
      intro: ["Sonic Prints offers different ID card options for various requirements:"],
      items: [
        { title: "PVC ID Cards:", text: "A sturdy choice for students and employees who need to wear their ID cards regularly." },
        { title: "Plastic ID Cards:", text: "Another option for organisations looking for printed identification cards." },
        { title: "Paper ID Cards:", text: "Suitable for short-term events, visitors and temporary identification." },
      ],
      outro: [],
    },
    {
      title: "Lanyard and ID Card Rope Options",
      intro: [
        "Our Lanyard printing service allows you to add your organisation's name or logo to the lanyard. You can choose from different widths and clip options based on your requirements.",
        "When selecting an ID card rope, consider the following:",
      ],
      items: [
        { title: "Colour:", text: "Choose a colour that matches your organisation's branding or helps distinguish different departments and groups." },
        { title: "Width:", text: "Select a suitable width depending on your preferred design and logo placement." },
        { title: "Clip:", text: "Choose a clip that fits your ID card holder and makes it convenient to attach and remove the card." },
      ],
      outro: [
        "You can ask our team to show you the available lanyard widths and clips before placing your order. If you need ID card printing Coimbatore services along with matching lanyards, you can discuss both requirements together.",
      ],
    },
  ],
};

export const PREPARE = {
  title: "Details to Prepare Before Ordering ID Cards",
  paragraphs: [
    "Having the right details ready helps avoid mistakes on your cards. For each person, share the name, photograph and ID number, along with your organisation's logo. Add designation, department, class or signature if your design needs them.",
    "For bulk orders, put the details in a spreadsheet and name each photo with the matching ID number. Already have a design? Send it to us. If not, we can discuss your requirements before you order.",
    "We use student and employee details for your ID card order and handle them confidentially. Before printing, check every name, number and photograph on the final design proof to make sure all the information is correct.",
  ],
} as const;

export const BULK = {
  title: "Bulk ID Card Printing for Schools, Colleges and Companies",
  paragraphs: [
    "Ordering cards for a whole school, college or company? Sonic Prints handles bulk ID card printing in Coimbatore with a consistent design across your organisation.",
    "Send us your names, photographs and ID details together. We can also supply each card with a matching ID card rope carrying your logo. For easier distribution, tell us if you want the cards grouped by class or department.",
    "New students or employees joining later? Share their details and the quantity you need, and contact us to arrange additional cards.",
  ],
} as const;

export const PRICE: TopicContent = {
  id: "price",
  title: "ID Card and Lanyard Printing Price and Turnaround",
  intro: [
    "The price of ID card printing depends on the card type, quantity and printing details. For Lanyard printing, the width, logo printing, clip type and quantity can affect the cost.",
    "Turnaround depends on the size of your order and how quickly the design is approved. To get a quote and an estimated completion date, send us:",
  ],
  items: [
    { text: "Card type and number of cards" },
    { text: "Lanyard width, clip and quantity, if needed" },
    { text: "Your ID card design and organisation logo, if available" },
    { text: "The date you need them" },
  ],
  outro: ["For ID card printing Coimbatore orders, call 093845 56755 with these details to request a quotation."],
};

export const STEPS = {
  title: "How to Place Your ID Card and Lanyard Order",
  items: [
    { title: "Share your requirements:", text: "Tell us the card type, quantity and whether you need lanyards." },
    { title: "Send your details:", text: "Share your spreadsheet with names and ID details, photographs and organisation logo." },
    { title: "Finalise the design:", text: "Share your existing design or discuss a layout with our team." },
    { title: "Check the proof:", text: "Review names, photographs and ID numbers, and request any corrections." },
    { title: "Approve for printing:", text: "Once approved, your cards and lanyards move into production." },
    { title: "Receive your order:", text: "Collect it from our Gandhipuram location or ask us about delivery." },
  ],
  paragraphs: [
    "Need more cards for new joiners later? Send us their details and the quantity.",
    "If you need ID card printing Coimbatore with customised ID card rope options, call 093845 56755 to discuss your order.",
  ],
} as const;

export const FAQS = {
  title: "Frequently Asked Questions About ID Card and Lanyard Printing",
  items: [
    { q: "What types of ID cards does Sonic Prints offer?", a: "We offer PVC, plastic and paper ID cards for schools, colleges, companies and events." },
    {
      q: "Can I get lanyards with my organisation's logo?",
      a: "Yes. Our Lanyard printing service can include your organisation's name or logo. Ask us about available widths and clip options.",
    },
    {
      q: "What details do I need to send?",
      a: "Send each person's name, photograph and ID number, along with your organisation's logo. Add designation, class or signature if your design needs them.",
    },
    {
      q: "Will I see a proof before printing?",
      a: "Yes. Check the names, photographs and ID numbers and request corrections before you approve the design.",
    },
    { q: "Can I order extra cards for new students or employees?", a: "Yes. Send us their details and the quantity you need." },
    {
      q: "How long does ID card printing take?",
      a: "It depends on the quantity, design approval and printing requirements. For ID card printing Coimbatore enquiries, we'll confirm an estimated date once we have your details.",
    },
    {
      q: "Where is Sonic Prints located, and where can I collect my order?",
      a: "Sonic Prints is at Jay Enclave, 1086, 3rd Street, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu – 641012. You can collect your order here or call 093845 56755 to ask about delivery.",
    },
  ],
} as const;

export const CLOSE = {
  title: "Need ID Cards and Lanyards for Your Organisation?",
  paragraphs: [
    "Whether you need student ID cards, employee ID cards or customised lanyards, Sonic Prints can help with your printing requirements.",
    "Contact us with your card type, quantity and design requirements to get a quotation for ID Card Printing in Coimbatore.",
    'Searching for "ID card printing Coimbatore"? Share your requirements with our team to discuss the available card and lanyard options.',
  ],
  callLabel: "Call: 093845 56755",
  whatsapp: "https://wa.me/916385054514",
  visitTitle: "Visit Sonic Prints:",
} as const;
