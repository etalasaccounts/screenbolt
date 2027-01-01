import { Link } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'

import { ApiClientError, apiPost } from '#/shared/http/api-fetch.ts'
import chromeLogo from '#/shared/ui/art/chrome.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { Logo } from '#/shared/ui/logo.tsx'

export type ConnectState =
  'no-code' | 'unknown' | 'pending' | 'connecting' | 'connected' | 'expired' | 'approved' | 'failed'

interface ConnectCardProps {
  code: string
  initialState: ConnectState
  workspaceName: string
  userName: string
  onSwitchAccount: () => void
}

const messages: Record<Exclude<ConnectState, 'pending'>, { title: ReactNode; text: string }> = {
  'no-code': {
    title: (
      <>
        Start in <em>the extension</em>
      </>
    ),
    text: 'Click Connect there and it brings you here.',
  },
  unknown: {
    title: (
      <>
        We don’t know <em>this one</em>
      </>
    ),
    text: 'Open this page from the extension, not from a link.',
  },
  connecting: { title: 'Connecting', text: 'One second.' },
  connected: {
    title: (
      <>
        You’re <em>connected</em>
      </>
    ),
    text: 'Close this tab and carry on in the extension.',
  },
  expired: {
    title: (
      <>
        That took <em>a while</em>
      </>
    ),
    text: 'Requests last 10 minutes. Start again from the extension.',
  },
  approved: {
    title: (
      <>
        Already <em>done</em>
      </>
    ),
    text: 'This browser is connected. You can close this tab.',
  },
  failed: {
    title: (
      <>
        Something <em>went wrong</em>
      </>
    ),
    text: 'Nothing was connected.',
  },
}

const stateByStatus: Record<number, ConnectState> = { 404: 'unknown', 409: 'approved', 410: 'expired' }

/** Asks the person to let the extension save to their workspace. */
export function ConnectCard({ code, initialState, workspaceName, userName, onSwitchAccount }: ConnectCardProps) {
  const [state, setState] = useState(initialState)

  async function approve() {
    setState('connecting')
    try {
      await apiPost('/api/extension/pair/approve', { code, label: 'Chrome extension' })
      window.umami?.track('extension-connected')
      setState('connected')
    } catch (error) {
      setState((error instanceof ApiClientError && stateByStatus[error.status]) || 'failed')
    }
  }

  const { title, text } =
    state === 'pending'
      ? {
          title: (
            <>
              Connect <em>this browser?</em>
            </>
          ),
          text: `The Chrome extension will save recordings and comments to ${workspaceName}. You can choose another of your workspaces there.`,
        }
      : messages[state]

  return (
    <div className="text-center">
      <div aria-hidden="true" className="mb-6 flex items-center justify-center gap-3">
        <span className="bg-fog flex size-[72px] items-center justify-center rounded-[14px]">
          <img src={chromeLogo} alt="" className="w-9" />
        </span>
        <span
          className={`h-1 w-[34px] rounded-full ${state === 'connecting' ? 'bg-cobalt animate-pulse' : state === 'pending' || state === 'connected' || state === 'approved' ? 'bg-leaf' : 'bg-mist'}`}
        />
        <span className="bg-cobalt flex size-[72px] items-center justify-center rounded-[14px]">
          {/* Only the bolt at the start of the wordmark. */}
          <span className="block h-8 w-9 overflow-hidden">
            <Logo alt="" className="h-8 w-auto max-w-none" />
          </span>
        </span>
      </div>
      <div aria-live="polite">
        <h1 className="serif-title text-[44px] md:text-[50px]">{title}</h1>
        <p className="text-ash mt-3.5 text-[17px] leading-[1.45] [overflow-wrap:anywhere]">{text}</p>
      </div>
      {(state === 'pending' || state === 'failed') && (
        <>
          <Button tone="cobalt" size="xl" onClick={() => void approve()} className="mt-[26px] w-full">
            {state === 'failed' ? 'Try again' : 'Approve'}
          </Button>
          <Link to="/d/settings" className={buttonStyle({ tone: 'plain', className: 'mt-2 w-full' })}>
            Not now
          </Link>
          <p className="text-ash mt-3 -mb-1.5 text-[15px]">
            Not {userName}?{' '}
            <button
              type="button"
              onClick={onSwitchAccount}
              className="pressable text-ink rounded-sm underline underline-offset-2 hover:opacity-70"
            >
              Switch account
            </button>
          </p>
        </>
      )}
      {state === 'no-code' && (
        <Link to="/d/settings" className={buttonStyle({ size: 'xl', className: 'mt-[26px] w-full' })}>
          See connected browsers
        </Link>
      )}
    </div>
  )
}
