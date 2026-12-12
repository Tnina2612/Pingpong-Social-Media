import {
  AlignLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Images,
  Link,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Mic,
  Play,
  Repeat2,
  Send,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks";
import { useCreateComment, useGetCommentsByPost } from "@/services/homepage/comment";
import { useLike } from "@/services/homepage/like";
import { AttachmentType, type PostType } from "@/types";
import { Comment } from "./comment";

interface Props {
  post: PostType;
  onClose: () => void;
}

type ViewMode = "media" | "text";

const compactDate = (dateString: string) => {
  const timestamp = new Date(dateString).getTime();
  if (Number.isNaN(timestamp)) return "now";

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const Waveform = () => {
  const heights = [12, 20, 9, 25, 16, 22, 9];

  return (
    <div className="flex items-center gap-0.5 pr-1" aria-hidden="true">
      {heights.map((height, index) => (
        <span
          key={`${height}-${index}`}
          className="w-1 rounded-full bg-[#4f46e5]"
          style={{ height }}
        />
      ))}
    </div>
  );
};

export const PostModal = ({ post, onClose }: Props) => {
  const [commentContent, setCommentContent] = useState("");
  const [parentId, setParentId] = useState<string>();
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>(post.attachments?.length ? "media" : "text");
  const [isLike, setIsLike] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.stats?.likeCount || 0);
  const { user } = useAuthUser();
  const { data: comments = [], isLoading } = useGetCommentsByPost(post.id, true);
  const { mutate: createComment, isPending } = useCreateComment();
  const { mutate: like, isPending: isLikePending } = useLike();

  const attachments = post.attachments || [];
  const totalMedia = attachments.length;
  const selectedMedia = attachments[currentMediaIndex];
  const authorName = post.author.username || "Pingpong member";
  const authorAvatar = post.author.avatar || fallbackAvatar;
  const authorHandle = `@${authorName.toLowerCase().replace(/\s+/g, "_")}`;
  const hashtags = [...new Set(post.content.match(/#[A-Za-z0-9_-]+/g) || [])];
  const displayContent =
    post.content
      .replace(/#[A-Za-z0-9_-]+/g, "")
      .replace(/[ \t]+\n/g, "\n")
      // A line that held only hashtags is now empty: keep at most one blank line in a row.
      .replace(/\n{3,}/g, "\n\n")
      .trim() || post.content;
  const commentCount = post.stats?.commentCount || comments.length;

  const handlePreviousMedia = () => {
    if (totalMedia < 2) return;
    setCurrentMediaIndex((index) => (index === 0 ? totalMedia - 1 : index - 1));
  };

  const handleNextMedia = () => {
    if (totalMedia < 2) return;
    setCurrentMediaIndex((index) => (index === totalMedia - 1 ? 0 : index + 1));
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (viewMode === "media" && event.key === "ArrowLeft") handlePreviousMedia();
      if (viewMode === "media" && event.key === "ArrowRight") handleNextMedia();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleSubmitComment = () => {
    const content = commentContent.trim();
    if (!content || isPending) return;

    createComment(
      { postId: post.id, parentId, content },
      {
        onSuccess: () => {
          setCommentContent("");
          setParentId(undefined);
        },
      },
    );
  };

  const handleLike = () => {
    if (isLikePending) return;

    const previousLike = isLike;
    const previousCount = likeCount;
    const nextLike = !previousLike;
    setIsLike(nextLike);
    setLikeCount(Math.max(0, previousCount + (nextLike ? 1 : -1)));

    like(
      { targetId: post.id, type: "POST" },
      {
        onError: () => {
          setIsLike(previousLike);
          setLikeCount(previousCount);
        },
      },
    );
  };

  const toggleReplies = (id: string) => {
    setExpandedComments((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const copyPostLink = async () => {
    await navigator.clipboard?.writeText(
      `${window.location.origin}${window.location.pathname}#post-${post.id}`,
    );
  };

  const engagementBar = (
    <div className="flex items-center justify-between border-y border-[#dce9ff] py-2.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLikePending}
          aria-pressed={isLike}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[14px] leading-5 font-semibold transition-colors disabled:opacity-60 ${
            isLike
              ? "bg-[#ffdad2] text-[#8c1900]"
              : "bg-[#eff4ff] text-[#464555] hover:bg-[#ffdad2] hover:text-[#ae3115]"
          }`}
        >
          <Heart className={`size-[18px] ${isLike ? "fill-[#ae3115] text-[#ae3115]" : ""}`} />
          {likeCount}
        </button>
        <span className="flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-2 text-[14px] leading-5 font-semibold text-[#464555]">
          <MessageCircle className="size-[18px]" />
          {commentCount}
        </span>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-2 text-[14px] leading-5 font-semibold text-[#464555] transition-colors hover:bg-[#6ffbbe] hover:text-[#005338]"
        >
          <Repeat2 className="size-[18px]" />
          {Math.floor(likeCount / 3)}
        </button>
      </div>
      <div className="flex items-center gap-1 text-[#777587]">
        <button
          type="button"
          title="Bookmark"
          className="rounded-full p-2 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        >
          <Bookmark className="size-5" />
        </button>
        <button
          type="button"
          title="Share post"
          className="rounded-full p-2 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        >
          <Send className="size-5" />
        </button>
      </div>
    </div>
  );

  const commentList = (
    <div className="space-y-2">
      {isLoading ? (
        <div aria-label="Loading comments" className="space-y-3" role="status">
          <span className="sr-only">Loading comments…</span>
          {[0, 1, 2].map((item) => (
            <div className="flex gap-3 rounded-xl bg-[#eff4ff] p-3" key={item}>
              <Skeleton className="size-8 shrink-0 rounded-full bg-white" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-28 bg-white" />
                <Skeleton className="h-3 w-full bg-white" />
                <Skeleton className="h-3 w-2/3 bg-white" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl bg-[#eff4ff] px-3 py-5 text-center text-[13px] text-[#777587]">
          No comments yet. Start the discussion.
        </div>
      ) : (
        comments.map((comment) => (
          <Comment
            key={comment.id}
            comment={comment}
            expandedComments={expandedComments}
            toggleReplies={toggleReplies}
            onReply={setParentId}
          />
        ))
      )}
    </div>
  );

  const composer = (
    <div className="border-t border-[#dce9ff] bg-white px-4 py-3">
      {parentId && (
        <div className="mb-2 flex items-center justify-between rounded-lg bg-[#eff4ff] px-3 py-1.5 text-[11px] text-[#464555]">
          <span>Replying to a comment</span>
          <button
            type="button"
            onClick={() => setParentId(undefined)}
            className="font-semibold text-[#3525cd] hover:underline"
          >
            Cancel
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <img
          src={user?.avatar || fallbackAvatar}
          alt={user?.username ? `${user.username}'s avatar` : "Your avatar"}
          className="size-8 shrink-0 rounded-full object-cover"
        />
        <div className="relative min-w-0 flex-1">
          <input
            value={commentContent}
            onChange={(event) => setCommentContent(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleSubmitComment();
              }
            }}
            placeholder={parentId ? "Write a reply..." : "Add to the discussion..."}
            className="h-10 w-full rounded-full bg-[#eff4ff] pr-[92px] pl-3 text-[13px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
          />
          <div className="absolute inset-y-0 right-1.5 flex items-center gap-1">
            <button
              type="button"
              title="Voice comment"
              className="rounded-full p-1 text-[#777587] transition-colors hover:text-[#3525cd]"
            >
              <Mic className="size-[17px]" />
            </button>
            <button
              type="button"
              onClick={handleSubmitComment}
              disabled={!commentContent.trim() || isPending}
              className="rounded-full bg-[#3525cd] px-3 py-1.5 text-[12px] leading-4 font-semibold text-white transition-colors hover:bg-[#3323cc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "..." : "Ping"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#213145]/60 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Post discussion"
        className="my-auto flex h-[min(820px,calc(100dvh-24px))] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#c7c4d8]/30 bg-white text-[#0b1c30] shadow-2xl sm:h-[min(820px,calc(100dvh-48px))] sm:rounded-3xl"
      >
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#dce9ff] bg-[#eff4ff] px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#3525cd] shadow-sm">
              <MessageSquare className="size-4" />
              <span className="hidden sm:inline">Post Discussion</span>
            </span>
            <div className="hidden items-center rounded-full bg-[#e5eeff] p-0.5 text-[11px] leading-[14px] sm:flex">
              <button
                type="button"
                onClick={() => setViewMode("media")}
                disabled={totalMedia === 0}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40 ${viewMode === "media" ? "bg-white text-[#0b1c30] shadow-sm" : "text-[#464555] hover:text-[#0b1c30]"}`}
              >
                <Images className="size-3.5" /> Rich Media Post
              </button>
              <button
                type="button"
                onClick={() => setViewMode("text")}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-all ${viewMode === "text" ? "bg-white text-[#0b1c30] shadow-sm" : "text-[#464555] hover:text-[#0b1c30]"}`}
              >
                <AlignLeft className="size-3.5" /> Text-Only Focus
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 text-[#777587]">
            <button
              type="button"
              onClick={copyPostLink}
              title="Copy link"
              className="rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
            >
              <Link className="size-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => window.open(`${window.location.pathname}#post-${post.id}`, "_blank")}
              title="Open in new tab"
              className="rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
            >
              <ExternalLink className="size-[18px]" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close modal"
              aria-label="Close post discussion"
              className="ml-1 rounded-full p-1.5 transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        {viewMode === "media" ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
            <div className="flex min-h-[600px] flex-col justify-between border-b border-[#dce9ff] bg-[#eff4ff] p-4 lg:col-span-7 lg:min-h-0 lg:border-r lg:border-b-0 lg:p-6">
              <div className="flex items-center justify-between">
                <span className="text-[11px] leading-[14px] font-semibold tracking-wider text-[#777587] uppercase">
                  Interactive gallery ({totalMedia} {totalMedia === 1 ? "item" : "items"})
                </span>
                <div className="flex items-center gap-1 text-[#777587]">
                  <button
                    type="button"
                    title="Fullscreen"
                    className="rounded-md bg-white p-1.5 shadow-sm transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
                  >
                    <Maximize2 className="size-[18px]" />
                  </button>
                  <button
                    type="button"
                    title="Zoom"
                    className="rounded-md bg-white p-1.5 shadow-sm transition-colors hover:bg-[#e5eeff] hover:text-[#0b1c30]"
                  >
                    <ZoomIn className="size-[18px]" />
                  </button>
                </div>
              </div>

              <div className="group relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-[#213145] shadow-sm">
                {selectedMedia?.type === AttachmentType.VIDEO ? (
                  <video src={selectedMedia.url} controls className="h-full w-full object-contain">
                    <track kind="captions" />
                  </video>
                ) : selectedMedia ? (
                  <img
                    src={selectedMedia.url}
                    alt={selectedMedia.filename || `Post media ${currentMediaIndex + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : null}

                {totalMedia > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePreviousMedia}
                      aria-label="Previous media"
                      className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#213145]/75 text-white opacity-0 backdrop-blur-sm transition-all group-hover:opacity-100 hover:bg-[#213145] focus:opacity-100"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMedia}
                      aria-label="Next media"
                      className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#213145]/75 text-white opacity-0 backdrop-blur-sm transition-all group-hover:opacity-100 hover:bg-[#213145] focus:opacity-100"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </>
                )}

                <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
                  <span className="truncate rounded-lg bg-[#213145]/85 px-2.5 py-1 text-[11px] leading-[14px] text-[#eaf1ff] shadow-md backdrop-blur-md">
                    {selectedMedia?.filename || `Post media ${currentMediaIndex + 1}`}
                  </span>
                  <span className="shrink-0 rounded-md bg-[#3525cd] px-2 py-1 text-[11px] leading-[14px] font-semibold text-white">
                    {currentMediaIndex + 1} / {totalMedia}
                  </span>
                </div>
              </div>

              <div className="grid min-h-0 grid-cols-2 gap-2">
                {attachments.slice(0, 2).map((attachment, index) => (
                  <button
                    type="button"
                    key={attachment.publicId || attachment.url}
                    onClick={() => setCurrentMediaIndex(index)}
                    className={`relative h-24 overflow-hidden rounded-lg border-2 bg-[#dce9ff] text-left transition-colors ${currentMediaIndex === index ? "border-[#3525cd]" : "border-transparent hover:border-[#c3c0ff]"}`}
                  >
                    {attachment.type === AttachmentType.VIDEO ? (
                      <video src={attachment.url} muted className="h-full w-full object-cover">
                        <track kind="captions" />
                      </video>
                    ) : (
                      <img src={attachment.url} alt="" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute bottom-1 left-1.5 max-w-[90%] truncate rounded bg-[#213145]/80 px-1.5 py-0.5 text-[10px] text-white">
                      {index + 1}. {attachment.filename || "Post media"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#c7c4d8]/40 bg-white p-2.5 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    aria-label="Play voice breakdown"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#3525cd] text-white shadow transition-colors hover:bg-[#3323cc]"
                  >
                    <Play className="ml-0.5 size-5 fill-current" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="truncate text-[16px] leading-6 font-semibold">
                        Voice breakdown
                      </span>
                      <span className="shrink-0 text-[12px] text-[#777587]">1:24 min</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#005338]">
                      <span className="size-1.5 rounded-full bg-[#005338]" />
                      <span className="truncate">Recorded in Design Stage room</span>
                    </div>
                  </div>
                </div>
                <Waveform />
              </div>
            </div>

            <div className="flex min-h-[600px] flex-col bg-white lg:col-span-5 lg:min-h-0">
              <div className="min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] lg:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative shrink-0">
                      <img
                        src={authorAvatar}
                        alt={authorName}
                        className="size-11 rounded-full object-cover"
                      />
                      <span className="absolute right-0 bottom-0 size-3 rounded-full bg-[#005338] ring-2 ring-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[16px] leading-6 font-bold">{authorName}</div>
                      <div className="flex items-center gap-1.5 text-[11px] leading-[14px] text-[#777587]">
                        <span className="truncate font-medium text-[#464555]">{authorHandle}</span>
                        <span>·</span>
                        <span className="shrink-0">{compactDate(post.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#3525cd] transition-colors hover:bg-[#3525cd] hover:text-white"
                  >
                    + Follow
                  </button>
                </div>

                <div className="mt-4 whitespace-pre-line text-[14px] leading-[22px] text-[#0b1c30]">
                  {displayContent}
                </div>
                {hashtags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {hashtags.map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        className="text-[12px] leading-4 font-semibold text-[#3525cd] hover:underline"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4">{engagementBar}</div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] leading-4 font-semibold tracking-wider text-[#777587] uppercase">
                      Comments ({commentCount})
                    </span>
                    <span className="text-[12px] leading-4 text-[#777587]">Sort: Top Pings</span>
                  </div>
                  {commentList}
                </div>
              </div>
              {composer}
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto bg-white [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
            <div className="mx-auto flex max-w-3xl flex-col gap-6 p-5 sm:p-8 lg:p-10">
              <div className="flex items-center justify-between gap-4 border-b border-[#dce9ff] pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={authorAvatar}
                    alt={authorName}
                    className="size-12 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[20px] leading-7 font-bold">{authorName}</div>
                    <p className="truncate text-[11px] leading-[14px] text-[#777587]">
                      {authorHandle} · Published {compactDate(post.createdAt)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded-full bg-[#eff4ff] px-3.5 py-1.5 text-[12px] font-semibold text-[#3525cd] transition-colors hover:bg-[#3525cd] hover:text-white"
                >
                  + Follow
                </button>
              </div>

              <p className="whitespace-pre-line text-[16px] leading-[26px] text-[#0b1c30]">
                {displayContent}
              </p>
              {hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#eff4ff] px-3 py-1 text-[12px] font-semibold text-[#3525cd]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {engagementBar}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[16px] leading-6 font-bold">Discussion ({commentCount})</h3>
                  <span className="text-[11px] text-[#777587]">Top Pings first</span>
                </div>
                {commentList}
              </div>
              {composer}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
