/**
 * What we charge for a month, in rupiah. Midtrans takes no other currency. The pages show $10 and $25. These are those
 * prices at Rp18,400 for a dollar, a little under the rate of Bank Indonesia on 22 December 2026 (Rp18,426). When the
 * rate moves far, change them here.
 */
export const RUPIAH_PRICES = { pro: 184_000, business: 460_000 }

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`
}
