/** Downloads a file that is already in the browser. The kind of file decides how its name ends. */
export function saveToComputer(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}.${extensionOf(blob)}`
  link.click()
  // The browser needs a moment to read it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function extensionOf({ type }: Blob): string {
  if (type.includes('gif')) return 'gif'
  return type.includes('mp4') ? 'mp4' : 'webm'
}
