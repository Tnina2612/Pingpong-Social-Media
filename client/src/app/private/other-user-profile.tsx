import { Eye, Filter, Image, MessageSquareText, Mic, Network, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { OtherUserProfileSidebar, ProfileHeader, ProfilePost } from "@/components/profile";
import { usePublicUserPosts, usePublicUserProfile } from "@/services/profile";

const tabs = [
  { label: "Pings & Posts", icon: MessageSquareText },
  { label: "Audio Replays", icon: Mic },
  { label: "Media & Demos", icon: Image },
  { label: "Communities", icon: Users },
];

export const OtherUserProfilePage = () => {
  const { userId } = useParams<{ userId: string }>();
  const {
    data: profile,
    isLoading: profileLoading,
    error: profileError,
  } = usePublicUserProfile(userId);
  const { data: posts = [], isLoading: postsLoading } = usePublicUserPosts(userId);
  const [activeTab, setActiveTab] = useState("Pings & Posts");

  const visiblePosts = useMemo(() => {
    if (activeTab === "Media & Demos") {
      return posts.filter((post) => post.attachments && post.attachments.length > 0);
    }
    if (activeTab === "Pings & Posts") return posts;
    return [];
  }, [activeTab, posts]);

  if (profileLoading) {
    return (
      <div className="flex h-full items-center justify-center text-[14px] text-[#777587]">
        Loading profile...
      </div>
    );
  }

  if (profileError || !profile) {
    return (
      <div className="flex h-full items-center justify-center text-[14px] text-[#ba1a1a]">
        We couldn't load this profile.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#f8f9ff] [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
      <div className="flex min-h-11 items-center bg-[#dce9ff]/70 px-5 py-2 text-[13px] shadow-sm backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center gap-2 sm:gap-3">
          <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#464555] uppercase">
            <span className="flex size-5 items-center justify-center rounded-full bg-[#3525cd]/10 text-[#3525cd]">
              <Eye className="size-3.5" />
            </span>
            Public View
          </span>
          <span className="text-[#c7c4d8]">•</span>
          <span className="flex items-center gap-1.5 font-medium">
            <Network className="size-4 text-[#005338]" />
            {profile.relationship?.status === "ACCEPTED"
              ? `You and ${profile.username} are connected`
              : `You're viewing ${profile.username}'s public profile`}
          </span>
          {profile.mutualConnectionCount > 0 && (
            <>
              <span className="hidden text-[#c7c4d8] sm:inline">•</span>
              <span className="hidden text-[#464555] sm:inline">
                {profile.mutualConnectionCount} Mutual Connections
              </span>
            </>
          )}
          <span className="ml-auto hidden text-[11px] text-[#777587] md:inline">
            Profile ID: #{profile.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5">
        <ProfileHeader key={profile.id} profile={profile} variant="visitor" />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <nav className="flex items-center justify-between overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm [scrollbar-width:none]">
              <div className="flex min-w-max items-center gap-1">
                {tabs.map(({ label, icon: Icon }) => {
                  const selected = activeTab === label;
                  const count =
                    label === "Pings & Posts"
                      ? posts.length
                      : label === "Media & Demos"
                        ? posts.filter((post) => post.attachments?.length).length
                        : label === "Communities"
                          ? profile.stats.communityCount
                          : undefined;
                  return (
                    <button
                      type="button"
                      key={label}
                      onClick={() => setActiveTab(label)}
                      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[16px] font-semibold transition-colors ${
                        selected
                          ? "bg-[#4f46e5] text-white shadow-sm"
                          : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
                      }`}
                    >
                      <Icon className="size-[18px]" /> {label}
                      {count !== undefined && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] ${selected ? "bg-white/20" : "bg-[#d3e4fe]"}`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                title="Filter profile stream"
                className="mr-2 hidden rounded-lg p-1.5 text-[#464555] hover:bg-[#dce9ff] sm:block"
              >
                <Filter className="size-5" />
              </button>
            </nav>

            {postsLoading && (
              <div className="rounded-2xl bg-white p-8 text-center text-[14px] text-[#777587] shadow-sm">
                Loading pings...
              </div>
            )}

            {!postsLoading && visiblePosts.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <MessageSquareText className="mx-auto size-8 text-[#c7c4d8]" />
                <h2 className="mt-3 text-[16px] font-bold">Nothing public here yet</h2>
                <p className="mt-1 text-[13px] text-[#777587]">
                  {activeTab === "Pings & Posts"
                    ? `${profile.username} hasn't shared a public ping yet.`
                    : `${profile.username}'s ${activeTab.toLowerCase()} will appear here.`}
                </p>
              </div>
            )}

            {!postsLoading &&
              visiblePosts.map((post, index) => (
                <ProfilePost key={post.id} post={post} pinned={index === 0} />
              ))}
          </div>

          <OtherUserProfileSidebar profile={profile} />
        </div>
      </div>
    </div>
  );
};

export default OtherUserProfilePage;
