import type { EditorState } from '../state/editor-state'
import { sendMessage } from '../utils/extension-api'

export type UploadProblem = 'not-paired' | 'rejected' | 'too-large' | 'network' | 'other'

export type UploadResult = { url: string } | { problem: UploadProblem; reason: string | null }

/** What the background page of the extension answers. */
interface UploadAnswer {
  status?: string
  url?: string | null
  error?: string
  errorCode?: string
}

const PROBLEMS: Record<string, UploadProblem> = {
  'not-paired': 'not-paired',
  // The token was refused, so the browser has to be connected again.
  'upload-auth': 'not-paired',
  'upload-rejected': 'rejected',
  'upload-too-large': 'too-large',
  'upload-network': 'network',
}

/** A message between pages of the extension holds about 64 MB, and base64 makes a file a third larger. */
const LARGEST_MESSAGE_BYTES = 48 * 1024 * 1024

/** Sends the video to the background page, which uploads it with the token of this browser. */
export async function uploadToWeb(state: EditorState): Promise<UploadResult> {
  const { title, duration } = state
  const video = state.blob ?? state.webm
  try {
    if (!video || video.size === 0)
      return readAnswer(await sendMessage<UploadAnswer>({ type: 'upload-to-web-fallback', title, duration }))

    const isWebm = !video.type.includes('mp4')
    // A file on the disk has no size limit, so it is the first choice.
    const opfsFileName = await state.stageBlobToOpfs(video, isWebm ? 'webm' : 'mp4')
    if (opfsFileName) {
      return readAnswer(
        await sendMessage<UploadAnswer>({ type: 'upload-to-web', opfsFileName, isWebm, title, duration }),
      )
    }
    if (video.size > LARGEST_MESSAGE_BYTES) return { problem: 'other', reason: null }
    const base64 = await toBase64(video)
    return readAnswer(await sendMessage<UploadAnswer>({ type: 'upload-to-web', base64, isWebm, title, duration }))
  } catch {
    return { problem: 'other', reason: null }
  }
}

function readAnswer(answer: UploadAnswer | undefined): UploadResult {
  if (answer?.status === 'ok' && answer.url) return { url: answer.url }
  const problem = PROBLEMS[answer?.errorCode ?? ''] ?? 'other'
  // Only a refusal comes with words for the person, such as which limit of the plan was reached.
  return { problem, reason: problem === 'rejected' ? (answer?.error ?? null) : null }
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
