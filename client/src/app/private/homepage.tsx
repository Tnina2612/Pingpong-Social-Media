import { RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import {
  CreatePost,
  LeftSidebar,
  Post,
  PostSkeleton,
  RightSidebar,
  SubLayout,
} from "@/components/homepage";
import { useDocumentTitle } from "@/hooks";
import { useGetAllPosts } from "@/services/homepage/post";
import type { PostType } from "@/types";

const FeedHeader = ({
  isRefreshing,
  onRefresh,
}: {
  isRefreshing: boolean;
  onRefresh: () => void;
}) => (
  <section className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e2dfff] text-[#3525cd]">
        <Sparkles aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <h1 className="text-[16px] leading-6 font-bold">For You</h1>
        <p className="truncate text-[12px] leading-4 text-[#777587]">
          Ranked from your interests, friends, and communities
        </p>
      </div>
    </div>
    <button
      type="button"
      title="Refresh feed"
      aria-label="Refresh feed"
      disabled={isRefreshing}
      onClick={onRefresh}
      className="shrink-0 rounded-full p-2 text-[#777587] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30] disabled:cursor-wait disabled:opacity-60"
    >
      <RefreshCw className={`size-5 ${isRefreshing ? "animate-spin" : ""}`} />
    </button>
  </section>
);

export const HomePage = () => {
  useDocumentTitle("Feed");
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
        <FeedHeader isRefreshing={isFetching && !isFetchingNextPage} onRefresh={handleRefresh} />
        <CreatePost />

        {isLoading && (
          <div aria-busy="true" aria-label="Loading posts" className="space-y-4" role="status">
            <span className="sr-only">Loading posts…</span>
            <PostSkeleton />
            <PostSkeleton media={false} />
          </div>
        )}

        {isError && posts.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm" role="alert">
            <p className="text-[14px] font-semibold text-[#ba1a1a]">
              We couldn&apos;t load your feed.
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-3 rounded-full bg-[#eff4ff] px-4 py-2 text-[13px] font-semibold text-[#3525cd] hover:bg-[#e5eeff]"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !isError && posts.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <p className="text-[16px] font-bold">Your feed is empty for now</p>
            <p className="mt-1 text-[14px] text-[#777587]">
              Share the first post, or add friends and join communities to see more here.
            </p>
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
