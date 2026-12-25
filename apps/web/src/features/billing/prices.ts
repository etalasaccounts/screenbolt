/**
 * What we charge for one person for a month, in rupiah. Midtrans takes no other currency. The pages show $10 and $25. These are those
 * prices at Rp18,400 for a dollar, a little under the rate of Bank Indonesia on 22 December 2026 (Rp18,426). When the
 * rate moves far, change them here.
 */
export const RUPIAH_PRICES = { pro: 184_000, business: 460_000 }

const DAY = 24 * 60 * 60 * 1000

/** What it costs to add people to a Business month that already runs: only the days that are left, in whole thousands. */
export function priceToAdd(people: number, endsAt: Date, now: Date): number {
  const days = Math.max(Math.ceil((endsAt.getTime() - now.getTime()) / DAY), 1)
  return Math.ceil((RUPIAH_PRICES.business * people * days) / 30 / 1000) * 1000
}

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`
}
