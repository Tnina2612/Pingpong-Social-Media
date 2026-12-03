import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  to?: string;
  className?: string;
  /** Hide the wordmark below the `sm` breakpoint (used in the dense app header). */
  compactOnMobile?: boolean;
}

/** The Pingpong logo: the message-bubble mark plus the wordmark, linking home. */
export const BrandMark = ({ to = "/", className, compactOnMobile = false }: BrandMarkProps) => (
  <Link
    aria-label="Pingpong home"
    className={cn(
      "group flex items-center gap-2 rounded-xl text-[#0b1c30] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:outline-none",
      className,
    )}
    to={to}
  >
    <span className="relative flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#4f46e5] text-white shadow-sm">
      <MessageCircle aria-hidden="true" className="size-[19px]" strokeWidth={2.5} />
      <span className="absolute right-[7px] bottom-[7px] size-1.5 rounded-full bg-[#ffb4a3]" />
    </span>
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
