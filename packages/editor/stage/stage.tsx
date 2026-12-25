import type { CSSProperties, ReactNode } from 'react'

import { type EditorState, useEditorState } from '../state/editor-state'
import type { Player } from './use-player'

interface StageProps {
  player: Player
  /** Drawn over the video, such as the crop area. */
  children?: ReactNode
}

export function Stage({ player, children }: StageProps) {
  const [{ width, height }, setState] = useEditorState()
  const ratio = width > 0 && height > 0 ? width / height : 16 / 9

  function readSize(video: HTMLVideoElement) {
    const size: Partial<EditorState> = { width: video.videoWidth, height: video.videoHeight }
    if (Number.isFinite(video.duration)) size.duration = video.duration
    setState(size)
  }

  return (
    <div className="ed-stage">
      <div className="ed-frame" style={{ '--ratio': ratio } as CSSProperties}>
        {player.url && (
          // biome-ignore lint/a11y/useMediaCaption: A recording has no captions yet.
          <video
            ref={player.video}
            src={player.url}
            playsInline
            preload="auto"
            onLoadedMetadata={(event) => readSize(event.currentTarget)}
            onPlay={() => player.setPlaying(true)}
            onPause={() => player.setPlaying(false)}
            onError={() => player.setBroken(true)}
            onClick={player.toggle}
          />
        )}
        {children}
      </div>
    </div>
  )
}
