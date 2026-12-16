export interface CampusCommunity {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  membersCount: number;
  activeTodayCount: number;
  accentColor: "rose" | "violet" | "coral";
  isJoined?: boolean;
}
