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
  roles: Array<{ id: string; name: string; color: string; permissions: number }>;
}

/** Mirrors the server's ServerPermission bit flags (server/libs/common/enums). */
export const ServerPermission = {
  ADMINISTRATOR: 1 << 0,
  KICK_MEMBERS: 1 << 3,
} as const;

/** Whether a member's combined roles grant a permission; administrators have them all. */
export const memberHasPermission = (
  member: Pick<ServerMember, "roles"> | undefined,
  permission: number,
) => {
  const granted = member?.roles.reduce((bits, role) => bits | role.permissions, 0) ?? 0;
  return (
    (granted & ServerPermission.ADMINISTRATOR) === ServerPermission.ADMINISTRATOR ||
    (granted & permission) === permission
  );
};
