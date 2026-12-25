import { useMemo, useRef, useState } from 'react'

import { formatDuration } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { PauseIcon, PlayIcon } from '#/shared/ui/icons.tsx'
import { Logo } from '#/shared/ui/logo.tsx'
import type { Take } from '../recording-request.ts'
import { CropBox } from './crop-box.tsx'
import {
  addRange,
  type Box,
  cutOut,
  type Edit,
  fitBox,
  isCovered,
  keepOnly,
  keptParts,
  lengthOf,
  type Range,
  removeRange,
  toRecordingTime,
  toResultRanges,
} from './edit.ts'
import { ScissorsIcon, SoundOffIcon, UndoIcon } from './icons.tsx'
import { countChanges, listChanges } from './list-changes.ts'
import { soundRate } from './mix-result.ts'
import { MusicPanel } from './music-panel.tsx'
import type { OpenRecording } from './open-recording.ts'
import { Preview } from './preview.tsx'
import { SaveDialog } from './save-dialog.tsx'
import { Timeline } from './timeline.tsx'
import { CropPanel, type Tool, ToolList } from './tools.tsx'
import { hasChanges, useEditHistory } from './use-edit-history.ts'
import { usePlayback } from './use-playback.ts'
import { useSaveEdit } from './use-save-edit.ts'
import { useShortcuts } from './use-shortcuts.ts'

interface EditorProps {
  take: Take
  recording: OpenRecording
  canAddAudio: boolean
  onSave: (take: Take) => void
  onDiscard: () => Promise<void>
}

export function Editor({ take, recording, canAddAudio, onSave, onDiscard }: EditorProps) {
  const { changes: edit, canUndo, canRedo, change, undo, redo, reset } = useEditHistory()
  const { music } = edit
  const [tool, setTool] = useState<Tool>('cut')
  const [asking, setAsking] = useState<'revert' | 'leave' | null>(null)
  const parts = useMemo(() => keptParts(edit.cuts, recording.seconds), [edit.cuts, recording.seconds])
  const total = lengthOf(parts)
  const [selection, setSelection] = useSelection(total)
  const [draftCrop, setDraftCrop] = useState<Box | null>(null)
  const wholePicture = { x: 0, y: 0, width: recording.width, height: recording.height }

  const video = useRef<HTMLVideoElement>(null)
  const playback = usePlayback({ video, recordingSeconds: recording.seconds, edit, music })
  const saving = useSaveEdit({ take, recording, onSave })

  const selected: Range = {
    start: toRecordingTime(parts, selection.start),
    end: toRecordingTime(parts, selection.end),
  }
  const isAllSelected = selection.end - selection.start >= total - 0.01
  const isMuted = isCovered(toResultRanges(parts, edit.mutes), selection)

  const apply = (next: Edit | null) => {
    if (next) change(next)
  }

  function openTool(next: Tool) {
    playback.pause()
    setTool(next)
    setDraftCrop(next === 'crop' ? (edit.crop ?? wholePicture) : null)
  }

  function crop() {
    if (!draftCrop) return
    const box = fitBox(draftCrop, recording)
    const isWhole = box.width >= recording.width - 1 && box.height >= recording.height - 1
    change({ crop: isWhole ? null : box })
    setTool('cut')
    setDraftCrop(null)
  }

  useShortcuts({ undo, redo, togglePlaying: playback.toggle, isOff: asking !== null || saving.state.name !== 'idle' })

  return (
    <div className="bg-fog text-ink fixed inset-0 z-[80] flex flex-col gap-3 overflow-y-auto px-[18px] pt-4 pb-[18px] text-[15px]">
      <header className="flex flex-wrap items-center gap-2.5">
        <span className="mr-auto ml-2.5">
          <Logo alt="Screenbolt" className="h-5 w-auto brightness-0" />
        </span>
        <Button tone="plain" size="icon" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}>
          <UndoIcon />
        </Button>
        <Button tone="plain" size="icon" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={redo}>
          <UndoIcon className="-scale-x-100" />
        </Button>
        <Button tone="plain" disabled={!hasChanges(edit)} onClick={() => setAsking('revert')}>
          Revert to original
        </Button>
        <Button tone="white" onClick={() => setAsking('leave')}>
          Cancel
        </Button>
        <Button
          tone="cobalt"
          onClick={() => {
            playback.pause()
            void saving.start(edit)
          }}
        >
          Save changes
        </Button>
      </header>

      <main className="flex flex-1 flex-col gap-3">
        <h1 className="sr-only">Edit recording</h1>
        <div className="flex flex-1 gap-3">
          <nav aria-label="Tools" className="w-[230px] flex-none pt-1">
            <ToolList current={tool} onOpen={openTool} />
            {draftCrop && (
              <CropPanel size={fitBox(draftCrop, recording)} onCrop={crop} onReset={() => setDraftCrop(wholePicture)} />
            )}
            {tool === 'music' && (
              <MusicPanel
                canAddAudio={canAddAudio}
                music={music}
                onChange={(next, slide) => change({ music: next }, slide)}
                sampleRate={soundRate(recording)}
                hasOwnSound={recording.audio !== null}
                onClose={() => setTool('cut')}
              />
            )}
          </nav>
          <Preview
            ref={video}
            blob={recording.blob}
            picture={recording}
            // The whole picture has to be there to choose from.
            crop={draftCrop ? null : edit.crop}
          >
            {draftCrop && <CropBox picture={recording} box={draftCrop} onChange={setDraftCrop} />}
          </Preview>
        </div>

        <section aria-label="Timeline" className="rounded-[28px] bg-white px-6 pt-5 pb-[22px]">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <Button tone="ink" size="icon" aria-label={playback.isPlaying ? 'Pause' : 'Play'} onClick={playback.toggle}>
              {playback.isPlaying ? <PauseIcon /> : <PlayIcon />}
            </Button>
            <span className="mr-auto ml-1.5 text-base tabular-nums">
              {formatDuration(playback.seconds)} <span className="text-ash">of {formatDuration(total)}</span>
            </span>
            {recording.audio && (
              <Button
                onClick={() =>
                  change({
                    mutes: isMuted ? removeRange(edit.mutes, selected) : addRange(edit.mutes, selected),
                  })
                }
              >
                <SoundOffIcon />
                {isMuted ? 'Unmute audio' : 'Mute audio'}
              </Button>
            )}
            <Button disabled={isAllSelected} onClick={() => apply(cutOut(edit, selected, recording.seconds))}>
              <ScissorsIcon />
              Cut section
            </Button>
            <Button
              tone="ink"
              disabled={isAllSelected}
              onClick={() => apply(keepOnly(edit, selected, recording.seconds))}
            >
              Trim video
            </Button>
          </div>
          <Timeline
            recording={recording}
            parts={parts}
            mutes={edit.mutes}
            crop={edit.crop}
            seconds={playback.seconds}
            onSeek={playback.seek}
            selection={selection}
            onSelect={setSelection}
          />
        </section>
      </main>

      <SaveDialog
        state={saving.state}
        seconds={total}
        onCancel={saving.cancel}
        onRetry={() => void saving.start(edit)}
      />
      <ConfirmDialog
        isOpen={asking === 'revert'}
        onClose={() => setAsking(null)}
        title={
          <>
            Undo <em>every edit?</em>
          </>
        }
        text={`${listChanges(edit)} ${countChanges(edit) === 1 ? 'goes' : 'go'} away.`}
        keepLabel="Keep edits"
        confirmLabel="Undo them all"
        tone="ink"
        onConfirm={async () => {
          reset()
          setTool('cut')
          setDraftCrop(null)
        }}
      />
      <ConfirmDialog
        isOpen={asking === 'leave'}
        onClose={() => setAsking(null)}
        title={
          <>
            Leave <em>without saving?</em>
          </>
        }
        text="This recording is only on this computer. Leaving deletes it."
        keepLabel="Stay"
        confirmLabel="Delete it"
        onConfirm={onDiscard}
      />
    </div>
  )
}

/** Goes back to the whole video when its length changes. */
function useSelection(total: number) {
  const [state, setState] = useState({ total, selection: { start: 0, end: total } })
  const current = state.total === total ? state.selection : { start: 0, end: total }
  return [current, (selection: Range) => setState({ total, selection })] as const
}
