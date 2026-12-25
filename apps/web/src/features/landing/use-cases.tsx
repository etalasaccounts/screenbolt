import { Icon } from '@iconify/react'
import grass from '#/shared/ui/images/grass.webp?w=320;627&format=avif;webp&as=picture'
import { Logo } from '#/shared/ui/logo'
import { Picture } from '#/shared/ui/picture'
import { Reveal } from '#/shared/ui/reveal'
import koreanWomen from './images/korean-women.webp?w=260;659&format=avif;webp&as=picture'
import paperPlan from './images/paper-plan.webp?w=320;940&format=avif;webp&as=picture'
import savanaHorse from './images/savana-horse.webp?w=320;736&format=avif;webp&as=picture'

export function UseCases() {
  return (
    <section id="usecases" className="overflow-hidden bg-[#f5f5f2] px-5 py-20 md:px-12">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-16 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-5 bg-[#090b0c]/60" />
              <p className="text-xs font-normal tracking-[0.16rem] text-[#090b0c]/50 uppercase">CORE FEATURES</p>
            </div>
            <Reveal y={30} blur={12} duration={800}>
              <h2 className="m-0 text-[#090b0c]">
                <span className="block text-[3rem] leading-[0.94] font-normal tracking-tight md:text-[4.5rem]">
                  Record, edit,
                </span>
                <span className="font-serif-italic block text-[3rem] leading-[0.94] tracking-tight md:text-[4.5rem]">
                  and share.
                </span>
              </h2>
            </Reveal>
          </div>
          <Reveal y={20} blur={8} delay={150} duration={800}>
            <p className="max-w-xs text-sm leading-6 font-normal text-[#090b0c]/55 md:text-right">
              Everything you need to capture, polish, and share — without a meeting.
            </p>
          </Reveal>
        </div>

        <div className="grid gap-4 lg:min-h-[36rem] lg:grid-cols-[2.3fr_1fr_1fr]">
          <Reveal y={30} duration={700} className="relative min-h-[28rem] overflow-hidden rounded-3xl p-7 lg:min-h-0">
            <Picture
              source={grass}
              alt=""
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="absolute inset-0 z-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 z-[1] bg-black/30" />

            <article className="contents">
              <Picture
                source={koreanWomen}
                alt=""
                sizes="210px"
                className="absolute top-[56px] left-6 z-[2] h-[145px] w-[130px] rounded-2xl object-cover object-top shadow-2xl lg:top-[58px] lg:left-10 lg:h-[230px] lg:w-[210px]"
              />

              <div className="absolute top-[calc(48%+40px)] right-6 z-[3] flex items-center gap-2 lg:right-10">
                <div
                  className="flex items-center gap-2 rounded-full py-2 pr-4 pl-2.5 backdrop-blur-md"
                  style={{ background: 'rgba(255,255,255,.15)' }}
                >
                  <Logo alt="" className="h-[22px] w-auto lg:h-[24px]" />
                </div>
                <button
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white backdrop-blur-md lg:h-10 lg:w-10"
                  style={{ background: 'rgba(255,255,255,.15)' }}
                >
                  <Icon icon="solar:arrow-right-up-linear" style={{ fontSize: '1rem' }} />
                </button>
              </div>

              <div
                className="absolute top-[48%] left-1/2 z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full py-2 pr-2 pl-3 shadow-2xl backdrop-blur-md lg:gap-2 lg:py-2.5 lg:pr-2.5 lg:pl-4"
                style={{ background: 'rgba(255,255,255,.95)' }}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: '#ff3b30', animation: 'recPulse 1.6s ease-in-out infinite' }}
                />
                <span className="text-[0.8125rem] leading-none font-normal tracking-tight text-black tabular-nums">
                  0:42
                </span>
                <span className="mx-1 h-5 w-px bg-black/10" />
                {(['videocamera', 'microphone', 'monitor'] as const).map((icon) => (
                  <button
                    type="button"
                    key={icon}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-black/65 transition-colors hover:bg-black/5 lg:h-9 lg:w-9"
                  >
                    <Icon icon={`solar:${icon}-linear`} style={{ fontSize: '1.0625rem' }} />
                  </button>
                ))}
                <button
                  type="button"
                  className="hidden h-8 w-8 items-center justify-center rounded-full text-black/65 transition-colors hover:bg-black/5 lg:flex lg:h-9 lg:w-9"
                >
                  <Icon icon="solar:settings-linear" style={{ fontSize: '1.0625rem' }} />
                </button>
                <span className="mx-1 h-5 w-px bg-black/10" />
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff3b30] lg:h-9 lg:w-9"
                >
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-white" />
                </button>
              </div>

              <div className="absolute right-7 bottom-7 left-7 z-[2]">
                <p className="mb-3 text-xs font-normal tracking-[0.16rem] text-white/60 uppercase">Record</p>
                <h3 className="max-w-xl text-[1.75rem] leading-tight font-normal tracking-tight text-white md:text-4xl">
                  Capture your screen in seconds.
                </h3>
                <p className="mt-4 max-w-md text-[0.875rem] leading-6 font-normal text-white/65">
                  Record your screen, camera, and voice in one click — no downloads, no setup.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal
            y={30}
            delay={100}
            duration={700}
            className="relative min-h-[20rem] overflow-hidden rounded-3xl p-7 lg:min-h-0"
          >
            <Picture
              source={savanaHorse}
              alt=""
              sizes="(max-width: 1024px) 100vw, 25vw"
              className="absolute inset-0 z-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 z-[1] bg-black/30" />
            <div className="absolute right-7 bottom-7 left-7 z-[2]">
              <Icon icon="solar:scissors-linear" className="mb-8 text-white/75" style={{ fontSize: '2rem' }} />
              <p className="mb-3 text-xs font-normal tracking-[0.16rem] text-white/65 uppercase">Edit</p>
              <h3 className="text-2xl leading-tight font-normal tracking-tight text-white">Cut the unwanted</h3>
            </div>
          </Reveal>

          <Reveal
            y={30}
            delay={200}
            duration={700}
            className="relative min-h-[20rem] overflow-hidden rounded-3xl p-7 lg:min-h-0"
          >
            <Picture
              source={paperPlan}
              alt=""
              sizes="(max-width: 1024px) 100vw, 25vw"
              className="absolute inset-0 z-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 z-[1] bg-black/30" />
            <div className="absolute right-7 bottom-7 left-7 z-[2]">
              <Icon icon="solar:share-linear" className="mb-8 text-white/75" style={{ fontSize: '2rem' }} />
              <p className="mb-3 text-xs font-normal tracking-[0.16rem] text-white/65 uppercase">Share</p>
              <h3 className="text-2xl leading-tight font-normal tracking-tight text-white">A link is all it takes.</h3>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
