import { Image, MessageSquareText } from "lucide-react";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { PostSkeleton } from "@/components/homepage/post-skeleton";
import {
  OtherUserProfileSidebar,
  ProfileHeader,
  ProfilePageSkeleton,
  ProfilePost,
} from "@/components/profile";
import { useDocumentTitle } from "@/hooks";
import { usePublicUserPosts, usePublicUserProfile } from "@/services/profile";

const tabs = [
  { label: "Posts", icon: MessageSquareText },
  { label: "Media", icon: Image },
];

export const OtherUserProfilePage = () => {
  const { userId } = useParams<{ userId: string }>();
  const {
    data: profile,
    isLoading: profileLoading,
    error: profileError,
  } = usePublicUserProfile(userId);
  const { data: posts = [], isLoading: postsLoading } = usePublicUserPosts(userId);
  const [activeTab, setActiveTab] = useState("Posts");
  useDocumentTitle(profile ? `${profile.username}'s profile` : "Profile");

  const visiblePosts = useMemo(() => {
    if (activeTab === "Media") {
      return posts.filter((post) => post.attachments && post.attachments.length > 0);
    }
    return posts;
  }, [activeTab, posts]);

  if (profileLoading) {
    return <ProfilePageSkeleton />;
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
      <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5">
        <ProfileHeader key={profile.id} profile={profile} variant="visitor" />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div
              aria-label="Profile content"
              className="flex items-center overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm [scrollbar-width:none]"
              role="tablist"
            >
              <div className="flex min-w-max items-center gap-1">
                {tabs.map(({ label, icon: Icon }) => {
                  const selected = activeTab === label;
                  const count =
                    label === "Posts"
                      ? posts.length
                      : posts.filter((post) => post.attachments?.length).length;
                  return (
                    <button
                      aria-selected={selected}
                      role="tab"
                      type="button"
                      key={label}
                      onClick={() => setActiveTab(label)}
                      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[16px] font-semibold transition-colors ${
                        selected
                          ? "bg-[#4f46e5] text-white shadow-sm"
                          : "text-[#464555] hover:bg-[#dce9ff] hover:text-[#0b1c30]"
                      }`}
                    >
                      <Icon aria-hidden="true" className="size-[18px]" /> {label}
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] ${selected ? "bg-white/20" : "bg-[#d3e4fe]"}`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {postsLoading && (
              <div aria-busy="true" aria-label="Loading posts" className="space-y-4" role="status">
                <span className="sr-only">Loading posts…</span>
                <PostSkeleton profile />
                <PostSkeleton media={false} profile />
              </div>
            )}

            {!postsLoading && visiblePosts.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <MessageSquareText className="mx-auto size-8 text-[#c7c4d8]" />
                <h2 className="mt-3 text-[16px] font-bold">Nothing public here yet</h2>
                <p className="mt-1 text-[13px] text-[#777587]">
                  {activeTab === "Posts"
                    ? `${profile.username} hasn't shared a post yet.`
                    : `Posts with photos or videos from ${profile.username} will appear here.`}
                </p>
              </div>
            )}

            {!postsLoading && visiblePosts.map((post) => <ProfilePost key={post.id} post={post} />)}
          </div>

          <OtherUserProfileSidebar profile={profile} />
        </div>
      </div>
    </div>
  );
};

export default OtherUserProfilePage;
