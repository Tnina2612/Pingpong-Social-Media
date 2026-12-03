import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/ui/brand-mark";

interface StatusPageProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  actions: ReactNode;
}

/** Full-page layout shared by the not-found and error screens. */
export const StatusPage = ({
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
}: StatusPageProps) => (
  <main className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#f8f9ff] px-6 py-16 font-[DM_Sans] text-[#0b1c30]">
    <div className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-[#e2dfff] opacity-60 blur-3xl" />
    <div className="pointer-events-none absolute -right-32 bottom-0 size-80 rounded-full bg-[#ffdad2] opacity-40 blur-3xl" />

    <div className="absolute top-6 left-6">
      <BrandMark />
    </div>

    <div className="relative flex max-w-md flex-col items-center text-center">
      <span className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-white text-[#3525cd] shadow-md">
        <Icon aria-hidden="true" className="size-8" />
      </span>
      <p className="text-[12px] leading-4 font-bold tracking-[0.08em] text-[#3525cd] uppercase">
        {eyebrow}
      </p>
      <h1 className="mt-2 text-[32px] leading-10 font-bold tracking-[-0.02em]">{title}</h1>
      <p className="mt-3 text-[16px] leading-[26px] text-[#464555]">{description}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
    </div>
  </main>
);

export const primaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#3525cd] px-5 py-2.5 text-[14px] font-semibold text-white shadow-md shadow-[#3525cd]/20 transition-colors hover:bg-[#4f46e5] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:ring-offset-2 focus-visible:outline-none";

export const secondaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#3525cd] shadow-sm transition-colors hover:bg-[#eff4ff] focus-visible:ring-2 focus-visible:ring-[#3525cd]/40 focus-visible:ring-offset-2 focus-visible:outline-none";
