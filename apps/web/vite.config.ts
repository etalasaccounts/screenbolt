import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'
import { imagetools } from 'vite-imagetools'

// Vercel still has the name from before Vite. Delete this line after the setting is renamed there.
process.env.VITE_UMAMI_WEBSITE_ID ??= process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

const FOR_OTHER_SITES = { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' }

export default defineConfig({
  resolve: {
    alias: { '#': path('./src') },
  },
  server: { port: 3000 },
  plugins: [
    tailwindcss(),
    imagetools(),
    tanstackStart({
      importProtection: {
        behavior: 'error',
        client: {
          files: ['**/*.server.*', '**/*.service.*', '**/shared/db/**', '**/accounts/{auth,session}.ts'],
        },
      },
      // Public pages are the same for everyone, so the build renders them once.
      prerender: {
        enabled: true,
        crawlLinks: true,
        failOnError: true,
        autoStaticPathsDiscovery: false,
        filter: ({ path }) => /^\/($|privacy$|terms$|blogs(\/|$))/.test(path) && !path.includes('#'),
      },
      pages: [{ path: '/' }, { path: '/blogs' }, { path: '/privacy' }, { path: '/terms' }],
    }),
    nitro({
      routeRules: {
        '/**': {
          headers: {
            // Only /embed may appear inside a page of another site.
            'content-security-policy': "frame-ancestors 'self'",
            'x-content-type-options': 'nosniff',
            'referrer-policy': 'strict-origin-when-cross-origin',
            // The recorder needs these three. No page needs the location.
            'permissions-policy': 'camera=(self), microphone=(self), display-capture=(self), geolocation=()',
          },
        },
        // Websites of clients load these. A module and a font need permission for that.
        '/feedback.js': { headers: FOR_OTHER_SITES },
        '/feedback-capture.js': { headers: FOR_OTHER_SITES },
        '/feedback-fonts/**': { headers: FOR_OTHER_SITES },
        '/embed/**': { headers: { 'content-security-policy': 'frame-ancestors *' } },
      },
      vercel: {
        functionRules: {
          '/api/upload/part': { maxDuration: 60 },
          // Streams every part back out of storage and into one file, so its time grows with
          // the video. This limit sets the largest video that can be saved.
          '/api/upload/complete': { maxDuration: 300 },
        },
      },
    }),
    viteReact(),
  ],
})
