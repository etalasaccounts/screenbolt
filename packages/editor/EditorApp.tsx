import './styles/editor.scss'

import { useEffect } from 'react'

import Modal from './components/global/Modal'
import Toast from './components/global/Toast'
import { type EditorHost, extensionHost, HostProvider } from './host'
import { Opening } from './opening'
import { useEditorState } from './state/editor-state'
import { useReviewPrompt } from './state/use-review-prompt'
import { Workspace } from './workspace'

/** Older versions of Chrome cannot make the edits. */
const OLDEST_CHROME = 111

export default function EditorApp({ host = extensionHost }: { host?: EditorHost }) {
  const [state, setState] = useEditorState()
  useReviewPrompt()

  // biome-ignore lint/correctness/useExhaustiveDependencies: Once, when the editor opens.
  useEffect(() => {
    const version = navigator.userAgent.match(/Chrom(?:e|ium)\/(\d+)/)?.[1]
    if (version && Number(version) < OLDEST_CHROME) setState({ updateChrome: true, ffmpeg: true })
    else state.loadFFmpeg()
  }, [])

  return (
    <HostProvider value={host}>
      <Modal />
      <Toast />
      {state.ready ? <Workspace /> : <Opening />}
    </HostProvider>
  )
}
