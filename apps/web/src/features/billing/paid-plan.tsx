import { type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { formatDay, formatDayAndYear, formatShortDate } from '#/shared/format.ts'
import { apiPost } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { CameraIcon, ClockIcon, MusicIcon } from '#/shared/ui/icons.tsx'
import { Row, RowIcon, Section } from '#/shared/ui/section.tsx'
import { type PaidPlan, planOffers } from './plan-offers.ts'

interface PaidPlanViewProps {
  plan: PaidPlan
  endsAt: string | null
  isCancelled: boolean
  onChoose: (plan: PaidPlan) => void
  onChange: () => Promise<void>
}

/** The plan page of someone who paid. */
export function PaidPlanView({ plan, endsAt, isCancelled, onChoose, onChange }: PaidPlanViewProps) {
  const [isAsking, setAsking] = useState(false)
  const [isKeeping, setKeeping] = useState(false)
  const { name, art } = planOffers[plan]

  async function cancel() {
    try {
      await apiPost('/api/billing/cancel', {})
      window.umami?.track('subscription-cancelled')
      await onChange()
    } catch {
      toast.error('That didn’t work. Try once more.')
    }
  }

  async function keep() {
    setKeeping(true)
    try {
      await apiPost('/api/billing/keep', {})
      await onChange()
    } catch {
      toast.error('That didn’t work. Try once more.')
    }
    setKeeping(false)
  }

  return (
    <>
      <section className="bg-fog mt-8 flex flex-wrap items-center gap-x-10 gap-y-6 rounded-[32px] px-[34px] py-[30px]">
        <img src={art} alt="" width={400} height={330} className="w-[180px]" />
        <div className="flex-[1_1_260px]">
          {isCancelled && endsAt ? (
            <>
              <h2 className="serif-title text-[50px]">
                {name} until <em>{formatDay(endsAt)}</em>
              </h2>
              <p className="text-ash mt-2.5 text-lg leading-[1.45]">After that you’re on Free. Changed your mind?</p>
            </>
          ) : (
            <>
              <h2 className="serif-title text-[50px]">
                You’re <em>on {name}</em>
              </h2>
              <p className="mt-2.5 text-lg leading-[1.45]">
                {endsAt && <>Paid until {formatDayAndYear(endsAt)}. </>}
                <span className="text-ash block">It doesn’t renew by itself. We’ll remind you here a week before.</span>
              </p>
            </>
          )}
        </div>
        {isCancelled ? (
          <Button tone="cobalt" size="lg" disabled={isKeeping} onClick={keep}>
            Keep {name}
          </Button>
        ) : (
          <Button tone="cobalt" size="lg" onClick={() => onChoose(plan)}>
            Add a month
          </Button>
        )}
      </section>

      <Section title="What you get" text="It’s yours, whichever workspace you’re in.">
        <ul className="grid gap-2">
          <Benefit
            icon={<CameraIcon width={22} height={22} />}
            title="As many videos as you like"
            text="Free stops at 15"
          />
          <Benefit
            icon={<ClockIcon width={22} height={22} />}
            title={plan === 'pro' ? 'Up to 30 minutes each' : 'As long as you like'}
            text="Free stops at 5 minutes"
          />
          <Benefit icon={<MusicIcon width={22} height={22} />} title="Your own audio in the editor" />
        </ul>
      </Section>

      {(plan === 'pro' || !isCancelled) && (
        <Section
          title={plan === 'pro' ? 'Need more?' : 'Had enough?'}
          text={
            plan === 'pro' ? 'Business has no time limit.' : 'You keep Business until the month you paid for is over.'
          }
        >
          <div className="flex flex-wrap gap-2">
            {plan === 'pro' && (
              <Button size="lg" onClick={() => onChoose('business')}>
                Go Business
              </Button>
            )}
            {!isCancelled && (
              <Button tone="danger-plain" size="lg" onClick={() => setAsking(true)}>
                Cancel {name}
              </Button>
            )}
          </div>
        </Section>
      )}

      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setAsking(false)}
        title={
          <>
            Go back <em>to Free?</em>
          </>
        }
        text={`You keep ${name} until it runs out${endsAt ? ` on ${formatShortDate(endsAt)}` : ''}.`}
        keepLabel={`Keep ${name}`}
        confirmLabel="Cancel plan"
        onConfirm={cancel}
      />
    </>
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
