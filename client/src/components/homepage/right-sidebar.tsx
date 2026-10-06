import { MessageCircle, MoreHorizontal, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

const activeFriends = [
  { name: "Sophie Vance", detail: "🔊 In Design Stage", image: 47, action: "Join", live: true },
  { name: "Alex Rivera", detail: "Coding in VS Code", image: 12, action: "👋" },
  { name: "Liam Thorne", detail: "Available to Ping", image: 14, action: "chat" },
];

const trends = [
  { category: "Design & Systems · Trending", tag: "#Motion2026", count: "18.4k pings" },
  { category: "Tech & Development · Hot", tag: "#IndieHackers", count: "12.1k pings" },
  { category: "Tools & Workflows · Trending", tag: "#FigmaToCode", count: "9.8k pings" },
  { category: "Ambient & Audio · Popular", tag: "#SpatialAudioJam", count: "5.3k pings" },
];

const requests = [{ name: "Maya Lindqvist", mutual: "8 mutual friends", image: 32 }];

const creators = [
  { name: "Kenji Sato", detail: "3D Motion Lead", image: 21 },
  { name: "Sarah Jenkins", detail: "AI Interaction Lab", image: 25 },
];

export const RightSidebar = () => {
  return (
    <aside className="hidden h-full w-80 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin] xl:flex">
      <section className="min-h-[234px] rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#006e4b]" />
            <h2 className="text-[16px] leading-6 font-bold">Active Friends</h2>
          </div>
          <span className="rounded-full bg-[#e5eeff] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#777587]">
            14 online
          </span>
        </div>

        <div className="flex flex-col gap-1">
          {activeFriends.map((friend) => (
            <div
              key={friend.name}
              className="group flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-[#eff4ff]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative shrink-0">
                  <img
                    src={`https://i.pravatar.cc/96?img=${friend.image}`}
                    alt={friend.name}
                    className="size-9 rounded-full object-cover"
                  />
                  <span
                    className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-1 ring-white ${
                      friend.live ? "animate-pulse bg-[#fd6a49]" : "bg-[#005338]"
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] leading-[22px] font-semibold">{friend.name}</p>
                  <p
                    className={`truncate text-[11px] leading-[14px] font-semibold ${
                      friend.live ? "text-[#ae3115]" : "text-[#777587]"
                    }`}
                  >
                    {friend.detail}
                  </p>
                </div>
              </div>
              {friend.action === "Join" ? (
                <button
                  type="button"
                  className="rounded-full bg-[#4f46e5] px-2.5 py-1 text-[12px] leading-4 font-semibold text-white"
                >
                  Join
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Contact ${friend.name}`}
                  className="rounded-full bg-[#e5eeff] p-1.5 text-[#464555] transition-colors hover:bg-[#ffdad2] hover:text-[#ae3115]"
                >
                  {friend.action === "chat" ? <MessageCircle className="size-4" /> : friend.action}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section id="explore" className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[16px] leading-6 font-bold">Trending Topics</h2>
          <TrendingUp className="size-[18px] text-[#777587]" />
        </div>
        <div className="flex flex-col gap-3">
          {trends.map((trend) => (
            <div key={trend.tag} className="group flex cursor-pointer items-start justify-between">
              <div>
                <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                  {trend.category}
                </span>
                <p className="text-[14px] leading-[22px] font-semibold group-hover:text-[#3525cd]">
                  {trend.tag}
                </p>
                <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                  {trend.count}
                </span>
              </div>
              <button
                type="button"
                aria-label={`More options for ${trend.tag}`}
                className="p-1 text-[#777587] hover:text-[#0b1c30]"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[16px] leading-6 font-bold">Friend Requests</h2>
          <button
            type="button"
            className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
          >
            See All
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {requests.map((request) => (
            <div key={request.name} className="flex items-start gap-2.5">
              <img
                src={`https://i.pravatar.cc/96?img=${request.image}`}
                alt={request.name}
                className="size-10 rounded-full object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] leading-[22px] font-semibold">{request.name}</p>
                <p className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                  {request.mutual}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    className="flex-1 rounded-full bg-[#4f46e5] px-4 py-1 text-[12px] font-semibold text-white"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="rounded-full bg-[#eff4ff] px-3 py-1 text-[12px] font-semibold text-[#464555]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[16px] leading-6 font-bold">Suggested Creators</h2>
          <button
            type="button"
            className="text-[11px] leading-[14px] font-semibold text-[#3525cd] hover:underline"
          >
            Refresh
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {creators.map((creator) => (
            <div key={creator.name} className="flex items-center gap-2.5">
              <img
                src={`https://i.pravatar.cc/80?img=${creator.image}`}
                alt={creator.name}
                className="size-10 rounded-full object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] leading-[22px] font-semibold">{creator.name}</p>
                <p className="truncate text-[11px] leading-[14px] font-semibold text-[#777587]">
                  {creator.detail}
                </p>
              </div>
              <button
                type="button"
                className="rounded-full bg-[#eff4ff] px-3 py-1 text-[12px] font-semibold text-[#3525cd]"
              >
                Follow
              </button>
            </div>
          ))}
        </div>
      </section>

      <footer className="px-2 pb-6 text-[11px] leading-5 font-semibold text-[#777587]">
        <p>
          <Link className="transition-colors hover:text-[#3525cd]" to="/privacy-policy">
            Privacy Policy
          </Link>
          　·　
          <Link className="transition-colors hover:text-[#3525cd]" to="/terms-of-service">
            Terms of Service
          </Link>
          　·　
          <Link className="transition-colors hover:text-[#3525cd]" to="/support">
            Support
          </Link>
        </p>
        <p>·　© 2026 Pingpong</p>
      </footer>
    </aside>
  );
};
