export interface Area {
  left: number
  top: number
  width: number
  height: number
}

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

/** Video encoders need even sizes, and a smaller picture shows nothing useful. */
const SMALLEST = 64

const between = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high))

export function moveArea(area: Area, right: number, down: number, video: { width: number; height: number }): Area {
  return {
    ...area,
    left: between(area.left + right, 0, video.width - area.width),
    top: between(area.top + down, 0, video.height - area.height),
  }
}

/** Moves one corner. The opposite corner stays where it is. */
export function moveCorner(
  area: Area,
  corner: Corner,
  right: number,
  down: number,
  video: { width: number; height: number },
): Area {
  const smallestWidth = Math.min(SMALLEST, video.width)
  const smallestHeight = Math.min(SMALLEST, video.height)
  let { left, top } = area
  let edgeRight = area.left + area.width
  let edgeBottom = area.top + area.height

  if (corner.endsWith('left')) left = between(left + right, 0, edgeRight - smallestWidth)
  else edgeRight = between(edgeRight + right, left + smallestWidth, video.width)
  if (corner.startsWith('top')) top = between(top + down, 0, edgeBottom - smallestHeight)
  else edgeBottom = between(edgeBottom + down, top + smallestHeight, video.height)

  return { left, top, width: edgeRight - left, height: edgeBottom - top }
}

export function toEvenPixels(area: Area): Area {
  const even = (value: number) => Math.floor(value / 2) * 2
  return { left: even(area.left), top: even(area.top), width: even(area.width), height: even(area.height) }
}
