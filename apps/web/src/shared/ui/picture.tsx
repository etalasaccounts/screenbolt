export type PictureSource = {
  sources: Record<string, string>
  img: { src: string; w: number; h: number }
}

type PictureProps = {
  source: PictureSource
  alt: string
  /** Rendered width of the image, so the browser can pick the smallest file that is sharp enough. */
  sizes: string
  /** Set only on the largest image visible on load. Every other image loads lazily. */
  priority?: boolean
  className?: string
}

export function Picture({ source, alt, sizes, priority = false, className }: PictureProps) {
  return (
    <picture className="contents">
      {Object.entries(source.sources).map(([format, srcSet]) => (
        // Hidden, because a visible source would take a cell when the picture is inside a grid.
        <source key={format} type={`image/${format}`} srcSet={srcSet} sizes={sizes} className="hidden" />
      ))}
      <img
        src={source.img.src}
        width={source.img.w}
        height={source.img.h}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={className}
      />
    </picture>
  )
}
