import { useMemo, useRef, useState } from 'react'

import { formatDuration, formatMoment } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { PauseIcon, PlayIcon } from '#/shared/ui/icons.tsx'
import { Logo } from '#/shared/ui/logo.tsx'
import type { Take } from '../recording-request.ts'
import { saveToComputer } from '../save-to-computer.ts'
import { CropBox } from './crop-box.tsx'
import { DoneMessage, useDoneMessage } from './done-message.tsx'
import {
  addRange,
  type Box,
  cutOut,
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
import { LONGEST_GIF_SECONDS } from './make-gif.ts'
import { soundRate } from './mix-result.ts'
import { MusicPanel } from './music-panel.tsx'
import type { OpenRecording } from './open-recording.ts'
import { ProOffer } from './panel.tsx'
import { Preview } from './preview.tsx'
import { SaveDialog } from './save-dialog.tsx'
import { Timeline } from './timeline.tsx'
import { CropPanel, Downloads, type Tool, ToolList } from './tools.tsx'
import { type Changes, hasChanges, useEditHistory } from './use-edit-history.ts'
import { useMakeVideo } from './use-make-video.ts'
import { usePlayback } from './use-playback.ts'
import { useShortcuts } from './use-shortcuts.ts'

interface EditorProps {
  take: Take
  recording: OpenRecording
  hasFullEditing: boolean
  onSave: (take: Take) => void
  onDiscard: () => Promise<void>
}

export function Editor({ take, recording, hasFullEditing, onSave, onDiscard }: EditorProps) {
  const { changes: edit, canUndo, canRedo, change, undo, redo, reset } = useEditHistory()
  const { music } = edit
  const [tool, setTool] = useState<Tool>('cut')
  const [offer, setOffer] = useState<Tool | null>(null)
  const [asking, setAsking] = useState<'revert' | 'leave' | null>(null)
  const parts = useMemo(() => keptParts(edit.cuts, recording.seconds), [edit.cuts, recording.seconds])
  const total = lengthOf(parts)
  const [selection, setSelection] = useSelection(edit, total)
  const done = useDoneMessage()
  const [draftCrop, setDraftCrop] = useState<Box | null>(null)
  const wholePicture = { x: 0, y: 0, width: recording.width, height: recording.height }

  const [openedAt] = useState(() => new Date())
  const video = useRef<HTMLVideoElement>(null)
  const playback = usePlayback({ video, recordingSeconds: recording.seconds, edit, music })
  const making = useMakeVideo(recording)

  const selected: Range = {
    start: toRecordingTime(parts, selection.start),
    end: toRecordingTime(parts, selection.end),
  }
  const isAllSelected = selection.end - selection.start >= total - 0.01
  const isMuted = isCovered(toResultRanges(parts, edit.mutes), selection)

  function apply(next: Partial<Changes> | null, text: string) {
    if (!next) return
    change(next)
    setTool('cut')
    setOffer(null)
    setDraftCrop(null)
    done.say(text)
  }

  function undoLast() {
    undo()
    done.say(null)
  }

  function openTool(next: Tool) {
    playback.pause()
    done.say(null)
    setTool(next)
    const isOffer = next !== 'cut' && !hasFullEditing
    setOffer(isOffer ? next : null)
    setDraftCrop(next === 'crop' && !isOffer ? (edit.crop ?? wholePicture) : null)
  }

  function crop() {
    if (!draftCrop) return
    const box = fitBox(draftCrop, recording)
    const isWhole = box.width >= recording.width - 1 && box.height >= recording.height - 1
    apply({ crop: isWhole ? null : box }, 'Cropped')
  }

  const name = take.title || `Screenbolt video - ${formatMoment(openedAt)}`

  function makeFile(what: 'webm' | 'gif') {
    playback.pause()
    making.make(what, edit, (blob) => saveToComputer(blob, name))
  }

  useShortcuts({
    undo: undoLast,
    redo,
    togglePlaying: playback.toggle,
    skip: (seconds) => playback.seek(playback.seconds + seconds),
    isOff: asking !== null || making.state.name !== 'idle',
  })

  return (
    <div className="bg-fog text-ink fixed inset-0 z-[80] flex flex-col gap-3 overflow-y-auto px-[18px] pt-4 pb-[18px] text-[15px]">
      <header className="flex flex-wrap items-center gap-2.5">
        <span className="mr-auto ml-2.5">
          <Logo alt="Screenbolt" className="h-5 w-auto brightness-0" />
        </span>
        <Button tone="plain" size="icon" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undoLast}>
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
            making.make('video', edit, (blob) =>
              onSave({ ...take, blob, seconds: hasChanges(edit) ? total : take.seconds }),
            )
          }}
        >
          Save changes
        </Button>
      </header>

      <main className="flex flex-1 flex-col gap-3">
        <h1 className="sr-only">Edit recording</h1>
        <div className="flex flex-1 gap-3">
          <div className="flex w-[230px] flex-none flex-col pt-1">
            <ToolList current={tool} onOpen={openTool} />
            {draftCrop && (
              <CropPanel size={fitBox(draftCrop, recording)} onCrop={crop} onReset={() => setDraftCrop(wholePicture)} />
            )}
            {offer && <ProOffer tool={offer} onClose={() => openTool('cut')} />}
            {tool === 'music' && !offer && (
              <MusicPanel
                music={music}
                onAdd={(next) => apply({ music: next }, 'Audio added')}
                onRemove={() => apply({ music: null }, 'Audio removed')}
                sampleRate={soundRate(recording)}
                onClose={() => setTool('cut')}
              />
            )}
            <Downloads
              isTooLongForGif={total > LONGEST_GIF_SECONDS}
              onVideo={() => makeFile('webm')}
              onGif={() => makeFile('gif')}
              onRaw={() => saveToComputer(recording.blob, 'raw-recording')}
            />
          </div>
          <Preview
            onPress={playback.toggle}
            ref={video}
            blob={recording.blob}
            picture={recording}
            // The whole picture has to be there to choose from.
            crop={draftCrop ? null : edit.crop}
          >
            <DoneMessage text={done.text} onUndo={undoLast} />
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
                  isMuted
                    ? apply({ mutes: removeRange(edit.mutes, selected) }, 'Sound is back')
                    : apply({ mutes: addRange(edit.mutes, selected) }, 'Muted')
                }
              >
                <SoundOffIcon />
                {isMuted ? 'Unmute audio' : 'Mute audio'}
              </Button>
            )}
            <Button
              disabled={isAllSelected}
              onClick={() => {
                if (hasFullEditing) return apply(cutOut(edit, selected, recording.seconds), 'Cut out')
                openTool('cut')
                setOffer('cut')
              }}
            >
              <ScissorsIcon />
              Cut section
            </Button>
            <Button
              tone="ink"
              disabled={isAllSelected}
              onClick={() => apply(keepOnly(edit, selected, recording.seconds), 'Trimmed')}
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
            onSelect={(next) => {
              playback.pause()
              playback.seek(next.start === selection.start ? next.end : next.start)
              setSelection(next)
            }}
          />
        </section>
      </main>

      <SaveDialog state={making.state} seconds={total} onCancel={making.cancel} onRetry={making.retry} />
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
          openTool('cut')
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

/** Goes back to the whole video after every change. */
function useSelection(changes: Changes, total: number) {
  const [state, setState] = useState<{ changes: Changes; selection: Range } | null>(null)
  const current = state?.changes === changes ? state.selection : { start: 0, end: total }
  return [current, (selection: Range) => setState({ changes, selection })] as const
}
