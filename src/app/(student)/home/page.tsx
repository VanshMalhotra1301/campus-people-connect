import type { Metadata } from "next";
import { HomeDashboard } from "@/features/feed/home-dashboard";
import {
  getCampusSidebarData,
  getHomeFeedData,
  getProfileOverviewData,
} from "@/services";

export const metadata: Metadata = {
  title: "Home",
  description: "Campus feed, stories, confessions, and live university pulse.",
};

export default async function StudentHomePage() {
  const [{ stories }, { currentProfile, suggestedProfiles }, campusData] =
    await Promise.all([
      getHomeFeedData(),
      getProfileOverviewData(),
      getCampusSidebarData(),
    ]);

  return (
    <HomeDashboard
      currentUser={currentProfile}
      stories={stories}
      trendingConfessions={campusData.trendingConfessions}
      suggestedProfiles={suggestedProfiles}
      todaysQuestion={campusData.todaysQuestion}
      upcomingEvent={campusData.upcomingEvents[0]!}
    />
  );
}
