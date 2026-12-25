import { Link } from '@tanstack/react-router'

import nothingHere from '#/shared/ui/art/nothing-here.svg'
import { buttonStyle } from '#/shared/ui/button.tsx'
import { MessagePage } from '#/shared/ui/message-page.tsx'

export function NotFoundPage() {
  return (
    <MessagePage
      art={nothingHere}
      title={
        <>
          Nothing <em>to watch here</em>
        </>
      }
      text="This page doesn’t exist, or its link has changed."
    >
      <Link to="/" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
        Go to the home page
      </Link>
    </MessagePage>
  )
}
