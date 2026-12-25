import { useCallback, useEffect, useRef, useState } from 'react'
import { formatLength } from '#/shared/format.ts'

import { canRecordScreen } from './capture/request-screen.ts'
import { EditorScreen } from './editing/editor-screen.tsx'
import { EditingView } from './editor/editing-view.tsx'
import { CameraBubble } from './live/camera-bubble.tsx'
import { Countdown } from './live/countdown.tsx'
import { LiveControls } from './live/live-controls.tsx'
import { LiveVideo } from './live/live-video.tsx'
import { NothingRecorded } from './live/nothing-recorded.tsx'
import { StoppedNotice } from './live/stopped-notice.tsx'
import type { RecordingRequest, RecordingUsage, Take } from './recording-request.ts'
import { SavingScreen } from './saving/saving-screen.tsx'
import { forgetRecording, readUnsaved } from './saving/unsaved-recordings.ts'
import { rememberDevices, wantsCamera, wantsMicrophone } from './setup/remembered-devices.ts'
import type { SetupState } from './setup/setup-advice.ts'
import { SetupPanel } from './setup/setup-panel.tsx'
import { useDevice } from './setup/use-device.ts'
import { type StopReason, useRecordingSession } from './use-recording-session.ts'

type Phase =
  | { name: 'setup'; state: SetupState }
  | { name: 'countdown' }
  | { name: 'recording' }
  | { name: 'stopped'; reason: 'limit' | 'unshared'; take: Take }
  | { name: 'empty' }
  | { name: 'editing'; take: Take }
  | { name: 'saving'; take: Take }

const setup: Phase = { name: 'setup', state: 'ready' }

/** The editor needs the room of a computer. A phone goes straight to saving. */
const canEdit = () => window.matchMedia('(min-width: 768px)').matches

/**
 * The editor in ./editing replaces the one in ./editor. Until it does everything that the old one does,
 * it opens only for a page with ?editor=new in its address.
 */
const wantsNewEditor = () => new URLSearchParams(window.location.search).get('editor') === 'new'

/** Everything between pressing Record and having a link. It is on the page while that takes. */
export default function RecorderFlow({ request, onClose }: { request: RecordingRequest; onClose: () => void }) {
  const [phase, setPhase] = useState<Phase | null>(request.unsaved ? null : setup)
  const [source, setSource] = useState<'screen' | 'camera'>(() => (canRecordScreen() ? 'screen' : 'camera'))
  const [usage, setUsage] = useState<RecordingUsage | null>(null)
  const [isCameraHidden, setCameraHidden] = useState(false)
  const recordingId = useRef(request.unsaved?.id ?? null)
  const camera = useDevice('camera')
  const microphone = useDevice('microphone')

  const finish = useCallback(
    (take: Take) => setPhase(canEdit() ? { name: 'editing', take } : { name: 'saving', take }),
    [],
  )

  const onStopped = useCallback(
    (take: Take | null, reason: StopReason, id: string) => {
      recordingId.current = id
      if (!take) setPhase({ name: 'empty' })
      else if (reason === 'person') finish(take)
      else setPhase({ name: 'stopped', reason, take })
      window.umami?.track('recording-stopped', { duration_seconds: Math.round(take?.seconds ?? 0) })
    },
    [finish],
  )
  const session = useRecordingSession({ viewerId: request.viewerId, maxSeconds: usage?.maxSeconds ?? null, onStopped })

  // biome-ignore lint/correctness/useExhaustiveDependencies: Once, when the recorder opens.
  useEffect(() => {
    request.loadUsage().then(setUsage, () => {
      // Without an answer the server still checks the plan, when it saves the video.
      setUsage({ planName: '', maxSeconds: null, maxVideos: null, videoCount: 0, hasFullEditing: true })
    })
    if (request.unsaved) {
      readUnsaved(request.unsaved).then((take) => (take ? setPhase({ name: 'saving', take }) : onClose()), onClose)
      return
    }
    if (source === 'camera') void camera.turnOn()
    else if (wantsCamera()) void camera.prepare()
    if (wantsMicrophone()) void microphone.prepare()
  }, [])

  // The camera and the microphone are not needed after the recording.
  const { turnOff: turnCameraOff } = camera
  const { turnOff: turnMicrophoneOff } = microphone
  const isAfter = phase?.name === 'stopped' || phase?.name === 'editing' || phase?.name === 'saving'
  useEffect(() => {
    if (!isAfter) return
    turnCameraOff()
    turnMicrophoneOff()
  }, [isAfter, turnCameraOff, turnMicrophoneOff])

  // The browser asks before it closes a tab with a recording that is not saved.
  const hasRecording = phase?.name === 'recording' || isAfter
  useEffect(() => {
    if (!hasRecording) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hasRecording])

  // The plan can change in another tab, which the editor opens for someone who wants to add audio.
  const isEditing = phase?.name === 'editing'
  const { loadUsage } = request
  useEffect(() => {
    if (!isEditing) return
    const reload = () => {
      if (document.visibilityState === 'visible') loadUsage().then(setUsage, () => {})
    }
    document.addEventListener('visibilitychange', reload)
    return () => document.removeEventListener('visibilitychange', reload)
  }, [isEditing, loadUsage])

  function chooseSource(next: 'screen' | 'camera') {
    setSource(next)
    setPhase(setup)
    if (next === 'camera' && camera.status !== 'on') void camera.turnOn()
  }

  async function start() {
    if (source === 'screen') {
      setPhase({ name: 'setup', state: 'picking' })
      try {
        if (!(await session.shareScreen())) {
          setPhase({ name: 'setup', state: 'not-shared' })
          return
        }
      } catch {
        setPhase({ name: 'setup', state: 'failed' })
        return
      }
    }
    // Asked after the screen: the browser opens its box for the screen only right after a click.
    // When the microphone does not work, the panel says so, and the next click goes on without it.
    if (microphone.status === 'ask' && !(await microphone.turnOn())) {
      setPhase(setup)
      return
    }
    if (source === 'screen' && camera.status === 'ask' && !(await camera.turnOn())) {
      setPhase(setup)
      return
    }
    setPhase({ name: 'countdown' })
  }

  async function begin() {
    // The person can stop sharing during the countdown.
    if (source === 'screen' && !session.screen) {
      setPhase({ name: 'setup', state: 'not-shared' })
      return
    }
    try {
      await session.begin({ screen: session.screen, camera: camera.stream, microphone: microphone.stream })
      rememberDevices({ camera: camera.stream !== null, microphone: microphone.stream !== null })
      setPhase({ name: 'recording' })
      window.umami?.track('recording-started', { type: source })
    } catch {
      session.stopSharing()
      setPhase({ name: 'empty' })
    }
  }

  function close() {
    session.stopSharing()
    onClose()
  }

  async function forget() {
    if (recordingId.current) await forgetRecording(recordingId.current)
  }

  async function throwAway() {
    recordingId.current = await session.discard()
    await forget()
    onClose()
  }

  if (!phase) return null

  if (phase.name === 'setup') {
    return (
      <SetupPanel
        source={source}
        onSource={chooseSource}
        camera={camera}
        microphone={microphone}
        usage={usage}
        state={phase.state}
        onStart={() => void start()}
        onClose={close}
      />
    )
  }

  if (phase.name === 'editing') {
    const props = {
      hasFullEditing: usage?.hasFullEditing ?? true,
      onSave: (take: Take) => setPhase({ name: 'saving', take }),
      onDiscard: async () => {
        await session.discard()
        await forget()
        onClose()
      },
    }
    if (wantsNewEditor()) return <EditorScreen take={phase.take} {...props} />
    return <EditingView blob={phase.take.blob} {...props} />
  }

  if (phase.name === 'saving') {
    return (
      <SavingScreen
        take={phase.take}
        usage={usage}
        loadUsage={request.loadUsage}
        onCut={canEdit() ? () => setPhase({ name: 'editing', take: phase.take }) : null}
        onSaved={async (videoId) => {
          await forget()
          await request.onSaved(videoId)
          onClose()
        }}
      />
    )
  }

  if (phase.name === 'stopped') {
    const text =
      phase.reason === 'limit'
        ? `That’s ${formatLength(usage?.maxSeconds ?? 0)}. We stopped and kept it all.`
        : 'You stopped sharing, so we stopped too.'
    return <StoppedNotice text={text} onOpen={() => finish(phase.take)} />
  }

  if (phase.name === 'empty') return <NothingRecorded onClose={close} onRetry={() => setPhase(setup)} />

  const isCameraOnly = source === 'camera'
  // On a whole screen or a window, the circle on our page could end up next to the one in the recording.
  const isTab = session.screen?.getVideoTracks()[0]?.getSettings().displaySurface === 'browser'

  return (
    <>
      {isCameraOnly && camera.stream && (
        <div className="bg-ink fixed inset-0 z-50">
          <LiveVideo stream={camera.stream} />
        </div>
      )}
      {phase.name === 'countdown' && (
        <Countdown
          onDone={() => void begin()}
          onCancel={() => {
            session.stopSharing()
            setPhase(setup)
          }}
        />
      )}
      {!isCameraOnly && isTab && camera.stream && !isCameraHidden && (
        <CameraBubble stream={camera.stream} onMove={session.setCameraPosition} />
      )}
      {phase.name === 'recording' && (
        <LiveControls
          session={session}
          microphone={microphone}
          hasCameraCircle={!isCameraOnly && camera.stream !== null}
          isOverCamera={isCameraOnly}
          isCameraHidden={isCameraHidden}
          onHideCamera={setCameraHidden}
          usage={usage}
          onThrowAway={throwAway}
        />
      )}
    </>
  )
}
