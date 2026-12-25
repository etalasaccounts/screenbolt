import shore from '#/shared/ui/images/shore.jpg?w=960;1800&format=avif;webp&as=picture'
import { Picture } from '#/shared/ui/picture.tsx'
import { Enter } from './enter.tsx'
import { PlayIcon } from './icons.tsx'
import { Heading, StartFree, Tagline } from './parts.tsx'

export function Cta() {
  return (
    <section className="px-3.5">
      <div className="relative min-h-[620px] overflow-hidden rounded-4xl bg-[#c9dbe7] px-5 py-7 text-center md:px-10 md:py-11">
        <Picture
          source={shore}
          alt=""
          sizes="max(100vw, 930px)"
          className="absolute inset-0 size-full object-cover object-[50%_35%]"
        />
        <div className="absolute inset-0 bg-linear-to-b from-white/30 to-transparent to-60%" />
        <Enter className="relative">
          <Tagline icon={<PlayIcon className="size-[15px]" />} className="bg-white">
            Free to start.
          </Tagline>
          <Heading
            lead="Bring your next client"
            emphasis="a little closer."
            breakLine="desktop"
            className="mt-5 text-[clamp(51px,5.28vw,76px)]"
          />
          <div className="mt-[26px] flex flex-wrap items-center justify-center gap-x-5 gap-y-3.5">
            <StartFree />
            <p>3,000+ teams on Screenbolt</p>
          </div>
        </Enter>
      </div>
    </section>
  )
}
