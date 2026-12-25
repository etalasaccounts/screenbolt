import { type ChangeEvent, type CSSProperties, type ReactNode, useId, useState } from 'react'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { Switch } from '#/shared/ui/switch.tsx'
import type { Music } from './mix-result.ts'

/** A larger file would not fit in the memory of a small computer when it is opened. */
const LARGEST_BYTES = 50 * 1024 * 1024

interface MusicPanelProps {
  canAddAudio: boolean
  music: Music | null
  /** Changes with the same `slide` in a row are one step to undo. */
  onChange: (music: Music | null, slide?: string) => void
  /** The rate that the added sound must have. */
  sampleRate: number
  hasOwnSound: boolean
  onClose: () => void
}

export function MusicPanel({ canAddAudio, music, onChange, sampleRate, hasOwnSound, onClose }: MusicPanelProps) {
  const [problem, setProblem] = useState<string | null>(null)
  const [isReading, setReading] = useState(false)
  const volumeStyle: CSSProperties & { '--progress': string } = { '--progress': `${(music?.volume ?? 0) * 100}%` }
  const volumeId = useId()

  if (!canAddAudio) {
    return (
      <Panel title="Adding music comes with Pro" text="Muting and trimming are free.">
        <a
          href="/d/settings/billing"
          target="_blank"
          rel="noopener"
          className={buttonStyle({ tone: 'cobalt', className: 'flex-1' })}
        >
          Go Pro
        </a>
        <Button onClick={onClose}>Not now</Button>
      </Panel>
    )
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // The same file can be chosen again.
    event.target.value = ''
    if (!file) return
    if (file.size > LARGEST_BYTES) {
      setProblem('That file is over 50 MB. Choose a smaller one.')
      return
    }
    setReading(true)
    setProblem(null)
    try {
      const sound = await new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(await file.arrayBuffer())
      onChange({ name: file.name, sound, volume: music?.volume ?? 1, isAlone: music?.isAlone ?? false })
    } catch {
      setProblem('That file has no sound we can read. Try an MP3.')
    } finally {
      setReading(false)
    }
  }

  const picker = (
    <label
      className={buttonStyle({
        tone: music ? 'fog' : 'cobalt',
        className: 'flex-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
      })}
    >
      {isReading ? 'Opening…' : music ? 'Change' : 'Choose a file'}
      <input type="file" accept="audio/*" className="sr-only" disabled={isReading} onChange={choose} />
    </label>
  )

  if (!music) {
    return (
      <Panel
        title={problem ? 'That didn’t open' : 'Add music or a voice'}
        text={problem ?? 'It starts with the video.'}
      >
        {picker}
      </Panel>
    )
  }

  return (
    <Panel title={music.name} text={problem ?? 'Plays once, from the start.'}>
      <div className="flex w-full flex-col gap-3 pb-1">
        <label htmlFor={volumeId} className="flex items-center gap-3">
          Volume
          <input
            id={volumeId}
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={music.volume}
            onChange={(event) => onChange({ ...music, volume: event.target.valueAsNumber }, 'volume')}
            className="player-range h-5 min-w-0 flex-1 cursor-pointer"
            style={volumeStyle}
          />
        </label>
        {hasOwnSound && (
          <div className="flex items-center justify-between gap-3">
            Replace the sound of the recording
            <Switch
              label="Replace the sound of the recording"
              isOn={music.isAlone}
              onChange={(isOn) => onChange({ ...music, isAlone: isOn })}
            />
          </div>
        )}
      </div>
      {picker}
      <Button onClick={() => onChange(null)}>Remove</Button>
    </Panel>
  )
}

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="mt-3 rounded-[28px] bg-white p-5">
      <h2 className="text-lg leading-[1.35] [overflow-wrap:anywhere]">{title}</h2>
      <p role="status" className="text-ash mt-1 mb-4 text-base leading-[1.45]">
        {text}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}
