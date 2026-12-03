import { Image } from "lucide-react";
import { useState } from "react";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";
import CreatePostModal from "./create-post-modal";

export const CreatePost = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useAuthUser();
  const openComposer = () => setIsModalOpen(true);

  return (
    <>
      <section aria-label="Create a post" className="rounded-xl bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <img
            alt=""
            className="size-10 shrink-0 rounded-full object-cover"
            src={user?.avatar || fallbackAvatar}
          />
          <button
            className="min-h-11 min-w-0 flex-1 truncate rounded-xl bg-[#eff4ff] px-4 py-2.5 text-left text-[14px] leading-[22px] text-[#777587] transition-colors hover:bg-[#e5eeff] focus-visible:ring-2 focus-visible:ring-[#3525cd]/30 focus-visible:outline-none"
            onClick={openComposer}
            type="button"
          >
            Share something with your circle…
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 pl-[52px]">
          <button
            className="flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-[#3525cd] transition-colors hover:bg-[#dce9ff]"
            onClick={openComposer}
            type="button"
          >
            <Image aria-hidden="true" className="size-5" />
            Photo or video
          </button>
          <button
            className="rounded-full bg-[#4f46e5] px-5 py-2 text-[14px] leading-[22px] font-bold text-white shadow-sm transition-colors hover:bg-[#3525cd]"
            onClick={openComposer}
            type="button"
          >
            Post
          </button>
        </div>
      </section>

      {isModalOpen && <CreatePostModal onClose={() => setIsModalOpen(false)} />}
    </>
  );
};
