import type { ReactNode } from 'react'

import { CameraIcon, ClockIcon, MusicIcon, PeopleIcon } from '#/shared/ui/icons.tsx'
import { Row, RowIcon, Section } from '#/shared/ui/section.tsx'
import type { PaidPlan } from './plan-offers.ts'

const SIZE = { width: 22, height: 22 }

/** What a paid plan gives that Free does not. */
export function PlanBenefits({ plan }: { plan: PaidPlan }) {
  return (
    <Section title="What you get" text="It’s yours, whichever workspace you’re in.">
      <ul className="grid gap-2">
        <Benefit icon={<CameraIcon {...SIZE} />} title="As many videos as you like" text="Free stops at 15" />
        <Benefit
          icon={<ClockIcon {...SIZE} />}
          title={plan === 'pro' ? 'Up to 30 minutes each' : 'As long as you like'}
          text="Free stops at 5 minutes"
        />
        <Benefit icon={<MusicIcon {...SIZE} />} title="Crop, cut and add audio" text="Free trims and mutes" />
        {plan === 'business' && <Benefit icon={<PeopleIcon {...SIZE} />} title="A workspace with your team" />}
      </ul>
    </Section>
  )
}

function Benefit({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <Row
      media={
        <RowIcon>
          <span className="text-cobalt">{icon}</span>
        </RowIcon>
      }
      title={title}
      {...(text && { text })}
    />
  )
}
