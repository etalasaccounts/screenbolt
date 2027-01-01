import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Picture } from '#/shared/ui/picture.tsx'
import { PauseIcon, PlayIcon } from './icons.tsx'
import clouds from './images/clouds.jpg?w=828;1400;1920&format=avif;webp&as=picture'
import largeVideo from './images/clouds.mp4'
import smallVideo from './images/clouds-small.mp4'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * A video of moving clouds. The photo is its last frame. It loads first, and stays when the video cannot play.
 * The button also pauses the drawings further down the page, through `data-motion`.
 */
export function HeroSky() {
  const video = useRef<HTMLVideoElement>(null)
  const [hasStarted, setHasStarted] = useState(false)
  const [choice, setChoice] = useState<'playing' | 'paused' | null>(null)
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
  const motion = choice ?? (prefersReducedMotion ? 'paused' : 'playing')

  useEffect(() => {
    const element = video.current
    if (!element || motion === 'paused') return

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return element.pause()
      element.play().catch((error: unknown) => {
        // Scrolling away interrupts a video that is still loading. Any other error means that the
        // browser does not allow it, for example to save power, so the button offers to start it.
        if (!(error instanceof DOMException && error.name === 'AbortError')) setChoice('paused')
      })
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      element.pause()
    }
  }, [motion])

  return (
    <>
      <Picture
        source={clouds}
        alt=""
        sizes="max(100vw, 1733px)"
        priority
        className="absolute inset-0 size-full object-cover object-[36%_50%]"
      />
      {/** biome-ignore lint/a11y/noAriaHiddenOnFocusable: Without controls, a video cannot have focus. */}
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setHasStarted(true)}
        className={`absolute inset-0 size-full object-cover object-[36%_50%] transition-opacity duration-1000 ${hasStarted ? '' : 'opacity-0'}`}
      >
        <source src={smallVideo} type="video/mp4" media="(width < 48rem)" />
        <source src={largeVideo} type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-[radial-gradient(74%_48%_at_50%_48%,rgba(4,38,66,.52),rgba(4,38,66,0)),linear-gradient(to_bottom,rgba(4,24,42,.6),rgba(4,24,42,.18)_45%,rgba(4,24,42,0)_70%)]" />
      <div className="hero-mist absolute inset-x-0 bottom-0 h-[460px] md:h-[430px]" />
      <button
        type="button"
        data-motion={motion}
        aria-label={motion === 'playing' ? 'Pause animations' : 'Play animations'}
        onClick={() => setChoice(motion === 'playing' ? 'paused' : 'playing')}
        className="pressable bg-ink/35 hover:bg-ink/55 absolute top-[92px] right-4 z-20 flex size-11 items-center justify-center rounded-full text-white [--focus-ring:#fff] [--press:.93] md:right-10 lg:top-7"
      >
        {motion === 'playing' ? <PauseIcon /> : <PlayIcon className="size-4" />}
      </button>
    </>
  )
}
