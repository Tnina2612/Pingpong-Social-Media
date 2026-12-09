import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

interface BrandMarkProps {
  to?: string;
  className?: string;
  /** Hide the wordmark below the `sm` breakpoint (used in the dense app header). */
  compactOnMobile?: boolean;
}

/** The Pingpong logo: the chat-bubble app icon (same artwork as the favicon) plus the wordmark, linking home. */
export const BrandMark = ({ to = "/", className, compactOnMobile = false }: BrandMarkProps) => (
  <Link
    aria-label="Pingpong home"
    className={cn(
      "group flex items-center gap-2 rounded-xl text-[#0b1c30] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:outline-none",
      className,
    )}
    to={to}
  >
    <LogoMark className="rounded-[10px] shadow-sm" />
    <span
      className={cn(
        "text-[20px] leading-7 font-bold tracking-tight transition-colors group-hover:text-[#3525cd]",
        compactOnMobile && "hidden sm:inline-block",
      )}
    >
      Pingpong
    </span>
  </Link>
);
