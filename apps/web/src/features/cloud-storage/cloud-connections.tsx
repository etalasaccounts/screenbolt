import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiPost } from '#/shared/http/api-fetch.ts'
import dropboxLogo from '#/shared/ui/art/dropbox.svg'
import driveLogo from '#/shared/ui/art/google-drive.svg'
import { Button, buttonStyle } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import { Row, RowIcon } from '#/shared/ui/section.tsx'
import { useCloudConnections } from './use-cloud-connections.ts'

const drives = {
  drive: { name: 'Google Drive', company: 'Google', path: '/api/auth/google', logo: driveLogo },
  dropbox: { name: 'Dropbox', company: 'Dropbox', path: '/api/auth/dropbox', logo: dropboxLogo },
}
type DriveId = keyof typeof drives

/** `error` is what the page address says after Google or Dropbox sent the person back, such as "drive-oauth". */
export function CloudConnections({ error }: { error: string | undefined }) {
  const queryClient = useQueryClient()
  const { data: connections, isError } = useCloudConnections()
  const [leaving, setLeaving] = useState<DriveId | null>(null)
  const refused = error?.startsWith('drive') ? drives.drive : error?.startsWith('dropbox') ? drives.dropbox : null

  async function disconnect(id: DriveId) {
    try {
      await apiPost(`${drives[id].path}/disconnect`, {})
      await queryClient.invalidateQueries({ queryKey: ['cloud-config'] })
      toast.success(`${drives[id].name} disconnected`)
    } catch {
      toast.error(`Couldn’t disconnect ${drives[id].name}`)
    }
  }

  function status(id: DriveId): string {
    if (isError) return 'We couldn’t check this'
    const connection = connections?.[id]
    if (!connection) return 'Checking'
    if (!connection.configured) return 'Not available right now'
    return connection.connected ? 'Connected' : 'Not connected'
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {(['drive', 'dropbox'] as const).map((id) => (
          <Row
            key={id}
            media={
              <RowIcon>
                <img src={drives[id].logo} alt="" className="w-6" />
              </RowIcon>
            }
            title={drives[id].name}
            text={status(id)}
          >
            {connections?.[id].connected ? (
              <Button tone="white" onClick={() => setLeaving(id)}>
                Disconnect
              </Button>
            ) : (
              // A plain link, because the server sends the browser on to Google or Dropbox.
              connections?.[id].configured && (
                <a href={drives[id].path} className={buttonStyle({ tone: 'ink' })}>
                  Connect
                </a>
              )
            )}
          </Row>
        ))}
      </ul>
      {refused && (
        <div className="mt-2.5">
          <Notice>{refused.company} didn’t share access, so nothing changed.</Notice>
        </div>
      )}
      <ConfirmDialog
        isOpen={leaving !== null}
        onClose={() => setLeaving(null)}
        title={
          <>
            Disconnect <em>{leaving && drives[leaving].name}?</em>
          </>
        }
        text="Copies you already saved stay there."
        keepLabel="Keep"
        confirmLabel="Disconnect"
        tone="ink"
        onConfirm={async () => {
          if (leaving) await disconnect(leaving)
        }}
      />
    </>
  )
}
