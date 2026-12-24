import type { ErrorComponentProps } from "@tanstack/react-router";

/** Shown when a page fails to load. The cause goes to the log, not to the visitor. */
export function ErrorPage({ reset }: ErrorComponentProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f5f5f2] px-6 text-center text-[#090b0c]">
      <h1 className="text-[2rem] font-normal tracking-tight">Something went wrong</h1>
      <p className="text-[0.9375rem] text-[#090b0c]/60">The page could not load. Please try again.</p>
      <button type="button" onClick={reset} className="text-[0.875rem] underline underline-offset-2">
        Try again
      </button>
    </main>
  );
}
