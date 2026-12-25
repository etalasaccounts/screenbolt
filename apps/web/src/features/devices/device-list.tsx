import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiPost } from '#/shared/http/api-fetch.ts'
import chromeLogo from '#/shared/ui/art/chrome.svg'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { Row, RowIcon } from '#/shared/ui/section.tsx'
import { useDeviceTokens } from './use-device-tokens.ts'

const units = [
  { name: 'day', minutes: 24 * 60 },
  { name: 'hour', minutes: 60 },
  { name: 'minute', minutes: 1 },
] as const

function lastUsed(date: string | null): string {
  if (!date) return 'Never used'
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60_000)
  const unit = units.find((candidate) => minutes >= candidate.minutes)
  if (!unit) return 'Used just now'
  const count = Math.floor(minutes / unit.minutes)
  return `Used ${count} ${unit.name}${count === 1 ? '' : 's'} ago`
}

/** The browsers with the extension that can save to this account. */
export function DeviceList() {
  const queryClient = useQueryClient()
  const { data, isError } = useDeviceTokens()
  const [leaving, setLeaving] = useState<{ id: string; label: string } | null>(null)
  const devices = data?.filter((device) => !device.revoked)

  async function remove(id: string) {
    try {
      await apiPost('/api/extension/device/revoke', { deviceId: id })
      await queryClient.invalidateQueries({ queryKey: ['devices'] })
      toast.success('Browser removed')
    } catch {
      toast.error('Couldn’t remove that browser')
    }
  }

  const logo = (
    <RowIcon>
      <img src={chromeLogo} alt="" className="w-6" />
    </RowIcon>
  )

  return (
    <>
      <ul className="flex flex-col gap-2">
        {!devices && <Row media={logo} title={isError ? 'Your browsers didn’t load' : 'Checking'} />}
        {devices?.length === 0 && (
          <Row media={logo} title="Nothing connected" text="The Chrome extension shows up here." />
        )}
        {devices?.map(({ id, label, lastUsedAt }) => (
          <Row key={id} media={logo} title={label ?? 'Chrome extension'} text={lastUsed(lastUsedAt)}>
            <Button tone="danger-white" aria-label={`Remove ${label}`} onClick={() => setLeaving({ id, label })}>
              Remove
            </Button>
          </Row>
        ))}
      </ul>
      <ConfirmDialog
        isOpen={leaving !== null}
        onClose={() => setLeaving(null)}
        title={
          <>
            Remove <em>{leaving?.label}?</em>
          </>
        }
        text="It can’t save here until someone connects it again."
        keepLabel="Keep"
        confirmLabel="Remove"
        onConfirm={async () => {
          if (leaving) await remove(leaving.id)
        }}
      />
    </>
  )
}
