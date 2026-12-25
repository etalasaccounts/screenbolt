/**
 * Builds the script that runs on the websites of clients. It is not part of the
 * app: it needs an address that never changes, and it must work in one file.
 */
import { copyFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = `${root}src/features/website-feedback/script`

const buildFile = (entry, name, format) =>
  build({
    configFile: false,
    root,
    logLevel: 'warn',
    publicDir: false,
    build: {
      outDir: 'public',
      emptyOutDir: false,
      target: 'es2022',
      lib: { entry: `${source}/${entry}`, name: 'screenboltFeedback', formats: [format], fileName: () => name },
    },
  })

// The first is a plain script. It loads the second as a module, with the first screenshot.
await buildFile('main.ts', 'feedback.js', 'iife')
await buildFile('capture.ts', 'feedback-capture.js', 'es')

mkdirSync(`${root}public/feedback-fonts`, { recursive: true })
for (const [from, to] of [
  ['@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal', 'inter-tight'],
  ['@fontsource/instrument-serif/files/instrument-serif-latin-400-normal', 'instrument-serif'],
  ['@fontsource/instrument-serif/files/instrument-serif-latin-400-italic', 'instrument-serif-italic'],
]) {
  copyFileSync(`${root}node_modules/${from}.woff2`, `${root}public/feedback-fonts/${to}.woff2`)
}
