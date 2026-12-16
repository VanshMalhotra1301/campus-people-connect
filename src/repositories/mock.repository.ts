import {
  MOCK_CAMPUS_HIGHLIGHTS,
  MOCK_COMMUNITIES,
  MOCK_CONFESSIONS,
  MOCK_CONVERSATIONS,
  MOCK_MATCH_CANDIDATES,
  MOCK_NOTIFICATIONS,
  MOCK_POSTS,
  MOCK_STORIES,
  MOCK_TODAYS_QUESTION,
  MOCK_TRENDING_TOPICS,
  MOCK_UPCOMING_EVENTS,
  CURRENT_USER_PROFILE,
  SUGGESTED_PROFILES,
} from "@/mock-data";
import type {
  ICampusPulseRepository,
  IConfessionRepository,
  IPostRepository,
  IProfileRepository,
} from "./interfaces";

export class MockPostRepository implements IPostRepository {
  async getFeedPosts() {
    return MOCK_POSTS;
  }

  async getStories() {
    return MOCK_STORIES;
  }
}

export class MockProfileRepository implements IProfileRepository {
  async getCurrentProfile() {
    return CURRENT_USER_PROFILE;
  }

  async getSuggestedProfiles() {
    return SUGGESTED_PROFILES;
  }

  async getMatchCandidates() {
    return MOCK_MATCH_CANDIDATES;
  }
}

export class MockConfessionRepository implements IConfessionRepository {
  async getConfessions() {
    return MOCK_CONFESSIONS;
  }

  async getTrendingConfessions() {
    return MOCK_CONFESSIONS.filter((confession) => confession.isTrending);
  }
}

export class MockCampusPulseRepository implements ICampusPulseRepository {
  async getTrendingTopics() {
    return MOCK_TRENDING_TOPICS;
  }

  async getTodaysQuestion() {
    return MOCK_TODAYS_QUESTION;
  }

  async getUpcomingEvents() {
    return MOCK_UPCOMING_EVENTS;
  }

  async getCampusHighlights() {
    return MOCK_CAMPUS_HIGHLIGHTS;
  }

  async getCommunities() {
    return MOCK_COMMUNITIES;
  }

  async getNotifications() {
    return MOCK_NOTIFICATIONS;
  }

  async getConversations() {
    return MOCK_CONVERSATIONS;
  }
}

export const postRepository: IPostRepository = new MockPostRepository();
export const profileRepository: IProfileRepository = new MockProfileRepository();
export const confessionRepository: IConfessionRepository =
  new MockConfessionRepository();
export const campusPulseRepository: ICampusPulseRepository =
  new MockCampusPulseRepository();
