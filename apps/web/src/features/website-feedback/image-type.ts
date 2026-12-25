/** The type of a screenshot, from its first bytes. A visitor can claim any type. */
export function readImageType(bytes: Uint8Array): { contentType: string; extension: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return { contentType: 'image/jpeg', extension: 'jpg' }
  return null
}
