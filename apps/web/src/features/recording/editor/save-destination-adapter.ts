import type { Take } from '../recording-request.ts'

// apps/web's implementation of the shared editor's "save/export destination"
// adapter point (docs/specs/07-shared-editor.md). apps/extension's
// implementation (apps/extension/src/pages/Editor/editorAdapters.js) hands
// the export off to chrome.downloads (save-as-file, with a Brave/base64
// fallback). In apps/web, the whole point of the web
// recorder is that the finished video lands in the user's Screenbolt
// library -- so saving hands it to the page around the
// editor, which uploads it.
//
// ContentState.jsx's `requestDownload` calls `deliver(url, filename,
// helpers)` for every export path with `url` a blob: URL for the finished
// video and `filename` already including its extension (e.g. "My
// Recording.mp4"). `helpers.asFile` is true for the "Download as" buttons:
// those save a file on the computer, because the library cannot play a GIF.
export interface SaveDestinationHelpers {
  /** True for the "Download as" buttons, false for "Save to Screenbolt". */
  asFile: boolean
  revoke: () => void
  setContentState: (updater: (prev: Record<string, unknown>) => Record<string, unknown>) => void
  contentStateRef: { current: Record<string, unknown> }
  diagForward: (event: string, data: unknown) => void
  showEditorToast: (contentState: unknown, message: string, durationMs?: number) => void
}

export interface WebSaveDestination {
  deliver: (url: string, filename: string, helpers: SaveDestinationHelpers) => Promise<void>
}

function titleFromFilename(filename: string): string {
  const dot = filename.lastIndexOf('.')
  return dot > 0 ? filename.slice(0, dot) : filename
}

export function createWebSaveDestination(opts: { onSave: (take: Take) => void }): WebSaveDestination {
  return {
    async deliver(url, filename, helpers) {
      if (helpers.asFile) {
        const link = document.createElement('a')
        link.href = url
        link.download = filename
        link.click()
        // The editor frees the address as soon as this returns, and the browser needs a moment to read it.
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return
      }

      const response = await fetch(url)
      opts.onSave({
        blob: await response.blob(),
        seconds: Number(helpers.contentStateRef.current.duration) || 0,
        title: titleFromFilename(filename),
      })
    },
  }
}
