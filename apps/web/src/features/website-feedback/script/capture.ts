import html2canvas from 'html2canvas-pro'

import type { Area } from './store.ts'

/** Its own file, because the library is five times the size of the rest. See docs/decisions/0007-screenshots-of-client-websites.md. */
export function capture(view: Area, scale: number): Promise<HTMLCanvasElement> {
  return html2canvas(document.documentElement, {
    x: view.x,
    y: view.y,
    width: view.width,
    height: view.height,
    windowWidth: view.width,
    windowHeight: view.height,
    scale,
    // A page without a background color shows the white of the browser.
    backgroundColor: '#ffffff',
    useCORS: true,
    imageTimeout: 5000,
    logging: false,
    ignoreElements: (element) => element.hasAttribute('data-screenbolt'),
  })
}
