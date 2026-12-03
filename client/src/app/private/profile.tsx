import { Image, MessageSquareText } from "lucide-react";
import { useMemo, useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import CreatePostModal from "@/components/homepage/create-post-modal";
import { PostSkeleton } from "@/components/homepage/post-skeleton";
import {
  EditProfileDialog,
  ProfileHeader,
  ProfilePageSkeleton,
  ProfilePost,
  ProfileSidebar,
} from "@/components/profile";
import { useDocumentTitle } from "@/hooks";
import { useCurrentUserPosts, useCurrentUserProfile } from "@/services/profile";

const tabs = [
  { label: "Posts", icon: MessageSquareText },
  { label: "Media", icon: Image },
];

export const ProfilePage = () => {
  useDocumentTitle("Your profile");
  const { data: profile, isLoading: profileLoading, error: profileError } = useCurrentUserProfile();
  const { data: posts = [], isLoading: postsLoading } = useCurrentUserPosts();
  const [activeTab, setActiveTab] = useState("Posts");
  const [editOpen, setEditOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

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
        We couldn't load your profile.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-[#f8f9ff] [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5">
        <ProfileHeader profile={profile} onEdit={() => setEditOpen(true)} />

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

            <section className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <img
                src={profile.avatar || fallbackAvatar}
                alt=""
                className="size-10 shrink-0 rounded-full object-cover"
              />
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="min-w-0 flex-1 truncate rounded-full bg-[#eff4ff] px-4 py-2.5 text-left text-[14px] text-[#777587] hover:bg-[#e5eeff]"
              >
                Share something with your circle…
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="rounded-full p-2 text-[#3525cd] hover:bg-[#dce9ff]"
                aria-label="Create a post with media"
              >
                <Image aria-hidden="true" className="size-5" />
              </button>
            </section>

            {postsLoading && (
              <div
                aria-busy="true"
                aria-label="Loading your posts"
                className="space-y-4"
                role="status"
              >
                <span className="sr-only">Loading your posts…</span>
                <PostSkeleton profile />
                <PostSkeleton media={false} profile />
              </div>
            )}

            {!postsLoading && visiblePosts.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <MessageSquareText className="mx-auto size-8 text-[#c7c4d8]" />
                <h2 className="mt-3 text-[16px] font-bold">Nothing here yet</h2>
                <p className="mt-1 text-[13px] text-[#777587]">
                  {activeTab === "Posts"
                    ? "Share your first post to start building your profile."
                    : "Posts with photos or videos will appear here."}
                </p>
              </div>
            )}

            {!postsLoading && visiblePosts.map((post) => <ProfilePost key={post.id} post={post} />)}
          </div>

          <ProfileSidebar profile={profile} />
        </div>
      </div>

      {editOpen && <EditProfileDialog profile={profile} onClose={() => setEditOpen(false)} />}
      {composerOpen && <CreatePostModal onClose={() => setComposerOpen(false)} />}
    </div>
  );
};

export default ProfilePage;
