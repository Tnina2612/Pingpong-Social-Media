import { AudioWaveform, Box, ChevronRight, MessageSquare, TerminalSquare } from "lucide-react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import type { PublicUserProfile } from "@/types";

interface Props {
  profile: PublicUserProfile;
}

const compactNumber = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1,
});

const communityIcons = [Box, AudioWaveform, TerminalSquare];
const communityColors = [
  "bg-[#e2dfff] text-[#3525cd]",
  "bg-[#ffdad2] text-[#ae3115]",
  "bg-[#6ffbbe] text-[#005338]",
];

export const OtherUserProfileSidebar = ({ profile }: Props) => {
  const firstName = profile.username.split(/\s+/)[0] || profile.username;

  return (
    <aside className="flex flex-col gap-4 lg:col-span-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 className="text-[20px] leading-7 font-semibold">Mutual Connections</h2>
          <span className="text-[11px] font-bold text-[#3525cd]">
            {profile.mutualConnectionCount} in common
          </span>
        </div>
        <p className="mb-4 text-[13px] leading-[18px] text-[#464555]">
          Colleagues and creators you both know.
        </p>

        <div className="space-y-3">
          {profile.mutualConnections.length === 0 && (
            <p className="rounded-xl bg-[#eff4ff] p-4 text-center text-[13px] text-[#777587]">
              You don't have mutual connections yet.
            </p>
          )}
          {profile.mutualConnections.map((person) => (
            <div key={person.id} className="flex items-center justify-between gap-3">
              <Link
                to={`/homepage/profile/${person.id}`}
                className="flex min-w-0 items-center gap-3"
              >
                <img
                  src={person.avatar || fallbackAvatar}
                  alt={person.username}
                  className="size-9 shrink-0 rounded-full object-cover"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[16px] leading-5 font-bold">
                    {person.username}
                  </span>
                  <span className="block truncate text-[13px] leading-[18px] text-[#777587]">
                    {person.bio || "Pingpong member"}
                  </span>
                </span>
              </Link>
              <Link
                to={`/homepage/messages?userId=${person.id}`}
                aria-label={`Message ${person.username}`}
                className="rounded-full p-1.5 text-[#3525cd] hover:bg-[#eff4ff]"
              >
                <MessageSquare className="size-[18px]" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="truncate text-[20px] leading-7 font-semibold">
            {firstName}'s Communities
          </h2>
          <span className="shrink-0 text-[11px] text-[#777587]">
            {profile.stats.communityCount} Total
          </span>
        </div>

        <div className="space-y-1">
          {profile.communities.length === 0 && (
            <p className="rounded-xl bg-[#eff4ff] p-4 text-center text-[13px] text-[#777587]">
              No public communities to show.
            </p>
          )}
          {profile.communities.map((community, index) => {
            const Icon = communityIcons[index % communityIcons.length];
            return (
              <Link
                key={community.id}
                to="/homepage/message"
                className="flex items-center justify-between gap-3 rounded-xl p-2 transition-colors hover:bg-[#eff4ff]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  {community.iconUrl ? (
                    <img
                      src={community.iconUrl}
                      alt=""
                      className="size-10 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${communityColors[index % communityColors.length]}`}
                    >
                      <Icon className="size-5" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] leading-5 font-bold">
                      {community.name}
                    </span>
                    <span className="block truncate text-[13px] leading-[18px] text-[#777587]">
                      {compactNumber.format(community.memberCount)} members
                      {community.isMutual ? " · Both Members" : ""}
                    </span>
                  </span>
                </span>
                <ChevronRight className="size-[18px] shrink-0 text-[#777587]" />
              </Link>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
