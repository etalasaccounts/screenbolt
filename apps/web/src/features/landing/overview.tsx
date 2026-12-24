import aiTeammates from "./art/ai-teammates.svg";
import etalas from "./art/etalas.svg";
import record from "./art/record.svg";
import websiteFeedback from "./art/website-feedback.svg";
import { ComingSoon, CONTAINER, Heading } from "./parts";

const FEATURES = [
  { href: "#record", art: record, title: "Record your screen", text: "Talk it through on video.", isComingSoon: false },
  { href: "#website-feedback", art: websiteFeedback, title: "Get feedback on the site", text: "Clients click and comment.", isComingSoon: false },
  { href: "#ai-teammates", art: aiTeammates, title: "Add an AI teammate", text: "It takes notes on calls.", isComingSoon: true },
];

/** The company behind Screenbolt, and the three features with a link to each. */
export function Overview() {
  return (
    <section className={`${CONTAINER} pt-5 text-center`}>
      <a href="https://etalas.com" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-3.5 text-lg leading-[1.3] text-ash hover:opacity-85">
        Backed by
        <img src={etalas} alt="Etalas" width={183} height={36} className="h-7 w-auto" />
      </a>

      <div className="pt-18 md:pt-24">
        <Heading lead="Three ways to bring" emphasis="clients and teams together." breakLine="desktop" />
        <ul className="mx-auto mt-7 grid max-w-[960px] grid-cols-2 gap-2.5 md:mt-10 md:grid-cols-3 md:gap-14">
          {FEATURES.map((feature) => (
            <li key={feature.href} className="last:col-span-2 md:last:col-span-1">
              <a href={feature.href} className="block hover:opacity-85">
                <img src={feature.art} alt="" width={400} height={340} className="mx-auto w-full max-w-[132px] md:max-w-[190px]" />
                <h3 className="mt-2.5 font-serif text-[26px] leading-[1.1] tracking-[-0.025em] text-balance md:mt-4.5 md:text-[32px]">
                  {feature.title}
                </h3>
                <p className="mt-1 leading-[1.4] text-balance text-ash md:mt-2 md:text-base md:text-wrap">
                  {feature.text} {feature.isComingSoon && <ComingSoon />}
                </p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
