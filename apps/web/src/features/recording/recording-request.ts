import type { UnsavedRecording } from './saving/unsaved-recordings.ts'

/** What the plan allows, and how much of it is used. Null is without a limit. */
export interface RecordingUsage {
  planName: string
  maxSeconds: number | null
  maxVideos: number | null
  videoCount: number
  hasFullEditing: boolean
}

/** What a page hands to the recorder. */
export interface RecordingRequest {
  /** A recording that did not get saved can only go to the person who made it. */
  viewerId: string
  loadUsage: () => Promise<RecordingUsage>
  onSaved: (videoId: string) => Promise<void>
  /** Saves this one again, without making a new recording. */
  unsaved?: UnsavedRecording
}

/** A finished recording. */
export interface Take {
  blob: Blob
  seconds: number
  title?: string
}
