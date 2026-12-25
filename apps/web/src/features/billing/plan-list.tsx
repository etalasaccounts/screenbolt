import type { ReactNode } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { UsageDots } from '#/shared/ui/usage-dots.tsx'
import { type PaidPlan, planOffers } from './plan-offers.ts'
import { formatRupiah, RUPIAH_PRICES } from './prices.ts'

interface PlanListProps {
  used: number
  total: number
  onChoose: (plan: PaidPlan) => void
}

/** The plan page of someone on Free. */
export function PlanList({ used, total, onChoose }: PlanListProps) {
  const left = Math.max(total - used, 0)

  return (
    <>
      <section className="bg-fog mt-8 mb-12 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[28px] px-7 py-6">
        <p className="text-xl leading-[1.35]">
          {left} {left === 1 ? 'video' : 'videos'} left on Free
          <span className="text-ash block text-base">
            You’ve made {used} of {total}, up to 5 minutes each.
          </span>
        </p>
        <UsageDots used={used} total={total} className="gap-2 [--dot:22px] max-md:gap-1.5 max-md:[--dot:14px]" />
      </section>
      <div className="flex flex-wrap gap-y-10">
        <PlanOffer plan="free">
          <p className="text-ash flex h-[52px] items-center text-base">You’re on this one</p>
        </PlanOffer>
        <PlanOffer plan="pro">
          <Button tone="cobalt" size="lg" onClick={() => onChoose('pro')} className="w-[200px]">
            Go Pro
          </Button>
        </PlanOffer>
        <PlanOffer plan="business">
          <Button size="lg" onClick={() => onChoose('business')} className="w-[200px]">
            Go Business
          </Button>
        </PlanOffer>
      </div>
      <p className="text-ash mt-10 text-center text-[15px] leading-[1.45]">
        You pay in rupiah: {formatRupiah(RUPIAH_PRICES.pro)} a month for Pro, or {formatRupiah(RUPIAH_PRICES.business)}{' '}
        for each person on Business.
      </p>
    </>
  )
}

function PlanOffer({ plan, children }: { plan: keyof typeof planOffers; children: ReactNode }) {
  const { name, art, price, period, features } = planOffers[plan]
  return (
    <article className="flex flex-[1_1_220px] flex-col items-center px-3 text-center">
      <img src={art} alt="" width={400} height={330} className="w-[180px]" />
      <h2 className="mt-4 text-lg leading-[1.3]">{name}</h2>
      <p className="mt-1 font-serif text-[68px] leading-none tracking-[-.025em]">{price}</p>
      <p className="text-ash mt-0.5 text-[15px]">{period}</p>
      <ul className="mt-3.5 mb-[22px] text-base leading-[1.55]">
        {features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <div className="mt-auto">{children}</div>
    </article>
  )
}
