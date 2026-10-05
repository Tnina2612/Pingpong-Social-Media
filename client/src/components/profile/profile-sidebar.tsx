import { BellRing, Code2, ExternalLink, Figma, MessageCircle, Music2, Radio } from "lucide-react";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import type { CurrentUserProfile } from "@/types";

interface Props {
  profile: CurrentUserProfile;
}

export const ProfileSidebar = ({ profile }: Props) => (
  <aside className="flex flex-col gap-4 lg:col-span-4">
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[16px] leading-6 font-bold">
          <Radio className="size-5 text-[#ae3115]" /> Frequent Voice Stages
        </h2>
        <Link
          to="/homepage/message"
          className="text-[11px] font-bold text-[#3525cd] hover:underline"
        >
          Explore
        </Link>
      </div>
      <div className="space-y-3">
        <div className="rounded-xl bg-[#eff4ff] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6ffbbe] px-2 py-0.5 text-[11px] font-bold text-[#002113]">
              <span className="size-1.5 animate-pulse rounded-full bg-[#005338]" /> Live Now
            </span>
            <span className="text-[11px] text-[#777587]">Community stage</span>
          </div>
          <h3 className="truncate text-[16px] leading-6 font-bold">
            Design Systems Lab: Daily Sync
          </h3>
          <p className="truncate text-[13px] leading-[18px] text-[#777587]">
            Discussing variable modes and layout tokens
          </p>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex -space-x-2">
              {["bg-[#d3e4fe]", "bg-[#e2dfff]", "bg-[#ffdad2]"].map((color) => (
                <span key={color} className={`size-6 rounded-full ring-2 ring-white ${color}`} />
              ))}
            </div>
            <Link
              to="/homepage/message"
              className="rounded-full bg-[#4f46e5] px-3 py-1 text-[11px] font-bold text-white"
            >
              Hop In
            </Link>
          </div>
        </div>
        <div className="rounded-xl bg-[#eff4ff] p-3.5">
          <span className="text-[11px] font-semibold text-[#777587]">Scheduled for tomorrow</span>
          <h3 className="mt-1 truncate text-[16px] leading-6 font-bold">
            Motion & Micro-interactions
          </h3>
          <p className="truncate text-[13px] leading-[18px] text-[#777587]">
            With creators from across Pingpong
          </p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#3525cd]">You're invited</span>
            <BellRing className="size-[18px] text-[#777587]" />
          </div>
        </div>
      </div>
    </section>

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-[16px] leading-6 font-bold">Top Collaborators</h2>
          <p className="text-[13px] leading-[18px] text-[#777587]">People in your circle</p>
        </div>
        <span className="text-[11px] font-bold text-[#3525cd]">
          See {profile.stats.friendCount}
        </span>
      </div>
      <div className="space-y-3">
        {profile.topCollaborators.length === 0 && (
          <p className="rounded-xl bg-[#eff4ff] p-4 text-center text-[13px] text-[#777587]">
            Connect with people to see collaborators here.
          </p>
        )}
        {profile.topCollaborators.map((person) => (
          <div key={person.id} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative shrink-0">
                <img
                  src={person.avatar || fallbackAvatar}
                  alt={person.username}
                  className="size-10 rounded-full object-cover"
                />
                <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#005338] ring-2 ring-white" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-bold">{person.username}</span>
                <span className="block max-w-[160px] truncate text-[13px] text-[#777587]">
                  {person.bio || "Pingpong collaborator"}
                </span>
              </span>
            </div>
            <Link
              to="/homepage/messages"
              aria-label={`Message ${person.username}`}
              className="rounded-full p-2 text-[#3525cd] hover:bg-[#eff4ff]"
            >
              <MessageCircle className="size-[18px]" />
            </Link>
          </div>
        ))}
      </div>
    </section>

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-[16px] leading-6 font-bold">Connected Integrations</h2>
      <div className="space-y-2.5">
        {[
          {
            icon: Music2,
            color: "text-[#005338]",
            title: "Spotify",
            detail: "Ready to connect",
            state: "",
          },
          {
            icon: Figma,
            color: "text-[#3525cd]",
            title: "Figma Workspace",
            detail: `@${profile.username}`,
            state: "Active",
          },
          {
            icon: Code2,
            color: "text-[#0b1c30]",
            title: "GitHub Code",
            detail: `@${profile.username}`,
            state: "Synced",
          },
        ].map(({ icon: Icon, color, title, detail, state }) => (
          <div
            key={title}
            className="flex items-center justify-between rounded-xl bg-[#eff4ff] p-2.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#dce9ff] ${color}`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{title}</span>
                <span className="block truncate text-[11px] text-[#777587]">{detail}</span>
              </span>
            </div>
            {state ? (
              <span className="rounded-full bg-[#d3e4fe] px-2 py-0.5 text-[11px] text-[#464555]">
                {state}
              </span>
            ) : (
              <ExternalLink className="size-4 text-[#777587]" />
            )}
          </div>
        ))}
      </div>
    </section>
  </aside>
);
