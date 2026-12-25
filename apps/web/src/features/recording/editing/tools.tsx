import type { ComponentType, SVGProps } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { MusicIcon } from '#/shared/ui/icons.tsx'
import { CropIcon, ScissorsIcon } from './icons.tsx'

export type Tool = 'cut' | 'crop' | 'music'

const tools: { name: Tool; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { name: 'cut', label: 'Trim and cut', icon: ScissorsIcon },
  { name: 'crop', label: 'Crop', icon: CropIcon },
  { name: 'music', label: 'Add audio', icon: MusicIcon },
]

export function ToolList({ current, onOpen }: { current: Tool; onOpen: (tool: Tool) => void }) {
  return tools.map(({ name, label, icon: ToolIcon }) => (
    <button
      key={name}
      type="button"
      aria-pressed={current === name}
      onClick={() => onOpen(name)}
      className={`focus-visible:outline-cobalt flex h-[52px] w-full cursor-pointer items-center gap-3 rounded-full px-[18px] text-base focus-visible:outline-2 ${current === name ? 'bg-white' : 'text-ash hover:text-ink'}`}
    >
      <ToolIcon width={21} height={21} className={`flex-none ${current === name ? 'text-cobalt' : ''}`} />
      {label}
    </button>
  ))
}

interface CropPanelProps {
  size: { width: number; height: number }
  onCrop: () => void
  onReset: () => void
}

export function CropPanel({ size, onCrop, onReset }: CropPanelProps) {
  return (
    <section aria-label="Crop" className="mt-3 rounded-[28px] bg-white p-5">
      <h2 className="text-lg leading-[1.35]">Drag the corners</h2>
      <p className="text-ash mt-1 mb-4 text-base tabular-nums">
        {size.width} by {size.height}
      </p>
      <div className="flex gap-2">
        <Button tone="cobalt" className="flex-1" onClick={onCrop}>
          Crop
        </Button>
        <Button onClick={onReset}>Reset</Button>
      </div>
    </section>
  )
}
