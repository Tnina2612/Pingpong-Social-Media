import { Camera, Loader2, Trash2, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import toast from "react-hot-toast";
import fallbackAvatar from "@/assets/avatar.png";
import { useUploadMedia } from "@/services/homepage/upload";
import { useUpdateCurrentUser } from "@/services/profile";
import type { CurrentUserProfile, UpdateCurrentUserInput } from "@/types";
import type { UploadType } from "@/types/upload";

// Matches the server's upload limit (MAX_UPLOAD_BYTES in upload.controller.ts).
const MAX_AVATAR_BYTES = 10 * 1024 * 1024;

interface Props {
  profile: CurrentUserProfile;
  onClose: () => void;
}

interface AvatarUpload {
  preview: string;
  attachment?: UploadType;
}

export const EditProfileDialog = ({ profile, onClose }: Props) => {
  const fileInputId = useId();
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar || "");
  const [avatarUpload, setAvatarUpload] = useState<AvatarUpload>();
  const { mutate: updateProfile, isPending: isSaving } = useUpdateCurrentUser();
  const { mutate: uploadMedia, isPending: isUploading } = useUploadMedia();

  const avatarPreview = avatarUpload?.preview || avatarUrl.trim() || fallbackAvatar;
  const hasAvatar = Boolean(avatarUpload || avatarUrl.trim());

  useEffect(
    () => () => {
      if (avatarUpload) URL.revokeObjectURL(avatarUpload.preview);
    },
    [avatarUpload],
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so choosing the same file again still triggers a change.
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file (PNG, JPEG, WebP or GIF).");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Images must be 10 MB or smaller.");
      return;
    }

    const previousUrl = avatarUrl;
    const preview = URL.createObjectURL(file);
    setAvatarUpload({ preview });
    setAvatarUrl("");

    const formData = new FormData();
    formData.append("file", file);
    uploadMedia(formData, {
      onSuccess: (attachment) =>
        setAvatarUpload((current) =>
          current?.preview === preview ? { preview, attachment } : current,
        ),
      onError: () => {
        setAvatarUpload((current) => (current?.preview === preview ? undefined : current));
        setAvatarUrl(previousUrl);
      },
    });
  };

  const removeAvatar = () => {
    setAvatarUpload(undefined);
    setAvatarUrl("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isUploading) return;

    const input: UpdateCurrentUserInput = { username: username.trim(), bio: bio.trim() };
    if (avatarUpload?.attachment) {
      input.avatarAttachmentId = avatarUpload.attachment.id;
    } else {
      const nextUrl = avatarUrl.trim();
      if (nextUrl !== (profile.avatar || "")) input.avatar = nextUrl || null;
    }

    updateProfile(input, { onSuccess: onClose });
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#213145]/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
        className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[#dce9ff] px-6 py-4">
          <div>
            <h2 className="text-[20px] leading-7 font-bold">Edit profile</h2>
            <p className="text-[13px] leading-[18px] text-[#777587]">
              Keep your Pingpong identity up to date.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="rounded-full p-2 text-[#777587] hover:bg-[#eff4ff] hover:text-[#0b1c30]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="space-y-4 p-6">
          <div className="flex items-center gap-4 rounded-2xl bg-[#eff4ff] p-4">
            <label
              htmlFor={fileInputId}
              className="group relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-full focus-within:ring-2 focus-within:ring-[#3525cd]/40 focus-within:ring-offset-2"
            >
              <img src={avatarPreview} alt="Profile preview" className="size-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center bg-[#0b1c30]/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="size-5" />
              </span>
              {isUploading && (
                <span className="absolute inset-0 flex items-center justify-center bg-[#0b1c30]/45 text-white">
                  <Loader2 aria-label="Uploading photo" className="size-5 animate-spin" />
                </span>
              )}
              <input
                id={fileInputId}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor={fileInputId}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#4f46e5] px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#3525cd]"
                >
                  <Camera className="size-4" />
                  {hasAvatar ? "Change photo" : "Upload photo"}
                </label>
                {hasAvatar && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#ba1a1a] hover:bg-[#ffdad6] disabled:opacity-60"
                  >
                    <Trash2 className="size-4" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[#777587]">
                {isUploading
                  ? "Uploading your photo…"
                  : "PNG, JPEG, WebP or GIF up to 10 MB. A square image works best."}
              </p>
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold">Username</span>
            <input
              required
              maxLength={30}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-xl bg-[#eff4ff] px-4 py-3 text-[14px] outline-none focus:ring-2 focus:ring-[#3525cd]/20"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold">Bio</span>
            <textarea
              rows={4}
              maxLength={160}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              className="w-full resize-none rounded-xl bg-[#eff4ff] px-4 py-3 text-[14px] outline-none focus:ring-2 focus:ring-[#3525cd]/20"
            />
            <span className="mt-1 block text-right text-[11px] text-[#777587]">
              {bio.length}/160
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold">
              Or use an image URL <span className="font-normal text-[#777587]">(optional)</span>
            </span>
            <input
              type="url"
              value={avatarUrl}
              onChange={(event) => {
                setAvatarUpload(undefined);
                setAvatarUrl(event.target.value);
              }}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-xl bg-[#eff4ff] px-4 py-3 text-[14px] outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
            />
          </label>
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#dce9ff] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#eff4ff] px-5 py-2.5 text-[14px] font-semibold hover:bg-[#dce9ff]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || isUploading || !username.trim()}
            className="rounded-full bg-[#4f46e5] px-5 py-2.5 text-[14px] font-semibold text-white shadow-md hover:bg-[#3525cd] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : isUploading ? "Uploading..." : "Save changes"}
          </button>
        </footer>
      </form>
    </div>
  );
};
