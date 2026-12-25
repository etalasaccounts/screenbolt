/** What Premium costs for one person, in rupiah. Midtrans takes no other currency. A year costs ten months. */
export const PREMIUM_PRICES = { month: 99_000, year: 990_000 }

const DAY = 24 * 60 * 60 * 1000

/** The price of a month or a year for this many people. */
export function priceOfTime(people: number, months: 1 | 12): number {
  return people * (months === 12 ? PREMIUM_PRICES.year : PREMIUM_PRICES.month)
}

/**
 * What it costs to add people to the time that is already paid for: only the days that are left, in whole thousands.
 * A part of a year never costs more than the year.
 */
export function priceToAdd(people: number, endsAt: Date, now: Date): number {
  const days = Math.max(Math.ceil((endsAt.getTime() - now.getTime()) / DAY), 1)
  const years = Math.floor(days / 365)
  const rest = Math.min(((days % 365) * PREMIUM_PRICES.month) / 30, PREMIUM_PRICES.year)
  return Math.ceil((people * (years * PREMIUM_PRICES.year + rest)) / 1000) * 1000
}

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`
}
