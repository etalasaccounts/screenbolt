import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import chromeLogo from '#/shared/ui/art/chrome.svg'
import firstRecording from '#/shared/ui/art/first-recording.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { RecordIcon, UploadIcon } from '#/shared/ui/icons.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { UploadButton } from '../upload/upload-button.tsx'

/** A phone cannot record its screen, so there the words and the buttons are different. */
export function EmptyLibrary({ onRecord }: { onRecord: () => void }) {
  return (
    <>
      <Message
        art={firstRecording}
        title={
          <>
            Make your <em>first recording</em>
          </>
        }
        text={
          <>
            <span className="max-md:hidden">You get a link the moment you stop. Nobody needs an account to watch.</span>
            <span className="md:hidden">Film yourself here. To record your screen, open Screenbolt on a computer.</span>
          </>
        }
      >
        <Button tone="cobalt" size="xl" onClick={onRecord} className="max-md:hidden">
          <RecordIcon />
          Record
        </Button>
        <ul className="mt-14 flex w-full flex-none flex-wrap gap-3 text-left max-md:hidden">
          <Way
            icon={<img src={chromeLogo} alt="" className="w-[26px]" />}
            title="Chrome extension"
            text="Record from any tab."
          >
            <Link to="/connect" className={buttonStyle({ tone: 'white' })}>
              Connect
            </Link>
          </Way>
          <Way
            icon={<UploadIcon width={22} height={22} className="text-cobalt" />}
            title="Got a video already?"
            text="Turn it into a link."
          >
            <UploadButton tone="white">Upload</UploadButton>
          </Way>
        </ul>
      </Message>
      <div className="fixed inset-x-4 bottom-6 flex flex-col gap-2 md:hidden">
        <Button tone="cobalt" size="xl" onClick={onRecord}>
          <RecordIcon />
          Record with camera
        </Button>
        <UploadButton size="lg">
          <UploadIcon />
          Upload a video
        </UploadButton>
      </div>
    </>
  )
}

function Way({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <li className="bg-fog flex w-[374px] flex-[1_1_300px] items-center gap-3.5 rounded-3xl p-4">
      <span aria-hidden="true" className="flex size-12 flex-none items-center justify-center rounded-[14px] bg-white">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-base leading-[1.35]">
        {title}
        <span className="text-ash block text-sm leading-[1.4]">{text}</span>
      </span>
      {children}
    </li>
  )
}
