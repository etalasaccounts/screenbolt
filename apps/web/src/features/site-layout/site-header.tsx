import { Link } from '@tanstack/react-router'
import { Logo } from '#/shared/ui/logo.tsx'

/**
 * Public marketing header — mirrors the landing hero's pill nav, tuned for the
 * light pages (blog, etc.) instead of the dark video hero. Server component,
 * zero client JS. Inner content is capped to the site container width so the
 * logo and actions align with page content.
 */

const NAV = [
  { label: 'Product', to: '/' },
  { label: 'Features', to: '/', hash: 'record' },
  { label: 'Pricing', to: '/', hash: 'pricing' },
  { label: 'Blog', to: '/blogs' },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-black/[.06] bg-[#f5f5f2]/85 px-4 py-4 backdrop-blur-md md:px-8">
      <div className="relative mx-auto flex h-12 max-w-[1280px] items-center">
        <Link to="/" className="flex items-center">
          <Logo alt="Screenbolt" className="h-[22px] w-auto brightness-0" />
        </Link>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-black/[.08] bg-white/70 px-2 py-1.5 backdrop-blur-md md:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              {...(item.hash && { hash: item.hash })}
              className="rounded-full px-4 py-2 text-[0.875rem] font-normal text-[#090b0c]/70 transition-colors hover:bg-black/[.05] hover:text-[#090b0c]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/login"
            className="hidden rounded-full px-4 py-2 text-[0.875rem] text-[#090b0c]/70 transition-colors hover:text-[#090b0c] sm:block"
          >
            Login
          </Link>
          <Link
            to="/signup"
            className="pressable rounded-full bg-[#090b0c] px-5 py-2.5 text-[0.875rem] font-normal text-white [--press:.97] hover:opacity-85"
          >
            Start recording
          </Link>
        </div>
      </div>
    </header>
  )
}
