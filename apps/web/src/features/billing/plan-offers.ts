import businessArt from '#/shared/ui/art/plan-business.svg'
import freeArt from '#/shared/ui/art/plan-free.svg'
import proArt from '#/shared/ui/art/plan-pro.svg'

export type PaidPlan = 'pro' | 'business'

/** What the app says about each plan. The limits must match plans.ts, which enforces them. */
export const planOffers = {
  free: {
    name: 'Free',
    art: freeArt,
    price: '$0',
    period: 'always',
    features: ['15 videos', '5 minutes each', 'Screen, camera and voice'],
    welcome: '',
  },
  pro: {
    name: 'Pro',
    art: proArt,
    price: '$10',
    period: 'a month',
    features: ['Unlimited videos', '30 minutes each', 'Full editing and added audio'],
    welcome: 'Record as many as you like, up to 30 minutes each.',
  },
  business: {
    name: 'Business',
    art: businessArt,
    price: '$25',
    period: 'a person, a month',
    features: ['Unlimited videos', 'No time limit', 'Shared workspace'],
    welcome: 'Record as many as you like, for as long as you like.',
  },
}
