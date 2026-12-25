import { useEffect, useState } from 'react'

import { Button } from './button'
import { ReviewBanner } from './components/global/ReviewBanner'
import { Header } from './header'
import { useHost } from './host'
import type { Area } from './logic/crop-area'
import { describeUndoingAll } from './logic/edits'
import { CouldNotOpen } from './opening'
import { AudioPanel } from './panels/audio-panel'
import { CropPanel } from './panels/crop-panel'
import { Notice } from './panels/notice'
import { PlanNotice } from './panels/plan-notice'
import { TrimPanel } from './panels/trim-panel'
import { BusyNotice, FailedNotice } from './panels/work-notice'
import { UploadNotice } from './saving/upload-notice'
import { type UploadResult, uploadToWeb } from './saving/upload-to-web'
import { CropOverlay } from './stage/crop-overlay'
import { Stage } from './stage/stage'
import { usePlayer } from './stage/use-player'
import { useShortcuts } from './stage/use-shortcuts'
import { WorkOverlay } from './stage/work-overlay'
import { useEditorState } from './state/editor-state'
import { useEdits } from './state/use-edits'
import { Tools } from './tools'
import { sendMessage } from './utils/extension-api'

/** The editor with a recording in it. */
export function Workspace() {
  const [state, setState] = useEditorState()
  const { blob, webm, width, height, duration, mode } = state
  const host = useHost()
  const recording = blob ?? webm
  const player = usePlayer(recording)
  const edits = useEdits()
  const [area, setArea] = useState<Area | null>(null)
  const [upload, setUpload] = useState<UploadResult | 'busy' | null>(null)
  useShortcuts({ player, edits })

  // Another tool or another size starts with the whole picture again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: See above.
  useEffect(() => setArea(null), [mode, width, height])

  const isTooBig = duration > state.editLimit && !state.override
  const cannotEdit = state.updateChrome || (state.fallback && state.noffmpeg)
  const canEdit = state.mp4ready && !isTooBig && !cannotEdit
  const isMakingFile = state.downloading || state.downloadingWEBM || state.downloadingGIF
  const isWorking = edits.isBusy || isMakingFile || upload === 'busy'
  const wholeArea = { left: 0, top: 0, width, height }

  async function save() {
    player.video.current?.pause()
    if (host.takeOver) {
      if (blob) await state.download()
      else saveAsItIs()
      return
    }
    setUpload('busy')
    setUpload(await uploadToWeb(state))
  }

  function saveAsItIs() {
    if (host.takeOver && recording) host.takeOver({ blob: recording, seconds: duration, title: state.title ?? '' })
    else void save()
  }

  function tryAnyway() {
    // The extension stopped before it made the recording ready, so it has to start over.
    if (state.mp4ready) setState({ override: true })
    else void sendMessage({ type: 'force-processing' })
  }

  if (player.isBroken) return <CouldNotOpen />

  const saveButton = (
    <Button tone="cobalt" onClick={saveAsItIs}>
      Save as it is
    </Button>
  )

  function panel() {
    if (edits.isBusy) return <BusyNotice edits={edits} />
    if (edits.hasFailed) return <FailedNotice edits={edits} />
    if (upload === 'busy') return <Notice title="Saving to Screenbolt" text="Keep this tab open." />
    if (upload) return <UploadNotice result={upload} onRetry={() => void save()} onClose={() => setUpload(null)} />
    if (isMakingFile) {
      return (
        <Notice title="Getting your video ready" text="Keep this tab open.">
          {!state.downloadingGIF && <Button onClick={state.cancelDownload}>Cancel</Button>}
        </Notice>
      )
    }
    if (isTooBig) {
      return (
        <Notice title="This one is too big to edit here" text="You can still save it and share it as it is.">
          {saveButton}
          <Button onClick={tryAnyway}>Try anyway</Button>
        </Notice>
      )
    }
    if (cannotEdit) {
      return (
        <Notice
          title={state.updateChrome ? 'Update your browser to edit' : 'This one can’t be edited'}
          text="You can still save it and share it as it is."
        >
          {saveButton}
        </Notice>
      )
    }
    if (mode !== 'player' && host.openPlans) {
      return (
        <PlanNotice
          title={mode === 'crop' ? 'Cropping comes with Premium' : 'Adding music comes with Premium'}
          onOpen={host.openPlans}
          onClose={() => setState({ mode: 'player' })}
        />
      )
    }
    if (mode === 'crop') return <CropPanel area={area ?? wholeArea} onReset={() => setArea(null)} edits={edits} />
    if (mode === 'audio') return <AudioPanel player={player} edits={edits} />
    return <TrimPanel player={player} edits={edits} canEdit={canEdit} />
  }

  return (
    <div className="ed-page">
      <Header
        hasEdits={edits.kinds.length > 0 && !isWorking}
        onUndoAll={() =>
          state.openModal?.(
            <>
              Undo <em>every edit?</em>
            </>,
            describeUndoingAll(edits.kinds),
            'Undo them all',
            'Keep edits',
            edits.undoAll,
            () => {},
          )
        }
        onSave={() => void save()}
        isSaveDisabled={isWorking || !recording}
      />
      <main className="ed-main">
        <h1 className="ed-hidden">Edit recording</h1>
        <div className="ed-middle">
          <Tools
            canEdit={canEdit}
            isBusy={isWorking}
            onTool={(next) => {
              player.video.current?.pause()
              setUpload(null)
              setState({ mode: next })
            }}
          />
          <Stage player={player}>
            {mode === 'crop' && !host.openPlans && !isWorking && width > 0 && (
              <CropOverlay area={area ?? wholeArea} video={{ width, height }} onChange={setArea} />
            )}
            {isWorking && <WorkOverlay label="Progress" percent={state.processingProgress} />}
          </Stage>
        </div>
        {panel()}
      </main>
      {state.reviewPrompt && <ReviewBanner />}
    </div>
  )
}
