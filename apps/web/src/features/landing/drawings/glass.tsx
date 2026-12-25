import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { drawLensMap, type LensMap } from './lens-map.ts'
import './glass.css'

type GlassProps = {
  /** Frosted hides most of the backdrop, thin blurs it slightly, and clear only bends it. */
  look: 'frosted' | 'thin' | 'clear'
  /** How far from the edge the glass bends the backdrop. */
  bezelPx: number
  className?: string
  children?: ReactNode
}

/** A pane of glass over a photo. Its edge bends the photo in Chromium, and is plain in other browsers. */
export function Glass({ look, bezelPx, className = '', children }: GlassProps) {
  const pane = useRef<HTMLDivElement>(null)
  const [lens, setLens] = useState<LensMap | null>(null)
  const filterId = useId()

  useEffect(() => {
    // Safari and Firefox accept an SVG filter in `backdrop-filter` but draw nothing. Only Chromium has this property.
    if (!pane.current || !('userAgentData' in navigator)) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.target instanceof HTMLElement) setLens(drawLensMap(entry.target, bezelPx))
    })
    observer.observe(pane.current)
    return () => observer.disconnect()
  }, [bezelPx])

  const style: CSSProperties & { '--lens'?: string } = lens ? { '--lens': `url("#${filterId}")` } : {}

  return (
    <div ref={pane} className={`glass glass-${look} ${className}`} data-bent={lens ? '' : undefined} style={style}>
      {lens && (
        <svg aria-hidden="true" className="absolute size-0">
          <filter id={filterId} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feImage href={lens.url} x="0" y="0" width={lens.width} height={lens.height} result="map" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={lens.scale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
