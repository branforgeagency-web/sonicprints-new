/* ------------------------------------------------------------------ */
/* SonicPrints Centralized Theme Palette                              */
/* Primary:   #001408 (Deep Forest Ink)                               */
/* Secondary: #BD5501 (Burnt Amber Accent)                            */
/* Cream:     #F7F4EE (Warm Paper Surface)                            */
/* ------------------------------------------------------------------ */

export const THEME_COLORS = {
  // Core brand tokens
  primary: "#001408",
  secondary: "#BD5501",
  cream: "#F7F4EE",

  // Semantic aliases
  ink: "#001408",
  accent: "#BD5501",
  background: "#FFFFFF",
  foreground: "#001408",
  white: "#FFFFFF",
  black: "#000000",

  // Primary (dark forest ink) shades
  primaryBg: "#000D05",
  primaryDeep: "#020C06",
  primaryCard: "#04200F",
  primarySoft: "#0B2414",
  primaryMid: "#0A2A16",
  primaryEdge: "#06240F",
  primaryNode: "#0C2A17",
  primaryGrid: "#0D3A1F",
  primarySage: "#1D3A2A",
  primaryDeepGreen: "#1D4A33",
  primaryMuted: "#4D6B5A",

  // Secondary (burnt amber / orange) shades
  secondaryHover: "#A34900",
  secondaryDeep: "#8A3D00",
  secondaryRust: "#5C2B03",
  secondaryBright: "#E2731B",
  secondaryWarm: "#D9731A",
  secondaryLight: "#D9894A",
  secondaryGlow: "#FF8A2A",
  secondarySpark: "#FFA040",
  secondaryRim: "#FF9A50",
  secondarySpot: "#FFB27A",
  secondarySoft: "#E7A668",
  secondaryAmber: "#E9A23B",
  secondaryGold: "#E0A46A",
  secondaryPeach: "#FFD0A0",
  secondaryBlush: "#FFD2A6",
  secondarySand: "#E8C9A6",
  secondaryTrail: "#FF6B14", // hero cursor wet-ink sheen (shader)
  secondaryEmber: "#FF610D", // hero dissolve rim glow (shader)
  secondaryEnergy: "#FFD199", // particle energy highlight (FAQ glyph + morph points shaders)

  // Neutral / paper / cream surface shades
  paper: "#F7F7F5",
  paperAlt: "#F3EFE6",
  paperCool: "#F5F7F5",
  creamWarm: "#EFE9DE",
  creamTote: "#EFE7D8",
  creamStrap: "#E6DCCB",
  creamCanvas: "#E8DFCD",
  creamNotebook: "#E9E4DA",
  creamSoft: "#F1EEE7",
  creamShirt: "#E7E2D8",
  creamMuted: "#E6DFD0",
  creamBorder: "#DDD9D0",
  creamDust: "#E6D3B3",
  creamFleck: "#F7E6D2",
  creamTint: "#FFF4E6",
  creamKey: "#FFF6EA",
  creamGlow: "#FFFAF2",
  creamMist: "#E8EFE9",
  creamStone: "#EAE6DF",
  creamSand: "#EBE4D8",
  creamHighlight: "#FBF9F5",
  creamOffWhite: "#FAF8F2",
  creamBannerBack: "#DCD6CA",
  surfaceMuted: "#F1F1F1",
  surfaceLight: "#EEEEEE",
  surfaceGray: "#EFEFEF",
  paperCard: "#E5E3DE",
  paperCardAlt: "#DDD9D0",
  kraftLight: "#C9A36F",

  // Showcase studio emerald-forest shades
  studioBg: "#072414",
  studioSurface: "#0A2B18",
  studioTile: "#0B2C19",
  studioFloorCenter: "#1F633B",
  studioFloorMid: "#0D361E",
  studioFloorEdge: "#05190E",
  studioHaze: "#2B7F4D",

  // Review avatar accents
  avatarAmberDeep: "#8A3E01",
  avatarGreenMid: "#1F4A2E",
  avatarAmberWarm: "#D9741F",
  avatarGreenDeep: "#0B2D17",

  // Hardware / roller / neutral metallics for 3D scenes
  rollerChrome: "#D6DAD8",
  rollerSteel: "#9AA39E",
  rollerGraphite: "#18201B",
  bannerFoot: "#2A2F2C",
  beamEmitter: "#1A1F1C",
  mintFill: "#BCD2C6",
  glassEdge: "#EBF5FF", // BreakAnimate shard bevel (shader)
  glassFresnel: "#BFE0FF", // BreakAnimate shard fresnel (shader)

  // Dashboard status & analytics tones
  statusSuccess: "#0F6B3E",
  statusSuccessLight: "#3F8F6B",
  statusSuccessBright: "#2F9A62",
  statusSuccessMuted: "#9FB8A8",
} as const;

export type ThemeColorKey = keyof typeof THEME_COLORS;

/** Converts a #RRGGBB hex string into a numeric Three.js color literal. */
export const toHexNumber = (hex: string): number => Number.parseInt(hex.replace("#", ""), 16);

const hexChannels = (hex: string): [number, number, number] => {
  const n = toHexNumber(hex);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/**
 * Same colour with transparency, as an rgba() string — use it wherever a CSS
 * variable can't reach (canvas fillStyle/strokeStyle, gradients, shadowColor).
 * In CSS / Tailwind use color-mix(in srgb, var(--brand-ink) 55%, transparent) instead.
 */
export const withAlpha = (hex: string, alpha: number): string => {
  const [r, g, b] = hexChannels(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** GLSL vec3 literal (0..1 per channel) for interpolating a theme colour into shader source. */
export const glslColor = (hex: string): string => {
  const [r, g, b] = hexChannels(hex);
  const f = (v: number) => (v / 255).toFixed(4);
  return `vec3(${f(r)}, ${f(g)}, ${f(b)})`;
};

const toHexMap = <T extends Record<string, string>>(colors: T) =>
  Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, toHexNumber(v)])) as { readonly [K in keyof T]: number };

/** Numeric Three.js equivalents of EVERY THEME_COLORS token (generated — never edit by hand). */
export const THEME_HEX = toHexMap(THEME_COLORS);

/* ------------------------------------------------------------------ */
/* Product mock-up palette — the realistic materials painted on the   */
/* 3D sample products in the home Showcase (BrandShowcaseScene) and   */
/* its category icons. Kept apart from the brand tokens on purpose:   */
/* these are "what a customer's printed item looks like", not UI.     */
/* ------------------------------------------------------------------ */
export const MOCKUP_COLORS = {
  // Inks / dark neutrals (text, marks, dark plastics)
  ink: "#1E2228",
  graphite: "#262A30",
  steelDark: "#2B2F36",
  navyInk: "#24303C",
  slate: "#2D3B47",
  slateBlue: "#3C5468",
  folderBlueDark: "#455A6D",
  folderBlue: "#4F667A",
  coolGray: "#6D7680",
  sparkle: "#8A94A0",
  grainDark: "#141619",

  // Papers & card stock
  paper: "#FAF8F5",
  paperSoft: "#F7F5F0",
  paperWarm: "#F3EDE2",
  canvas: "#EBE2D0",
  canvasDeep: "#E6DCC8",
  foilCream: "#F8EDD8",
  sparkleWarm: "#F2D0A4",

  // Metals
  chrome: "#D8DDE2",
  aluminium: "#CFD6DC",

  // Kraft, cork, wood, leather
  kraft: "#C29768",
  kraftPlain: "#B38858",
  kraftLight: "#CFA472",
  cork: "#C2935B",
  tapeCore: "#B99265",
  brass: "#B5894C",
  gold: "#D4B075",
  goldLight: "#E0C28B",
  leather: "#8A512D",
  leatherTan: "#8B5E36",
  leatherDeep: "#7D4827",
  leatherDark: "#734121",
  leatherShadow: "#261D18",
  leatherCrease: "#381C0C",
  paperShadow: "#3C2814",

  // Print colours
  red: "#B83B2E",
  redSoft: "#C94C3C",
  maroon: "#732A26",
  coral: "#E05A47",
  terracotta: "#D06845",
  clay: "#C86D44",
  clayRed: "#C75D44",
  blue: "#355C7D",
  blueDeep: "#2B577A",
  skyBlue: "#3B82B6",
  teal: "#429B82",
  mustard: "#E5A935",

  // Studio lights
  lightSky: "#F3F5F4",
  lightGround: "#16241C",
  lightRimWarm: "#FFF0DC",
  lightRimCool: "#D4E2EE",
} as const;

export type MockupColorKey = keyof typeof MOCKUP_COLORS;

/** Numeric Three.js equivalents of MOCKUP_COLORS (generated). */
export const MOCKUP_HEX = toHexMap(MOCKUP_COLORS);

/** Brand triad shorthand used across Three.js stages and canvas painters. */
export const BRAND = {
  ink: THEME_HEX.primary,
  accent: THEME_HEX.secondary,
  cream: THEME_HEX.cream,
} as const;

/** Rotating card/kit palette variants using the core brand triad. */
export const BRAND_CARD_THEMES = [
  { background: THEME_COLORS.primary, color: THEME_COLORS.cream },
  { background: THEME_COLORS.cream, color: THEME_COLORS.primary },
  { background: THEME_COLORS.secondary, color: THEME_COLORS.cream },
] as const;

export const REVIEW_AVATAR_COLORS = [
  THEME_COLORS.secondary,
  THEME_COLORS.primary,
  THEME_COLORS.avatarAmberDeep,
  THEME_COLORS.avatarGreenMid,
  THEME_COLORS.avatarAmberWarm,
  THEME_COLORS.avatarGreenDeep,
] as const;

export const PRESS_COLOR_CHIPS = [
  THEME_COLORS.primary,
  THEME_COLORS.primarySage,
  THEME_COLORS.primaryMuted,
  THEME_COLORS.secondary,
  THEME_COLORS.secondaryLight,
  THEME_COLORS.secondarySand,
] as const;

/** CSS custom properties bound at the root layout from the centralized theme. */
export const THEME_CSS_VARS = {
  "--brand-ink": THEME_COLORS.primary,
  "--brand-ink-soft": THEME_COLORS.primarySoft,
  "--brand-accent": THEME_COLORS.secondary,
  "--brand-cream": THEME_COLORS.cream,
  "--color-primary": THEME_COLORS.primary,
  "--color-secondary": THEME_COLORS.secondary,
  "--color-cream": THEME_COLORS.cream,
  "--surface-muted": THEME_COLORS.surfaceMuted,
  "--brand-white": THEME_COLORS.white,
  "--brand-black": THEME_COLORS.black,
  "--studio-bg": THEME_COLORS.studioBg,
  "--studio-haze": THEME_COLORS.studioHaze,
  "--studio-floor-center": THEME_COLORS.studioFloorCenter,
  "--studio-floor-edge": THEME_COLORS.studioFloorEdge,
  "--studio-surface": THEME_COLORS.studioSurface,
  "--studio-glow": THEME_COLORS.secondarySoft,
  "--d-dark-bg": THEME_COLORS.primaryBg,
  "--d-dark-card": THEME_COLORS.primaryCard,
  "--d-accent-hover": THEME_COLORS.secondaryHover,
  "--d-amber": THEME_COLORS.secondaryAmber,
  "--d-warm": THEME_COLORS.secondaryWarm,
  "--d-success": THEME_COLORS.statusSuccess,
  "--d-success-light": THEME_COLORS.statusSuccessLight,
  "--d-success-bright": THEME_COLORS.statusSuccessBright,
  "--d-deep-green": THEME_COLORS.primaryDeepGreen,
  "--background": THEME_COLORS.background,
  "--foreground": THEME_COLORS.foreground,
} as const;

export const THEME = {
  colors: THEME_COLORS,
  hex: THEME_HEX,
  brand: BRAND,
  cardThemes: BRAND_CARD_THEMES,
  cssVars: THEME_CSS_VARS,
  mockup: MOCKUP_COLORS,
  mockupHex: MOCKUP_HEX,
} as const;
