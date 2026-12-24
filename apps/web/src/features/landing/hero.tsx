import { Link } from "@tanstack/react-router";
import { Picture } from "#/shared/ui/picture";
import chromeLogo from "./art/chrome.svg";
import { ArrowIcon, CameraLensIcon, PointerIcon, SparklesIcon } from "./icons";
import clouds from "./images/clouds.jpg?w=828;1400;1920&format=avif;webp&as=picture";
import { LandingHeader } from "./landing-header";
import { ComingSoon } from "./parts";

const FEATURE =
  "flex h-[46px] items-center gap-[9px] rounded-full bg-white pl-3.5 text-base whitespace-nowrap ring-1 ring-ink/10 ring-inset hover:opacity-85";

export function Hero() {
  return (
    <section id="top" className="relative h-[880px] overflow-hidden bg-[#1c6ea5] md:h-[975px]">
      <Picture source={clouds} alt="" sizes="max(100vw, 1733px)" priority className="absolute inset-0 size-full object-cover object-[36%_50%]" />
      <div className="absolute inset-0 bg-[radial-gradient(62%_46%_at_50%_48%,rgba(4,38,66,.5),rgba(4,38,66,0)),linear-gradient(to_bottom,rgba(4,24,42,.6),rgba(4,24,42,.18)_45%,rgba(4,24,42,0)_70%)]" />
      <div className="hero-mist absolute inset-x-0 bottom-0 h-[460px] md:h-[430px]" />

      <LandingHeader />

      <div className="absolute inset-x-0 top-0 bottom-[210px] flex flex-col items-center justify-center px-5 text-center text-white md:bottom-0 md:pb-[75px]">
        <h1 className="text-[clamp(50px,7.1vw,102px)] leading-[.96] tracking-[-0.035em]">
          <span className="block">Bringing clients</span>
          <span className="block">
            closer to your&nbsp;<em className="font-serif tracking-[-0.01em]">teams</em>
          </span>
        </h1>
        <p className="mt-[26px] max-w-[31em] text-lg leading-[1.4] tracking-[-0.01em] text-balance md:text-[21px]">
          Send a video, get feedback right on the website, and soon, bring an AI teammate to the call.
        </p>
        <Link
          to="/signup"
          className="mt-7 flex h-13 items-center gap-3 rounded-full bg-white pr-2 pl-[26px] text-[17px] leading-none text-ink [--focus-ring:#fff] hover:opacity-85"
        >
          Start free
          <span className="flex size-9 items-center justify-center rounded-full bg-cobalt text-white">
            <ArrowIcon className="size-4.5" />
          </span>
        </Link>
      </div>

      <div className="absolute inset-x-4 bottom-5 flex flex-col items-center gap-4.5 md:inset-x-10 md:bottom-13 md:flex-row md:items-end md:justify-between md:gap-7">
        <div className="flex items-center gap-3.5">
          <span className="flex size-13 items-center justify-center rounded-2xl bg-white shadow-[0_10px_24px_-12px_rgba(4,40,80,.45),inset_0_0_0_1px_rgba(9,11,12,.1)]">
            <img src={chromeLogo} alt="" width={30} height={30} />
          </span>
          <p className="text-[19px] leading-[1.3] tracking-[-0.01em] whitespace-nowrap">
            Chrome extension
            <br />
            <span className="text-ash">Coming soon</span>
          </p>
        </div>
        <nav aria-label="Features" className="flex flex-wrap justify-center gap-2 md:justify-end">
          <a href="#record" className={`${FEATURE} pr-4.5`}>
            <CameraLensIcon className="size-5 text-cobalt" />
            Record
          </a>
          <a href="#website-feedback" className={`${FEATURE} pr-4.5`}>
            <PointerIcon className="size-5 text-cobalt" />
            Website feedback
          </a>
          <a href="#ai-teammates" className={`${FEATURE} pr-2.5`}>
            <SparklesIcon className="size-5 text-cobalt" />
            AI teammates
            <ComingSoon />
          </a>
        </nav>
      </div>
    </section>
  );
}
