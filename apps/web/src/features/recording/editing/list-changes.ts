import type { Changes } from './use-edit-history.ts'

const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

/** Counts what the person sees as one change. */
export function countChanges({ cuts, mutes, crop, music }: Changes): number {
  return cuts.length + mutes.length + (crop ? 1 : 0) + (music ? 1 : 0)
}

/** "Your two cuts, the crop and the added audio" */
export function listChanges({ cuts, mutes, crop, music }: Changes): string {
  const items = [
    cuts.length > 0 && count(cuts.length, 'cut'),
    mutes.length > 0 && count(mutes.length, 'muted part'),
    crop && 'the crop',
    music && 'the added audio',
  ].filter((item) => typeof item === 'string')
  const last = items.at(-1) ?? ''
  const list = items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${last}` : last
  return list.startsWith('the ') ? `T${list.slice(1)}` : `Your ${list}`
}

function count(amount: number, name: string): string {
  if (amount === 1) return name
  return `${words[amount] ?? amount} ${name}s`
}
