import {
  ArrowLeft,
  ChevronDown,
  Globe,
  Image,
  Lock,
  type LucideIcon,
  Mic,
  MoreHorizontal,
  Settings,
  Smile,
  User,
  Users,
  X,
} from "lucide-react";
import React, { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Spinner } from "@/components/ui/spinner";
import { useAuthUser } from "@/hooks";
import { useCreatePost } from "@/services/homepage";
import { useDeleteMedia, useUploadMedia } from "@/services/homepage/upload";
import type { UploadType } from "@/types/upload";

const iconMap: Record<string, LucideIcon> = {
  Public: Globe,
  Friends: Users,
  Specific: User,
  "Only me": Lock,
  Custom: Settings,
};

const audiences = [
  {
    name: "Public",
    description: "Anyone using Pingpong",
  },
  {
    name: "Friends",
    description: "Your accepted Pingpong friends",
  },
  {
    name: "Specific",
    description: "Only show to some friends",
  },
  {
    name: "Only me",
    description: "Only you can see your post",
  },
  {
    name: "Custom",
    description: "Include and exclude friends",
  },
];

interface Props {
  onClose: () => void;
}

export default function CreatePostModal({ onClose }: Props) {
  const [view, setView] = useState("post");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState("Friends");
  const [attachments, setAttachments] = useState<UploadType[]>([]);

  const { user } = useAuthUser();
  const { mutate: createPost, isPending: isCreatePostPending } = useCreatePost();
  const { mutate: uploadMedia, isPending: isUploadMediaPending } = useUploadMedia();
  const { mutate: deleteMedia } = useDeleteMedia();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      // Upload multiple files
      Array.from(selectedFiles).forEach((file) => {
        const formData = new FormData();
        formData.append("file", file);
        uploadMedia(formData, {
          onSuccess: (data) => {
            setAttachments((prev) => [...prev, data]);
          },
        });
      });
    }
  };

  const handleRemoveMedia = (indexToRemove: number) => {
    const mediaToDelete = attachments[indexToRemove];
    if (mediaToDelete) {
      deleteMedia({ publicId: mediaToDelete.publicId });
    }
    setAttachments((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleCloseEditingPost = () => {
    setContent("");
    setAudience("Friends");
    const attachmentsCopy = [...attachments];
    setAttachments([]);
    onClose();
    attachmentsCopy.forEach((attachment) => {
      deleteMedia({ publicId: attachment.publicId });
    });
  };

  const handleCreatePost = () => {
    if (!content.trim()) return;
    const attachmentIds = attachments.map((a) => a.id);
    createPost({
      content,
      attachmentIds,
    });
    setContent("");
    setAudience("Friends");
    setAttachments([]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#213145]/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isCreatePostPending && !isUploadMediaPending) {
          handleCloseEditingPost();
        }
      }}
    >
      <div
        aria-label="Create a post"
        aria-modal="true"
        className="max-h-[92dvh] w-full max-w-[520px] overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(11,28,48,0.28)]"
        role="dialog"
      >
        <div
          className={`flex w-[200%] transition-transform duration-300 ease-out ${
            view === "audience" ? "-translate-x-1/2" : ""
          }`}
        >
          {/* ================= POST SECTION ================= */}
          <section
            aria-hidden={view !== "post"}
            className={`w-1/2 shrink-0 ${
              view === "post" ? "max-h-[92dvh] overflow-y-auto" : "h-0 overflow-hidden"
            }`}
            inert={view !== "post"}
          >
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#dce9ff] bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
              <div>
                <h2 className="text-[20px] leading-7 font-bold tracking-[-0.01em] text-[#0b1c30]">
                  Create post
                </h2>
                <p className="text-[12px] leading-4 text-[#777587]">
                  Share an update with your community.
                </p>
              </div>
              <button
                aria-label="Close post composer"
                className="rounded-full p-2 text-[#777587] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isCreatePostPending || isUploadMediaPending}
                onClick={handleCloseEditingPost}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>

            <div className="p-5 sm:p-6">
              {/* User Info */}
              <div className="flex items-center gap-3">
                <img
                  alt={`${user?.username || "Pingpong member"}'s avatar`}
                  className="size-11 rounded-full object-cover ring-2 ring-[#eff4ff]"
                  src={user?.avatar || fallbackAvatar}
                />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-[#0b1c30]">
                    {user?.username || "Pingpong member"}
                  </p>
                  <button
                    className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#eff4ff] px-2.5 py-1 text-[11px] font-semibold text-[#464555] transition-colors hover:bg-[#e5eeff] hover:text-[#3525cd]"
                    onClick={() => setView("audience")}
                    type="button"
                  >
                    {(() => {
                      const Icon = iconMap[audience];
                      return <Icon className="size-3.5" />;
                    })()}
                    <span>{audience}</span>
                    <ChevronDown className="size-3" />
                  </button>
                </div>
              </div>

              {/* Textarea */}
              <textarea
                autoFocus
                className="mt-5 min-h-32 w-full resize-none rounded-2xl bg-[#f8f9ff] p-4 text-[16px] leading-6 text-[#0b1c30] outline-none transition-all placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20"
                onChange={(event) => setContent(event.target.value)}
                placeholder="What’s moving through your world?"
                value={content}
              />

              {/* Uploaded media */}
              {attachments.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {attachments.map((attachment, index) => (
                    <div
                      className="group relative overflow-hidden rounded-2xl bg-[#eff4ff]"
                      key={attachment.publicId}
                    >
                      {attachment.type === "IMAGE" && (
                        <img
                          alt={`Upload ${index + 1}`}
                          className="h-44 w-full object-cover"
                          src={attachment.url}
                        />
                      )}
                      {attachment.type === "VIDEO" && (
                        <video
                          className="h-44 w-full object-cover"
                          controls
                          preload="metadata"
                          src={attachment.url}
                        />
                      )}
                      {attachment.type === "AUDIO" && (
                        <div className="flex h-44 items-center px-4">
                          <audio
                            className="w-full"
                            controls
                            preload="metadata"
                            src={attachment.url}
                          >
                            <track kind="captions" />
                          </audio>
                        </div>
                      )}
                      {attachment.type === "FILE" && (
                        <div className="flex h-44 items-center justify-center p-4 text-center text-[13px] font-semibold text-[#464555]">
                          {attachment.filename}
                        </div>
                      )}
                      <button
                        aria-label={`Remove ${attachment.filename}`}
                        className="absolute top-2 right-2 rounded-full bg-white/95 p-2 text-[#464555] shadow-md transition-colors hover:bg-[#fff0ec] hover:text-[#ae3115] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3525cd] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        onClick={() => handleRemoveMedia(index)}
                        type="button"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Options */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce9ff] bg-white p-3 shadow-sm">
                <p className="text-[13px] font-semibold text-[#464555]">Add to your post</p>
                <div className="flex items-center gap-1">
                  <label
                    aria-label="Upload images or video"
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#e6f4ef] text-[#005338] transition-colors hover:bg-[#cdeadd]"
                    htmlFor="file-upload"
                  >
                    <Image className="size-[18px]" />
                  </label>
                  <input
                    accept=".png,.jpg,.jpeg,.mp4,.mov"
                    className="sr-only"
                    id="file-upload"
                    multiple
                    onChange={handleFileChange}
                    type="file"
                  />
                  {[
                    [User, "Tag people", "text-[#3525cd]"],
                    [Smile, "Add a feeling", "text-[#ae7c00]"],
                    [Mic, "Add audio", "text-[#ae3115]"],
                    [MoreHorizontal, "More options", "text-[#464555]"],
                  ].map(([Icon, label, color]) => (
                    <button
                      aria-label={label as string}
                      className={`flex size-9 items-center justify-center rounded-full transition-colors hover:bg-[#eff4ff] ${color as string}`}
                      key={label as string}
                      type="button"
                    >
                      <Icon className="size-[18px]" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Post Button */}
              <button
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#4f46e5] px-5 py-3 text-[14px] font-semibold text-white shadow-md transition-all hover:bg-[#3525cd] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#c7c4d8] disabled:shadow-none"
                disabled={!content.trim() || isCreatePostPending || isUploadMediaPending}
                onClick={handleCreatePost}
                type="button"
              >
                {(isCreatePostPending || isUploadMediaPending) && (
                  <Spinner className="size-4 text-white" />
                )}
                {isUploadMediaPending
                  ? "Uploading…"
                  : isCreatePostPending
                    ? "Publishing…"
                    : "Publish post"}
              </button>
            </div>
          </section>

          {/* ================= AUDIENCE SECTION ================= */}
          <section
            aria-hidden={view !== "audience"}
            className={`w-1/2 shrink-0 ${
              view === "audience" ? "max-h-[92dvh] overflow-y-auto" : "h-0 overflow-hidden"
            }`}
            inert={view !== "audience"}
          >
            <header className="sticky top-0 z-10 flex items-center border-b border-[#dce9ff] bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
              <button
                aria-label="Back to post composer"
                className="mr-3 rounded-full p-2 text-[#777587] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
                onClick={() => setView("post")}
                type="button"
              >
                <ArrowLeft className="size-5" />
              </button>
              <div>
                <h2 className="text-[20px] leading-7 font-bold tracking-[-0.01em]">
                  Select audience
                </h2>
                <p className="text-[12px] leading-4 text-[#777587]">
                  Choose who can discover this post.
                </p>
              </div>
            </header>

            <div className="p-5 sm:p-6">
              <div className="rounded-2xl bg-[#eff4ff] p-4">
                <p className="text-[15px] font-bold">Who can see your post?</p>
                <p className="mt-1 text-[13px] leading-5 text-[#464555]">
                  Your post can appear in feeds and on your profile.
                </p>
              </div>

              <ul className="mt-4 space-y-2">
                {audiences.map((item) => (
                  <li key={item.name}>
                    <button
                      className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
                        audience === item.name
                          ? "bg-[#e5eeff] ring-1 ring-[#c6c0ff]"
                          : "hover:bg-[#f8f9ff]"
                      }`}
                      onClick={() => {
                        setAudience(item.name);
                        setView("post");
                      }}
                      type="button"
                    >
                      <span
                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                          audience === item.name
                            ? "bg-white text-[#3525cd]"
                            : "bg-[#eff4ff] text-[#464555]"
                        }`}
                      >
                        {(() => {
                          const Icon = iconMap[item.name];
                          return <Icon className="size-5" />;
                        })()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-bold">{item.name}</span>
                        <span className="block text-[12px] leading-4 text-[#777587]">
                          {item.description}
                        </span>
                      </span>
                      <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          audience === item.name ? "border-[#4f46e5]" : "border-[#c7c4d8]"
                        }`}
                      >
                        {audience === item.name && (
                          <span className="size-2.5 rounded-full bg-[#4f46e5]" />
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
