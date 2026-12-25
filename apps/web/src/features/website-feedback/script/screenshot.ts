import type { Area, Point } from './store.ts'

export interface Marks {
  /** Lines that the visitor drew, on the page. */
  strokes: Point[][]
  /** Parts of the page that nobody may read. */
  blurs: Area[]
}

const TIMEOUT_MS = 12_000
const MAX_WIDTH = 1600
/** The server refuses a request over 4.5 MB. */
const MAX_BYTES = 2.5 * 1024 * 1024
/** So large that no letter can be read back from the squares. */
const BLUR_SQUARE = 32

type Capture = (view: Area, scale: number) => Promise<HTMLCanvasElement>

function withTimeout<Result>(work: Promise<Result>): Promise<Result> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The screenshot took too long')), TIMEOUT_MS)
    work.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

function getPen(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('No canvas')
  return pen
}

/** Replaces each part with a few large squares of its average colors. */
function blur(canvas: HTMLCanvasElement, view: Area, blurs: Area[]): void {
  const pen = getPen(canvas)
  const scale = canvas.width / view.width
  for (const area of blurs) {
    const x = (area.x - view.x) * scale
    const y = (area.y - view.y) * scale
    const width = area.width * scale
    const height = area.height * scale
    const small = document.createElement('canvas')
    small.width = Math.max(1, Math.round(area.width / BLUR_SQUARE))
    small.height = Math.max(1, Math.round(area.height / BLUR_SQUARE))
    const smallPen = getPen(small)
    // The average of all pixels, not of a few that a direct step down would pick.
    smallPen.imageSmoothingQuality = 'high'
    smallPen.drawImage(canvas, x, y, width, height, 0, 0, small.width, small.height)
    pen.fillStyle = '#dde3e7'
    pen.fillRect(x, y, width, height)
    pen.drawImage(small, x, y, width, height)
  }
}

function drawStrokes(canvas: HTMLCanvasElement, view: Area, strokes: Point[][]): void {
  const pen = getPen(canvas)
  const scale = canvas.width / view.width
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  for (const [color, width] of [
    ['rgba(9,11,12,.55)', 7],
    ['#a8e07c', 5],
  ] as const) {
    pen.strokeStyle = color
    pen.lineWidth = width * scale
    for (const stroke of strokes) {
      pen.beginPath()
      for (const point of stroke) pen.lineTo((point.x - view.x) * scale, (point.y - view.y) * scale)
      pen.stroke()
    }
  }
}

async function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of [0.86, 0.7, 0.5, 0.3]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob && blob.size <= MAX_BYTES) return blob
  }
  throw new Error('The screenshot is too large')
}

/** Takes a picture of what is in view. The library for it loads with the first picture. */
export async function takeScreenshot(origin: string, view: Area, { strokes, blurs }: Marks): Promise<Blob> {
  const scale = Math.min(devicePixelRatio, Math.max(1, MAX_WIDTH / view.width), 2)
  const canvas = await withTimeout(
    import(/* @vite-ignore */ `${origin}/feedback-capture.js`).then(({ capture }: { capture: Capture }) =>
      capture(view, scale),
    ),
  )
  blur(canvas, view, blurs)
  drawStrokes(canvas, view, strokes)
  return toJpeg(canvas)
}

/** Blurs a part of a picture that was taken before. */
export async function blurScreenshot(screenshot: Blob, view: Area, area: Area): Promise<Blob> {
  const image = await createImageBitmap(screenshot)
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  getPen(canvas).drawImage(image, 0, 0)
  blur(canvas, view, [area])
  return toJpeg(canvas)
}
