import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Picture, type PictureSource } from "#/shared/ui/picture";
import { ArrowIcon } from "./icons";

/** Small pieces that several sections of the landing page repeat. */

export const CONTAINER = "mx-auto w-full max-w-[1248px] px-4 md:px-6";

type HeadingProps = {
  lead: string;
  emphasis: string;
  /** Where the emphasis starts on its own line. */
  breakLine?: "always" | "desktop" | "never";
  className?: string;
};

export function Heading({ lead, emphasis, breakLine = "always", className = "text-[clamp(42px,4.31vw,62px)]" }: HeadingProps) {
  const line = { always: "block", desktop: "md:block", never: "" }[breakLine];
  return (
    <h2 className={`font-serif leading-none tracking-[-0.025em] ${className}`}>
      <span className={line}>{lead}</span> <em className={line}>{emphasis}</em>
    </h2>
  );
}

type SectionIntroProps = {
  art: string;
  label: string;
  lead: string;
  emphasis: string;
  text: string;
  isComingSoon?: boolean;
  labelClassName?: string;
};

/** Label, heading and one sentence above the cards of a feature. */
export function SectionIntro({ art, label, lead, emphasis, text, isComingSoon = false, labelClassName = "bg-fog" }: SectionIntroProps) {
  return (
    <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <p className={`inline-flex h-11 items-center gap-2 rounded-full pr-4.5 pl-2.5 leading-none ${labelClassName}`}>
          <img src={art} alt="" width={400} height={340} className="w-[42px]" />
          {label}
          {isComingSoon && <ComingSoon />}
        </p>
        <Heading lead={lead} emphasis={emphasis} className="mt-5 text-[clamp(42px,4.31vw,62px)]" />
      </div>
      <p className="max-w-[30ch] text-lg leading-[1.45] text-ash lg:justify-self-end lg:text-right">{text}</p>
    </div>
  );
}

export function ComingSoon() {
  return (
    <span className="inline-block rounded-full bg-ember px-2.5 py-1 text-[13px] leading-tight whitespace-nowrap text-white">
      Coming soon
    </span>
  );
}

/** A short claim with a round icon, above a heading. */
export function Tagline({ icon, children, className = "bg-fog" }: { icon: ReactNode; children: string; className?: string }) {
  return (
    <p className={`inline-flex items-center gap-[9px] rounded-full py-1 pr-4 pl-1 text-sm leading-[1.3] ${className}`}>
      <span className="flex size-7 items-center justify-center rounded-full bg-cobalt text-white">{icon}</span>
      {children}
    </p>
  );
}

export function StartFree() {
  return (
    <Link to="/signup" className="inline-flex items-center gap-1.5 text-base leading-none whitespace-nowrap hover:opacity-85">
      <span className="flex h-[50px] items-center rounded-full bg-ink px-6 text-white">Start free</span>
      <span className="flex size-[50px] items-center justify-center rounded-full bg-cobalt text-white">
        <ArrowIcon />
      </span>
    </Link>
  );
}

/** Three large shapes from the logo, as a pale background. */
export function Shards({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 900"
      preserveAspectRatio="xMaxYMid slice"
      className={`absolute top-0 right-0 hidden h-full fill-white md:block ${className}`}
    >
      <path opacity="0.6" d="M330 0H600V250H140Z" />
      <path opacity="0.42" d="M600 250V520H210L410 250Z" />
      <path opacity="0.54" d="M410 520H600V900H130Z" />
    </svg>
  );
}

type PhotoCardProps = {
  photo: PictureSource;
  sizes: string;
  photoClassName: string;
  /** Icon or step number in front of the title. */
  badge: ReactNode;
  title: string;
  children: ReactNode;
};

/** Fills a card of the deck with a photo, a title and a drawing of the product. */
export function PhotoCard({ photo, sizes, photoClassName, badge, title, children }: PhotoCardProps) {
  return (
    <>
      <Picture source={photo} alt="" sizes={sizes} className={`absolute inset-0 size-full object-cover ${photoClassName}`} />
      <div className="absolute inset-0 bg-white/12" />
      <h3 className="absolute top-4.5 left-4.5 z-10 flex items-center gap-2.5 rounded-full bg-white py-[5px] pr-4.5 pl-[5px] text-[17px] leading-[1.3]">
        <span className="flex size-8 items-center justify-center rounded-full bg-cobalt text-[15px] text-white">{badge}</span>
        {title}
      </h3>
      {children}
    </>
  );
}

/** Classes of a photo card in the deck. Wide screens show it as part of a grid. */
export const PHOTO_CARD = "relative overflow-hidden rounded-[28px]";
