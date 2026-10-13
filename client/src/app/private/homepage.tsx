import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import {
  CreatePost,
  LeftSidebar,
  Post,
  PostSkeleton,
  RightSidebar,
  SubLayout,
} from "@/components/homepage";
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

const FeedFilters = ({
  isRefreshing,
  onRefresh,
}: {
  isRefreshing: boolean;
  onRefresh: () => void;
}) => (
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
          title="Refresh feed"
          aria-label="Refresh feed"
          disabled={isRefreshing}
          onClick={onRefresh}
          className="rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30] disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw className={`size-5 ${isRefreshing ? "animate-spin" : ""}`} />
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
  const {
    data,
    isLoading,
    isError,
    isFetchNextPageError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
    refreshFeed,
  } = useGetAllPosts();
  const feedRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const posts = useMemo(() => {
    const uniquePosts = new Map<string, PostType>();
    for (const post of data?.pages.flat() ?? []) uniquePosts.set(post.id, post);
    return Array.from(uniquePosts.values());
  }, [data]);
  const handleRefresh = () => {
    feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    refreshFeed();
  };

  useEffect(() => {
    const root = feedRef.current;
    const target = loadMoreRef.current;
    if (!root || !target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { root, rootMargin: "320px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return (
    <SubLayout>
      <LeftSidebar />

      <div
        ref={feedRef}
        className="flex h-full min-w-0 max-w-4xl flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]"
      >
        <FeedFilters isRefreshing={isFetching && !isFetchingNextPage} onRefresh={handleRefresh} />
        <CreatePost />

        {isLoading && (
          <div aria-busy="true" aria-label="Loading posts" className="space-y-4" role="status">
            <span className="sr-only">Loading posts…</span>
            <PostSkeleton />
            <PostSkeleton media={false} />
          </div>
        )}

        {isError && posts.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center text-[14px] text-[#ba1a1a] shadow-sm">
            Error loading posts
          </div>
        )}

        {!isLoading && !isError && posts.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center text-[14px] text-[#777587] shadow-sm">
            No posts yet
          </div>
        )}

        {posts.map((post: PostType, index: number) => (
          <Post key={post.id} post={post} featured={index === 0} />
        ))}

        {!isLoading && !isFetchNextPageError && <div ref={loadMoreRef} className="h-px shrink-0" />}

        {isFetchingNextPage && (
          <div aria-label="Loading more posts" role="status">
            <span className="sr-only">Loading more posts…</span>
            <PostSkeleton media={false} />
          </div>
        )}

        {isFetchNextPageError && (
          <button
            type="button"
            onClick={() => void fetchNextPage()}
            className="rounded-xl bg-white p-5 text-center text-[14px] font-semibold text-[#3525cd] shadow-sm"
          >
            Couldn&apos;t load more posts. Try again
          </button>
        )}

        {!isLoading && !isError && !hasNextPage && posts.length > 0 && (
          <p className="py-4 text-center text-[13px] font-medium text-[#777587]">
            You&apos;re all caught up.
          </p>
        )}
      </div>

      <RightSidebar />
    </SubLayout>
  );
};
