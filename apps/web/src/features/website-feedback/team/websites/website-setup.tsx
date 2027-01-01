import { Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import chromeLogo from '#/shared/ui/art/chrome.svg'
import nothingHere from '#/shared/ui/art/nothing-here.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { TrashIcon } from '#/shared/ui/icons.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { PageHeader } from '#/shared/ui/page-header.tsx'
import { Section } from '#/shared/ui/section.tsx'
import type { Website } from '../../types.ts'
import { BackLink } from '../back-link.tsx'
import { FeedbackDidNotLoad } from '../did-not-load.tsx'
import { readButtonState } from '../format.ts'
import { DoubleCheckIcon } from '../icons.tsx'
import { useWebsiteActions, useWebsites } from '../use-websites.ts'
import { AudienceForm } from './audience-form.tsx'
import { copyText } from './copy-text.ts'
import { makeEmbedCode, makeInstructions } from './embed-code.ts'
import { GithubForm } from './github-form.tsx'
import { WebsiteNameForm } from './website-name-form.tsx'
import { WebsiteNotices } from './website-notices.tsx'

export function WebsiteSetup({ id }: { id: string }) {
  const { data, isError, refetch } = useWebsites()
  if (isError) return <FeedbackDidNotLoad onRetry={() => void refetch()} />
  if (!data) {
    return (
      <div role="status" aria-label="Loading the website" className="mx-auto max-w-[860px] animate-pulse">
        <div className="bg-mist mt-10 h-14 w-1/2 rounded-3xl" />
        <div className="bg-mist mt-8 h-24 rounded-[26px]" />
      </div>
    )
  }
  const website = data.websites.find((one) => one.id === id)
  if (!website) {
    return (
      <Message
        art={nothingHere}
        title={
          <>
            This website <em>isn’t here</em>
          </>
        }
        text="Someone may have removed it, or it’s in another workspace."
      >
        <Link to="/d/feedback" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
          Open feedback
        </Link>
      </Message>
    )
  }
  return <Setup key={website.id} website={website} />
}

function Setup({ website }: { website: Website }) {
  const { id, name, host, extraHosts, code } = website
  const { update } = useWebsiteActions(id)
  const { state } = readButtonState(website)
  const nameParts = name.split(' ')
  const lastWord = nameParts.pop()

  return (
    <div className="mx-auto max-w-[860px]">
      <BackLink>Feedback</BackLink>
      <PageHeader>
        <div className="min-w-0">
          <h1 className="serif-title text-[44px] [overflow-wrap:anywhere] md:text-[46px]">
            {nameParts.join(' ')} <em>{lastWord}</em>
          </h1>
          <p className="text-ash mt-1.5 text-[17px] [overflow-wrap:anywhere]">{[host, ...extraHosts].join(', ')}</p>
        </div>
        {state === 'connected' && (
          <span className="bg-leaf inline-flex h-11 items-center gap-[9px] rounded-full px-[18px] text-[15px]">
            <DoubleCheckIcon />
            Connected
          </span>
        )}
        {state === 'waiting' && (
          <Link to="/d/feedback" search={{ website: id }} className={buttonStyle({ tone: 'cobalt' })}>
            I added the code
          </Link>
        )}
      </PageHeader>
      <WebsiteNotices website={website} />

      <Section title="Add a line of code" text="For clients. Nobody installs anything.">
        <div className="bg-ink flex flex-wrap items-center gap-3 rounded-[26px] p-3 pl-6 text-white">
          <code className="min-w-0 flex-[1_1_420px] py-2 font-mono text-[15px] leading-[1.6] [overflow-wrap:anywhere] max-md:flex-[1_1_200px]">
            {makeEmbedCode(window.location.origin, code)}
          </code>
          <Button
            tone="white"
            aria-label="Copy the code"
            onClick={() => void copyText(makeEmbedCode(window.location.origin, code), 'Code')}
          >
            Copy
          </Button>
        </div>
        <p className="text-ash mt-3 ml-1.5 text-[15px] leading-[1.45]">
          Paste it before &lt;/head&gt; on every page. Someone else looks after the website?{' '}
          <button
            type="button"
            className="pressable text-ink rounded-sm py-1 underline hover:opacity-70"
            onClick={() => void copyText(makeInstructions(window.location.origin, website), 'Instructions')}
          >
            Copy instructions for them
          </button>
        </p>
      </Section>

      <Section title="Use the Chrome extension" text="For your team, on any website. Computers only.">
        <div className="bg-fog flex flex-wrap items-center gap-3.5 rounded-[26px] p-3.5 pl-6">
          <img src={chromeLogo} alt="" className="w-7" />
          <p className="min-w-0 flex-[1_1_220px] text-base leading-[1.45]">
            Open the website, then choose Feedback in the extension. It works without the line of code.
          </p>
          <Link to="/connect" className={buttonStyle({ tone: 'white' })}>
            Connect the extension
          </Link>
        </div>
      </Section>

      <Section title="Who sees the button" text="Only matters for the line of code.">
        <AudienceForm website={website} />
        {state !== 'waiting' && !website.isHidden && (
          <Button className="mt-2" onClick={() => void update({ isHidden: true })}>
            Hide the button for now
          </Button>
        )}
      </Section>

      <Section title="Name" text="Clients see it too.">
        <WebsiteNameForm website={website} />
      </Section>

      <Section title="GitHub" text="The repository for issues you send from a comment.">
        <GithubForm website={website} />
      </Section>

      <Section title="Remove" text="Comments already here stay.">
        <RemoveWebsite website={website} />
      </Section>
    </div>
  )
}

function RemoveWebsite({ website }: { website: Website }) {
  const router = useRouter()
  const { remove } = useWebsiteActions(website.id)
  const [isAsking, setAsking] = useState(false)

  return (
    <>
      <Button tone="danger-fog" onClick={() => setAsking(true)}>
        <TrashIcon />
        Remove website
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setAsking(false)}
        title={
          <>
            Remove <em>{website.name}?</em>
          </>
        }
        text={`The button disappears for clients.${website.totalCount > 0 ? ' The comments here stay.' : ''}`}
        keepLabel="Keep it"
        confirmLabel="Remove it"
        onConfirm={async () => {
          if (await remove()) await router.navigate({ to: '/d/feedback' })
        }}
      />
    </>
  )
}
