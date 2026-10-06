import type { Attachment } from "./attachment";

export interface CreatePostProps {
  content: string;
  attachmentIds?: string[];
}

export interface PostType {
  id: string;
  content: string;
  attachments?: Attachment[];
  createdAt: string;
  author: {
    id?: string;
    username?: string;
    avatar?: string;
  };
  isLiked: boolean;
  stats: {
    likeCount: number;
    commentCount: number;
  };
  feedSource?: "FRIEND" | "AI_VECTOR" | "CATEGORY_MATCH" | "COMMUNITY";
}
