import type { PostType } from "./post";

export interface ProfileCollaborator {
  id: string;
  username: string;
  avatar?: string | null;
  bio?: string | null;
}

export interface CurrentUserProfile {
  id: string;
  username: string;
  email: string;
  avatar?: string | null;
  bio?: string | null;
  createdAt: string;
  selectedCategories: string[];
  stats: {
    postCount: number;
    friendCount: number;
    communityCount: number;
  };
  topCollaborators: ProfileCollaborator[];
}

export interface PublicProfileCommunity {
  id: string;
  name: string;
  iconUrl?: string | null;
  memberCount: number;
  isMutual: boolean;
}

export interface PublicUserProfile {
  id: string;
  username: string;
  avatar?: string | null;
  bio?: string | null;
  createdAt: string;
  selectedCategories: string[];
  stats: {
    postCount: number;
    friendCount: number;
    communityCount: number;
  };
  topCollaborators: ProfileCollaborator[];
  mutualConnections: ProfileCollaborator[];
  mutualConnectionCount: number;
  communities: PublicProfileCommunity[];
  relationship: {
    status: "PENDING" | "ACCEPTED" | "BLOCKED";
    requestedByViewer: boolean;
  } | null;
}

export interface UpdateCurrentUserInput {
  username?: string;
  bio?: string;
  /** An image URL, or null to remove the current avatar. */
  avatar?: string | null;
  /** An image uploaded through POST /upload, claimed by the server as the new avatar. */
  avatarAttachmentId?: string;
}

export type CurrentUserPost = PostType;
