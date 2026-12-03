import { ChevronRight, Compass, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import { useGetAllServer } from "@/services/chat";
import type { CurrentUserProfile } from "@/types";

interface Props {
  profile: CurrentUserProfile;
}

const MAX_COMMUNITIES = 5;

export const ProfileSidebar = ({ profile }: Props) => {
  const { data: servers = [] } = useGetAllServer();

  return (
    <aside className="flex flex-col gap-4 lg:col-span-4">
      <section aria-labelledby="top-collaborators" className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[16px] leading-6 font-bold" id="top-collaborators">
              Top Collaborators
            </h2>
            <p className="text-[13px] leading-[18px] text-[#777587]">People in your circle</p>
          </div>
          <span className="text-[11px] font-bold text-[#3525cd]">
            {profile.stats.friendCount} {profile.stats.friendCount === 1 ? "friend" : "friends"}
          </span>
        </div>
        <div className="space-y-3">
          {profile.topCollaborators.length === 0 && (
            <p className="rounded-xl bg-[#eff4ff] p-4 text-center text-[13px] text-[#777587]">
              Connect with people to see collaborators here.
            </p>
          )}
          {profile.topCollaborators.map((person) => (
            <div className="flex items-center justify-between gap-3" key={person.id}>
              <Link
                className="flex min-w-0 items-center gap-3"
                to={`/homepage/profile/${person.id}`}
              >
                <img
                  alt=""
                  className="size-10 shrink-0 rounded-full object-cover"
                  src={person.avatar || fallbackAvatar}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-bold">{person.username}</span>
                  {person.bio && (
                    <span className="block max-w-[180px] truncate text-[13px] text-[#777587]">
                      {person.bio}
                    </span>
                  )}
                </span>
              </Link>
              <Link
                aria-label={`Message ${person.username}`}
                className="rounded-full p-2 text-[#3525cd] hover:bg-[#eff4ff]"
                to={`/homepage/messages?userId=${person.id}`}
              >
                <MessageCircle aria-hidden="true" className="size-[18px]" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="profile-communities" className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] leading-6 font-bold" id="profile-communities">
            Your Communities
          </h2>
          <Link
            className="text-[11px] font-bold text-[#3525cd] hover:underline"
            to="/homepage/message"
          >
            Open
          </Link>
        </div>
        {servers.length === 0 ? (
          <Link
            className="flex items-center gap-3 rounded-xl bg-[#eff4ff] p-4 text-[13px] text-[#464555] hover:bg-[#e5eeff]"
            to="/homepage/message"
          >
            <Compass aria-hidden="true" className="size-5 shrink-0 text-[#3525cd]" />
            Create or join a community to see it here.
          </Link>
        ) : (
          <ul className="space-y-1">
            {servers.slice(0, MAX_COMMUNITIES).map((server) => (
              <li key={server.id}>
                <Link
                  className="flex items-center justify-between gap-3 rounded-xl p-2 transition-colors hover:bg-[#eff4ff]"
                  to={`/homepage/message?server=${server.id}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {server.iconUrl ? (
                      <img
                        alt=""
                        className="size-9 shrink-0 rounded-xl object-cover"
                        src={server.iconUrl}
                      />
                    ) : (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e2dfff] text-[13px] font-bold text-[#3525cd]">
                        {server.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="truncate text-[14px] font-semibold">{server.name}</span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-[18px] shrink-0 text-[#777587]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
};
