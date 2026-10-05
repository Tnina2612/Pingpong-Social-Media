import {
  BellOff,
  FileText,
  Link,
  LockKeyhole,
  MoreHorizontal,
  Phone,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import fallbackAvatar from "@/assets/avatar.png";
import type { DirectMessage, DirectMessageUser } from "@/types/direct-message";

interface Props {
  participant?: DirectMessageUser;
  messages: DirectMessage[];
}

const isImageUrl = (url: string) =>
  /\.(avif|gif|jpe?g|png|webp)(\?.*)?$/i.test(url) ||
  /googleusercontent\.com|res\.cloudinary\.com/i.test(url);

export const ContactDetails = ({ participant, messages }: Props) => {
  if (!participant) return null;

  const handle = `@${participant.username.toLowerCase().replace(/\s+/g, "_")}`;
  const sharedUrls = [
    ...new Set(messages.map((message) => message.fileUrl).filter(Boolean)),
  ] as string[];
  const sharedMedia = sharedUrls.filter(isImageUrl);
  const sharedFiles = sharedUrls.filter((url) => !isImageUrl(url));

  return (
    <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto rounded-2xl bg-white shadow-sm [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] xl:flex xl:w-80">
      <div className="relative flex h-24 w-full shrink-0 justify-end rounded-t-2xl bg-gradient-to-r from-[#3525cd] to-[#4d44e3] p-3">
        <button
          type="button"
          aria-label="More profile options"
          className="flex size-7 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-colors hover:bg-white/40"
        >
          <MoreHorizontal className="size-4" />
        </button>
      </div>

      <div className="-mt-10 flex flex-col items-center px-4 pb-2 text-center">
        <span className="relative">
          <img
            src={participant.avatar || fallbackAvatar}
            alt={participant.username}
            className="size-20 rounded-full object-cover ring-4 ring-white shadow-md"
          />
          <span className="absolute right-1 bottom-1 size-4 rounded-full bg-[#4edea3] ring-2 ring-white" />
        </span>
        <h3 className="mt-2 text-[20px] leading-7 font-bold text-[#0b1c30]">
          {participant.username}
        </h3>
        <span className="text-[12px] leading-4 font-semibold text-[#464555]">{handle}</span>
        <p className="mt-2 text-[13px] leading-[18px] text-[#464555]">
          {participant.bio ||
            "Building thoughtful things and sharing ideas with the Pingpong community."}
        </p>

        <div className="mt-4 grid w-full grid-cols-4 gap-2">
          {[
            [Phone, "Audio", "text-[#3525cd]"],
            [Video, "Video", "text-[#3525cd]"],
            [BellOff, "Mute", "text-[#777587]"],
            [UserPlus, "Add", "text-[#777587]"],
          ].map(([Icon, label, color]) => (
            <button
              type="button"
              key={label as string}
              className="flex flex-col items-center justify-center rounded-xl bg-[#eff4ff] px-1 py-2 text-[#0b1c30] transition-colors hover:bg-[#e5eeff]"
            >
              <Icon className={`size-[18px] ${color}`} />
              <span className="mt-1 text-[11px] leading-[14px] font-semibold">
                {label as string}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mx-3 space-y-2 rounded-xl bg-[#eff4ff]/70 px-4 py-2 text-[13px] leading-[18px] text-[#464555]">
        <div className="flex items-center gap-2">
          <Users className="size-4 shrink-0 text-[#3525cd]" />
          <span>
            <strong className="font-semibold text-[#0b1c30]">4</strong> mutual communities (Design
            Systems Lab, Indie Makers...)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <UserPlus className="size-4 shrink-0 text-[#3525cd]" />
          <span>
            <strong className="font-semibold text-[#0b1c30]">18</strong> mutual friends in common
          </span>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[16px] leading-6 font-bold text-[#0b1c30]">Shared Media</h4>
            <button
              type="button"
              className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
            >
              View all ({sharedMedia.length})
            </button>
          </div>
          {sharedMedia.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {sharedMedia.slice(0, 5).map((url) => (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  key={url}
                  className="group relative aspect-square overflow-hidden rounded-lg bg-[#e5eeff]"
                >
                  <img
                    src={url}
                    alt="Shared media"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </a>
              ))}
              {sharedMedia.length > 5 && (
                <button
                  type="button"
                  className="flex aspect-square items-center justify-center rounded-lg bg-[#e5eeff] text-[12px] font-bold text-[#464555] hover:bg-[#dce9ff]"
                >
                  +{sharedMedia.length - 5}
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[#eff4ff] px-3 py-4 text-center text-[12px] text-[#777587]">
              No shared media yet
            </div>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[16px] leading-6 font-bold text-[#0b1c30]">Files & Links</h4>
            <button
              type="button"
              className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
            >
              See ({sharedFiles.length})
            </button>
          </div>
          <div className="space-y-2">
            {sharedFiles.slice(0, 2).map((url) => (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                key={url}
                className="flex items-center gap-2.5 rounded-xl p-2 transition-colors hover:bg-[#e5eeff]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#3525cd]/10 text-[#3525cd]">
                  {url.startsWith("http") ? (
                    <Link className="size-[18px]" />
                  ) : (
                    <FileText className="size-[18px]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] leading-[18px] font-semibold text-[#0b1c30]">
                    {url.split("/").pop()}
                  </span>
                  <span className="text-[11px] leading-[14px] text-[#464555]">
                    Shared in this conversation
                  </span>
                </span>
              </a>
            ))}
            {sharedFiles.length === 0 && (
              <p className="px-2 py-1 text-[12px] text-[#777587]">No shared files yet</p>
            )}
          </div>
        </section>

        <div className="flex items-center gap-2 pt-2 text-[#464555]">
          <LockKeyhole className="size-4 shrink-0 text-[#005338]" />
          <span className="text-[11px] leading-[14px]">Messages are protected in transit</span>
        </div>
      </div>
    </aside>
  );
};
