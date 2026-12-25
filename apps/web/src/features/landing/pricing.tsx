import businessArt from '#/shared/ui/art/plan-business.svg'
import freeArt from '#/shared/ui/art/plan-free.svg'
import proArt from '#/shared/ui/art/plan-pro.svg'
import { Enter } from './enter.tsx'
import { CONTAINER, Heading } from './parts.tsx'

// The limits must match src/features/billing/plans.ts, which enforces them.
const PLANS = [
  {
    name: 'Free',
    art: freeArt,
    price: '$0',
    period: 'always',
    features: ['15 videos', '5 minutes each', 'Screen, camera and voice'],
    action: 'Start free',
    href: '/signup',
    buttonClassName: 'bg-fog',
  },
  {
    name: 'Pro',
    art: proArt,
    price: '$10',
    period: 'a month',
    features: ['Unlimited videos', '30 minutes each', 'Full editing and added audio'],
    action: 'Go Pro',
    href: '/d/settings/billing',
    buttonClassName: 'bg-cobalt text-white',
  },
  {
    name: 'Business',
    art: businessArt,
    price: '$25',
    period: 'a person, a month',
    features: ['Unlimited videos', 'No time limit', 'Shared workspace'],
    action: 'Go Business',
    href: '/d/settings/billing',
    buttonClassName: 'bg-fog',
  },
]

const DIVIDER =
  'not-first:bg-[linear-gradient(transparent,rgba(9,11,12,.16)_25%,rgba(9,11,12,.16)_70%,transparent)] not-first:bg-[length:1px_100%] not-first:bg-no-repeat'

/** On a phone the plans scroll sideways, with the edge of the next plan in view. */
export function Pricing() {
  return (
    <section id="pricing" className={`${CONTAINER} pt-28 pb-21 text-center`}>
      <Enter>
        <Heading lead="Start free, and pay when" emphasis="it’s part of the job." breakLine="desktop" />
      </Enter>
      <Enter>
        <ul className="-mx-4 mt-7 flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain px-[19%] md:mx-0 md:mt-9 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {PLANS.map((plan) => (
            <li
              key={plan.name}
              className={`flex w-full shrink-0 snap-center flex-col items-center pt-2 pb-1 md:px-6 md:py-0 ${DIVIDER}`}
            >
              <img src={plan.art} alt="" width={400} height={330} loading="lazy" className="w-[190px] md:w-[220px]" />
              <h3 className="mt-5 text-[19px] leading-[1.3]">{plan.name}</h3>
              <p className="mt-1 font-serif text-[80px] leading-none tracking-[-0.025em]">{plan.price}</p>
              <p className="text-ash mt-0.5 text-base leading-[1.4]">{plan.period}</p>
              <ul className="mt-4 mb-[22px] text-[17px] leading-normal">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <a
                href={plan.href}
                className={`mt-auto flex h-13 w-[200px] items-center justify-center rounded-full text-base hover:opacity-85 ${plan.buttonClassName}`}
              >
                {plan.action}
              </a>
            </li>
          ))}
        </ul>
      </Enter>
    </section>
  )
}
