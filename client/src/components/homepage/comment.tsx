import { ChevronDown, Heart } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetReplies } from "@/services/homepage";
import { useLike } from "@/services/homepage/like";
import type { CommentType } from "@/types";

interface CommentProps {
  comment: CommentType;
  depth?: number;
  expandedComments: Set<string>;
  toggleReplies: (id: string) => void;
  onReply?: (id: string) => void;
}

const compactDate = (dateString: string) => {
  const timestamp = new Date(dateString).getTime();
  if (Number.isNaN(timestamp)) return "now";

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
};

export const Comment = ({
  comment,
  depth = 0,
  expandedComments,
  toggleReplies,
  onReply,
}: CommentProps) => {
  const isExpanded = expandedComments.has(comment.id);
  const [isLike, setIsLike] = useState(comment.isLiked);
  const [likeCount, setLikeCount] = useState(comment.stats.likeCount);
  const { mutate: like } = useLike();
  const { data: replies = [], isLoading } = useGetReplies(comment.id, isExpanded);

  const handleLikeClick = () => {
    const nextLike = !isLike;
    setIsLike(nextLike);
    setLikeCount((count) => Math.max(0, count + (nextLike ? 1 : -1)));

    like(
      { targetId: comment.id, type: "COMMENT" },
      {
        onError: () => {
          setIsLike(isLike);
          setLikeCount((count) => Math.max(0, count + (isLike ? 1 : -1)));
        },
      },
    );
  };

  const hasReplies = comment.stats.replyCount > 0;
  const authorName = comment.author.username || "Pingpong member";

  return (
    <div className={depth > 0 ? "ml-5 border-l border-[#d3e4fe] pl-2" : ""}>
      <div className="flex items-start gap-2.5 rounded-xl bg-[#eff4ff] p-2.5">
        <img
          src={comment.author.avatar || fallbackAvatar}
          alt={`${authorName}'s avatar`}
          className="mt-0.5 size-8 shrink-0 rounded-full object-cover"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-[14px] leading-5 font-semibold text-[#0b1c30]">
                {authorName}
              </span>
              <span className="shrink-0 text-[12px] leading-4 text-[#777587]">
                {compactDate(comment.createdAt)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLikeClick}
              aria-pressed={isLike}
              aria-label={isLike ? "Unlike comment" : "Like comment"}
              className={`flex shrink-0 items-center gap-1 text-[11px] leading-[14px] transition-colors ${
                isLike ? "text-[#ae3115]" : "text-[#777587] hover:text-[#ae3115]"
              }`}
            >
              <Heart className={`size-4 ${isLike ? "fill-current" : ""}`} />
              {likeCount}
            </button>
          </div>

          <p className="mt-0.5 text-[13px] leading-[18px] text-[#464555]">{comment.content}</p>

          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            {onReply && (
              <button
                type="button"
                onClick={() => onReply(comment.id)}
                className="text-[12px] leading-4 font-semibold text-[#3525cd] hover:underline"
              >
                Reply
              </button>
            )}

            {hasReplies && (
              <button
                type="button"
                onClick={() => toggleReplies(comment.id)}
                className="flex items-center gap-1 text-[11px] leading-[14px] text-[#777587] transition-colors hover:text-[#3525cd]"
              >
                <ChevronDown
                  className={`size-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                />
                {isExpanded
                  ? "Hide replies"
                  : `${comment.stats.replyCount} nested ${comment.stats.replyCount === 1 ? "reply" : "replies"}`}
              </button>
            )}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-2 space-y-2">
          {isLoading ? (
            <div aria-label="Loading replies" className="space-y-2 px-3 py-2" role="status">
              <span className="sr-only">Loading replies…</span>
              {[0, 1].map((item) => (
                <div className="flex gap-2" key={item}>
                  <Skeleton className="size-7 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            replies.map((reply) => (
              <Comment
                key={reply.id}
                comment={reply}
                depth={depth + 1}
                expandedComments={expandedComments}
                toggleReplies={toggleReplies}
                onReply={onReply}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};
