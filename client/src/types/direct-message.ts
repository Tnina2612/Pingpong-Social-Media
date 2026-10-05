import type { User } from "./user";

export interface DirectMessageUser extends Pick<User, "id" | "username" | "avatar"> {
  bio?: string | null;
  lastSeen?: string;
}

export interface DirectMessage {
  id: string;
  createdAt: string;
  updatedAt: string;
  content: string | null;
  fileUrl: string | null;
  deleted: boolean;
  conversationId: string;
  senderId: string;
  sender: DirectMessageUser;
}

export interface DirectConversation {
  id: string;
  createdAt: string;
  userOneId: string;
  userTwoId: string;
  userOne: DirectMessageUser;
  userTwo: DirectMessageUser;
  directMessages: DirectMessage[];
}

export interface SendDirectMessageInput {
  receiverId: string;
  content: string;
}
