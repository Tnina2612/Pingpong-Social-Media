import { ArrowUp, Code2, Gift, Mic, Plus, Smile, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCreateMessage } from "@/services/chat";
import { useUploadMedia } from "@/services/homepage/upload";
import type { Message } from "@/types/message";
import type { UploadType } from "@/types/upload";

interface Props {
  channelId: string;
  channelName?: string;
  replyMsg?: Message | null;
  onReplyClear?: () => void;
}

export const MessageInput = ({
  channelId,
  channelName = "general-design",
  replyMsg: externalReplyMsg,
  onReplyClear,
}: Props) => {
  const { mutate: uploadMedia, isPending: uploadMediaPending } = useUploadMedia();
  const { mutate: createMessage, isPending: createMessagePending } = useCreateMessage();
  const [attachments, setAttachments] = useState<UploadType[]>([]);
  const [content, setContent] = useState("");
  const [replyMsg, setReplyMsg] = useState<Message | null>(externalReplyMsg ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles) return;
    Array.from(selectedFiles).forEach((file) => {
      const formData = new FormData();
      formData.append("file", file);
      uploadMedia(formData, {
        onSuccess: (data) => setAttachments((current) => [...current, data]),
      });
    });
  };

  const handleCreateMessage = () => {
    if ((!content.trim() && attachments.length === 0) || !channelId) return;
    createMessage(
      {
        channelId,
        content,
        attachmentIds: attachments.map((attachment) => attachment.id),
        replyToId: replyMsg?.id,
      },
      {
        onSuccess: () => {
          setContent("");
          setAttachments([]);
          setReplyMsg(null);
          onReplyClear?.();
        },
      },
    );
  };

  useEffect(() => setReplyMsg(externalReplyMsg ?? null), [externalReplyMsg]);

  return (
    <footer className="shrink-0 bg-white p-4">
      {replyMsg && (
        <div className="mb-2 flex items-center justify-between rounded-xl bg-[#eff4ff] p-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#777587]">
              Replying to{" "}
              <span className="font-semibold text-[#3525cd]">{replyMsg.sender.username}</span>
            </p>
            <p className="line-clamp-1 text-sm text-[#464555]">{replyMsg.content}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setReplyMsg(null);
              onReplyClear?.();
            }}
            className="ml-2 text-[#777587] hover:text-[#0b1c30]"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map((attachment) => (
            <div key={attachment.id} className="group relative rounded-lg bg-[#eff4ff] p-2">
              {attachment.type?.startsWith("IMAGE") ? (
                <img
                  src={attachment.url}
                  alt="Upload preview"
                  className="max-h-24 max-w-32 rounded object-contain"
                />
              ) : (
                <span className="text-xs text-[#464555]">📎 {attachment.type || "File"}</span>
              )}
              <button
                type="button"
                onClick={() =>
                  setAttachments((current) => current.filter((item) => item.id !== attachment.id))
                }
                className="absolute -top-2 -right-2 rounded-full bg-[#ba1a1a] p-1 text-white opacity-0 group-hover:opacity-100"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex min-h-[112px] flex-col justify-between gap-2 rounded-2xl bg-[#eff4ff] p-2 shadow-sm transition-all focus-within:ring-2 focus-within:ring-[#3525cd]/20">
        <div className="flex items-center gap-2 px-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileChange}
            className="hidden"
            disabled={uploadMediaPending}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadMediaPending}
            title="Attach file"
            className="rounded-full bg-[#e5eeff] p-1.5 text-[#464555] hover:bg-[#dce9ff]"
          >
            <Plus className="size-5" />
          </button>
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleCreateMessage();
              }
            }}
            disabled={createMessagePending}
            placeholder={`Message #${channelName}`}
            className="w-full bg-transparent text-[14px] text-[#0b1c30] outline-none placeholder:text-[#777587]"
          />
        </div>
        <div className="flex items-center justify-between px-1 pt-1">
          <div className="flex items-center gap-1 text-[#464555]">
            <button
              type="button"
              title="Insert GIF"
              className="rounded-lg p-1.5 hover:bg-[#dce9ff]"
            >
              <Gift className="size-5" />
            </button>
            <button
              type="button"
              title="Emoji picker"
              className="rounded-lg p-1.5 hover:bg-[#dce9ff]"
            >
              <Smile className="size-5" />
            </button>
            <button
              type="button"
              title="Code block"
              className="rounded-lg p-1.5 hover:bg-[#dce9ff]"
            >
              <Code2 className="size-5" />
            </button>
            <button
              type="button"
              title="Voice memo"
              className="rounded-lg p-1.5 hover:bg-[#dce9ff]"
            >
              <Mic className="size-5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-[#777587] sm:inline">Return to send</span>
            <button
              type="button"
              onClick={handleCreateMessage}
              disabled={createMessagePending || !channelId}
              className="flex size-8 items-center justify-center rounded-full bg-[#4f46e5] text-white shadow-sm transition-transform hover:scale-105 disabled:opacity-50"
            >
              <ArrowUp className="size-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
