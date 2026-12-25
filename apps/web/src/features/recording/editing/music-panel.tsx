import { type CSSProperties, type ReactNode, useId, useState } from 'react'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { Switch } from '#/shared/ui/switch.tsx'
import type { Music } from './mix-result.ts'

/** The whole file is opened in memory. */
const LARGEST_BYTES = 50_000_000

interface MusicPanelProps {
  canAddAudio: boolean
  /** What was added before. */
  music: Music | null
  onAdd: (music: Music) => void
  onRemove: () => void
  /** The rate that the added sound must have. */
  sampleRate: number
  onClose: () => void
}

export function MusicPanel({ canAddAudio, music, onAdd, onRemove, sampleRate, onClose }: MusicPanelProps) {
  const [file, setFile] = useState<File | null>(null)
  const [volume, setVolume] = useState(music?.volume ?? 1)
  const [isAlone, setAlone] = useState(music?.isAlone ?? false)
  const [state, setState] = useState<'choosing' | 'opening' | 'too-big' | 'unreadable'>('choosing')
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

  if (state === 'too-big' || state === 'unreadable') {
    const isTooBig = state === 'too-big'
    return (
      <Panel
        title={isTooBig ? 'That audio file is too big' : 'That file didn’t open'}
        text={isTooBig ? 'Try a shorter one, up to 50 MB.' : 'Nothing changed. Try an MP3.'}
      >
        <Button
          tone="cobalt"
          className="flex-1"
          onClick={() => {
            setFile(null)
            setState('choosing')
          }}
        >
          Try another
        </Button>
        <Button onClick={onClose}>Never mind</Button>
      </Panel>
    )
  }

  async function add() {
    if (!file) {
      if (music) onAdd({ ...music, volume, isAlone })
      return
    }
    if (file.size > LARGEST_BYTES) {
      setState('too-big')
      return
    }
    setState('opening')
    try {
      const sound = await new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(await file.arrayBuffer())
      onAdd({ name: file.name, sound, volume, isAlone })
    } catch {
      setState('unreadable')
    }
  }

  const name = file?.name ?? music?.name
  const volumeStyle: CSSProperties & { '--progress': string } = { '--progress': `${volume * 100}%` }

  return (
    <Panel title={name ?? 'Music or a voice'} text="Plays once, from the start.">
      <label
        className={buttonStyle({
          tone: name ? 'fog' : 'ink',
          className: 'has-focus-visible:outline-cobalt w-full has-focus-visible:outline-2',
        })}
      >
        {name ? 'Change file' : 'Choose a file'}
        <input
          type="file"
          accept="audio/*"
          aria-label="Audio file"
          className="sr-only"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <label htmlFor={volumeId} className="mt-2 flex w-full items-center gap-3">
        Volume
        <input
          id={volumeId}
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(event.target.valueAsNumber)}
          className="player-range h-5 min-w-0 flex-1 cursor-pointer"
          style={volumeStyle}
        />
        <span className="w-10 text-right tabular-nums">{Math.round(volume * 100)}%</span>
      </label>
      <div className="my-2 flex w-full items-center justify-between gap-3 leading-snug">
        Replace the sound of the recording
        <Switch label="Replace the sound of the recording" isOn={isAlone} onChange={setAlone} />
      </div>
      <Button tone="cobalt" className="flex-1" disabled={!name || state === 'opening'} onClick={() => void add()}>
        {state === 'opening' ? 'Opening…' : music ? 'Update audio' : 'Add audio'}
      </Button>
      {music && <Button onClick={onRemove}>Remove</Button>}
    </Panel>
  )
}

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section aria-label="Add audio" className="mt-3 rounded-[28px] bg-white p-5">
      <h2 className="text-lg leading-[1.35] [overflow-wrap:anywhere]">{title}</h2>
      <p role="status" className="text-ash mt-1 mb-4 text-base leading-[1.45]">
        {text}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}
