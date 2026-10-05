import { BarChart3, ChevronDown, Code2, Globe2, Image, Mic, Radio } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";
import CreatePostModal from "./create-post-modal";

const composerActions = [
  { label: "Media", icon: Image, color: "text-[#3525cd]" },
  { label: "Stage", icon: Radio, color: "text-[#ae3115]" },
  { label: "Code", icon: Code2, color: "text-[#006e4b]" },
  { label: "Poll", icon: BarChart3, color: "text-[#777587]", compact: true },
  { label: "Voice", icon: Mic, color: "text-[#777587]", compact: true },
];

export const CreatePost = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useAuthUser();
  const openComposer = () => setIsModalOpen(true);

  return (
    <>
      <section className="min-h-[163px] rounded-xl bg-white p-4 shadow-sm">
        <div className="flex items-start gap-2">
          <img
            src={user?.avatar || fallbackAvatar}
            alt={user?.username ? `${user.username}'s avatar` : "Your avatar"}
            className="mt-0.5 size-10 shrink-0 rounded-full object-cover"
          />
          <div className="min-w-0 flex-1">
            <textarea
              rows={2}
              readOnly
              onClick={openComposer}
              placeholder="Share an insight, launch an idea, or ping the circle..."
              className="w-full cursor-text resize-none rounded-xl bg-[#eff4ff] p-3 text-[14px] leading-[22px] text-[#0b1c30] outline-none placeholder:text-[#777587] focus:ring-2 focus:ring-[#3525cd]/20"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 pt-1">
              <div className="flex items-center gap-0.5">
                {composerActions.map(({ label, icon: Icon, color, compact }) => (
                  <button
                    type="button"
                    key={label}
                    title={label}
                    onClick={openComposer}
                    className={`flex items-center gap-1 rounded-lg p-2 text-[12px] leading-4 font-semibold transition-colors hover:bg-[#dce9ff] ${color}`}
                  >
                    <Icon className="size-5" />
                    <span className={compact ? "hidden" : "hidden sm:inline"}>{label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="flex items-center gap-1 rounded-full px-2 py-1.5 text-[12px] leading-4 font-semibold text-[#464555] transition-colors hover:bg-[#eff4ff]"
                >
                  <Globe2 className="size-4" />
                  <span className="hidden sm:inline">Everyone</span>
                  <ChevronDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={openComposer}
                  className="rounded-full bg-[#4f46e5] px-5 py-2 text-[14px] leading-[22px] font-bold text-white shadow-sm transition-colors hover:bg-[#3525cd]"
                >
                  Ping
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {isModalOpen && <CreatePostModal onClose={() => setIsModalOpen(false)} />}
    </>
  );
};
