import { useContext } from 'react'

import { ContentStateContext } from '../context/ContentState'

/** The part of ContentState that the screens use. ContentState itself is plain JavaScript. */
export interface EditorState {
  ready: boolean
  blob: Blob | null
  webm: Blob | null
  rawBlob: Blob | null
  originalBlob: Blob | null
  /** False while a WebM recording is still being made ready to edit. */
  mp4ready: boolean
  title: string | null
  duration: number
  width: number
  height: number
  mode: 'player' | 'crop' | 'audio'
  /** The part between the two handles, from 0 to 1. */
  start: number
  end: number
  /** The longest video, in seconds, that this computer is asked to edit. */
  editLimit: number
  override: boolean
  fallback: boolean
  ffmpeg?: boolean
  noffmpeg: boolean
  updateChrome: boolean
  isFfmpegRunning: boolean
  processingProgress: number
  chunkCount: number
  chunkIndex: number
  editErrorType: 'too-long' | 'timeout' | 'failed' | 'audio-too-large' | 'invalid-trim-range' | null
  volume: number
  replaceAudio: boolean
  downloading: boolean
  downloadingWEBM: boolean
  downloadingGIF: boolean
  hasBeenEdited: boolean
  reviewPrompt: boolean
  reviewEligible: boolean
  finalizingRecording: boolean

  openToast: ((title: string, action?: (() => void) | null, durationMs?: number) => void) | null
  openModal: ((...args: unknown[]) => void) | null
  loadFFmpeg: () => void
  handleTrim: (cut: boolean) => void
  handleMute: () => void
  handleCrop: (x: number, y: number, width: number, height: number) => void
  addAudio: (video: Blob, audio: File, volume: number) => void
  cancelEditOp: () => void
  download: () => Promise<void>
  cancelDownload: () => void
  downloadWEBM: () => Promise<void>
  downloadGIF: () => Promise<void>
  downloadResolvedRecording: (title: string | null, onStatus: (status: string) => void) => Promise<void>
  stageBlobToOpfs: (blob: Blob, extension: 'webm' | 'mp4') => Promise<string | null>
}

type Update = (change: (previous: EditorState) => EditorState) => void

export function useEditorState(): [EditorState, (change: Partial<EditorState>) => void] {
  const context: unknown = useContext(ContentStateContext)
  const [state, update] = context as [EditorState, Update]
  return [state, (change) => update((previous) => ({ ...previous, ...change }))]
}
