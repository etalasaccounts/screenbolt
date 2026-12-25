export type EditKind = 'trim' | 'cut' | 'mute' | 'crop' | 'audio'

const NOUNS: Record<EditKind, [one: string, many: string]> = {
  cut: ['cut', 'cuts'],
  trim: ['trim', 'trims'],
  mute: ['muted part', 'muted parts'],
  crop: ['crop', 'crops'],
  audio: ['added audio', 'added audios'],
}

const NUMBERS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

/** "Your two cuts and the crop go away." */
export function describeUndoingAll(kinds: EditKind[]): string {
  const parts = Object.entries(NOUNS).flatMap(([kind, [one, many]]) => {
    const count = kinds.filter((other) => other === kind).length
    if (count === 0) return []
    return [count === 1 ? one : `${NUMBERS[count] ?? count} ${many}`]
  })
  const [first = 'edits', ...others] = parts
  const rest = others.map((part) => `the ${part}`)
  const last = rest.pop()
  const list = last ? `${[first, ...rest].join(', ')} and ${last}` : first
  return `Your ${list} ${kinds.length === 1 ? 'goes' : 'go'} away.`
}

export const EDIT_TEXTS: Record<EditKind, { busy: string; done: string; failed: string; advice: string }> = {
  cut: { busy: 'Cutting out', done: 'Cut out', failed: 'The cut didn’t work', advice: 'Try a shorter piece.' },
  trim: { busy: 'Trimming to', done: 'Trimmed', failed: 'The trim didn’t work', advice: 'Try a shorter piece.' },
  mute: { busy: 'Muting', done: 'Muted', failed: 'Muting didn’t work', advice: 'Try a shorter piece.' },
  crop: { busy: 'Cropping', done: 'Cropped', failed: 'The crop didn’t work', advice: 'Try another size.' },
  audio: {
    busy: 'Adding your audio',
    done: 'Audio added',
    failed: 'Your audio didn’t go in',
    advice: 'Try another file.',
  },
}
