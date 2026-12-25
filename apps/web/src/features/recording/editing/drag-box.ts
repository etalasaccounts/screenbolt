import type { Box } from './edit.ts'

export type Handle = 'move' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

/** In pixels of the recording. A smaller picture is useless, and its corners would lie over each other. */
const SMALLEST = 64

/** The box after the hand moved this far, in pixels of the recording. It stays inside the picture. */
export function dragBox(
  box: Box,
  handle: Handle,
  moved: { x: number; y: number },
  picture: { width: number; height: number },
): Box {
  const limit = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)
  if (handle === 'move') {
    return {
      ...box,
      x: limit(box.x + moved.x, 0, picture.width - box.width),
      y: limit(box.y + moved.y, 0, picture.height - box.height),
    }
  }
  const smallest = { width: Math.min(SMALLEST, box.width), height: Math.min(SMALLEST, box.height) }
  let left = box.x
  let top = box.y
  let right = box.x + box.width
  let bottom = box.y + box.height
  if (handle.endsWith('left')) left = limit(left + moved.x, 0, right - smallest.width)
  else right = limit(right + moved.x, left + smallest.width, picture.width)
  if (handle.startsWith('top')) top = limit(top + moved.y, 0, bottom - smallest.height)
  else bottom = limit(bottom + moved.y, top + smallest.height, picture.height)
  return { x: left, y: top, width: right - left, height: bottom - top }
}
