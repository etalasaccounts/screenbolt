import { createFileRoute } from "@tanstack/react-router";

import { SignupForm } from "#/features/accounts/signup-form";
import { pageHead } from "#/shared/config/page-head";
import { authSearchSchema, getLoginOptions } from "./-login-options";

export const Route = createFileRoute("/_auth/signup")({
  validateSearch: authSearchSchema,
  loaderDeps: ({ search }) => ({ callbackUrl: search.callbackUrl }),
  loader: ({ deps }) => getLoginOptions({ data: deps }),
  head: () =>
    pageHead({
      title: "Start Recording Free with Screenbolt - Sign Up Today",
      description:
        "Create your free Screenbolt account now. Record, edit, and share your screen in seconds. No credit card required.",
      path: "/signup",
      robots: { index: false, follow: true },
    }),
  component: SignupPage,
});

function SignupPage() {
  const { googleEnabled, callbackUrl } = Route.useLoaderData();

  return (
    <div className="w-full max-w-sm">
      <h1 className="mb-8 text-center text-[2rem] font-normal leading-tight tracking-tight">
        Record &amp; share — <span className="font-serif-italic">free</span>
      </h1>
      <SignupForm googleEnabled={googleEnabled} callbackUrl={callbackUrl} />
    </div>
  );
}
