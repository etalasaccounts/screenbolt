export function WatchSkeleton() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="h-8 w-64 animate-pulse rounded bg-black/[.08]" />
      <div className="mt-3 h-5 w-48 animate-pulse rounded bg-black/[.08]" />
      <div className="mt-5 aspect-video w-full animate-pulse rounded-2xl bg-black/[.08]" />
    </div>
  );
}
