export interface CampusEvent {
  id: string;
  title: string;
  hostCommunity: string;
  location: string;
  dateLabel: string;
  timeLabel: string;
  attendeesCount: number;
  spotsHighlight?: string;
  category: "Social" | "Music" | "Coffee" | "Workshop";
  imageUrl?: string;
}

export interface QuestionOption {
  id: string;
  label: string;
  votes: number;
}

export interface TodaysQuestion {
  id: string;
  prompt: string;
  campusTag: string;
  totalResponses: number;
  options: QuestionOption[];
}

export interface TrendingTopic {
  id: string;
  tag: string;
  category: string;
  postsCountLabel: string;
}

export interface CampusHighlight {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
}
