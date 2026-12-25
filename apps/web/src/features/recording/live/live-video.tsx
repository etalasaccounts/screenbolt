import { useEffect, useRef } from 'react'

/** The camera as a mirror, the way people know their own face. The recording is not mirrored. */
export function LiveVideo({ stream, className = '' }: { stream: MediaStream; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])

  return (
    <video
      ref={ref}
      autoPlay
      muted
      playsInline
      aria-label="Your camera"
      className={`size-full -scale-x-100 object-cover ${className}`}
    />
  )
}
