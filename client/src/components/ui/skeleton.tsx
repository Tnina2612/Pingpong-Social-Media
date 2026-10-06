import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Skeleton = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    aria-hidden="true"
    className={cn("motion-safe:animate-pulse rounded-lg bg-[#dce9ff]", className)}
    {...props}
  />
);
