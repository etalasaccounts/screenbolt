import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { DialogPanel, DialogText, DialogTitle } from '#/shared/ui/dialog-panel.tsx'
import { MinusIcon, PlusIcon } from '#/shared/ui/icons.tsx'
import { formatRupiah, priceToAdd, RUPIAH_PRICES } from './prices.ts'

const MOST_AT_ONCE = 100

interface SeatsDialogProps {
  /** How many people are in the workspaces already. Business is for all of them. */
  people: number
  /** Adds people to the month that runs. Otherwise this starts Business. */
  isAdding: boolean
  /** The end of the month that runs. */
  endsAt: string | null
  onPay: (seats: number) => void
  onClose: () => void
}

/** Asks for how many people Business is, before the payment. */
export function SeatsDialog({ people, isAdding, endsAt, onPay, onClose }: SeatsDialogProps) {
  const least = isAdding ? 1 : people
  const [seats, setSeats] = useState(least)
  const amount = isAdding && endsAt ? priceToAdd(seats, new Date(endsAt), new Date()) : seats * RUPIAH_PRICES.business

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPanel>
        <DialogTitle>
          How many <em>{isAdding ? 'more people?' : 'people?'}</em>
        </DialogTitle>
        <DialogText>
          {isAdding
            ? 'You pay only for the days that are left of your month.'
            : people > 1
              ? `You’re with ${people} already. Everyone gets Business.`
              : 'Count yourself too. Everyone gets Business.'}
        </DialogText>
        <div className="bg-fog flex items-center justify-between rounded-full p-2">
          <Button
            tone="white"
            size="icon"
            aria-label="One less"
            className="px-0"
            disabled={seats <= least}
            onClick={() => setSeats(seats - 1)}
          >
            <MinusIcon />
          </Button>
          <output aria-label="People" className="font-serif text-[34px] leading-none">
            {seats}
          </output>
          <Button
            tone="white"
            size="icon"
            aria-label="One more"
            className="px-0"
            disabled={seats >= MOST_AT_ONCE}
            onClick={() => setSeats(seats + 1)}
          >
            <PlusIcon />
          </Button>
        </div>
        <p className="my-4 text-center text-base">
          {formatRupiah(amount)} {isAdding ? 'now' : 'a month'}
        </p>
        <div className="grid gap-2">
          <Button tone="cobalt" size="lg" onClick={() => onPay(seats)}>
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
