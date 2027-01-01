import { LINK_GROUPS } from './links.ts'
import { CONTAINER } from './parts.tsx'

export function LandingFooter() {
  return (
    <footer className="overflow-hidden">
      <div className={`${CONTAINER} grid grid-cols-2 gap-10 pt-14 pb-9 md:pt-20 lg:grid-cols-[2fr_1fr_1fr_1fr]`}>
        <p className="max-w-[24ch] text-xl leading-[1.35] tracking-[-0.01em]">
          The shortest way between a client and the people doing the work.
        </p>
        {LINK_GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className="text-ash mb-2.5 text-sm">{group.title}</p>
            {group.links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className="pressable flex min-h-9 items-center rounded-sm text-base hover:opacity-85"
              >
                {label}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <p
        aria-hidden="true"
        className="h-[15.5vw] overflow-hidden bg-linear-to-b from-[#b5d9f1] to-[#eff7fc] bg-clip-text text-center text-[21.2vw] leading-[.86] font-medium tracking-[-0.055em] whitespace-nowrap text-transparent select-none"
      >
        Screenbolt
      </p>
    </footer>
  )
}
