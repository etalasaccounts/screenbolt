/** How strongly the edge of the glass moves what lies behind it. */
const BEND = 3.2

export type LensMap = { url: string; width: number; height: number; scale: number }

/**
 * Draws the map for an SVG displacement filter that bends the backdrop of a rounded box at its edge.
 * Red moves a pixel sideways and green moves it up or down. 128 leaves it in place.
 */
export function drawLensMap(element: HTMLElement, bezelPx: number): LensMap | null {
  const width = element.offsetWidth
  const height = element.offsetHeight
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context || width === 0 || height === 0) return null

  const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius), width / 2, height / 2)
  const image = context.createImageData(width, height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fromCenterX = x + 0.5 - width / 2
      const fromCenterY = y + 0.5 - height / 2
      // Distances past the point where the round corner starts. Negative along the straight edges.
      const pastX = Math.abs(fromCenterX) - (width / 2 - radius)
      const pastY = Math.abs(fromCenterY) - (height / 2 - radius)
      const cornerX = Math.max(pastX, 0)
      const cornerY = Math.max(pastY, 0)
      const cornerLength = Math.hypot(cornerX, cornerY)

      const depth = radius - cornerLength - Math.min(Math.max(pastX, pastY), 0)
      const closeness = Math.max(0, Math.min(1, 1 - depth / bezelPx))
      const strength = 127 * closeness * closeness * (3 - 2 * closeness)

      const isSideEdge = pastX > pastY
      const normalX = cornerLength > 0 ? cornerX / cornerLength : Number(isSideEdge)
      const normalY = cornerLength > 0 ? cornerY / cornerLength : Number(!isSideEdge)

      const color = [
        128 - normalX * Math.sign(fromCenterX) * strength,
        128 - normalY * Math.sign(fromCenterY) * strength,
        128,
        255,
      ]
      image.data.set(color, (y * width + x) * 4)
    }
  }

  context.putImageData(image, 0, 0)
  return { url: canvas.toDataURL(), width, height, scale: bezelPx * BEND }
}
