import { useEffect, useRef } from "react";
import { useVoiceStore } from "@/hooks/useVoiceStore";

export const VideoGrid = () => {
  const currentChannelId = useVoiceStore((s) => s.currentChannelId);
  const userStreams = useVoiceStore((s) => s.userStreams);
  const localStream = useVoiceStore((s) => s.localStream);
  const participants = useVoiceStore((s) => s.participantsByChannel[currentChannelId || ""] || []);
  const activeSpeakers = useVoiceStore((s) => s.activeSpeaker[currentChannelId || ""] || []);

  if (!currentChannelId) return null;

  return (
    <div className="bg-black/90 p-4 border-b border-[#202225] overflow-x-auto flex gap-4 min-h-[200px]">
      {/* Local Video */}
      <VideoItem stream={localStream} name="You" isSpeaking={false} />

      {/* Remote Videos */}
      {participants.map((user) => {
        const stream = userStreams[user.id];
        const isSpeaking = activeSpeakers.includes(user.id);
        return (
          <VideoItem
            key={user.id}
            stream={stream}
            name={user.username}
            isSpeaking={isSpeaking}
            avatar={user.avatar}
          />
        );
      })}
    </div>
  );
};

const VideoItem = ({
  stream,
  name,
  isSpeaking,
  avatar,
}: {
  stream: MediaStream | null;
  name: string;
  isSpeaking: boolean;
  avatar?: string | null;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const hasVideo = stream?.getVideoTracks().length && stream.getVideoTracks().length > 0;

  return (
    <div
      className={`relative rounded-lg overflow-hidden bg-gray-800 w-64 h-48 shrink-0 flex items-center justify-center ${
        isSpeaking ? "ring-2 ring-green-500" : ""
      }`}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={name === "You"} // mute local to avoid echo
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center justify-center">
          <img src={avatar || "/default.png"} className="w-16 h-16 rounded-full" />
        </div>
      )}
      <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-1 rounded text-xs text-white">
        {name}
      </div>
    </div>
  );
};
