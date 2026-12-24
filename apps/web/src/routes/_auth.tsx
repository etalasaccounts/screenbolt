import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { Logo } from '#/shared/ui/logo'

export const Route = createFileRoute('/_auth')({ component: AuthLayout })

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f2] text-[#090b0c]">
      <header className="flex justify-center px-6 pt-10">
        <Link to="/">
          <Logo alt="Screenbolt" className="h-[22px] w-auto brightness-0" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <Outlet />
      </main>
      <footer className="px-6 pb-8 text-center text-xs text-[#090b0c]/40">
        © {new Date().getFullYear()} Screenbolt ·{' '}
        <a href="/terms" className="underline underline-offset-2">
          Terms
        </a>{' '}
        ·{' '}
        <a href="/privacy" className="underline underline-offset-2">
          Privacy
        </a>
      </footer>
    </div>
  )
}
