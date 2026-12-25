import type { ErrorComponentProps } from '@tanstack/react-router'

import crash from '#/shared/ui/art/crash.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { MessagePage } from '#/shared/ui/message-page.tsx'

/** Shown when a page fails to load. The cause goes to the log, not to the visitor. */
export function ErrorPage({ reset }: ErrorComponentProps) {
  return (
    <MessagePage
      art={crash}
      title={
        <>
          That <em>wasn’t supposed to happen</em>
        </>
      }
      text="The page couldn’t load. Your videos are fine."
    >
      <Button tone="cobalt" size="lg" onClick={reset}>
        Try again
      </Button>
      {/* A full page load, because the part of the app that failed may still be in memory. */}
      <a href="/d" className={buttonStyle({ size: 'lg' })}>
        Go to your videos
      </a>
    </MessagePage>
  )
}
