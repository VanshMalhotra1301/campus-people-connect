import { campusPulseRepository, confessionRepository } from "@/repositories";

export async function getCampusSidebarData() {
  const [
    trendingTopics,
    todaysQuestion,
    upcomingEvents,
    campusHighlights,
    trendingConfessions,
  ] = await Promise.all([
    campusPulseRepository.getTrendingTopics(),
    campusPulseRepository.getTodaysQuestion(),
    campusPulseRepository.getUpcomingEvents(),
    campusPulseRepository.getCampusHighlights(),
    confessionRepository.getTrendingConfessions(),
  ]);

  return {
    trendingTopics,
    todaysQuestion,
    upcomingEvents,
    campusHighlights,
    trendingConfessions,
  };
}

export async function getStudentShellBootstrap() {
  const [notifications, communities, conversations, confessions] =
    await Promise.all([
      campusPulseRepository.getNotifications(),
      campusPulseRepository.getCommunities(),
      campusPulseRepository.getConversations(),
      confessionRepository.getConfessions(),
    ]);

  return {
    notifications,
    communities,
    conversations,
    confessions,
  };
}
