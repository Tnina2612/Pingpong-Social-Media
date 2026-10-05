import { Bookmark, Globe2, Heart, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { PostModal } from "@/components/homepage";
import { useLike } from "@/services/homepage/like";
import { useGetPostById } from "@/services/homepage/post";
import { AttachmentType, type PostType } from "@/types";
import { formatDate } from "@/utils";

interface Props {
  post: PostType;
  pinned?: boolean;
}

export const ProfilePost = ({ post, pinned = false }: Props) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.stats.likeCount);
  const { mutate: toggleLike, isPending } = useLike();
  const { data: fullPost } = useGetPostById(post.id, isModalOpen);
  const authorName = post.author.username || "Pingpong member";
  const handle = `@${authorName.toLowerCase().replace(/\s+/g, "_")}`;

  const like = () => {
    const previous = isLiked;
    const previousCount = likeCount;
    setIsLiked(!previous);
    setLikeCount(Math.max(0, previousCount + (previous ? -1 : 1)));
    toggleLike(
      { targetId: post.id, type: "POST" },
      {
        onError: () => {
          setIsLiked(previous);
          setLikeCount(previousCount);
        },
      },
    );
  };

  return (
    <>
      <article className="rounded-2xl bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
        {pinned && (
          <div className="mb-3 flex items-center justify-between text-[12px] font-semibold text-[#3525cd]">
            <span>📌 PINNED TO TOP OF PROFILE</span>
            <button
              type="button"
              aria-label="Post options"
              className="rounded-full p-1 text-[#777587]"
            >
              <MoreHorizontal className="size-[18px]" />
            </button>
          </div>
        )}

        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={post.author.avatar || fallbackAvatar}
              alt={authorName}
              className="size-11 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[16px] leading-6 font-bold">{authorName}</span>
                <span className="text-[13px] leading-[18px] text-[#777587]">{handle}</span>
                <span className="text-[#777587]">•</span>
                <span className="text-[13px] leading-[18px] text-[#777587]">
                  {formatDate(post.createdAt)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] leading-[14px] font-semibold text-[#777587]">
                <Globe2 className="size-3.5" /> Public
              </div>
            </div>
          </div>
          {!pinned && (
            <button
              type="button"
              aria-label="Post options"
              className="rounded-full p-1 text-[#777587]"
            >
              <MoreHorizontal className="size-[18px]" />
            </button>
          )}
        </header>

        <p className="mb-4 whitespace-pre-line text-[16px] leading-[26px] text-[#0b1c30]">
          {post.content}
        </p>

        {post.attachments && post.attachments.length > 0 && (
          <div
            className={`mb-4 grid overflow-hidden rounded-xl bg-[#eff4ff] ${post.attachments.length > 1 ? "grid-cols-2 gap-2" : "grid-cols-1"}`}
          >
            {post.attachments.slice(0, 2).map((attachment) =>
              attachment.type === AttachmentType.VIDEO ? (
                <video
                  key={attachment.publicId}
                  controls
                  src={attachment.url}
                  className="max-h-[430px] w-full object-cover"
                >
                  <track kind="captions" />
                </video>
              ) : attachment.type === AttachmentType.IMAGE ? (
                <img
                  key={attachment.publicId}
                  src={attachment.url}
                  alt={attachment.filename || "Post attachment"}
                  className="max-h-[430px] w-full object-cover object-center"
                />
              ) : null,
            )}
          </div>
        )}

        <footer className="flex items-center justify-between pt-2 text-[14px] text-[#777587]">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={like}
              disabled={isPending}
              aria-pressed={isLiked}
              className={`flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[16px] leading-6 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                isLiked
                  ? "bg-[#ffdad2] text-[#ae3115]"
                  : "text-[#464555] hover:bg-[#ffdad2] hover:text-[#ae3115]"
              }`}
            >
              <Heart className={`size-[18px] ${isLiked ? "fill-current" : ""}`} />
              {likeCount}
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-3 py-1.5 text-[16px] leading-6 font-semibold text-[#464555] transition-colors hover:bg-[#e2dfff] hover:text-[#3525cd]"
            >
              <MessageCircle className="size-[18px]" />
              {post.stats.commentCount}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" title="Bookmark" className="p-1 hover:text-[#0b1c30]">
              <Bookmark className="size-5" />
            </button>
            <button type="button" title="Share post" className="p-1 hover:text-[#0b1c30]">
              <Send className="size-5" />
            </button>
          </div>
        </footer>
      </article>

      {isModalOpen && <PostModal post={fullPost || post} onClose={() => setIsModalOpen(false)} />}
    </>
  );
};
