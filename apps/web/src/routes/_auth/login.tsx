import { createFileRoute } from "@tanstack/react-router";

import { LoginForm } from "#/features/accounts/login-form";
import { pageHead } from "#/shared/config/page-head";
import { authSearchSchema, getLoginOptions } from "./-login-options";

export const Route = createFileRoute("/_auth/login")({
  validateSearch: authSearchSchema,
  loaderDeps: ({ search }) => ({ callbackUrl: search.callbackUrl }),
  loader: ({ deps }) => getLoginOptions({ data: deps }),
  head: () =>
    pageHead({
      title: "Login to Screenbolt - Access Your Recordings",
      description:
        "Sign in to your Screenbolt account to manage your screen recordings and shared videos.",
      path: "/login",
      robots: { index: false, follow: true },
    }),
  component: LoginPage,
});

function LoginPage() {
  const { googleEnabled, callbackUrl } = Route.useLoaderData();

  return (
    <div className="w-full max-w-sm">
      <h1 className="mb-8 text-center text-[2rem] font-normal leading-tight tracking-tight">
        Straight back to <span className="font-serif-italic">recording</span>
      </h1>
      <LoginForm googleEnabled={googleEnabled} callbackUrl={callbackUrl} />
    </div>
  );
}
