import { useState } from 'react'

import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { useOnline } from '#/shared/ui/use-online.ts'
import type { RecordingUsage } from '../recording-request.ts'
import type { DeviceControl } from '../setup/use-device.ts'
import type { RecordingSession } from '../use-recording-session.ts'
import { ControlBar } from './control-bar.tsx'
import { liveMessage } from './live-message.ts'

type LiveControlsProps = {
  session: RecordingSession
  microphone: DeviceControl
  hasCameraCircle: boolean
  /** Whether the camera fills the page behind the controls. */
  isOverCamera: boolean
  isCameraHidden: boolean
  onHideCamera: (isHidden: boolean) => void
  usage: RecordingUsage | null
  onThrowAway: () => Promise<void>
}

/** The control bar, and the question before a recording is thrown away. */
export function LiveControls({
  session,
  microphone,
  hasCameraCircle,
  isOverCamera,
  isCameraHidden,
  onHideCamera,
  usage,
  onThrowAway,
}: LiveControlsProps) {
  const [isMuted, setMuted] = useState(false)
  const [isDiscarding, setDiscarding] = useState(false)
  const isOnline = useOnline()

  return (
    <>
      <ControlBar
        elapsedMs={session.elapsedMs}
        isPaused={session.isPaused}
        isMuted={microphone.stream ? isMuted : null}
        isCameraHidden={hasCameraCircle ? isCameraHidden : null}
        isOverCamera={isOverCamera}
        message={liveMessage({
          elapsedMs: session.elapsedMs,
          isPaused: session.isPaused,
          isMuted: isMuted && microphone.stream !== null,
          isOnline,
          maxSeconds: usage?.maxSeconds ?? null,
          planName: usage?.planName ?? '',
        })}
        onMute={() => {
          microphone.setSilent(!isMuted)
          setMuted(!isMuted)
        }}
        onHideCamera={() => {
          session.setCameraVisible(isCameraHidden)
          onHideCamera(!isCameraHidden)
        }}
        onPause={session.isPaused ? session.resume : session.pause}
        onDiscard={() => {
          session.pause()
          setDiscarding(true)
        }}
        onStop={() => void session.stop('person')}
      />
      <ConfirmDialog
        isOpen={isDiscarding}
        onClose={() => {
          setDiscarding(false)
          session.resume()
        }}
        title={
          <>
            Throw <em>it away?</em>
          </>
        }
        text={`You’ll lose ${lengthInWords(session.elapsedMs)}. Recording is paused.`}
        keepLabel="Keep going"
        confirmLabel="Throw away"
        onConfirm={onThrowAway}
      />
    </>
  )
}

function lengthInWords(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000)
  if (seconds >= 120) return `${Math.floor(seconds / 60)} minutes`
  return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`
}
