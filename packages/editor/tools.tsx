import type { ReactNode } from 'react'
import { useHost } from './host'
import { CropIcon, DownloadIcon, InfoIcon, MusicIcon, ScissorsIcon } from './icons'
import { downloadRawFile } from './saving/download-raw-file'
import { type EditorState, useEditorState } from './state/editor-state'
import { sendMessage } from './utils/extension-api'
import { triggerSupportDownload } from './utils/triggerSupportDownload'

const TOOLS: { mode: EditorState['mode']; label: string; icon: ReactNode }[] = [
  { mode: 'player', label: 'Trim and cut', icon: <ScissorsIcon width={21} height={21} /> },
  { mode: 'crop', label: 'Crop', icon: <CropIcon width={21} height={21} /> },
  { mode: 'audio', label: 'Add audio', icon: <MusicIcon width={21} height={21} /> },
]

const LONGEST_GIF_SECONDS = 30

interface ToolsProps {
  onTool: (mode: EditorState['mode']) => void
  canEdit: boolean
  isBusy: boolean
}

export function Tools({ onTool, canEdit, isBusy }: ToolsProps) {
  const [state] = useEditorState()
  const isExtension = useHost().takeOver === null
  const isTooLongForGif = state.duration > LONGEST_GIF_SECONDS

  return (
    <nav aria-label="Tools" className="ed-tools">
      {TOOLS.map(({ mode, label, icon }) => (
        <button
          key={mode}
          type="button"
          aria-pressed={state.mode === mode}
          className="ed-tool"
          disabled={isBusy || (mode !== 'player' && !canEdit)}
          onClick={() => onTool(mode)}
        >
          {icon}
          {label}
        </button>
      ))}
      <div className="ed-copies">
        {isExtension && (
          <CopyButton label="Download as .mp4" isDisabled={isBusy} onClick={() => void state.download()} />
        )}
        <CopyButton label="Download as .webm" isDisabled={isBusy} onClick={() => void state.downloadWEBM()} />
        <CopyButton
          label={isTooLongForGif ? 'A GIF is up to 30 seconds' : 'Download as .gif'}
          isDisabled={isBusy || !canEdit || isTooLongForGif}
          onClick={() => void state.downloadGIF()}
        />
        <CopyButton label="Download the raw file" onClick={() => void downloadRawFile(state)} />
        {isExtension && (
          <button type="button" className="ed-copy" onClick={() => void getHelp()}>
            <InfoIcon />
            Get help
          </button>
        )}
      </div>
    </nav>
  )
}

function CopyButton({ label, isDisabled, onClick }: { label: string; isDisabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="ed-copy" disabled={isDisabled} onClick={onClick}>
      <DownloadIcon />
      {label}
    </button>
  )
}

/** Saves a file that says what went wrong, for the person to send along, and opens the help page. */
async function getHelp() {
  await triggerSupportDownload({ source: 'sandbox-editor' })
  void sendMessage({ type: 'open-help' })
}
