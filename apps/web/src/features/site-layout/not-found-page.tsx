import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f5f5f2] px-6 text-center text-[#090b0c]">
      <h1 className="text-[2rem] font-normal tracking-tight">Page not found</h1>
      <p className="text-[0.9375rem] text-[#090b0c]/60">This page does not exist, or its link has changed.</p>
      <Link to="/" className="text-[0.875rem] underline underline-offset-2">
        Go to the home page
      </Link>
    </main>
  );
}
