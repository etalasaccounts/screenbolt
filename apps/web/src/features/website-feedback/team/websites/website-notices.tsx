import type { ReactNode } from 'react'

import { formatShortDate } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import type { Website } from '../../types.ts'
import { readButtonState } from '../format.ts'
import { useWebsiteActions, useWebsites } from '../use-websites.ts'

function Problem({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="my-4">
      <Notice>
        <p className="text-[17px]">{title}</p>
        <p className="mt-0.5 [overflow-wrap:anywhere]">{text}</p>
        <div className="mt-3 flex flex-wrap gap-2">{children}</div>
      </Notice>
    </div>
  )
}

export function UnknownHostNotice({ website }: { website: Website }) {
  const { update } = useWebsiteActions(website.id)
  return (
    <Problem
      title="It’s on a different site"
      text={`The code is on ${website.unknownHost}. You added ${website.host}.`}
    >
      <Button tone="cobalt" onClick={() => void update({ unknownHost: 'add' })}>
        Use that one too
      </Button>
      <Button tone="white" onClick={() => void update({ unknownHost: 'ignore' })}>
        Leave it
      </Button>
    </Problem>
  )
}

/** Says why clients may not see the button now. */
export function WebsiteNotices({ website }: { website: Website }) {
  const { update } = useWebsiteActions(website.id)
  const { refetch } = useWebsites()
  const { state } = readButtonState(website)

  return (
    <>
      {website.unknownHost && <UnknownHostNotice website={website} />}
      {state === 'gone' && website.lastSeenAt && (
        <Problem
          title={`Gone since ${formatShortDate(website.lastSeenAt)}`}
          text="Nobody opened the website since, or someone removed the code. Open it once to check."
        >
          <Button tone="cobalt" onClick={() => void refetch()}>
            Look again
          </Button>
        </Problem>
      )}
      {website.isHidden && (
        <Problem title="Button is hidden" text="Clients can’t leave new comments. The old ones stay.">
          <Button tone="cobalt" onClick={() => void update({ isHidden: false })}>
            Show it again
          </Button>
        </Problem>
      )}
    </>
  )
}
