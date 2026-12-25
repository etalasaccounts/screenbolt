import { Button } from '#/shared/ui/button.tsx'

/** For a recording that stopped by itself. The person may be in another tab, so it waits for them. */
export function StoppedNotice({ text, onOpen }: { text: string; onOpen: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-[rgb(236_243_248/.72)] px-4 backdrop-blur-[10px]">
      <p role="alert" className="text-ink rounded-full bg-white px-5 py-3 text-center text-base leading-[1.35]">
        {text}
      </p>
      <Button tone="cobalt" size="lg" autoFocus onClick={onOpen}>
        Open it
      </Button>
    </div>
  )
}
