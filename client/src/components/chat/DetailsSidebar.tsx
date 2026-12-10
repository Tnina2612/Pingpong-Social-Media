import { Crown, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks";
import { useGetServerMembers } from "@/services/chat";
import { memberHasPermission, ServerPermission } from "@/types";
import { AddMemberDialog } from "./add-member-dialog";

interface Props {
  serverId: string;
}

export const DetailsSidebar = ({ serverId }: Props) => {
  const currentUserId = useAuthUser((state) => state.user?.id);
  const { data: members = [], isLoading } = useGetServerMembers(serverId);
  const [addOpen, setAddOpen] = useState(false);
  // Same rule the API enforces: moderators who can remove members can also add them.
  const canAddMembers = memberHasPermission(
    members.find((member) => member.user.id === currentUserId),
    ServerPermission.KICK_MEMBERS,
  );

  return (
    <aside
      aria-label="Community members"
      className="hidden w-60 shrink-0 select-none flex-col overflow-y-auto bg-[#e5eeff] px-2 py-4 [scrollbar-width:none] xl:flex"
    >
      <div className="flex items-center justify-between gap-2 pr-1">
        <h2 className="px-2 py-1 text-[11px] leading-[14px] font-bold tracking-wider text-[#777587] uppercase">
          Members{members.length > 0 ? ` • ${members.length}` : ""}
        </h2>
        {canAddMembers && (
          <button
            aria-label="Add members"
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#3525cd] shadow-sm transition-colors hover:bg-[#4f46e5] hover:text-white"
            onClick={() => setAddOpen(true)}
            title="Add members"
            type="button"
          >
            <UserPlus aria-hidden="true" className="size-3.5" /> Add
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="mt-2 space-y-2 px-1" role="status">
          <span className="sr-only">Loading members…</span>
          {[0, 1, 2, 3].map((item) => (
            <div className="flex items-center gap-2.5 p-1.5" key={item}>
              <Skeleton className="size-8 rounded-full bg-white/70" />
              <Skeleton className="h-4 w-24 bg-white/70" />
            </div>
          ))}
        </div>
      ) : members.length === 0 ? (
        <p className="px-2 py-3 text-[12px] text-[#777587]">
          {serverId ? "No members to show." : "Select a community to see its members."}
        </p>
      ) : (
        <ul className="mt-1 space-y-1">
          {members.map((member) => {
            const isSelf = member.user.id === currentUserId;
            const topRole = member.roles[0];
            return (
              <li key={member.id}>
                <Link
                  className="group flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors hover:bg-[#dce9ff]"
                  to={isSelf ? "/homepage/profile" : `/homepage/profile/${member.user.id}`}
                >
                  <img
                    alt=""
                    className="size-8 shrink-0 rounded-full object-cover"
                    src={member.user.avatar || fallbackAvatar}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1">
                      <span className="truncate text-[14px] font-bold text-[#0b1c30]">
                        {member.nickname || member.user.username}
                      </span>
                      {member.isOwner && (
                        <Crown
                          aria-label="Community owner"
                          className="size-3.5 shrink-0 text-[#f5b942]"
                        />
                      )}
                    </span>
                    {(topRole || isSelf) && (
                      <span
                        className="block truncate text-[11px] text-[#464555]"
                        style={topRole ? { color: topRole.color } : undefined}
                      >
                        {topRole?.name || "You"}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {addOpen && (
        <AddMemberDialog members={members} onClose={() => setAddOpen(false)} serverId={serverId} />
      )}
    </aside>
  );
};
