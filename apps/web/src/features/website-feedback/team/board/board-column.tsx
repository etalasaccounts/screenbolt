import { Button } from '#/shared/ui/button.tsx'
import type { useComments } from '../use-comments.ts'
import { CommentCard } from './comment-card.tsx'

interface BoardColumnProps {
  title: string
  /** The color of the dot. */
  dot: string
  comments: ReturnType<typeof useComments>
}

export function BoardColumn({ title, dot, comments }: BoardColumnProps) {
  const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } = comments
  const [firstPage] = data?.pages ?? []
  const cards = data?.pages.flatMap((page) => page.comments) ?? []

  return (
    <section className="bg-fog min-w-0 flex-[1_1_270px] rounded-[32px] p-2.5">
      <h2 className="mx-3 mt-2 mb-3.5 flex items-center gap-2.5 text-[17px] leading-[1.3]">
        <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
        {title}
        {firstPage && <span className="text-ash">{firstPage.total}</span>}
      </h2>
      {isPending && (
        <div role="status" aria-label={`Loading ${title}`} className="bg-mist h-52 animate-pulse rounded-3xl" />
      )}
      <ul className="flex flex-col gap-2.5">
        {cards.map((comment) => (
          <CommentCard key={comment.id} comment={comment} />
        ))}
      </ul>
      {hasNextPage && (
        <Button
          tone="white"
          className="mt-2.5 w-full"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          Show older
        </Button>
      )}
    </section>
  )
}
