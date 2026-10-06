import { PostSkeleton } from "@/components/homepage/post-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export const ProfilePageSkeleton = ({ viewerBar = false }: { viewerBar?: boolean }) => (
  <div
    aria-busy="true"
    aria-label="Loading profile"
    className="h-full overflow-y-auto overscroll-contain bg-[#f8f9ff] [scrollbar-width:thin]"
    role="status"
  >
    <span className="sr-only">Loading profile…</span>
    {viewerBar && (
      <div className="flex h-11 items-center justify-between bg-[#dce9ff] px-5">
        <Skeleton className="h-4 w-56 bg-white/70" />
        <Skeleton className="h-7 w-36 rounded-full bg-white/80" />
      </div>
    )}
    <div className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5">
      <section className="mb-6 overflow-hidden rounded-2xl bg-white shadow-sm">
        <Skeleton className="h-48 w-full rounded-none sm:h-64 md:h-72" />
        <div className="relative px-4 pb-6 sm:px-8">
          <div className="-mt-16 flex flex-col justify-between gap-5 md:-mt-20 md:flex-row md:items-end">
            <div className="flex items-end gap-4">
              <Skeleton className="size-28 shrink-0 rounded-full ring-4 ring-white sm:size-36" />
              <div className="mb-2 space-y-2">
                <Skeleton className="h-7 w-48 max-w-[40vw]" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-10 w-32 rounded-full" />
              <Skeleton className="h-10 w-24 rounded-full" />
              <Skeleton className="size-10 rounded-full" />
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <Skeleton className="h-4 w-[70%]" />
            <Skeleton className="h-4 w-[52%]" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-7 w-32 rounded-full" />
              <Skeleton className="h-7 w-28 rounded-full" />
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#eff4ff] p-4 sm:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div className="space-y-2" key={item}>
                  <Skeleton className="h-6 w-12 bg-white" />
                  <Skeleton className="h-3 w-20 bg-white" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex gap-2 overflow-hidden rounded-2xl bg-white p-2 shadow-sm">
            {["w-36", "w-32", "w-36", "w-28"].map((width) => (
              <Skeleton className={`h-9 shrink-0 rounded-xl ${width}`} key={width} />
            ))}
          </div>
          <PostSkeleton profile />
          <PostSkeleton media={false} profile />
        </div>
        <aside className="hidden flex-col gap-4 lg:col-span-4 lg:flex">
          {[220, 190, 210].map((height) => (
            <div className="rounded-2xl bg-white p-5 shadow-sm" key={height}>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-4 w-full rounded-xl" style={{ height }} />
            </div>
          ))}
        </aside>
      </div>
    </div>
  </div>
);
