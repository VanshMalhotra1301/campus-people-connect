export type ConfessionCategory =
  | "Crush"
  | "Library Lore"
  | "Late Night"
  | "Dorm Tea"
  | "Hot Take";

export interface Confession {
  id: string;
  code: string;
  campusZone: string;
  category: ConfessionCategory;
  body: string;
  createdAtLabel: string;
  heartsCount: number;
  relatesCount: number;
  repliesCount: number;
  isTrending?: boolean;
}
