/** The corner of the camera circle, as a part of the free space. 0 is left or top, 1 is right or bottom. */
export interface CameraPosition {
  x: number
  y: number
}

/** The circle is this much of the height of the picture, and stays this far from its edges. */
const SIZE = 0.22
const MARGIN = 0.04

export const startPosition: CameraPosition = { x: 0, y: 1 }

/** Where the camera circle stands on a picture of this size. */
export function placeCamera(width: number, height: number, position: CameraPosition) {
  const size = height * SIZE
  const margin = height * MARGIN
  return {
    size,
    left: margin + (width - size - 2 * margin) * position.x,
    top: margin + (height - size - 2 * margin) * position.y,
  }
}

/** The part of a source that fills a target completely, cut at the sides that are too long. */
export function cover(sourceWidth: number, sourceHeight: number, targetRatio: number) {
  const width = Math.min(sourceWidth, sourceHeight * targetRatio)
  const height = Math.min(sourceHeight, sourceWidth / targetRatio)
  return { left: (sourceWidth - width) / 2, top: (sourceHeight - height) / 2, width, height }
}

/** The largest place for a source inside a target. */
export function contain(sourceWidth: number, sourceHeight: number, targetWidth: number, targetHeight: number) {
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight)
  const width = sourceWidth * scale
  const height = sourceHeight * scale
  return { left: (targetWidth - width) / 2, top: (targetHeight - height) / 2, width, height }
}
