/** Quieter than anyone can hear. A muted part still has a little noise. */
const SILENT = 0.01

/** The loudest sample in each of `count` equal parts, where 1 is the loudest of all. */
export function loudnessOf(samples: Float32Array, count: number): number[] {
  const size = Math.max(1, Math.floor(samples.length / count))
  const bars = Array.from({ length: count }, (_, bar) => {
    let loudest = 0
    for (let index = bar * size; index < Math.min((bar + 1) * size, samples.length); index++) {
      loudest = Math.max(loudest, Math.abs(samples[index] ?? 0))
    }
    return loudest
  })
  const loudest = Math.max(...bars)
  return bars.map((bar) => (loudest > SILENT ? bar / loudest : 0))
}
