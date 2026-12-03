import { FileText, Link, LockKeyhole, UserRound } from "lucide-react";
import { Link as RouterLink } from "react-router-dom";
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
      <div
        aria-hidden="true"
        className="h-24 w-full shrink-0 rounded-t-2xl bg-gradient-to-r from-[#3525cd] to-[#4d44e3]"
      />

      <div className="-mt-10 flex flex-col items-center px-4 pb-2 text-center">
        <img
          src={participant.avatar || fallbackAvatar}
          alt=""
          className="size-20 rounded-full object-cover shadow-md ring-4 ring-white"
        />
        <h3 className="mt-2 text-[20px] leading-7 font-bold text-[#0b1c30]">
          {participant.username}
        </h3>
        <span className="text-[12px] leading-4 font-semibold text-[#464555]">{handle}</span>
        {participant.bio && (
          <p className="mt-2 text-[13px] leading-[18px] text-[#464555]">{participant.bio}</p>
        )}

        <RouterLink
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#eff4ff] px-4 py-2 text-[13px] font-semibold text-[#3525cd] transition-colors hover:bg-[#e5eeff]"
          to={`/homepage/profile/${participant.id}`}
        >
          <UserRound aria-hidden="true" className="size-4" /> View profile
        </RouterLink>
      </div>

      <div className="space-y-4 p-4">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[16px] leading-6 font-bold text-[#0b1c30]">Shared Media</h4>
            <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
              {sharedMedia.length}
            </span>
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
                <span className="flex aspect-square items-center justify-center rounded-lg bg-[#e5eeff] text-[12px] font-bold text-[#464555]">
                  +{sharedMedia.length - 5}
                </span>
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
            <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
              {sharedFiles.length}
            </span>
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
