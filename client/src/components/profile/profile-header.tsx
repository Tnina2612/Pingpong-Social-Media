import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  MessageCircle,
  Settings,
  Share2,
  UserPlus,
  UserRoundCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import fallbackAvatar from "@/assets/avatar.png";
import {
  useRemoveFriend,
  useRespondToFriendRequest,
  useSendFriendRequest,
} from "@/services/friendships";
import type { CurrentUserProfile, PublicUserProfile } from "@/types";

interface Props {
  profile: CurrentUserProfile | PublicUserProfile;
  onEdit?: () => void;
  variant?: "owner" | "visitor";
}

const formatJoinedDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(date));

const secondaryButton =
  "flex min-h-11 items-center gap-1.5 rounded-full bg-[#dce9ff] px-4 py-2.5 text-[15px] font-semibold transition-colors hover:bg-[#d3e4fe] disabled:cursor-not-allowed disabled:opacity-60";
const primaryButton =
  "flex min-h-11 items-center gap-2 rounded-full bg-[#4f46e5] px-5 py-2.5 text-[15px] font-semibold text-white shadow-md transition-colors hover:bg-[#3525cd] disabled:cursor-not-allowed disabled:opacity-60";

const FriendshipAction = ({ profile }: { profile: PublicUserProfile }) => {
  const sendRequest = useSendFriendRequest();
  const respond = useRespondToFriendRequest();
  const removeFriend = useRemoveFriend();
  const relationship = profile.relationship;

  if (relationship?.status === "BLOCKED") return null;

  if (relationship?.status === "ACCEPTED") {
    return (
      <button
        className={secondaryButton}
        disabled={removeFriend.isPending}
        onClick={() => {
          if (window.confirm(`Remove ${profile.username} from your friends?`)) {
            removeFriend.mutate(profile.id);
          }
        }}
        title="Remove friend"
        type="button"
      >
        <UserRoundCheck aria-hidden="true" className="size-[18px]" /> Friends
      </button>
    );
  }

  if (relationship?.status === "PENDING") {
    return relationship.requestedByViewer ? (
      <button className={secondaryButton} disabled type="button">
        <Clock3 aria-hidden="true" className="size-[18px]" /> Request sent
      </button>
    ) : (
      <button
        className={primaryButton}
        disabled={respond.isPending}
        onClick={() => respond.mutate({ userId: profile.id, accept: true })}
        type="button"
      >
        <UserRoundCheck aria-hidden="true" className="size-[18px]" /> Accept request
      </button>
    );
  }

  return (
    <button
      className={primaryButton}
      disabled={sendRequest.isPending}
      onClick={() => sendRequest.mutate(profile.id)}
      type="button"
    >
      <UserPlus aria-hidden="true" className="size-[18px]" /> Add friend
    </button>
  );
};

export const ProfileHeader = ({ profile, onEdit, variant = "owner" }: Props) => {
  const handle = `@${profile.username.toLowerCase().replace(/\s+/g, "_")}`;
  const interests = profile.selectedCategories.slice(0, 6);

  const copyProfileLink = async () => {
    const url = `${window.location.origin}/homepage/profile/${profile.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Profile link copied");
    } catch {
      toast.error("Couldn't copy the link. Copy it from the address bar instead.");
    }
  };

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl bg-white shadow-sm">
      <div
        aria-hidden="true"
        className="relative h-40 overflow-hidden bg-gradient-to-r from-[#c3c0ff] via-[#d3e4fe] to-[#ffb4a3] sm:h-56 md:h-64"
      >
        <div className="absolute -top-20 -right-16 size-80 rounded-full bg-[#fd6a49]/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-12 size-80 rounded-full bg-[#4f46e5]/20 blur-3xl" />
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_25%_30%,white_0,transparent_32%),radial-gradient(circle_at_72%_65%,white_0,transparent_28%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent via-white/20 to-white/75" />
      </div>

      <div className="relative px-4 pt-0 pb-6 sm:px-8">
        <div className="-mt-16 mb-6 flex flex-col justify-between gap-4 md:-mt-20 md:flex-row md:items-end">
          <div className="relative flex items-end gap-4">
            <div className="size-28 shrink-0 overflow-hidden rounded-full bg-white p-1 shadow-md sm:size-36">
              <img
                alt={`${profile.username}'s profile`}
                className="size-full rounded-full object-cover"
                src={profile.avatar || fallbackAvatar}
              />
            </div>
            <div className="mb-1 min-w-0">
              <h1 className="truncate text-[24px] leading-8 font-bold tracking-tight">
                {profile.username}
              </h1>
              <p className="text-[16px] leading-6 font-medium text-[#464555]">{handle}</p>
            </div>
          </div>

          {variant === "owner" ? (
            <div className="flex flex-wrap items-center gap-2">
              <button className={primaryButton} onClick={onEdit} type="button">
                <Edit3 aria-hidden="true" className="size-[18px]" /> Edit Profile
              </button>
              <button className={secondaryButton} onClick={copyProfileLink} type="button">
                <Share2 aria-hidden="true" className="size-[18px]" /> Share
              </button>
              <Link
                aria-label="Settings"
                className="inline-flex size-11 items-center justify-center rounded-full bg-[#dce9ff] hover:bg-[#d3e4fe]"
                to="/homepage/settings"
              >
                <Settings aria-hidden="true" className="size-5" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {"relationship" in profile && <FriendshipAction profile={profile} />}
              <Link className={secondaryButton} to={`/homepage/messages?userId=${profile.id}`}>
                <MessageCircle aria-hidden="true" className="size-[18px]" /> Message
              </Link>
            </div>
          )}
        </div>

        {profile.bio ? (
          <p className="mb-4 max-w-3xl text-[16px] leading-[26px]">{profile.bio}</p>
        ) : variant === "owner" ? (
          <p className="mb-4 max-w-3xl text-[15px] leading-6 text-[#777587]">
            Add a short bio so people know what you&apos;re into.{" "}
            <button
              className="font-semibold text-[#3525cd] hover:underline"
              onClick={onEdit}
              type="button"
            >
              Write a bio
            </button>
          </p>
        ) : null}

        <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] leading-[18px] text-[#777587]">
          <span className="flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-[18px]" /> Joined{" "}
            {formatJoinedDate(profile.createdAt)}
          </span>
        </div>

        {interests.length > 0 && (
          <ul aria-label="Interests" className="mb-6 flex flex-wrap items-center gap-2">
            {interests.map((interest) => (
              <li
                className="inline-flex items-center gap-1.5 rounded-full bg-[#6ffbbe] px-3 py-1 text-[12px] font-semibold text-[#002113] capitalize"
                key={interest}
              >
                <CheckCircle2 aria-hidden="true" className="size-4" /> {interest}
              </li>
            ))}
          </ul>
        )}

        <dl className="grid grid-cols-3 gap-3 rounded-xl bg-[#eff4ff]/70 p-4">
          {[
            [profile.stats.postCount, "Posts"],
            [profile.stats.friendCount, "Friends"],
            [profile.stats.communityCount, "Communities"],
          ].map(([value, label]) => (
            <div className="flex flex-col-reverse" key={label}>
              <dt className="text-[11px] leading-[14px] font-semibold tracking-wider text-[#777587] uppercase">
                {label}
              </dt>
              <dd className="text-[20px] leading-7 font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
