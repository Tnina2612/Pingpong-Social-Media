import { cn } from "@/lib/utils";

/**
 * The Pingpong app icon: a message bubble with a coral dot.
 * Keep in sync with public/favicon.svg (and the PNG icons generated from it).
 */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={cn("size-8 shrink-0", className)} viewBox="0 0 32 32">
    <rect fill="#4f46e5" height="32" rx="10" width="32" />
    <g
      fill="none"
      stroke="#fff"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.5"
      transform="translate(6.5 6.5) scale(0.7917)"
    >
      <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
    </g>
    <circle cx="22" cy="22" fill="#ffb4a3" r="3" />
  </svg>
);
