import { Skeleton } from "@/components/ui/skeleton";

interface PostSkeletonProps {
  media?: boolean;
  profile?: boolean;
}

export const PostSkeleton = ({ media = true, profile = false }: PostSkeletonProps) => (
  <article
    aria-hidden="true"
    className={`w-full bg-white p-6 shadow-sm ${profile ? "rounded-2xl" : "rounded-xl"}`}
  >
    <header className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Skeleton className="size-11 shrink-0 rounded-full" />
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-4 w-36 max-w-[40vw]" />
          <Skeleton className="h-3 w-48 max-w-[55vw]" />
        </div>
      </div>
      <Skeleton className="h-8 w-16 shrink-0 rounded-full" />
    </header>
    <div className="mt-5 space-y-2.5">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-[92%]" />
      <Skeleton className="h-4 w-[68%]" />
    </div>
    {media && <Skeleton className="mt-5 aspect-[16/8] w-full rounded-xl" />}
    <footer className="mt-5 flex items-center justify-between">
      <div className="flex gap-2">
        <Skeleton className="h-9 w-16 rounded-full" />
        <Skeleton className="h-9 w-16 rounded-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="size-8 rounded-full" />
      </div>
    </footer>
  </article>
);
