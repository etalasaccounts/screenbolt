export function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading your videos" className="mt-7 animate-pulse">
      <div className="mt-9 grid grid-cols-[repeat(auto-fill,minmax(min(290px,100%),1fr))] gap-x-[18px] gap-y-[30px]">
        {['a', 'b', 'c', 'd', 'e', 'f'].map((key) => (
          <div key={key}>
            <div className="bg-mist aspect-[16/9.6] rounded-3xl" />
            <div className="bg-mist mt-4 ml-1 h-4 w-[68%] rounded-lg" />
            <div className="bg-mist mt-2.5 ml-1 h-[13px] w-2/5 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
