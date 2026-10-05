import { Camera, X } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { useUpdateCurrentUser } from "@/services/profile";
import type { CurrentUserProfile } from "@/types";

interface Props {
  profile: CurrentUserProfile;
  onClose: () => void;
}

export const EditProfileDialog = ({ profile, onClose }: Props) => {
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio || "");
  const [avatar, setAvatar] = useState(profile.avatar || "");
  const { mutate: updateProfile, isPending } = useUpdateCurrentUser();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    updateProfile(
      { username: username.trim(), bio: bio.trim(), avatar: avatar.trim() || undefined },
      { onSuccess: onClose },
    );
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
            <img
              src={avatar || fallbackAvatar}
              alt="Profile preview"
              className="size-16 rounded-full object-cover"
            />
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#3525cd]">
              <Camera className="size-4" /> Paste an image URL below to update your avatar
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
            <span className="mb-1.5 block text-[13px] font-semibold">Avatar URL</span>
            <input
              type="url"
              value={avatar}
              onChange={(event) => setAvatar(event.target.value)}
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
            disabled={isPending || !username.trim()}
            className="rounded-full bg-[#4f46e5] px-5 py-2.5 text-[14px] font-semibold text-white shadow-md hover:bg-[#3525cd] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save changes"}
          </button>
        </footer>
      </form>
    </div>
  );
};
