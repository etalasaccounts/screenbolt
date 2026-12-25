import didNotLoad from '#/shared/ui/art/did-not-load.svg'
import { Button } from '#/shared/ui/button.tsx'
import { Message } from '#/shared/ui/message.tsx'

export function FeedbackDidNotLoad({ onRetry }: { onRetry: () => void }) {
  return (
    <Message
      art={didNotLoad}
      title={
        <>
          Your feedback <em>didn’t load</em>
        </>
      }
      text="It’s safe. This is on our side, or your internet."
    >
      <Button tone="cobalt" size="lg" onClick={onRetry}>
        Try again
      </Button>
    </Message>
  )
}
