import { useEffect, useState } from 'react'

const SHOWN_MS = 6000

/** Says for a moment what just happened. */
export function useDoneMessage() {
  const [message, setMessage] = useState<{ text: string } | null>(null)
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), SHOWN_MS)
    return () => clearTimeout(timer)
  }, [message])
  return { text: message?.text ?? null, say: (text: string | null) => setMessage(text === null ? null : { text }) }
}

export function DoneMessage({ text, onUndo }: { text: string | null; onUndo: () => void }) {
  return (
    <div role="status" className="absolute inset-x-0 bottom-5 z-10 flex justify-center">
      {text && (
        <div className="bg-ink flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-5 text-white transition duration-200 [--focus-ring:#fff] starting:opacity-0 motion-safe:starting:translate-y-2">
          <span>{text}</span>
          <button
            type="button"
            onClick={onUndo}
            className="pressable h-9 rounded-full bg-white/15 px-4 [--press:.97] hover:bg-white/25"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
