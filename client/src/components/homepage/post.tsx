import { Heart, MessageCircle, MoreHorizontal, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthUser } from "@/hooks";
import { useLike } from "@/services/homepage/like";
import { useDeletePost, useGetPostById } from "@/services/homepage/post";
import { AttachmentType, type PostType } from "@/types";
import { formatDate } from "@/utils";
import { PostModal } from "./post-modal";

interface PostProps {
  post: PostType;
  featured?: boolean;
}

const POST_IMAGE_MAX_HEIGHT = 520;

interface PostImageProps {
  src: string;
  alt: string;
}

const PostImage = ({ src, alt }: PostImageProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [shouldCrop, setShouldCrop] = useState(false);

  const updateCropMode = useCallback(() => {
    const container = containerRef.current;
    const image = imageRef.current;

    if (!container || !image?.naturalWidth || !image.naturalHeight) return;

    const uncroppedHeight = (container.clientWidth * image.naturalHeight) / image.naturalWidth;
    setShouldCrop(uncroppedHeight > POST_IMAGE_MAX_HEIGHT);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(updateCropMode);
    observer.observe(container);
    return () => observer.disconnect();
  }, [updateCropMode]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden bg-[#e5eeff] ${shouldCrop ? "h-[520px]" : ""}`}
    >
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        onLoad={updateCropMode}
        className={`w-full object-center transition-transform duration-300 hover:scale-[1.02] ${
          shouldCrop ? "h-full object-cover" : "h-auto object-contain"
        }`}
      />
    </div>
  );
};

const PostOptions = ({ postId }: { postId: string }) => {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { mutate: deletePost, isPending } = useDeletePost();

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !menuRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
        setConfirming(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Post options"
        className="rounded-full p-2 text-[#777587] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div
          className="absolute top-full right-0 z-20 mt-1 w-56 rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-[#dce9ff]"
          role="menu"
        >
          {confirming ? (
            <div className="p-2">
              <p className="text-[13px] leading-5 font-semibold text-[#0b1c30]">
                Delete this post?
              </p>
              <p className="mt-0.5 text-[12px] leading-4 text-[#777587]">
                Its comments, likes, and media are removed too.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  className="flex-1 rounded-full bg-[#ba1a1a] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#93000a] disabled:opacity-60"
                  disabled={isPending}
                  onClick={() => deletePost(postId)}
                  role="menuitem"
                  type="button"
                >
                  {isPending ? "Deleting…" : "Delete"}
                </button>
                <button
                  className="rounded-full bg-[#eff4ff] px-3 py-1.5 text-[12px] font-semibold text-[#464555] hover:bg-[#dce9ff]"
                  onClick={() => setConfirming(false)}
                  role="menuitem"
                  type="button"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/60"
              onClick={() => setConfirming(true)}
              role="menuitem"
              type="button"
            >
              <Trash2 className="size-4" /> Delete post
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const Post = ({ post, featured = false }: PostProps) => {
  const currentUserId = useAuthUser((state) => state.user?.id);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLike, setIsLike] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.stats?.likeCount || 0);
  const commentCount = post.stats?.commentCount || 0;
  const { data: fullPost } = useGetPostById(post.id, isModalOpen);
  const { mutate: like, isPending } = useLike();

  const authorName = post.author?.username || "Unknown User";
  const authorAvatar =
    post.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${authorName}`;
  const handle = `@${authorName.toLowerCase().replace(/\s+/g, "_")}`;
  const hashtags = [...new Set(post.content.match(/#[A-Za-z0-9_-]+/g) || [])];
  const contentWithoutTags = post.content
    .replace(/#[A-Za-z0-9_-]+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    // A line that held only hashtags is now empty: keep at most one blank line in a row.
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const displayContent = contentWithoutTags || post.content;
  const attachments = post.attachments?.slice(0, 2) || [];
  const isOwnPost = Boolean(currentUserId) && post.author?.id === currentUserId;
  const authorProfilePath = isOwnPost
    ? "/homepage/profile"
    : `/homepage/profile/${post.author?.id || ""}`;
  const recommendationLabel =
    post.feedSource === "AI_VECTOR"
      ? "Recommended for you"
      : post.feedSource === "CATEGORY_MATCH"
        ? "Based on your interests"
        : post.feedSource === "COMMUNITY"
          ? "Popular in your circle"
          : null;

  const handleLikeClick = () => {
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

  return (
    <>
      <article className="flex w-full flex-col gap-4 rounded-xl bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between gap-3">
          <Link to={authorProfilePath} className="flex min-w-0 items-center gap-3">
            <img src={authorAvatar} alt="" className="size-11 shrink-0 rounded-full object-cover" />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1">
                <span className="truncate text-[16px] leading-6 font-bold">{authorName}</span>
                <span className="hidden truncate text-[13px] leading-[18px] text-[#777587] sm:inline">
                  · {handle}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] leading-[14px] font-semibold text-[#777587]">
                <span className={recommendationLabel ? "text-[#3525cd]" : undefined}>
                  {recommendationLabel || (isOwnPost ? "Your post" : "Pingpong member")}
                </span>
                <span>·</span>
                <span>{formatDate(post.createdAt)}</span>
              </div>
            </div>
          </Link>

          {isOwnPost && <PostOptions postId={post.id} />}
        </header>

        <div className="flex flex-col gap-2.5">
          <p className="whitespace-pre-line text-[16px] leading-[26px] text-[#0b1c30]">
            {displayContent}
          </p>
          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {hashtags.map((tag) => (
                <span key={tag} className="text-[12px] leading-4 font-semibold text-[#3525cd]">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {attachments.length > 0 && (
          <div
            className={`grid items-start overflow-hidden rounded-xl ${attachments.length > 1 ? "grid-cols-2 gap-2" : "grid-cols-1"}`}
          >
            {attachments.map((attachment) =>
              attachment.type === AttachmentType.VIDEO ? (
                <video
                  key={attachment.publicId || attachment.url}
                  src={attachment.url}
                  controls
                  className="h-64 w-full bg-[#e5eeff] object-cover"
                >
                  <track kind="captions" />
                </video>
              ) : (
                <PostImage
                  key={attachment.publicId || attachment.url}
                  src={attachment.url}
                  alt={attachment.filename || "Post media"}
                />
              ),
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleLikeClick}
              disabled={isPending}
              aria-label={`${isLike ? "Unlike" : "Like"} post, ${likeCount} ${likeCount === 1 ? "like" : "likes"}`}
              aria-pressed={isLike}
              className={`flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[16px] leading-6 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                isLike
                  ? "bg-[#ffdad2] text-[#ae3115]"
                  : "text-[#464555] hover:bg-[#ffdad2] hover:text-[#ae3115]"
              }`}
            >
              <Heart className={`size-[18px] ${isLike ? "fill-current" : ""}`} />
              {likeCount}
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              aria-label={`Open comments, ${commentCount} ${commentCount === 1 ? "comment" : "comments"}`}
              className="flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[16px] leading-6 font-semibold text-[#464555] transition-colors hover:bg-[#e2dfff] hover:text-[#3525cd]"
            >
              <MessageCircle className="size-[18px]" />
              {commentCount}
            </button>
          </div>
        </div>

        {commentCount > 0 && featured && (
          <div className="mt-2 min-h-[110px] rounded-xl bg-[#eff4ff] p-3 text-[13px] leading-[18px] text-[#464555]">
            <div className="flex items-center gap-2.5">
              <img src={authorAvatar} alt="" className="size-8 rounded-full object-cover" />
              <div className="min-w-0">
                <span className="font-semibold text-[#0b1c30]">Conversation</span>
                <p className="truncate">There are {commentCount} replies to this ping.</p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 pl-[42px]">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="font-semibold text-[#3525cd] hover:underline"
              >
                View all {commentCount} replies
              </button>
              <span className="hidden text-[11px] text-[#777587] sm:inline">
                Open to join the discussion
              </span>
            </div>
          </div>
        )}
      </article>

      {isModalOpen && fullPost && (
        <PostModal post={fullPost} onClose={() => setIsModalOpen(false)} />
      )}
    </>
  );
};
