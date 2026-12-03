export interface CreateServerProps {
  name: string;
  iconAttachmentId?: string;
}

export interface ServerType {
  id: string;
  name: string;
  iconUrl?: string;
}

export interface ServerMember {
  id: string;
  nickname?: string | null;
  joinedAt: string;
  isOwner: boolean;
  user: { id: string; username: string; avatar?: string | null };
  roles: Array<{ id: string; name: string; color: string }>;
}
