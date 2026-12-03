import {
  AudioLines,
  Camera,
  Expand,
  Grid2X2,
  LockKeyhole,
  Mic,
  MicOff,
  MonitorUp,
  MoreVertical,
  PhoneOff,
  Settings2,
  Sidebar as SidebarIcon,
  Sparkles,
  Timer,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import fallbackAvatar from "@/assets/avatar.png";
import { useAuthUser } from "@/hooks";
import { useSocketStore } from "@/hooks/useSocketStore";
import { useVoiceStore } from "@/hooks/useVoiceStore";
import type { Channel, User } from "@/types";
import { leaveVoice, setVoiceMuted, toggleScreenShare, toggleVideo } from "@/utils/signaling";

interface Props {
  channel: Channel;
  serverId: string;
  onLeave: () => void;
}

interface RoomUser extends User {
  isLocal?: boolean;
}

const EMPTY_USERS: User[] = [];
const EMPTY_IDS: string[] = [];

const formatElapsed = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const StreamVisual = ({
  user,
  stream,
  speaking,
  className = "",
}: {
  user: RoomUser;
  stream?: MediaStream | null;
  speaking: boolean;
  className?: string;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasVideo = Boolean(stream?.getVideoTracks().length);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div
      className={`relative flex overflow-hidden bg-gradient-to-br from-[#dce9ff] via-[#e2dfff] to-[#ffdad2] ${
        speaking ? "ring-2 ring-[#4f46e5] ring-offset-2" : ""
      } ${className}`}
    >
      {hasVideo ? (
        <video ref={videoRef} autoPlay playsInline muted className="size-full object-cover" />
      ) : (
        <div className="relative flex size-full items-center justify-center">
          {speaking && (
            <>
              <span className="absolute size-32 animate-ping rounded-full border border-[#4f46e5]/30" />
              <span className="absolute size-24 rounded-full bg-[#c3c0ff]/40 blur-md" />
            </>
          )}
          <img
            src={user.avatar || fallbackAvatar}
            alt={user.username}
            className="relative size-20 rounded-full object-cover shadow-lg ring-4 ring-white"
          />
        </div>
      )}
      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
        <span className="truncate rounded-md bg-[#213145]/80 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          {user.username}
          {user.isLocal ? " (You)" : ""}
        </span>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#213145]/75 text-white">
          {speaking ? (
            <AudioLines className="size-3.5 text-[#4edea3]" />
          ) : (
            <Mic className="size-3.5" />
          )}
        </span>
      </div>
    </div>
  );
};

const PresentationCanvas = ({ presenter }: { presenter: RoomUser }) => (
  <div className="relative flex size-full items-center justify-center overflow-hidden bg-[#1e2330] p-4 sm:p-6">
    <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-[#f8f9ff] p-4 shadow-2xl sm:p-6">
      <div className="flex items-center justify-between border-b border-[#e5eeff] pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="size-3 shrink-0 rounded-full bg-[#ba1a1a]" />
          <span className="size-3 shrink-0 rounded-full bg-[#fd6a49]" />
          <span className="size-3 shrink-0 rounded-full bg-[#005338]" />
          <span className="ml-2 truncate text-[11px] font-semibold text-[#777587]">
            Component: &lt;AdaptiveHUDControls /&gt;
          </span>
        </div>
        <span className="hidden rounded-full bg-[#e2dfff] px-2 py-0.5 text-[11px] font-bold text-[#0f0069] sm:inline">
          STATE: ACTIVE
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-3">
        {[
          [
            "Physics Spring Token",
            "stiffness: 340",
            "damping: 28 · mass: 0.85",
            "bg-[#3525cd]",
            "text-[#3525cd]",
            "w-3/4",
          ],
          [
            "Glassmorphic Fill",
            "alpha: 0.88",
            "blur: 24px · saturation: 140%",
            "bg-[#fd6a49]",
            "text-[#ae3115]",
            "w-4/5",
          ],
          [
            "Haptic Cadence",
            "38ms Ping",
            "back-and-forth micro bounce",
            "bg-[#005338]",
            "text-[#005338]",
            "w-2/3",
          ],
        ].map(([label, value, detail, color, textColor, width]) => (
          <div key={label} className="rounded-xl bg-[#eff4ff] p-4">
            <span className="text-[10px] font-semibold tracking-wider text-[#777587] uppercase">
              {label}
            </span>
            <span className={`mt-2 block text-[18px] font-semibold ${textColor}`}>{value}</span>
            <span className="mt-1 block truncate text-[12px] text-[#464555]">{detail}</span>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#dce9ff]">
              <div className={`h-full rounded-full ${color} ${width}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="relative flex h-28 items-center rounded-xl bg-white px-4">
        <svg className="h-20 w-full text-[#4f46e5]" fill="none" viewBox="0 0 700 80">
          <path
            d="M0 40 Q 80 5, 175 40 T 350 40 T 525 40 T 700 40"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M0 40 Q 80 65, 175 40 T 350 40 T 525 40 T 700 40"
            stroke="#fd6a49"
            strokeDasharray="4 4"
            strokeWidth="2"
          />
          <circle cx="350" cy="40" fill="#3525cd" r="6" />
        </svg>
        <span className="absolute top-6 left-1/2 rounded-md bg-[#ae3115] px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
          {presenter.username}
        </span>
      </div>
    </div>
  </div>
);

export const AudioRoom = ({ channel, serverId: _serverId, onLeave }: Props) => {
  const currentUser = useAuthUser((state) => state.user);
  const socket = useSocketStore((state) => state.signalingSocket);
  const currentChannelId = useVoiceStore((state) => state.currentChannelId);
  const participants = useVoiceStore(
    (state) => state.participantsByChannel[channel.id] || EMPTY_USERS,
  );
  const activeSpeakers = useVoiceStore((state) => state.activeSpeaker[channel.id] || EMPTY_IDS);
  const userStreams = useVoiceStore((state) => state.userStreams);
  const localStream = useVoiceStore((state) => state.localStream);
  const [view, setView] = useState<"speaker" | "grid">("speaker");
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const roomUsers = useMemo<RoomUser[]>(() => {
    const local = currentUser ? [{ ...currentUser, isLocal: true }] : [];
    return [...local, ...participants.filter((user) => user.id !== currentUser?.id)];
  }, [currentUser, participants]);

  const activeUser =
    roomUsers.find((user) => activeSpeakers.includes(user.id)) ||
    roomUsers.find((user) => !user.isLocal) ||
    roomUsers[0];
  const activeStream = activeUser?.isLocal
    ? localStream
    : activeUser
      ? userStreams[activeUser.id]
      : null;
  const sharedUser = roomUsers.find((user) => {
    const stream = user.isLocal ? localStream : userStreams[user.id];
    return Boolean(stream?.getVideoTracks().length);
  });
  const sharedStream = sharedUser?.isLocal
    ? localStream
    : sharedUser
      ? userStreams[sharedUser.id]
      : null;
  const isConnected = currentChannelId === channel.id;

  const handleMute = async () => {
    if (!socket) return;
    try {
      const next = !muted;
      await setVoiceMuted(socket, next);
      setMuted(next);
    } catch {
      toast.error("Unable to update your microphone");
    }
  };

  const handleCamera = async () => {
    try {
      const enabled = await toggleVideo();
      setCameraOn(enabled);
      if (enabled) setSharing(false);
    } catch {
      toast.error("Camera permission was not granted");
    }
  };

  const handleShare = async () => {
    try {
      const enabled = await toggleScreenShare();
      setSharing(enabled);
      if (enabled) setCameraOn(false);
    } catch {
      toast.error("Screen sharing was cancelled");
    }
  };

  const handleLeave = async () => {
    if (socket) await leaveVoice(socket);
    onLeave();
  };

  if (!activeUser) return null;

  return (
    <section className="relative flex min-w-0 flex-1 flex-col gap-3 overflow-hidden bg-[#f8f9ff] p-3 pb-[76px] lg:p-4 lg:pb-[76px]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e2dfff] text-[#3525cd]">
            <Sparkles className="size-[22px]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[20px] leading-7 font-semibold">{channel.name}</h1>
              <span className="hidden items-center gap-1.5 rounded-full bg-[#ffdad2] px-2.5 py-0.5 text-[11px] font-semibold text-[#ae3115] sm:inline-flex">
                <span className="size-1.5 animate-pulse rounded-full bg-[#fd6a49]" /> REC
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold text-[#464555] sm:gap-3">
              <span className="flex items-center gap-1">
                <LockKeyhole className="size-3.5 text-[#005338]" /> E2E Encrypted
              </span>
              <span>•</span>
              <span className="hidden font-mono sm:inline">1080p 60fps</span>
              <span className="hidden sm:inline">•</span>
              <span className="flex items-center gap-1">
                <Timer className="size-3.5" /> {formatElapsed(elapsed)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-xl bg-[#eff4ff] p-1 sm:flex">
            <button
              type="button"
              onClick={() => setView("speaker")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold ${view === "speaker" ? "bg-white shadow-sm" : "text-[#464555]"}`}
            >
              <SidebarIcon className="size-4" /> Speaker Stage
            </button>
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold ${view === "grid" ? "bg-white shadow-sm" : "text-[#464555]"}`}
            >
              <Grid2X2 className="size-4" /> Equal Grid
            </button>
          </div>
          <span className="flex items-center gap-1 rounded-xl bg-[#e5eeff] px-3 py-2 text-[12px] font-semibold">
            <Users className="size-4 text-[#3525cd]" /> {roomUsers.length} present
          </span>
          <button
            type="button"
            title="Audio and video settings"
            className="rounded-xl bg-[#e5eeff] p-2.5 text-[#464555] hover:bg-[#dce9ff]"
          >
            <Settings2 className="size-[18px]" />
          </button>
        </div>
      </header>

      <div
        className={`grid min-h-0 flex-1 gap-3 ${view === "speaker" ? "grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]" : "grid-cols-1"}`}
      >
        <section className="flex min-h-0 min-w-0 flex-col gap-3">
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-[#1e2330] shadow-xl">
            {view === "grid" ? (
              <div className="grid size-full auto-rows-fr grid-cols-1 gap-3 p-3 sm:grid-cols-2">
                {roomUsers.map((user) => (
                  <StreamVisual
                    key={user.id}
                    user={user}
                    stream={user.isLocal ? localStream : userStreams[user.id]}
                    speaking={activeSpeakers.includes(user.id)}
                    className="min-h-48 rounded-xl"
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 rounded-full bg-[#213145]/85 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md">
                    <span
                      className={`size-2 shrink-0 rounded-full ${isConnected ? "animate-pulse bg-[#4edea3]" : "bg-[#fd6a49]"}`}
                    />
                    <MonitorUp className="size-3.5 text-[#c3c0ff]" />
                    <span className="truncate">
                      {sharedUser
                        ? `${sharedUser.username} is presenting`
                        : `${activeUser.username} is on stage`}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 rounded-lg bg-[#213145]/85 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
                    <Expand className="size-3.5" /> Actual Size
                  </span>
                </div>
                {sharedStream ? (
                  <StreamVisual
                    user={sharedUser || activeUser}
                    stream={sharedStream}
                    speaking
                    className="size-full"
                  />
                ) : (
                  <PresentationCanvas presenter={activeUser} />
                )}
                <div className="absolute right-4 bottom-4 z-20 h-28 w-40 sm:h-32 sm:w-48">
                  <StreamVisual
                    user={activeUser}
                    stream={activeStream}
                    speaking
                    className="size-full rounded-xl shadow-2xl"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex h-12 shrink-0 items-center gap-3 rounded-xl bg-white px-4 shadow-sm">
            <span className="flex shrink-0 items-center gap-2 text-[11px] font-bold tracking-wider uppercase">
              <span className="size-2 animate-pulse rounded-full bg-[#fd6a49]" /> Live Transcript
            </span>
            <span className="h-4 w-px bg-[#dce9ff]" />
            <p className="min-w-0 flex-1 truncate text-[13px] italic text-[#464555]">
              <strong className="font-bold text-[#3525cd] not-italic">
                {activeUser.username}:
              </strong>{" "}
              “The room is live—share your thoughts whenever you're ready.”
            </p>
            <button
              type="button"
              className="text-[11px] font-semibold text-[#777587] hover:text-[#0b1c30]"
            >
              History
            </button>
          </div>
        </section>

        {view === "speaker" && (
          <aside className="min-h-0 space-y-3 overflow-y-auto pr-1 [scrollbar-color:#c7c4d8_transparent] [scrollbar-width:thin]">
            <div className="relative">
              <StreamVisual
                user={activeUser}
                stream={activeStream}
                speaking
                className="h-64 rounded-2xl shadow-md lg:h-[310px]"
              />
              <span className="absolute top-3 left-3 rounded-full bg-[#4f46e5] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                🔊 Active Speaker
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {roomUsers
                .filter((user) => user.id !== activeUser.id)
                .slice(0, 2)
                .map((user) => (
                  <StreamVisual
                    key={user.id}
                    user={user}
                    stream={user.isLocal ? localStream : userStreams[user.id]}
                    speaking={activeSpeakers.includes(user.id)}
                    className="h-36 rounded-2xl shadow-sm"
                  />
                ))}
            </div>
            {roomUsers.length === 1 && (
              <div className="flex min-h-32 items-center justify-center rounded-2xl bg-[#eff4ff] p-5 text-center text-[13px] text-[#777587] shadow-sm">
                You're the first one here. Invite community members to join the room.
              </div>
            )}
          </aside>
        )}
      </div>

      <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/95 p-2 shadow-2xl ring-1 ring-[#dce9ff] backdrop-blur-xl sm:gap-2">
        <button
          type="button"
          onClick={handleMute}
          aria-pressed={muted}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold ${muted ? "bg-[#ffdad2] text-[#ae3115]" : "bg-[#e5eeff] text-[#0b1c30]"}`}
        >
          {muted ? (
            <MicOff className="size-[18px]" />
          ) : (
            <Mic className="size-[18px] text-[#005338]" />
          )}
          <span className="hidden sm:inline">{muted ? "Unmute" : "Mute"}</span>
        </button>
        <button
          type="button"
          onClick={handleCamera}
          aria-pressed={cameraOn}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold ${cameraOn ? "bg-[#e2dfff] text-[#3525cd]" : "bg-[#e5eeff]"}`}
        >
          <Camera className="size-[18px]" /> <span className="hidden sm:inline">Camera</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-pressed={sharing}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold ${sharing ? "bg-[#e2dfff] text-[#3525cd]" : "bg-[#e5eeff]"}`}
        >
          <MonitorUp className="size-[18px]" />{" "}
          <span className="hidden sm:inline">{sharing ? "Sharing" : "Share"}</span>
        </button>
        <button
          type="button"
          title="More call controls"
          className="rounded-full bg-[#e5eeff] p-2 text-[#464555] hover:bg-[#dce9ff]"
        >
          <MoreVertical className="size-[18px]" />
        </button>
        <button
          type="button"
          onClick={handleLeave}
          className="ml-1 flex items-center gap-1.5 rounded-full bg-[#ae3115] px-4 py-2 text-[12px] font-bold text-white shadow-md hover:bg-[#8c1900]"
        >
          <PhoneOff className="size-[18px]" /> <span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </section>
  );
};
