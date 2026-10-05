import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  Edit3,
  History,
  Link2,
  MapPin,
  Mic2,
  Settings,
  Share2,
  Sparkles,
  Waves,
} from "lucide-react";
import fallbackAvatar from "@/assets/avatar.png";
import type { CurrentUserProfile } from "@/types";

interface Props {
  profile: CurrentUserProfile;
  onEdit: () => void;
}

const formatJoinedDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(date));

export const ProfileHeader = ({ profile, onEdit }: Props) => {
  const handle = `@${profile.username.toLowerCase().replace(/\s+/g, "_")}`;
  const badges = profile.selectedCategories.slice(0, 3);

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl bg-white shadow-sm">
      <div className="relative h-48 overflow-hidden bg-gradient-to-r from-[#c3c0ff] via-[#d3e4fe] to-[#ffb4a3] sm:h-64 md:h-72">
        <div className="absolute -top-20 -right-16 size-80 rounded-full bg-[#fd6a49]/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-12 size-80 rounded-full bg-[#4f46e5]/20 blur-3xl" />
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_25%_30%,white_0,transparent_32%),radial-gradient(circle_at_72%_65%,white_0,transparent_28%)]" />
        <button
          type="button"
          className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[12px] font-semibold shadow-sm backdrop-blur-md hover:bg-white"
        >
          <Camera className="size-4 text-[#777587]" /> Edit Banner
        </button>
        <div className="absolute bottom-3 left-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#777587] shadow-sm sm:left-6">
          <CheckCircle2 className="size-3.5 text-[#3525cd]" /> pingpong.com/{handle}
        </div>
      </div>

      <div className="relative px-4 pt-0 pb-6 sm:px-8">
        <div className="-mt-16 mb-6 flex flex-col justify-between gap-4 md:-mt-20 md:flex-row md:items-end">
          <div className="relative flex items-end gap-4">
            <div className="group relative shrink-0">
              <div className="size-28 overflow-hidden rounded-full bg-white p-1 shadow-md sm:size-36">
                <img
                  src={profile.avatar || fallbackAvatar}
                  alt={`${profile.username}'s profile`}
                  className="size-full rounded-full object-cover"
                />
              </div>
              <span className="absolute right-2 bottom-2 size-5 rounded-full bg-[#4edea3] ring-4 ring-white" />
            </div>
            <div className="mb-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-[24px] leading-8 font-bold tracking-tight">
                  {profile.username}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e2dfff] px-2 py-0.5 text-[11px] font-bold text-[#3525cd]">
                  <CheckCircle2 className="size-3.5" /> Pro
                </span>
              </div>
              <p className="text-[16px] leading-6 font-medium text-[#464555]">{handle}</p>
              <p className="text-[14px] leading-[22px] text-[#777587]">
                Pingpong creator workspace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-2 rounded-full bg-[#4f46e5] px-5 py-2.5 text-[16px] font-semibold text-white shadow-md transition-transform hover:scale-[1.01] hover:bg-[#3525cd]"
            >
              <Edit3 className="size-[18px]" /> Edit Profile
            </button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full bg-[#dce9ff] px-4 py-2.5 text-[16px] font-semibold hover:bg-[#d3e4fe]"
            >
              <Share2 className="size-[18px]" /> <span className="hidden sm:inline">Share</span>
            </button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full bg-[#dce9ff] px-4 py-2.5 text-[16px] font-semibold hover:bg-[#d3e4fe]"
            >
              <History className="size-[18px]" />{" "}
              <span className="hidden lg:inline">Activity Log</span>
            </button>
            <button
              type="button"
              aria-label="Profile settings"
              className="rounded-full bg-[#dce9ff] p-2.5 hover:bg-[#d3e4fe]"
            >
              <Settings className="size-5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="mb-5 inline-flex max-w-full items-center gap-3 rounded-full bg-[#eff4ff] px-4 py-2 text-left shadow-sm hover:bg-[#e5eeff]"
        >
          <span className="relative flex items-center justify-center">
            <span className="absolute size-3 animate-ping rounded-full bg-[#4edea3]/75" />
            <span className="size-2.5 rounded-full bg-[#005338]" />
          </span>
          <span className="truncate text-[13px] leading-[18px]">
            <strong>Available to Drop In</strong>
            <span className="hidden text-[#777587] sm:inline"> · Open for a spontaneous ping</span>
          </span>
          <Waves className="size-4 shrink-0 text-[#777587]" />
        </button>

        <p className="mb-4 max-w-3xl text-[16px] leading-[26px]">
          {profile.bio ||
            "Building ideas in public, meeting thoughtful people, and sharing what I learn along the way. Ping me anytime for a collaboration!"}
        </p>

        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] leading-[18px] text-[#777587]">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-[18px]" /> Your workspace
          </span>
          <span className="flex items-center gap-1.5 font-medium text-[#3525cd]">
            <Link2 className="size-[18px] text-[#777587]" /> pingpong.social/{profile.username}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-[18px]" /> Joined {formatJoinedDate(profile.createdAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="size-[18px]" /> Local Time:{" "}
            {new Intl.DateTimeFormat(undefined, {
              hour: "numeric",
              minute: "2-digit",
            }).format(new Date())}
          </span>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dce9ff] px-3 py-1 text-[12px] font-semibold">
            <Sparkles className="size-4 text-[#ae3115]" /> Founding Member
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e2dfff] px-3 py-1 text-[12px] font-semibold text-[#3525cd]">
            <Mic2 className="size-4" /> Audio Stage Host
          </span>
          {badges.map((badge) => (
            <span
              key={badge}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#6ffbbe] px-3 py-1 text-[12px] font-semibold text-[#002113]"
            >
              <CheckCircle2 className="size-4" /> {badge}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#eff4ff]/70 p-4 sm:grid-cols-4">
          {[
            [profile.stats.postCount, "Total Pings"],
            [profile.stats.friendCount, "Circles (Friends)"],
            [profile.stats.friendCount, "Following"],
            [profile.stats.communityCount, "Communities"],
          ].map(([value, label], index) => (
            <div key={label} className="flex flex-col">
              <span
                className={`text-[20px] leading-7 font-bold ${index === 3 ? "text-[#3525cd]" : ""}`}
              >
                {value}
              </span>
              <span className="text-[11px] leading-[14px] font-semibold tracking-wider text-[#777587] uppercase">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
