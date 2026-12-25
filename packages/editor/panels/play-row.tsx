import type { ReactNode } from 'react'

import { PauseIcon, PlayIcon } from '../icons'
import { formatTime } from '../logic/format-time'
import { type Player, usePlayTime } from '../stage/use-player'

export function PlayRow({ player, duration, children }: { player: Player; duration: number; children: ReactNode }) {
  const time = usePlayTime(player)

  return (
    <div className="ed-row">
      <button
        type="button"
        aria-label={player.isPlaying ? 'Pause' : 'Play'}
        className="ed-button ed-button--ink ed-button--round"
        onClick={player.toggle}
      >
        {player.isPlaying ? <PauseIcon /> : <PlayIcon />}
      </button>
      <span className="ed-time">
        {formatTime(time)} <span>of {formatTime(duration)}</span>
      </span>
      {children}
    </div>
  )
}
