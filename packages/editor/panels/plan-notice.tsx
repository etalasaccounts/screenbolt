import { Button } from '../button'
import { Notice } from './notice'

/** Says that an edit needs a paid plan, in place of the tool that makes it. */
export function PlanNotice({ title, onOpen, onClose }: { title: string; onOpen: () => void; onClose: () => void }) {
  return (
    <Notice title={title} text="Trimming and muting are free.">
      <Button tone="cobalt" onClick={onOpen}>
        Go Premium
      </Button>
      <Button onClick={onClose}>Not now</Button>
    </Notice>
  )
}
