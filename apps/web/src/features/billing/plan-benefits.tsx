import type { ReactNode } from 'react'

import { CameraIcon, ClockIcon, MusicIcon, PeopleIcon } from '#/shared/ui/icons.tsx'
import { Row, RowIcon, Section } from '#/shared/ui/section.tsx'

const SIZE = { width: 22, height: 22 }

/** What Premium gives that Free does not. */
export function PlanBenefits() {
  return (
    <Section title="What you get" text="It’s yours, whichever workspace you’re in.">
      <ul className="grid gap-2">
        <Benefit icon={<CameraIcon {...SIZE} />} title="As many videos as you like" text="Free stops at 25" />
        <Benefit icon={<ClockIcon {...SIZE} />} title="Up to 2 hours each" text="Free stops at 5 minutes" />
        <Benefit icon={<MusicIcon {...SIZE} />} title="Crop, cut and add audio" text="Free trims and mutes" />
        <Benefit icon={<PeopleIcon {...SIZE} />} title="A workspace with your team" />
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
