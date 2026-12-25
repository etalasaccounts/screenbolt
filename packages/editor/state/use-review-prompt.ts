import { useEffect } from 'react'
import { sendMessage } from '../utils/extension-api'
import { useEditorState } from './editor-state'

const SETTLE_MS = 800
const SHOW_AFTER_MS = 3000

/** Asks for a review once the recording is ready, and never over one that failed or is still being made. */
export function useReviewPrompt() {
  const [state, setState] = useEditorState()
  const { reviewEligible, ready, reviewPrompt, isFfmpegRunning, processingProgress } = state

  // biome-ignore lint/correctness/useExhaustiveDependencies: Once, when the editor opens.
  useEffect(() => {
    // For looking at the design: ?reviewPreview, or =review or =feedback for the next steps.
    if (new URLSearchParams(window.location.search).has('reviewPreview')) {
      setState({ reviewPrompt: true })
      return
    }
    sendMessage<{ showReview?: boolean }>({ type: 'check-review-prompt' }).then(
      (answer) => answer?.showReview && setState({ reviewEligible: true }),
      () => {},
    )
  }, [])

  const isTime = reviewEligible && ready && !reviewPrompt && !isFfmpegRunning && processingProgress === 0
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only the right time matters.
  useEffect(() => {
    if (!isTime) return
    const show = () => setState({ reviewPrompt: true })
    // Someone who starts to work right away is asked at that moment, and not on top of it later.
    const listen = setTimeout(() => {
      document.addEventListener('pointerdown', show, { once: true })
      document.addEventListener('keydown', show, { once: true })
    }, SETTLE_MS)
    const timer = setTimeout(show, SHOW_AFTER_MS)
    return () => {
      clearTimeout(listen)
      clearTimeout(timer)
      document.removeEventListener('pointerdown', show)
      document.removeEventListener('keydown', show)
    }
  }, [isTime])
}
