export type VybeTheme = "midnight-romance" | "light-rose";

export interface ThemeOption {
  id: VybeTheme;
  label: string;
  description: string;
}

export const DEFAULT_THEME: VybeTheme = "midnight-romance";

export const THEME_STORAGE_KEY = "vybe-theme";

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "midnight-romance",
    label: "Midnight Romance",
    description: "Deep midnight plum, dark burgundy, rose pink & soft lavender.",
  },
  {
    id: "light-rose",
    label: "Light Rose",
    description: "Warm petal ivory, soft rose blush & deep plum typography.",
  },
];
