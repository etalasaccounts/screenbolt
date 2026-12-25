const SIZE = 512

/** Cuts the middle of a photo to a small square, so that nobody downloads a 5 MB avatar. */
export async function cropPhoto(file: File): Promise<Blob> {
  const photo = await createImageBitmap(file)
  const side = Math.min(photo.width, photo.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw the photo')
  context.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  photo.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The photo is empty'))), 'image/jpeg', 0.88)
  })
}
