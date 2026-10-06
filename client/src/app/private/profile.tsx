import {
  Bookmark,
  Code2,
  Eye,
  EyeOff,
  Filter,
  Image,
  Lock,
  MessageSquareText,
  Mic,
  Users,
  X,
} from "lucide-react";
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
import { useCurrentUserPosts, useCurrentUserProfile } from "@/services/profile";

const tabs = [
  { label: "Pings & Posts", icon: MessageSquareText },
  { label: "Audio Replays", icon: Mic },
  { label: "Media & Demos", icon: Image },
  { label: "Saved", icon: Bookmark, private: true },
  { label: "Communities", icon: Users },
];

export const ProfilePage = () => {
  const { data: profile, isLoading: profileLoading, error: profileError } = useCurrentUserProfile();
  const { data: posts = [], isLoading: postsLoading } = useCurrentUserPosts();
  const [activeTab, setActiveTab] = useState("Pings & Posts");
  const [viewerBarOpen, setViewerBarOpen] = useState(true);
  const [publicPreview, setPublicPreview] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const visiblePosts = useMemo(() => {
    if (activeTab === "Media & Demos") {
      return posts.filter((post) => post.attachments && post.attachments.length > 0);
    }
    if (activeTab === "Pings & Posts") return posts;
    return [];
  }, [activeTab, posts]);

  if (profileLoading) {
    return <ProfilePageSkeleton viewerBar />;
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
      {viewerBarOpen && (
        <div
          className={`flex min-h-11 items-center justify-between gap-3 px-5 py-2 text-[13px] shadow-sm transition-colors ${
            publicPreview ? "bg-[#ffdad2]" : "bg-[#dce9ff]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`size-2 shrink-0 rounded-full ${publicPreview ? "bg-[#ae3115]" : "animate-pulse bg-[#3525cd]"}`}
            />
            <span className="truncate font-semibold">
              Viewing as:{" "}
              <strong className="text-[#3525cd]">
                {publicPreview ? "Public visitor" : "You (Self Workspace)"}
              </strong>
            </span>
            {!publicPreview && (
              <span className="hidden rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#777587] md:inline-flex">
                Private edit mode active
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPublicPreview((current) => !current)}
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-semibold shadow-sm hover:bg-[#eff4ff]"
            >
              {publicPreview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              <span className="hidden sm:inline">
                {publicPreview ? "Back to My View" : "Preview Public View"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewerBarOpen(false)}
              aria-label="Dismiss viewer mode bar"
              className="rounded-full p-1 text-[#464555] hover:bg-white/60"
            >
              <X className="size-[18px]" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5">
        <ProfileHeader profile={profile} onEdit={() => setEditOpen(true)} />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <nav className="flex items-center justify-between overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm [scrollbar-width:none]">
              <div className="flex min-w-max items-center gap-1">
                {tabs.map(({ label, icon: Icon, private: isPrivate }) => {
                  const selected = activeTab === label;
                  const count =
                    label === "Pings & Posts"
                      ? posts.length
                      : label === "Media & Demos"
                        ? posts.filter((post) => post.attachments?.length).length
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
                      {isPrivate && <Lock className="size-3.5 text-[#777587]" />}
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
                Share a ping, soundbite, or UI drop to your circles...
              </button>
              <div className="hidden items-center gap-1 sm:flex">
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="rounded-full p-2 text-[#ae3115] hover:bg-[#dce9ff]"
                  title="Attach audio memo"
                >
                  <Mic className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="rounded-full p-2 text-[#3525cd] hover:bg-[#dce9ff]"
                  title="Attach media"
                >
                  <Image className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="rounded-full p-2 text-[#005338] hover:bg-[#dce9ff]"
                  title="Add code snippet"
                >
                  <Code2 className="size-5" />
                </button>
              </div>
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
                  {activeTab === "Pings & Posts"
                    ? "Share your first ping to start building your profile."
                    : `Your ${activeTab.toLowerCase()} will appear here.`}
                </p>
              </div>
            )}

            {!postsLoading &&
              visiblePosts.map((post, index) => (
                <ProfilePost key={post.id} post={post} pinned={index === 0} />
              ))}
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
