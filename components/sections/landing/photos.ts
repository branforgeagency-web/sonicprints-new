/** Realistic product renders made for the landing pages (public/images/landing). */
export interface Photo {
  src: string;
  alt: string;
}

const photo = (file: string, alt: string): Photo => ({ src: `/images/landing/${file}.webp`, alt });

export const PHOTOS = {
  // banners
  digital: photo("digital-printing", "Printed business cards, stickers, brochures and a labelled bottle"),
  offset: photo("offset-printing", "A printed press sheet with colour bars beside bulk stacks of brochures and catalogues"),
  press: photo("printing-press", "An open catalogue, a tri-fold brochure, a pamphlet and leaflets"),
  idCards: photo("id-cards", "Printed ID cards with matching logo lanyards and metal clips"),
  warranty: photo("warranty-cards", "Printed warranty cards and a user manual beside a product box"),
  stickers: photo("sticker-printing", "Custom stickers on a sheet and a roll beside labelled bottles, a jar and a box"),
  // products
  card: photo("business-cards", "Stacks of printed business cards"),
  brochure: photo("brochures", "A tri-fold brochure standing open with folded copies in front"),
  catalogue: photo("catalogues", "A product catalogue open at a stationery spread"),
  leaflet: photo("leaflets", "Leaflets in A4, A5 and DL sizes"),
  sticker: photo("stickers", "A sheet of round printed stickers"),
  label: photo("labels", "Printed product labels on bottles and a box"),
  poster: photo("posters", "A printed poster hanging on a wall"),
  profile: photo("company-profiles", "Printed company profile books"),
  booklet: photo("booklets", "Printed handbooks with coloured covers"),
} satisfies Record<string, Photo>;
