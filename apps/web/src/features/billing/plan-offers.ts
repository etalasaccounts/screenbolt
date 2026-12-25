import freeArt from '#/shared/ui/art/plan-free.svg'
import premiumArt from '#/shared/ui/art/plan-premium.svg'
import { formatRupiah, PREMIUM_PRICES } from './prices.ts'

/** What the app says about each plan. The limits must match plans.ts, which enforces them. */
export const planOffers = {
  free: {
    name: 'Free',
    art: freeArt,
    price: 'Rp0',
    period: 'always',
    features: ['25 videos', '5 minutes each', 'Trim and mute'],
  },
  premium: {
    name: 'Premium',
    art: premiumArt,
    price: formatRupiah(PREMIUM_PRICES.month),
    period: `a person, a month. Or ${formatRupiah(PREMIUM_PRICES.year)} a year`,
    features: ['Unlimited videos', '2 hours each', 'Full editing and added audio', 'Shared workspace'],
  },
}
