import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Bolt,
  ChevronDown,
  CirclePlus,
  Ellipsis,
  GalleryVerticalEnd,
  Hash,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Send,
  Settings2,
  Share2,
  Smile,
  Sparkles,
  Video,
  Volume2,
  Waves,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useStorageNotice } from "@/hooks/useStorageNotice";

const colors = {
  primary: "#3525cd",
  secondary: "#fd6a49",
  tertiary: "#005338",
  ink: "#0b1c30",
};

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  preview: "feed" | "channel" | "audio";
};

const metrics = [
  ["250K+", "Daily Conversations", "Real-time sync exchanges", colors.primary],
  ["12,000+", "Active Circles", "From tech to street culture", colors.secondary],
  ["99.98%", "Uptime Reliability", "Global low-latency edge", colors.tertiary],
  ["48ms", "Spatial Audio Latency", "Natural voice cadence", colors.ink],
] as const;

const features: Feature[] = [
  {
    title: "Infinite Feed, Zero Algorithmic Clutter",
    description:
      "Chronological feeds shaped by authentic creator circles. High-resolution multi-aspect galleries, nested conversational threads, and zero dark patterns.",
    icon: GalleryVerticalEnd,
    accent: colors.primary,
    preview: "feed",
  },
  {
    title: "Real-Time Spaces & Channel Trees",
    description:
      "Discord-level community depth meets high-end web minimalism. Structured channels, instant reactions, search-indexed archives, and role hierarchies.",
    icon: MessageCircle,
    accent: colors.secondary,
    preview: "channel",
  },
  {
    title: "Spatial Voice & Video Hangouts",
    description:
      "Drop in and out effortlessly without calendar invites or awkward links. Enjoy 4K peer screen sharing, directional spatial audio, and seamless video stages.",
    icon: Waves,
    accent: colors.tertiary,
    preview: "audio",
  },
];

function Avatar({ label, className = "size-8" }: { label: string; className?: string }) {
  return (
    <div
      aria-label={label}
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-[#e2dfff] text-[10px] font-bold text-[#4f46e5] ring-2 ring-[#f8f9ff]`}
      role="img"
    >
      {label.slice(0, 1)}
    </div>
  );
}

function AudioBars() {
  return (
    <div aria-label="Live audio activity" className="flex h-5 items-end gap-0.5 px-2">
      {["0.1s", "0.3s", "0.2s", "0.4s"].map((delay) => (
        <span
          className="landing-voice-bar w-1 rounded-full bg-[#005338]"
          key={delay}
          style={{ animationDelay: delay }}
        />
      ))}
    </div>
  );
}

function WorkspaceSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#eff4ff] p-4 md:flex">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-[#3525cd] font-bold text-white">
              P
            </div>
            <div>
              <div className="text-[16px] leading-none font-semibold text-[#0b1c30]">
                Studio Collective
              </div>
              <div className="mt-0.5 text-[11px] leading-[14px] font-semibold text-[#464555]">
                3,240 members
              </div>
            </div>
          </div>
          <ChevronDown className="size-5 text-[#777587]" />
        </div>

        <nav aria-label="Studio Collective channels" className="mt-2 flex flex-col gap-1">
          <a
            className="flex items-center justify-between rounded-lg bg-[#d3e4fe] px-2.5 py-1.5 text-[16px] leading-6 font-semibold text-[#3323cc]"
            href="#preview"
          >
            <span className="flex items-center gap-2">
              <Hash className="size-[18px]" /> showcase-critique
            </span>
            <span className="rounded-full bg-[#fd6a49] px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold text-white">
              3
            </span>
          </a>
          {[
            ["generative-ai", Hash],
            ["general-chit-chat", MessageCircle],
          ].map(([name, Icon]) => (
            <a
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[16px] leading-6 font-semibold text-[#464555] transition-colors hover:bg-[#e5eeff]"
              href="#preview"
              key={name as string}
            >
              <Icon className="size-[18px]" /> {name as string}
            </a>
          ))}
        </nav>

        <div className="mt-4 flex flex-col gap-2">
          <div className="px-2 text-[11px] leading-[14px] font-semibold tracking-wider text-[#777587] uppercase">
            Live Stage & Audio
          </div>
          <div className="flex flex-col gap-2.5 rounded-xl bg-[#e5eeff] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Waves className="size-5 text-[#005338]" />
                <span className="text-[16px] leading-6 font-semibold text-[#0b1c30]">
                  Design Critique #42
                </span>
              </div>
              <span className="rounded-full bg-[#005338] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-white">
                LIVE
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="flex -space-x-2">
                <Avatar label="Ava" className="size-7" />
                <Avatar label="Ben" className="size-7" />
                <Avatar label="Chloe" className="size-7" />
                <div className="flex size-7 items-center justify-center rounded-full bg-[#d3e4fe] text-[11px] font-bold text-[#3525cd] ring-2 ring-[#f8f9ff]">
                  +14
                </div>
              </div>
              <AudioBars />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-[#e5eeff] p-2">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Avatar label="Kieran" className="size-8" />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-[#005338] ring-2 ring-[#f8f9ff]" />
          </div>
          <div className="text-left">
            <div className="text-[16px] leading-none font-semibold text-[#0b1c30]">
              kieran.design
            </div>
            <div className="text-[11px] leading-[14px] font-semibold text-[#464555]">
              Speaking in #critique
            </div>
          </div>
        </div>
        <Mic className="size-5 text-[#777587]" />
      </div>
    </aside>
  );
}

function MediaPlaceholder({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`${compact ? "h-28 bg-[#0b1c30]/90" : "h-48 bg-[#cfd4ff] md:h-56"} relative flex w-full items-center justify-center overflow-hidden rounded-xl shadow-inner`}
    >
      <ImageIcon className={`${compact ? "size-4" : "size-10"} text-[#6d63f2]`} />
      {!compact && (
        <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-[#213145]/80 px-3 py-1 text-[11px] leading-[14px] font-semibold text-[#eaf1ff] backdrop-blur-md">
          <Sparkles className="size-3.5" /> Interactive Prototype
        </div>
      )}
    </div>
  );
}

function FeedPanel() {
  return (
    <section className="flex min-w-0 flex-1 flex-col justify-between overflow-hidden bg-white p-4 md:p-6">
      <div className="flex items-center justify-between pb-4">
        <div className="flex items-center gap-3">
          <Hash className="size-6 shrink-0 text-[#3525cd]" />
          <div>
            <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.01em] text-[#0b1c30]">
              showcase-critique
            </h3>
            <p className="text-[13px] leading-[18px] text-[#464555]">
              Share work-in-progress, interactive prototypes, and get live feedback.
            </p>
          </div>
        </div>
        <button
          className="flex items-center gap-1 rounded-full bg-[#fd6a49] px-3 py-1.5 text-[12px] leading-4 font-semibold text-white shadow-sm"
          type="button"
        >
          <Video className="size-4" /> <span>Join Stage</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-hidden py-2">
        <article className="flex flex-col gap-3 rounded-2xl bg-[#eff4ff] p-4 shadow-sm md:p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar label="Elena" className="size-10" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[16px] leading-6 font-semibold text-[#0b1c30]">
                    Elena Rostova
                  </span>
                  <span className="rounded-full bg-[#4f46e5] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#dad7ff]">
                    Core Member
                  </span>
                  <span className="text-[13px] leading-[18px] text-[#777587]">12m ago</span>
                </div>
                <p className="text-[13px] leading-[18px] text-[#464555]">
                  Exploring 3D kinetic transitions for our new community mobile client. Thoughts on
                  momentum curve?
                </p>
              </div>
            </div>
            <Ellipsis className="size-5 shrink-0 text-[#777587]" />
          </div>

          <MediaPlaceholder />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button className="landing-chip" type="button">
                <Bolt className="size-4 text-[#fd6a49]" /> 84
              </button>
              <button className="landing-chip" type="button">
                <MessageCircle className="size-4 text-[#3525cd]" /> 28 replies
              </button>
              <button className="landing-chip" type="button">
                <Share2 className="size-4" /> 12
              </button>
            </div>
            <div className="flex items-center -space-x-1.5">
              <span className="mr-2 text-[11px] leading-[14px] font-semibold text-[#464555]">
                9 friends reacted
              </span>
              <span className="flex size-6 items-center justify-center rounded-full bg-[#3525cd] text-[11px] text-white">
                ⚡
              </span>
              <span className="flex size-6 items-center justify-center rounded-full bg-[#fd6a49] text-[11px] text-white">
                🎯
              </span>
            </div>
          </div>
        </article>

        <div className="flex items-start gap-3 pl-4 md:pl-6">
          <Avatar label="Marcus" className="mt-0.5 size-7" />
          <div className="flex-1 rounded-2xl bg-[#e5eeff] p-3 text-[14px] leading-[22px] text-[#0b1c30] shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[16px] leading-6 font-semibold text-[#3525cd]">
                Marcus Vance
              </span>
              <span className="text-[11px] leading-[14px] font-semibold text-[#777587]">
                Just now
              </span>
            </div>
            The ease-out spring feels super responsive! Just dropped a live audio note in the room
            detailing the timing tokens.
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-2xl bg-[#eff4ff] p-2">
        <button className="landing-square-button bg-[#e5eeff] text-[#777587]" type="button">
          <CirclePlus className="size-5" />
        </button>
        <div className="flex flex-1 items-center justify-between rounded-xl bg-white px-3 py-1.5 text-[14px] leading-[22px] text-[#464555]">
          <span>Message #showcase-critique or @mention someone...</span>
          <Smile className="ml-2 size-[18px] shrink-0 text-[#777587]" />
        </div>
        <button className="landing-square-button bg-[#3525cd] text-white shadow-md" type="button">
          <Send className="size-5" />
        </button>
      </div>
    </section>
  );
}

function StageSidebar() {
  const callControls = [
    [Mic, "Mute microphone"],
    [Video, "Disable camera"],
    [MonitorUp, "Share screen"],
  ] as const;

  return (
    <aside className="hidden w-72 shrink-0 flex-col justify-between bg-[#e5eeff] p-4 lg:flex">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="text-[16px] leading-6 font-semibold text-[#0b1c30]">Voice Stage #42</div>
          <span className="rounded-full bg-[#fd6a49] px-2 py-0.5 text-[11px] leading-[14px] font-bold text-white">
            18 LISTENING
          </span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          {[
            ["Elena R.", true],
            ["David H.", false],
          ].map(([name, speaking]) => (
            <div className="relative" key={name as string}>
              <MediaPlaceholder compact />
              <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded bg-[#213145]/80 px-1.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#eaf1ff]">
                {speaking ? (
                  <Mic className="size-3 text-[#6ffbbe]" />
                ) : (
                  <MicOff className="size-3 text-[#c7c4d8]" />
                )}
                {name as string}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <span className="text-[11px] leading-[14px] font-semibold text-[#777587] uppercase">
            Stage Chat
          </span>
          <div className="flex flex-col gap-1.5 text-[13px] leading-[18px] text-[#464555]">
            <p>
              <strong className="font-semibold text-[#0b1c30]">Nia:</strong> Loving the subtle
              bounce on open.
            </p>
            <p>
              <strong className="font-semibold text-[#0b1c30]">Ray:</strong> Can we see the dark
              mode toggle?
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-around rounded-full bg-white p-2.5 shadow-lg">
        {callControls.map(([Icon, label]) => (
          <button
            aria-label={label}
            className="flex size-9 items-center justify-center rounded-full bg-[#e5eeff] text-[#0b1c30] transition-colors hover:bg-[#d3e4fe]"
            key={label}
            type="button"
          >
            <Icon className="size-[18px]" />
          </button>
        ))}
        <button
          aria-label="Leave stage"
          className="flex size-9 items-center justify-center rounded-full bg-[#ba1a1a] text-white shadow-md transition-transform hover:scale-105"
          type="button"
        >
          <PhoneOff className="size-[18px]" />
        </button>
      </div>
    </aside>
  );
}

function ProductPreview() {
  return (
    <div
      className="relative mt-16 w-full max-w-5xl rounded-3xl bg-[#eff4ff] p-3 shadow-2xl md:p-5 lg:h-[812px]"
      id="preview"
    >
      <div className="relative flex min-h-[520px] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm md:flex-row lg:h-full">
        <WorkspaceSidebar />
        <FeedPanel />
        <StageSidebar />
      </div>
    </div>
  );
}

function FeaturePreview({ type }: { type: Feature["preview"] }) {
  if (type === "feed") {
    return (
      <div className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-inner">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-full bg-[#3525cd]/20 text-[11px] font-bold text-[#3525cd]">
            1
          </div>
          <span className="text-[16px] leading-6 font-semibold text-[#0b1c30]">
            Chronological Dispatch
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#dce9ff]">
          <div className="h-full w-4/5 rounded-full bg-[#3525cd]" />
        </div>
        <span className="text-[11px] leading-[14px] font-semibold text-[#464555]">
          100% human-driven curation stream
        </span>
      </div>
    );
  }

  if (type === "channel") {
    return (
      <div className="mt-8 flex flex-col gap-2.5 rounded-2xl bg-white p-4 shadow-inner">
        <div className="flex items-center justify-between text-[13px] leading-[18px]">
          <span className="text-[16px] leading-6 font-semibold text-[#0b1c30]">
            #engineering-vault
          </span>
          <span className="rounded-full bg-[#005338]/10 px-2 py-0.5 text-[11px] leading-[14px] font-bold text-[#005338]">
            SYNCED
          </span>
        </div>
        <div className="flex items-center gap-2 text-[13px] leading-[18px] text-[#464555]">
          <Bolt className="size-4 text-[#fd6a49]" /> Ultra-fast keypress dispatch
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex items-center justify-between rounded-2xl bg-white p-4 shadow-inner">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-full bg-[#005338] text-white">
          <Volume2 className="size-[18px]" />
        </div>
        <div>
          <div className="text-[16px] leading-6 font-semibold text-[#0b1c30]">Spatial Engine</div>
          <div className="text-[11px] leading-[14px] font-semibold text-[#005338]">
            360° Headphone Mapping
          </div>
        </div>
      </div>
      <Settings2 className="size-5 text-[#777587]" />
    </div>
  );
}

function Features() {
  return (
    <section className="w-full bg-[#f8f9ff] px-8 py-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] leading-[14px] font-bold tracking-widest text-[#3525cd] uppercase">
              Engineered for Frictionless Flow
            </span>
            <h2 className="mt-2 text-[32px] leading-10 font-bold tracking-[-0.02em] text-[#0b1c30]">
              The Best of Synchronous & Asynchronous Social
            </h2>
          </div>
          <p className="max-w-md text-[16px] leading-[26px] text-[#464555]">
            Traditional platforms force you to choose between slow social scrolling or overwhelming
            chat feeds. Pingpong eliminates the friction.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map(({ title, description, icon: Icon, accent, preview }) => (
            <article
              className="group flex flex-col justify-between rounded-3xl bg-[#eff4ff] p-8 shadow-md transition-all duration-300 hover:shadow-xl"
              key={title}
            >
              <div className="flex flex-col gap-4">
                <div
                  className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm transition-transform group-hover:scale-110"
                  style={{ color: accent }}
                >
                  <Icon className="size-8" />
                </div>
                <h3 className="text-[24px] leading-8 font-semibold tracking-[-0.015em] text-[#0b1c30]">
                  {title}
                </h3>
                <p className="text-[14px] leading-[22px] text-[#464555]">{description}</p>
              </div>
              <FeaturePreview type={preview} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export const Home = () => {
  const openStorageDetails = useStorageNotice((state) => state.openDetails);

  return (
    <main className="min-h-screen w-full bg-[#f8f9ff] p-5 font-[DM_Sans] text-[#0b1c30]">
      <div className="flex w-full flex-col">
        <div className="flex w-full items-center justify-center bg-[#eff4ff] px-8 py-2.5">
          <div className="flex items-center gap-2 text-[12px] leading-4 font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fd6a49] px-2.5 py-0.5 text-[11px] leading-[14px] text-white">
              <span className="size-1.5 animate-ping rounded-full bg-[#f8f9ff]" /> v2.4 Released
            </span>
            <span className="text-[#464555]">
              Spatial Audio 2.0 & Unified Canvas feeds are now live.
            </span>
            <a
              className="inline-flex items-center gap-0.5 text-[16px] leading-6 font-semibold text-[#3525cd] transition-colors hover:text-[#4f46e5]"
              href="#preview"
            >
              Tour the update <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div>

        <section className="relative w-full overflow-hidden px-8 pt-10 pb-24">
          <div className="landing-ambient pointer-events-none absolute top-12 left-1/2 -z-0 h-[340px] w-[720px] -translate-x-1/2 rounded-full bg-linear-to-r from-[#3525cd]/10 via-[#fd6a49]/15 to-[#4f46e5]/10 blur-3xl" />
          <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#e5eeff] px-4 py-1.5 shadow-sm">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#005338] opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#005338]" />
              </span>
              <span className="text-[12px] leading-4 font-semibold tracking-wide text-[#0b1c30] uppercase">
                The Social Kinetic Network
              </span>
              <span className="text-[#c7c4d8]">•</span>
              <span className="text-[12px] leading-4 font-medium text-[#464555]">
                Pingpong 2026
              </span>
            </div>

            <h1 className="max-w-4xl text-[56px] leading-[64px] font-bold tracking-[-0.025em] text-[#0b1c30]">
              Find your people. <br />
              <span className="bg-linear-to-r from-[#3525cd] via-[#4f46e5] to-[#fd6a49] bg-clip-text text-transparent">
                Keep the conversation moving.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-[16px] leading-[26px] text-[#464555]">
              The hybrid social platform combining a personalized media feed with real-time
              community chat, high-fidelity voice rooms, and spontaneous video hangouts.
            </p>

            <div className="mt-10 flex w-full flex-wrap items-center justify-center gap-4">
              <Link
                className="group flex items-center gap-2 rounded-full bg-[#3525cd] px-7 py-3.5 text-[16px] leading-6 font-semibold text-white shadow-xl transition-all hover:scale-105 hover:shadow-2xl active:scale-95"
                to="/signup"
              >
                Get Started Free
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                className="flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-[16px] leading-6 font-semibold text-[#0b1c30] shadow-md transition-all hover:bg-[#eff4ff]"
                href="#live-communities"
              >
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#005338] opacity-80" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-[#005338]" />
                </span>
                Explore Live Communities
                <span className="rounded-full bg-[#dce9ff] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#464555]">
                  4,820 online
                </span>
              </a>
            </div>

            <ProductPreview />
          </div>
        </section>

        <section className="w-full bg-[#eff4ff] px-8 py-12" id="live-communities">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 text-center md:grid-cols-4">
            {metrics.map(([value, title, note, color]) => (
              <div className="flex flex-col items-center" key={value}>
                <div
                  className="text-[26px] leading-[34px] font-bold tracking-[-0.015em] md:text-[32px] md:leading-10"
                  style={{ color }}
                >
                  {value}
                </div>
                <div className="mt-1 text-[16px] leading-6 font-semibold text-[#0b1c30]">
                  {title}
                </div>
                <div className="text-[13px] leading-[18px] text-[#464555]">{note}</div>
              </div>
            ))}
          </div>
        </section>

        <Features />

        <footer className="w-full border-t border-[#dce9ff] border-b bg-white px-8 py-4">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-[13px] leading-5 text-[#464555] sm:flex-row">
            <Link className="flex items-center gap-2 font-bold text-[#0b1c30]" to="/">
              <span className="relative flex size-7 items-center justify-center rounded-lg bg-[#3525cd] text-white">
                <MessageCircle className="size-4" />
                <span className="absolute right-1.5 bottom-1.5 size-1 rounded-full bg-[#ffb4a3]" />
              </span>
              Pingpong
            </Link>
            <nav
              aria-label="Legal and support"
              className="flex flex-wrap items-center justify-center gap-6"
            >
              <Link className="font-semibold transition-colors hover:text-[#3525cd]" to="/support">
                Support
              </Link>
              <Link
                className="font-semibold transition-colors hover:text-[#3525cd]"
                to="/privacy-policy"
              >
                Privacy Policy
              </Link>
              <Link
                className="font-semibold transition-colors hover:text-[#3525cd]"
                to="/terms-of-service"
              >
                Terms of Service
              </Link>
              <button
                className="rounded-sm font-semibold transition-colors outline-none hover:text-[#3525cd] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40"
                onClick={openStorageDetails}
                type="button"
              >
                Cookies
              </button>
              <Link className="font-semibold transition-colors hover:text-[#3525cd]" to="/signup">
                Create account
              </Link>
            </nav>
            <p>© 2026 Pingpong</p>
          </div>
        </footer>
      </div>
    </main>
  );
};
