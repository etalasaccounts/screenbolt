import { useRef, useState } from 'react'

import { Button } from '../button'
import { MusicIcon } from '../icons'
import type { Player } from '../stage/use-player'
import { useEditorState } from '../state/editor-state'
import type { Edits } from '../state/use-edits'
import { PlayRow } from './play-row'

export function AudioPanel({ player, edits }: { player: Player; edits: Edits }) {
  const [state, setState] = useEditorState()
  const [file, setFile] = useState<File | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const { blob, duration, volume, replaceAudio } = state

  return (
    <section aria-label="Add audio" className="ed-panel">
      <PlayRow player={player} duration={duration}>
        <input
          ref={picker}
          type="file"
          accept="audio/*"
          aria-label="Audio file"
          hidden
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <Button className="ed-file" onClick={() => picker.current?.click()}>
          <MusicIcon />
          <span>{file ? file.name : 'Choose a file'}</span>
        </Button>
        <Button
          tone="ink"
          disabled={!file || !blob}
          onClick={() => file && blob && edits.start('audio', duration, () => state.addAudio(blob, file, volume))}
        >
          Add audio
        </Button>
      </PlayRow>
      <div className="ed-row ed-audio-settings">
        <label className="ed-volume">
          Volume
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(event) => setState({ volume: Number(event.target.value) / 100 })}
          />
          <output>{Math.round(volume * 100)}%</output>
        </label>
        <label className="ed-switch">
          <input
            type="checkbox"
            role="switch"
            checked={replaceAudio}
            aria-checked={replaceAudio}
            onChange={(event) => setState({ replaceAudio: event.target.checked })}
          />
          Replace the sound of the recording
        </label>
      </div>
    </section>
  )
}
