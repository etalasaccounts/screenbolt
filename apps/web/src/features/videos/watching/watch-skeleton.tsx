export function WatchSkeleton() {
  return (
    <div className="min-h-dvh bg-white p-4 md:p-9">
      <div className="mx-auto max-w-[1280px] animate-pulse">
        <div className="bg-fog aspect-video w-full rounded-[20px] md:w-2/3 md:rounded-[28px]" />
        <div className="bg-fog mt-6 h-10 w-72 max-w-full rounded-full" />
        <div className="bg-fog mt-3 h-6 w-48 rounded-full" />
      </div>
    </div>
  )
}
