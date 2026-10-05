import { Camera, Loader2, Plus, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useCreateServer } from "@/services/chat";
import { useUploadMedia } from "@/services/homepage/upload";
import type { UploadType } from "@/types/upload";

interface Props {
  onClose: () => void;
}

export const CreateServerModal = ({ onClose }: Props) => {
  const nameInputId = useId();
  const fileInputId = useId();
  const { mutate: createServer, isPending: isCreateServerPending } = useCreateServer();
  const { mutate: uploadMedia, isPending: isUploadMediaPending } = useUploadMedia();

  const [name, setName] = useState("");
  const [attachment, setAttachment] = useState<UploadType>();
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append("file", file);

    uploadMedia(formData, {
      onSuccess: (data: UploadType) => setAttachment(data),
    });
  };

  const handleCreateServer = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isUploadMediaPending) return;

    createServer(
      {
        name: trimmedName,
        iconAttachmentId: attachment?.id,
      },
      { onSuccess: onClose },
    );
  };

  const isPending = isCreateServerPending || isUploadMediaPending;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#213145]/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        aria-labelledby="create-community-title"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_24px_80px_rgba(11,28,48,0.22)]"
        onSubmit={handleCreateServer}
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-[#dce9ff] px-6 py-5">
          <div className="flex gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#e2dfff] text-[#3525cd]">
              <Plus className="size-5" strokeWidth={2.5} />
            </span>
            <div>
              <h2
                className="text-[20px] leading-7 font-bold tracking-tight text-[#0b1c30]"
                id="create-community-title"
              >
                Create a community
              </h2>
              <p className="mt-0.5 text-[13px] leading-[18px] text-[#777587]">
                Bring your people together in one place.
              </p>
            </div>
          </div>
          <button
            aria-label="Close create community dialog"
            className="-mt-1 -mr-1 rounded-full p-2 text-[#777587] transition-colors hover:bg-[#eff4ff] hover:text-[#0b1c30]"
            onClick={onClose}
            type="button"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="space-y-6 p-6">
          <div className="flex flex-col items-center text-center">
            <label
              className="group relative flex size-24 cursor-pointer items-center justify-center overflow-hidden rounded-[28px] border-2 border-dashed border-[#b7c8e9] bg-[#eff4ff] text-[#3525cd] transition-all hover:border-[#4f46e5] hover:bg-[#e5eeff] focus-within:ring-2 focus-within:ring-[#3525cd]/25 focus-within:ring-offset-2"
              htmlFor={fileInputId}
            >
              {preview ? (
                <img
                  alt="Community icon preview"
                  className="size-full object-cover"
                  src={preview}
                />
              ) : isUploadMediaPending ? (
                <Loader2 className="size-7 animate-spin" />
              ) : (
                <Camera className="size-7" />
              )}
              <span className="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full bg-[#4f46e5] text-white shadow-md ring-2 ring-white">
                <Plus className="size-4" strokeWidth={2.5} />
              </span>
              <input
                accept="image/*"
                className="sr-only"
                id={fileInputId}
                onChange={handleFileChange}
                type="file"
              />
            </label>
            <p className="mt-3 text-[13px] font-semibold text-[#0b1c30]">Community icon</p>
            <p className="mt-0.5 text-[12px] text-[#777587]">
              Optional · A square image works best
            </p>
          </div>

          <label className="block" htmlFor={nameInputId}>
            <span className="mb-1.5 block text-[13px] font-semibold text-[#0b1c30]">
              Community name
            </span>
            <input
              autoFocus
              className="w-full rounded-xl bg-[#eff4ff] px-4 py-3 text-[14px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:bg-white focus:ring-2 focus:ring-[#3525cd]/20"
              id={nameInputId}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Creative Toolmakers"
              value={name}
            />
            <span className="mt-1.5 block text-[12px] leading-4 text-[#777587]">
              Choose a name that describes what your community is about.
            </span>
          </label>
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#dce9ff] bg-[#fbfcff] px-6 py-4">
          <button
            className="rounded-full bg-[#eff4ff] px-5 py-2.5 text-[14px] font-semibold text-[#464555] transition-colors hover:bg-[#dce9ff] hover:text-[#0b1c30]"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="inline-flex min-w-[146px] items-center justify-center gap-2 rounded-full bg-[#4f46e5] px-5 py-2.5 text-[14px] font-semibold text-white shadow-md transition-colors hover:bg-[#3525cd] disabled:cursor-not-allowed disabled:bg-[#c7c4d8] disabled:shadow-none"
            disabled={!name.trim() || isPending}
            type="submit"
          >
            {isPending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {isUploadMediaPending
              ? "Uploading..."
              : isCreateServerPending
                ? "Creating..."
                : "Create community"}
          </button>
        </footer>
      </form>
    </div>
  );
};
