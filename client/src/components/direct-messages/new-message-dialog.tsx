import { Search, X } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { Skeleton } from "@/components/ui/skeleton";
import { useDirectMessageRecipients } from "@/services/direct-messages";
import type { DirectMessageUser } from "@/types/direct-message";

interface Props {
  onClose: () => void;
  onSelect: (recipient: DirectMessageUser) => void;
}

export const NewMessageDialog = ({ onClose, onSelect }: Props) => {
  const [query, setQuery] = useState("");
  const { data: recipients = [], isLoading } = useDirectMessageRecipients(query, true);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#213145]/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="New direct message"
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[#dce9ff] px-5 py-4">
          <div>
            <h2 className="text-[20px] leading-7 font-bold text-[#0b1c30]">New message</h2>
            <p className="text-[12px] leading-4 text-[#777587]">Choose someone to ping</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-[#777587] hover:bg-[#eff4ff] hover:text-[#0b1c30]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="p-4">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-[#777587]" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by username..."
              className="w-full rounded-xl bg-[#eff4ff] py-2.5 pr-3 pl-10 text-[14px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
            />
          </label>

          <div className="mt-3 max-h-80 space-y-1 overflow-y-auto [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
            {isLoading && (
              <div aria-label="Finding people" className="space-y-1" role="status">
                <span className="sr-only">Finding people…</span>
                {[0, 1, 2, 3].map((item) => (
                  <div className="flex items-center gap-3 rounded-xl p-2.5" key={item}>
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48 max-w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isLoading && recipients.length === 0 && (
              <p className="py-8 text-center text-[13px] text-[#777587]">No people found</p>
            )}
            {recipients.map((recipient) => (
              <button
                type="button"
                key={recipient.id}
                onClick={() => onSelect(recipient)}
                className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-[#eff4ff]"
              >
                <span className="relative shrink-0">
                  <img
                    src={recipient.avatar || fallbackAvatar}
                    alt=""
                    className="size-10 rounded-full object-cover"
                  />
                  <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#4edea3] ring-2 ring-white" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold text-[#0b1c30]">
                    {recipient.username}
                  </span>
                  <span className="block truncate text-[12px] text-[#777587]">
                    {recipient.bio || "Pingpong member"}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
