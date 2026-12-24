import type { ReactNode } from "react";
import { Logo } from "#/shared/ui/logo";
import { Picture } from "#/shared/ui/picture";
import womanPhoto from "./images/woman.webp?w=100;280;560&format=avif;webp&as=picture";
import manPhoto from "./images/man.jpg?w=40;80;160&format=avif;webp&as=picture";

/** Pieces of the product drawings on the landing page. */

/** The translucent frame around every drawing. */
export const GLASS = "rounded-[22px] bg-white/50 p-3";
export const LIFTED = "shadow-[0_22px_50px_-18px_rgba(6,40,70,.4)]";

export function BrowserBar({ address }: { address?: string }) {
  return (
    <div className={`flex items-center gap-1.5 px-1.5 ${address ? "h-[34px] pb-2.5" : "h-[22px] pt-1"}`}>
      <span className="size-[9px] rounded-full bg-white" />
      <span className="size-[9px] rounded-full bg-white" />
      <span className="size-[9px] rounded-full bg-white" />
      {address && <span className="ml-2 text-sm leading-tight">{address}</span>}
    </div>
  );
}

/** Two lines that stand for a title. */
export function TitleLines() {
  return (
    <>
      <span className="h-3 w-[46%] shrink-0 rounded-full bg-[#dde3e7]" />
      <span className="mt-[9px] h-3 w-[30%] shrink-0 rounded-full bg-[#dde3e7]" />
    </>
  );
}

/** A button on the website of a client, with the marker of a comment on it. */
export function MarkedButton({ label, marker, children }: { label: string; marker: ReactNode; children?: ReactNode }) {
  return (
    <div className="relative">
      <span className="block rounded-full bg-cobalt px-7 py-3.5 text-lg leading-tight whitespace-nowrap text-white">{label}</span>
      <span className="absolute -top-8 -left-7.5 flex size-9.5 items-center justify-center rounded-[50%_50%_4px_50%] bg-leaf text-[17px] shadow-[0_0_0_3px_#fff,0_8px_16px_rgba(0,0,0,.25)]">
        {marker}
      </span>
      {children}
    </div>
  );
}

/** The bolt of the white logo. `className` sets the height of the logo and the width of the bolt. */
export function Bolt({ className }: { className: string }) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <Logo alt="" className="h-full w-auto max-w-none" />
    </span>
  );
}

export function WomanAvatar({ sizes, className }: { sizes: string; className: string }) {
  return (
    <span className={`overflow-hidden rounded-full bg-[#bfe0f7] ${className}`}>
      <Picture source={womanPhoto} alt="" sizes={sizes} className="absolute top-[-6%] left-[-62%] w-[190%] max-w-none" />
    </span>
  );
}

export function ManAvatar({ className }: { className: string }) {
  return <Picture source={manPhoto} alt="" sizes="40px" className={`shrink-0 rounded-full object-cover ${className}`} />;
}
