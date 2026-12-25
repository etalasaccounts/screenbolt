import { useEffect, useState } from 'react'

const BARS = 14

/** Moves with the voice, so that people know that the microphone works before they record. */
export function SoundMeter({ stream, onHeard }: { stream: MediaStream; onHeard: () => void }) {
  const [level, setLevel] = useState(0)

  useEffect(() => {
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    const source = context.createMediaStreamSource(stream)
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      const loudness = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
      // Normal speech is about 0.1, so this fills most of the bars.
      const next = Math.min(BARS, Math.round(Math.sqrt(loudness) * BARS * 2.2))
      setLevel(next)
      if (next > 3) onHeard()
    }, 80)
    return () => {
      clearInterval(timer)
      source.disconnect()
      void context.close()
    }
  }, [stream, onHeard])

  return (
    <div aria-hidden="true" className="flex gap-1 pt-0.5 pr-3 pb-3 pl-[45px]">
      {Array.from({ length: BARS }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: The bars never change order.
          key={index}
          className={`h-1.5 flex-1 rounded-full ${index < level ? 'bg-cobalt' : 'bg-[#cdd5da]'}`}
        />
      ))}
    </div>
  )
}
