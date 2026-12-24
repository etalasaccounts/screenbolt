import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { RecordingProvider } from "#/features/recording/recording-provider";
import { site } from "#/shared/config/site";
import stylesheet from "#/styles/app.css?url";

const umamiWebsiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Colors the browser on a phone. Same as the page background and the manifest.
      { name: "theme-color", content: "#f5f5f2" },
      { title: site.title },
      { name: "description", content: site.description },
      { name: "application-name", content: site.name },
      { name: "author", content: site.owner.name },
      { name: "creator", content: site.owner.name },
      { name: "publisher", content: site.owner.name },
      { name: "keywords", content: site.keywords.join(",") },
      { name: "category", content: "technology" },
      { name: "robots", content: "index, follow" },
      { name: "googlebot", content: "index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1" },
      // Keeps iOS from turning numbers in the copy into phone links.
      { name: "format-detection", content: "telephone=no, address=no, email=no" },
    ],
    links: [
      { rel: "stylesheet", href: stylesheet },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "author", href: site.owner.url },
    ],
    scripts: umamiWebsiteId
      ? [{ defer: true, src: "https://cloud.umami.is/script.js", "data-website-id": umamiWebsiteId }]
      : [],
  }),
  shellComponent: Document,
  component: Root,
});

/** Holds the recorder above every page, so that a recording survives navigation. */
function Root() {
  return (
    <RecordingProvider>
      <Outlet />
    </RecordingProvider>
  );
}

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <head>
        <HeadContent />
      </head>
      <body className="bg-[#f5f5f2] text-[#090b0c]">
        {children}
        <Scripts />
      </body>
    </html>
  );
}
