import { Button } from '../button'
import { type Area, toEvenPixels } from '../logic/crop-area'
import { useEditorState } from '../state/editor-state'
import type { Edits } from '../state/use-edits'

interface CropPanelProps {
  area: Area
  onReset: () => void
  edits: Edits
}

export function CropPanel({ area, onReset, edits }: CropPanelProps) {
  const [state] = useEditorState()
  const { left, top, width, height } = toEvenPixels(area)
  const isWhole = area.width === state.width && area.height === state.height

  return (
    <section aria-label="Crop" className="ed-panel ed-notice">
      <p className="ed-notice-title">
        Drag the corners
        <span>
          {width} by {height}
        </span>
      </p>
      <div className="ed-row">
        <Button
          tone="cobalt"
          disabled={isWhole}
          onClick={() => edits.start('crop', state.duration, () => state.handleCrop(left, top, width, height))}
        >
          Crop
        </Button>
        <Button disabled={isWhole} onClick={onReset}>
          Reset
        </Button>
      </div>
    </section>
  )
}
