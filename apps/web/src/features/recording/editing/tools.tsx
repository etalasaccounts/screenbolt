import type { ComponentType, SVGProps } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { MusicIcon } from '#/shared/ui/icons.tsx'
import { DownloadIcon } from '../icons.tsx'
import { CropIcon, ScissorsIcon } from './icons.tsx'
import { LONGEST_GIF_SECONDS } from './make-gif.ts'

export type Tool = 'cut' | 'crop' | 'music'

const tools: { name: Tool; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { name: 'cut', label: 'Trim and cut', icon: ScissorsIcon },
  { name: 'crop', label: 'Crop', icon: CropIcon },
  { name: 'music', label: 'Add audio', icon: MusicIcon },
]

export function ToolList({ current, onOpen }: { current: Tool; onOpen: (tool: Tool) => void }) {
  return (
    <nav aria-label="Tools">
      {tools.map(({ name, label, icon: ToolIcon }) => (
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
      ))}
    </nav>
  )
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

interface DownloadsProps {
  isTooLongForGif: boolean
  onVideo: () => void
  onGif: () => void
  onRaw: () => void
}

export function Downloads({ isTooLongForGif, onVideo, onGif, onRaw }: DownloadsProps) {
  const downloads = [
    { label: 'Download as .webm', onClick: onVideo },
    isTooLongForGif
      ? { label: `A GIF is up to ${LONGEST_GIF_SECONDS} seconds`, onClick: null }
      : { label: 'Download as .gif', onClick: onGif },
    { label: 'Download the raw file', onClick: onRaw },
  ]
  return (
    <section aria-label="Downloads" className="mt-auto pt-3">
      {downloads.map(({ label, onClick }) => (
        <button
          key={label}
          type="button"
          disabled={!onClick}
          {...(onClick && { onClick })}
          className="text-ash enabled:hover:text-ink focus-visible:outline-cobalt flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-full px-[18px] text-left text-[15px] leading-tight focus-visible:outline-2 disabled:cursor-default"
        >
          <DownloadIcon className="flex-none" />
          {label}
        </button>
      ))}
    </section>
  )
}
