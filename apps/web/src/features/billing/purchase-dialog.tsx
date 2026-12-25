import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'

import { formatDayAndYear } from '#/shared/format.ts'
import { Button } from '#/shared/ui/button.tsx'
import { DialogPanel, DialogText, DialogTitle } from '#/shared/ui/dialog-panel.tsx'
import { MinusIcon, PlusIcon } from '#/shared/ui/icons.tsx'
import { formatRupiah, priceOfTime, priceToAdd } from './prices.ts'
import type { Purchase } from './purchase.ts'

const MOST_AT_ONCE = 100

interface PurchaseDialogProps {
  /** Starts Premium, or adds time or people to it. */
  kind: 'start' | 'time' | 'people'
  /** How many people the plan pays for, and how many there are. */
  team: { seats: number; people: number }
  /** The end of the time that is paid for. */
  endsAt: string | null
  onPay: (purchase: Purchase) => void
  onClose: () => void
}

/** Asks for how many people and how long, before the payment. */
export function PurchaseDialog({ kind, team, endsAt, onPay, onClose }: PurchaseDialogProps) {
  const isAdding = kind === 'people'
  const least = isAdding ? 1 : team.people
  const [seats, setSeats] = useState(kind === 'time' ? Math.max(team.seats, team.people) : least)
  const [months, setMonths] = useState<1 | 12>(1)
  const amount = isAdding && endsAt ? priceToAdd(seats, new Date(endsAt), new Date()) : priceOfTime(seats, months)

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPanel>
        <DialogTitle>
          {kind === 'start' && (
            <>
              Go <em>Premium</em>
            </>
          )}
          {kind === 'time' && (
            <>
              Add <em>time</em>
            </>
          )}
          {kind === 'people' && (
            <>
              How many <em>more people?</em>
            </>
          )}
        </DialogTitle>
        <DialogText>{explain({ kind, team, seats, endsAt })}</DialogText>
        {!isAdding && <TimeChoice months={months} onChange={setMonths} />}
        {kind !== 'time' && <SeatsChoice seats={seats} least={least} onChange={setSeats} />}
        <p role="status" className="my-4 text-center text-[19px]">
          {formatRupiah(amount)}
        </p>
        <div className="grid gap-2">
          <Button tone="cobalt" size="lg" onClick={() => onPay({ seats, months, isAdding })}>
            Go to payment
          </Button>
          <Button size="lg" onClick={onClose}>
            Not now
          </Button>
        </div>
      </DialogPanel>
    </AlertDialog.Root>
  )
}

function explain({
  kind,
  team,
  seats,
  endsAt,
}: Pick<PurchaseDialogProps, 'kind' | 'team' | 'endsAt'> & { seats: number }) {
  if (kind === 'people') {
    return endsAt ? `You pay only for the days until ${formatDayAndYear(endsAt)}.` : 'You pay for a month.'
  }
  if (kind === 'time')
    return seats === 1
      ? 'It starts when your current time ends.'
      : `For all ${seats} people. It starts when your current time ends.`
  return team.people > 1
    ? `There are ${team.people} of you already. Everyone gets Premium.`
    : 'For you, and for each person you work with.'
}

const TIMES = [
  { months: 1, label: 'A month' },
  { months: 12, label: 'A year, 2 months free' },
] as const

function TimeChoice({ months, onChange }: { months: 1 | 12; onChange: (months: 1 | 12) => void }) {
  return (
    <fieldset className="bg-fog mb-2 flex rounded-full p-1.5">
      <legend className="sr-only">How long</legend>
      {TIMES.map((time) => (
        <label
          key={time.months}
          className="has-[:checked]:text-ink text-ash has-[:focus-visible]:outline-cobalt flex h-11 flex-auto cursor-pointer items-center justify-center rounded-full px-3 text-[15px] has-[:checked]:bg-white has-[:focus-visible]:outline-2"
        >
          <input
            type="radio"
            name="months"
            className="sr-only"
            checked={months === time.months}
            onChange={() => onChange(time.months)}
          />
          {time.label}
        </label>
      ))}
    </fieldset>
  )
}

function SeatsChoice({ seats, least, onChange }: { seats: number; least: number; onChange: (seats: number) => void }) {
  return (
    <div className="bg-fog flex items-center justify-between rounded-full p-1.5">
      <Button
        tone="white"
        size="icon"
        aria-label="One less"
        className="px-0"
        disabled={seats <= least}
        onClick={() => onChange(seats - 1)}
      >
        <MinusIcon />
      </Button>
      <output className="text-[17px]">
        {seats} {seats === 1 ? 'person' : 'people'}
      </output>
      <Button
        tone="white"
        size="icon"
        aria-label="One more"
        className="px-0"
        disabled={seats >= MOST_AT_ONCE}
        onClick={() => onChange(seats + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}
