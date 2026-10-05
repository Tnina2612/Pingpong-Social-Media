import type { FC } from "react";

interface MemberGroup {
  label: string;
  members: Array<{
    name: string;
    detail: string;
    image: number;
    verified?: boolean;
    status: string;
  }>;
}

const groups: MemberGroup[] = [
  {
    label: "Core Team • 2",
    members: [
      {
        name: "Marcus Chen",
        detail: "🚀 Shipping tokens",
        image: 12,
        verified: true,
        status: "bg-[#005338]",
      },
      {
        name: "Elena R.",
        detail: "🎨 In Figma",
        image: 47,
        verified: true,
        status: "bg-[#005338]",
      },
    ],
  },
  {
    label: "Mentors • 4",
    members: [
      { name: "Sophia Lin", detail: "🎙️ In Voice Lounge", image: 32, status: "bg-[#005338]" },
      { name: "Julien Vance", detail: "Deep focus", image: 14, status: "bg-[#fd6a49]" },
      { name: "Amara Okafor", detail: "Mentoring hours open", image: 44, status: "bg-[#005338]" },
      { name: "Tae-hyun Kim", detail: "Reviewing PR #104", image: 11, status: "bg-[#005338]" },
    ],
  },
  {
    label: "Online • 38",
    members: [
      { name: "Maya Patel", detail: "Listening to Synthwave", image: 25, status: "bg-[#005338]" },
      { name: "Liam Connor", detail: "Idle 20m", image: 15, status: "bg-[#777587]" },
      {
        name: "Chloe Zhang",
        detail: "Building Pingpong plugins",
        image: 36,
        status: "bg-[#005338]",
      },
    ],
  },
];

export const DetailsSidebar: FC = () => (
  <aside
    aria-label="Online community members"
    className="hidden w-60 shrink-0 select-none flex-col space-y-4 overflow-y-auto bg-[#e5eeff] px-2 py-4 [scrollbar-width:none] xl:flex"
  >
    {groups.map((group) => (
      <section key={group.label}>
        <h2 className="px-2 py-1 text-[11px] leading-[14px] font-bold tracking-wider text-[#777587] uppercase">
          {group.label}
        </h2>
        <div className="mt-1 space-y-1">
          {group.members.map((member) => (
            <button
              type="button"
              key={member.name}
              className="group flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors hover:bg-[#dce9ff]"
            >
              <span className="relative shrink-0">
                <img
                  src={`https://i.pravatar.cc/80?img=${member.image}`}
                  alt=""
                  className="size-8 rounded-full object-cover"
                />
                <span
                  className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-[#e5eeff] ${member.status}`}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate text-[14px] font-bold text-[#0b1c30]">
                    {member.name}
                  </span>
                  {member.verified && <span className="text-[12px] text-[#3525cd]">✓</span>}
                </span>
                <span
                  className={`block truncate text-[11px] ${member.detail.includes("Voice") ? "text-[#ae3115]" : "text-[#464555]"}`}
                >
                  {member.detail}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    ))}
  </aside>
);
