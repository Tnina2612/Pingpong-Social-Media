import { Reply } from "lucide-react";
import type { FC } from "react";
import type { MessageBubbleProps } from "../../types/chat";
import { Avatar } from "./Avatar";

export const MessageBubble: FC<MessageBubbleProps> = ({
  messageId,
  author,
  time,
  content,
  isAI = false,
  replyTo,
  attachments,
  onReply,
}) => (
  <article
    className={`group -mx-2 flex gap-4 rounded-2xl border-l-2 p-2 transition-colors ${
      isAI ? "border-[#4f46e5] bg-[#e2dfff]/30" : "border-transparent hover:bg-[#eff4ff]/40"
    }`}
  >
    <Avatar
      alt={author.username}
      src={author.avatar || ""}
      size="lg"
      status={isAI ? "online" : undefined}
    />
    <div className="min-w-0 flex-1">
      <div className="mb-0.5 flex items-baseline gap-2">
        <span className={`text-[16px] font-bold ${isAI ? "text-[#3525cd]" : "text-[#0b1c30]"}`}>
          {author.username}
        </span>
        {isAI && (
          <span className="rounded bg-[#4f46e5] px-1.5 text-[9px] font-bold tracking-widest text-white">
            AI ASSISTANT
          </span>
        )}
        <span className="text-[11px] text-[#777587]">{time}</span>
      </div>

      {replyTo?.content && (
        <div className="mb-2 rounded border-l-2 border-[#c7c4d8] bg-[#eff4ff] py-1 pl-2">
          <p className="text-xs text-[#777587]">
            Replying to <span className="font-semibold text-[#3525cd]">{replyTo.username}</span>
          </p>
          <p className="line-clamp-2 text-xs text-[#464555]">{replyTo.content}</p>
        </div>
      )}

      <p className="text-[14px] leading-[22px] text-[#0b1c30]">{content}</p>
      {attachments && attachments.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {attachments.map((attachment) => (
            <div key={attachment.id} className="overflow-hidden rounded-xl">
              {attachment.type === "VIDEO" ? (
                <video src={attachment.url} controls className="max-h-96 max-w-xl object-contain">
                  <track kind="captions" />
                </video>
              ) : (
                <img
                  src={attachment.url}
                  alt="Message attachment"
                  className="max-h-96 max-w-xl object-contain"
                />
              )}
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => onReply?.({ id: messageId, content, sender: author })}
        className="mt-1 text-[#777587] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[#3525cd]"
        title="Reply to this message"
      >
        <Reply className="size-4" />
      </button>
    </div>
  </article>
);
