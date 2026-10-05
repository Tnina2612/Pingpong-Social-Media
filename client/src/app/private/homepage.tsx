import { ArrowUpDown, SlidersHorizontal } from "lucide-react";
import { CreatePost, LeftSidebar, Post, RightSidebar, SubLayout } from "@/components/homepage";
import { useGetAllPosts } from "@/services/homepage/post";
import type { PostType } from "@/types";

const topics = [
  "✨ All Feeds",
  "🎨 Design Systems",
  "🤖 AI & LLMs",
  "📸 Photography",
  "🎧 Soundscapes",
  "💻 Open Source",
];

const FeedFilters = () => (
  <section className="flex min-h-[89px] flex-col gap-1 rounded-xl bg-white p-2 shadow-sm">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1 rounded-full bg-[#eff4ff] p-1">
        <button
          type="button"
          className="rounded-full bg-[#4f46e5] px-4 py-1 text-[14px] leading-[22px] font-bold text-[#dad7ff] shadow-sm"
        >
          For You
        </button>
        <button
          type="button"
          className="rounded-full px-4 py-1 text-[14px] leading-[22px] font-semibold text-[#464555] transition-colors hover:text-[#0b1c30]"
        >
          Following
        </button>
      </div>
      <div className="flex items-center gap-1 text-[#777587]">
        <button
          type="button"
          title="Stream view settings"
          className="rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        >
          <SlidersHorizontal className="size-5" />
        </button>
        <button
          type="button"
          title="Latest first"
          className="rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        >
          <ArrowUpDown className="size-5" />
        </button>
      </div>
    </div>
    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 text-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {topics.map((topic, index) => (
        <button
          type="button"
          key={topic}
          className={`shrink-0 rounded-full px-3 py-1 text-[12px] leading-4 font-semibold transition-colors ${
            index === 0
              ? "bg-[#3525cd] text-white"
              : "bg-[#eff4ff] text-[#0b1c30] hover:bg-[#e5eeff]"
          }`}
        >
          {topic}
        </button>
      ))}
    </div>
  </section>
);

export const HomePage = () => {
  const { data: posts = [], isLoading, error } = useGetAllPosts();

  return (
    <SubLayout>
      <LeftSidebar />

      <div className="flex h-full min-w-0 max-w-4xl flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
        <FeedFilters />
        <CreatePost />

        {isLoading && (
          <div className="rounded-xl bg-white p-8 text-center text-[14px] text-[#777587] shadow-sm">
            Loading posts...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-white p-8 text-center text-[14px] text-[#ba1a1a] shadow-sm">
            Error loading posts
          </div>
        )}

        {!isLoading && !error && posts.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center text-[14px] text-[#777587] shadow-sm">
            No posts yet
          </div>
        )}

        {!isLoading &&
          !error &&
          posts.map((post: PostType, index: number) => (
            <Post key={post.id} post={post} featured={index === 0} />
          ))}
      </div>

      <RightSidebar />
    </SubLayout>
  );
};
