import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { formatLength } from '#/shared/format.ts'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { CloseIcon } from '#/shared/ui/icons.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { Spinner } from '#/shared/ui/spinner.tsx'
import { UsageDots } from '#/shared/ui/usage-dots.tsx'
import { waitForExit } from '#/shared/ui/wait-for-exit.ts'
import { canRecordScreen } from '../capture/request-screen.ts'
import { CameraSolidIcon, MicrophoneIcon, ScreenIcon, ScreenOffIcon, WebcamIcon } from '../icons.tsx'
import type { RecordingUsage } from '../recording-request.ts'
import { DeviceRow } from './device-row.tsx'
import { Preview } from './preview.tsx'
import { adviceFor, type SetupState, startLabel } from './setup-advice.ts'
import { SoundMeter } from './sound-meter.tsx'
import type { DeviceControl } from './use-device.ts'

interface SetupPanelProps {
  source: 'screen' | 'camera'
  onSource: (source: 'screen' | 'camera') => void
  camera: DeviceControl
  microphone: DeviceControl
  /** Null until it is loaded. */
  usage: RecordingUsage | null
  state: SetupState
  onStart: () => void
  onClose: () => void
}

export function SetupPanel(props: SetupPanelProps) {
  const { source, onSource, camera, microphone, usage, state, onStart, onClose } = props
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [isHeard, setHeard] = useState(false)
  const onHeard = useCallback(() => setHeard(true), [])
  const canScreen = canRecordScreen()
  const isFull = usage !== null && usage.maxVideos !== null && usage.videoCount >= usage.maxVideos

  // The browser then keeps the focus inside, and closes it with Escape.
  useEffect(() => dialogRef.current?.showModal(), [])

  const advice = adviceFor({ source, camera: camera.status, microphone: microphone.status, state, canScreen })

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-recording"
      onClose={(event) => void waitForExit(event.currentTarget).then(onClose)}
      className="sheet text-ink m-0 mt-auto max-h-[96dvh] w-full max-w-none overflow-y-auto rounded-t-[32px] bg-white p-4 outline-none backdrop:bg-black/35 md:m-auto md:w-[min(860px,calc(100%-32px))] md:rounded-[32px] md:p-[18px] md:shadow-[0_40px_90px_-30px_rgb(4_30_60/.45)] md:backdrop:bg-[rgb(236_243_248/.72)] md:backdrop:backdrop-blur-[10px]"
    >
      <div className="flex gap-7">
        <Preview source={source} camera={camera.stream} />
        <div className="flex min-w-0 flex-1 flex-col md:pt-2 md:pr-2 md:pb-1">
          <div className="mb-[22px] flex items-center justify-between">
            <h2 id="new-recording" className="serif-title text-[38px]">
              New <em>recording</em>
            </h2>
            <Button size="icon" aria-label="Close" onClick={() => dialogRef.current?.close()}>
              <CloseIcon />
            </Button>
          </div>
          {isFull ? (
            <NoVideosLeft used={usage.videoCount} total={usage.maxVideos ?? 0} />
          ) : (
            <>
              <fieldset className="bg-fog flex gap-1 rounded-full p-1">
                <legend className="sr-only">What to record</legend>
                <SourceButton isOn={source === 'screen'} isDisabled={!canScreen} onClick={() => onSource('screen')}>
                  {source === 'screen' ? <ScreenIcon className="text-cobalt" /> : <ScreenOffIcon />}
                  Screen
                </SourceButton>
                <SourceButton isOn={source === 'camera'} onClick={() => onSource('camera')}>
                  <CameraSolidIcon className={source === 'camera' ? 'text-cobalt' : ''} />
                  Camera
                </SourceButton>
              </fieldset>
              <div className="mt-3.5 flex flex-col gap-2.5">
                <DeviceRow name="Camera" icon={<WebcamIcon />} device={camera} isNeeded={source === 'camera'} />
                <DeviceRow name="Microphone" icon={<MicrophoneIcon />} device={microphone}>
                  {microphone.stream && <SoundMeter stream={microphone.stream} onHeard={onHeard} />}
                </DeviceRow>
                {advice && <Notice tone={advice.tone}>{advice.text}</Notice>}
              </div>
              <div className="mt-auto pt-[22px]">
                {state === 'picking' ? (
                  <p
                    role="status"
                    className="bg-fog flex h-14 items-center justify-center gap-3 rounded-full text-[17px]"
                  >
                    <Spinner />
                    Waiting for your browser
                  </p>
                ) : (
                  <Button
                    tone="cobalt"
                    size="xl"
                    className="w-full"
                    disabled={usage === null || (source === 'camera' && camera.status !== 'on')}
                    onClick={onStart}
                  >
                    {startLabel({ source, camera: camera.status, microphone: microphone.status })}
                  </Button>
                )}
                <p className="text-ash mt-3 min-h-5 text-center text-sm leading-[1.4]">
                  {microphone.status === 'on' && isHeard && 'We can hear you. '}
                  {usage?.maxSeconds && `Up to ${formatLength(usage.maxSeconds)} on ${usage.planName}`}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

interface SourceButtonProps {
  isOn: boolean
  isDisabled?: boolean
  onClick: () => void
  children: ReactNode
}

function SourceButton({ isOn, isDisabled = false, onClick, children }: SourceButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      disabled={isDisabled}
      onClick={onClick}
      className={`pressable flex h-11 flex-1 items-center justify-center gap-[9px] rounded-full text-base disabled:opacity-60 ${isOn ? 'bg-white' : 'text-ash enabled:hover:text-ink'}`}
    >
      {children}
    </button>
  )
}

function NoVideosLeft({ used, total }: { used: number; total: number }) {
  return (
    <div className="flex flex-1 flex-col">
      <UsageDots used={used} total={total} className="max-w-[190px] gap-2 [--dot:26px]" />
      <h3 className="serif-title mt-5 text-[32px]">
        All {total} <em>are used</em>
      </h3>
      <p className="text-ash mt-2.5 text-base leading-[1.45]">
        Delete one you don’t need, or go Premium for as many as you like.
      </p>
      <div className="mt-auto flex flex-col gap-2 pt-6">
        <a href="/d/settings/billing" className={buttonStyle({ tone: 'cobalt', size: 'lg' })}>
          Go Premium
        </a>
        <a href="/d" className={buttonStyle({ size: 'lg' })}>
          Choose one to delete
        </a>
      </div>
    </div>
  )
}
