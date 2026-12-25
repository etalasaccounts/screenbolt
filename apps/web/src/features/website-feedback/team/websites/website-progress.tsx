import { Link } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { CursorIcon } from '#/shared/ui/icons.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import type { Website } from '../../types.ts'
import { formatWhen } from '../format.ts'
import { DoubleCheckIcon } from '../icons.tsx'
import { useWebsites } from '../use-websites.ts'
import { copyText } from './copy-text.ts'
import { makeClientLink, makeEmbedCode, makeInstructions, makeSecurityRules } from './embed-code.ts'
import { UnknownHostNotice } from './website-notices.tsx'

/** The way from an added website to the first comment. It notices the button without a reload. */
export function WebsiteProgress({ website }: { website: Website }) {
  const { id, name, host, lastSeenAt, audience } = website
  const isFound = lastSeenAt !== null
  const { refetch } = useWebsites({ isWaiting: !isFound })
  const [isStuck, setStuck] = useState(false)
  const link = makeClientLink(host)

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[620px] flex-col justify-center">
      <h1 className="serif-title text-[44px] md:text-[56px]">
        {isFound ? (
          <>
            It works. <em>Now send it</em>
          </>
        ) : isStuck ? (
          <>
            We can’t <em>see it yet</em>
          </>
        ) : (
          <>
            Looking for <em>the button</em>
          </>
        )}
      </h1>
      <p className="text-ash mt-2.5 mb-7 text-lg leading-[1.45] [overflow-wrap:anywhere]">
        {isFound
          ? `The button is live on ${name}. ${audience === 'link' ? 'Only people with this link see it.' : 'Everyone who opens the website sees it.'}`
          : `We look for it on ${host} every few seconds. You can leave this page.`}
      </p>

      {website.unknownHost && <UnknownHostNotice website={website} />}

      <ol className="flex flex-col gap-2">
        <Step isDone title="Website added" text={host} />
        {isFound ? (
          <Step isDone title="Button is on the website" text={`Seen ${formatWhen(lastSeenAt).toLowerCase()}`} />
        ) : (
          <Step
            mark={<Spinner className="border-t-cobalt size-[22px] border-2 border-[#d5dde2]" />}
            title="Waiting for the line of code"
            text="Open the website once after you paste it."
          >
            <Button
              tone="white"
              onClick={() => void copyText(makeEmbedCode(window.location.origin, website.code), 'Code')}
            >
              Copy code
            </Button>
          </Step>
        )}
        {!isFound && <Step mark="3" title="Send it to your client" text="You get a link the moment it works." />}
      </ol>

      {isFound && (
        <>
          <div className="bg-sky mt-2 flex items-center gap-3 rounded-full py-2 pr-2 pl-6 text-[17px]">
            <span className="min-w-0 flex-1 truncate">{link.replace('https://', '')}</span>
            <Button tone="cobalt" size="lg" onClick={() => void copyText(link, 'Link')}>
              Copy link
            </Button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={link} target="_blank" rel="noopener" className={buttonStyle()}>
              <CursorIcon />
              Try it yourself
            </a>
            <Link to="/d/feedback/websites/$id" params={{ id }} className={buttonStyle({ tone: 'plain' })}>
              Set up
            </Link>
          </div>
        </>
      )}

      {!isFound && isStuck && (
        <div className="bg-fog mt-2 rounded-[26px] p-5 text-[17px] leading-[1.5]">
          <p className="text-ash">These usually fix it.</p>
          <ol className="mt-2 ml-5 list-decimal">
            <li>Publish the website again</li>
            <li>Check it’s before &lt;/head&gt;</li>
            <li>Empty the website’s cache</li>
            <li>Allow {window.location.host} if the website has a Content-Security-Policy</li>
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button tone="cobalt" onClick={() => void refetch()}>
              Look again
            </Button>
            <Button
              tone="white"
              onClick={() => void copyText(makeInstructions(window.location.origin, website), 'Instructions')}
            >
              Copy this for a developer
            </Button>
            <Button tone="white" onClick={() => void copyText(makeSecurityRules(window.location.origin), 'Rules')}>
              Copy what to allow
            </Button>
          </div>
        </div>
      )}
      {!isFound && (
        <div className="mt-5 flex flex-wrap gap-2">
          {!isStuck && <Button onClick={() => setStuck(true)}>It’s taking too long</Button>}
          <Link to="/d/feedback/websites/$id" params={{ id }} className={buttonStyle({ tone: 'plain' })}>
            Set up
          </Link>
        </div>
      )}
    </div>
  )
}

interface StepProps {
  isDone?: boolean
  /** Stands in the circle until the step is done. */
  mark?: ReactNode
  title: string
  text: string
  children?: ReactNode
}

function Step({ isDone = false, mark, title, text, children }: StepProps) {
  return (
    <li className="bg-fog flex flex-wrap items-center gap-4 rounded-[26px] p-4">
      <span
        className={`text-ash flex size-11 flex-none items-center justify-center rounded-full text-[17px] ${isDone ? 'bg-leaf text-ink' : 'bg-white'}`}
      >
        {isDone ? <DoubleCheckIcon width={22} height={22} /> : mark}
      </span>
      <p className="min-w-0 flex-[1_1_180px] text-lg leading-[1.35] [overflow-wrap:anywhere]">
        {title}
        <span className="text-ash mt-0.5 block text-[15px]">{text}</span>
      </p>
      {children}
    </li>
  )
}
