export interface AvatarStyleOption {
  id:
    | "monogram"
    | "sparkle-bloom"
    | "midnight-moon"
    | "rose-heart"
    | "violet-wave"
    | "starlight-orbit"
    | "aurora-prism"
    | "velvet-petal";
  label: string;
  tagline: string;
}

export interface AvatarPaletteOption {
  id:
    | "rose-plum"
    | "violet-night"
    | "coral-sunset"
    | "lavender-mist"
    | "burgundy-velvet"
    | "crimson-aura";
  label: string;
  gradientCss: string;
  accentHex: string;
}

export interface ProfileThemeOption {
  id:
    | "midnight-romance"
    | "velvet-plum"
    | "violet-aurora"
    | "soft-petal"
    | "starlight-dusk";
  label: string;
  description: string;
  bannerGradient: string;
}

export const AVATAR_STYLES: AvatarStyleOption[] = [
  { id: "sparkle-bloom", label: "Sparkle Bloom", tagline: "Radiant stars" },
  { id: "midnight-moon", label: "Midnight Moon", tagline: "Dreamy crescent" },
  { id: "rose-heart", label: "Rose Heart", tagline: "Romantic emblem" },
  { id: "violet-wave", label: "Violet Wave", tagline: "Sound & rhythm" },
  { id: "starlight-orbit", label: "Starlight Orbit", tagline: "Cosmic ring" },
  { id: "aurora-prism", label: "Aurora Prism", tagline: "Geometric prism" },
  { id: "velvet-petal", label: "Velvet Petal", tagline: "Botanical glow" },
  { id: "monogram", label: "Clean Monogram", tagline: "Minimal initials" },
];

export const AVATAR_PALETTES: AvatarPaletteOption[] = [
  {
    id: "rose-plum",
    label: "Rose Plum",
    gradientCss: "linear-gradient(135deg, #be185d 0%, #6b21a8 100%)",
    accentHex: "#f472b6",
  },
  {
    id: "violet-night",
    label: "Violet Night",
    gradientCss: "linear-gradient(135deg, #5b21b6 0%, #1e1b4b 100%)",
    accentHex: "#c4b5fd",
  },
  {
    id: "coral-sunset",
    label: "Coral Dusk",
    gradientCss: "linear-gradient(135deg, #fb7185 0%, #9d174d 100%)",
    accentHex: "#fda4af",
  },
  {
    id: "lavender-mist",
    label: "Lavender Mist",
    gradientCss: "linear-gradient(135deg, #7c3aed 0%, #db2777 100%)",
    accentHex: "#e9d5ff",
  },
  {
    id: "burgundy-velvet",
    label: "Burgundy Velvet",
    gradientCss: "linear-gradient(135deg, #881337 0%, #3b0764 100%)",
    accentHex: "#f9a8d4",
  },
  {
    id: "crimson-aura",
    label: "Crimson Aura",
    gradientCss: "linear-gradient(135deg, #e11d48 0%, #701a75 100%)",
    accentHex: "#fecdd3",
  },
];

export const PROFILE_THEMES: ProfileThemeOption[] = [
  {
    id: "midnight-romance",
    label: "Midnight Romance",
    description: "Deep plum with rose-violet shimmer",
    bannerGradient:
      "linear-gradient(135deg, rgba(190,24,93,0.28), rgba(107,33,168,0.28))",
  },
  {
    id: "velvet-plum",
    label: "Velvet Burgundy",
    description: "Warm burgundy & wine highlights",
    bannerGradient:
      "linear-gradient(135deg, rgba(136,19,55,0.34), rgba(59,7,100,0.28))",
  },
  {
    id: "violet-aurora",
    label: "Violet Aurora",
    description: "Crisp amethyst & twilight sheen",
    bannerGradient:
      "linear-gradient(135deg, rgba(124,58,237,0.32), rgba(79,70,229,0.22))",
  },
  {
    id: "soft-petal",
    label: "Soft Rose",
    description: "Gentle blush glow for airy profiles",
    bannerGradient:
      "linear-gradient(135deg, rgba(244,114,182,0.24), rgba(168,85,247,0.22))",
  },
  {
    id: "starlight-dusk",
    label: "Starlight Dusk",
    description: "Nocturnal indigo & soft lavender",
    bannerGradient:
      "linear-gradient(135deg, rgba(30,27,75,0.5), rgba(139,92,246,0.28))",
  },
];

export const DEFAULT_AVATAR_STYLE: AvatarStyleOption["id"] = "sparkle-bloom";
export const DEFAULT_AVATAR_PALETTE: AvatarPaletteOption["id"] = "rose-plum";

const STYLE_SET = new Set<string>(AVATAR_STYLES.map((s) => s.id));
const PALETTE_SET = new Set<string>(AVATAR_PALETTES.map((p) => p.id));

export function encodeVybeAvatarToken(
  style: AvatarStyleOption["id"] = DEFAULT_AVATAR_STYLE,
  palette: AvatarPaletteOption["id"] = DEFAULT_AVATAR_PALETTE,
): string {
  const safeStyle = STYLE_SET.has(style) ? style : DEFAULT_AVATAR_STYLE;
  const safePalette = PALETTE_SET.has(palette)
    ? palette
    : DEFAULT_AVATAR_PALETTE;
  return `vybe-avatar:${safeStyle}:${safePalette}`;
}

export function deterministicAvatarFromSeed(seed: string): {
  style: AvatarStyleOption["id"];
  palette: AvatarPaletteOption["id"];
} {
  const safeSeed = typeof seed === "string" && seed.length > 0 ? seed : "vybe";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i += 1) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const styleIdx = (hash >>> 0) % AVATAR_STYLES.length;
  const paletteIdx = (hash >>> 3) % AVATAR_PALETTES.length;
  return {
    style: (AVATAR_STYLES[styleIdx] ?? AVATAR_STYLES[0]!).id,
    palette: (AVATAR_PALETTES[paletteIdx] ?? AVATAR_PALETTES[0]!).id,
  };
}

export function parseVybeAvatarToken(
  token?: string | null,
  seed = "vybe",
): {
  style: AvatarStyleOption["id"];
  palette: AvatarPaletteOption["id"];
  paletteConfig: AvatarPaletteOption;
} {
  if (token && token.startsWith("vybe-avatar:")) {
    const [, rawStyle, rawPalette] = token.split(":");
    const style = (
      STYLE_SET.has(rawStyle ?? "") ? rawStyle : DEFAULT_AVATAR_STYLE
    ) as AvatarStyleOption["id"];
    const palette = (
      PALETTE_SET.has(rawPalette ?? "") ? rawPalette : DEFAULT_AVATAR_PALETTE
    ) as AvatarPaletteOption["id"];
    const paletteConfig =
      AVATAR_PALETTES.find((p) => p.id === palette) ?? AVATAR_PALETTES[0]!;
    return { style, palette, paletteConfig };
  }

  const fallback = deterministicAvatarFromSeed(seed);
  const paletteConfig =
    AVATAR_PALETTES.find((p) => p.id === fallback.palette) ??
    AVATAR_PALETTES[0]!;
  return { ...fallback, paletteConfig };
}

export function getProfileThemeConfig(themeId?: string | null) {
  return (
    PROFILE_THEMES.find((t) => t.id === themeId) ?? PROFILE_THEMES[0]!
  );
}
