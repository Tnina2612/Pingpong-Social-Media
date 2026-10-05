export const CATEGORIES = [
  "Technology",
  "Sports",
  "Music",
  "Movies",
  "Gaming",
  "News",
  "Programming",
  "Food",
  "Fashion and beauty",
  "Business and finance",
  "Arts and culture",
  "Animal",
  "Funny",
  "Science",
  "Nature",
  "Politics",
  "Anime and manga",
] as const;

export type InterestCategory = (typeof CATEGORIES)[number];

export interface OnboardInterestProps {
  topics: string[];
}
