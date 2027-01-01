import { useState } from 'react'
import { toast } from 'sonner'

import { apiFetch } from '#/shared/http/api-fetch.ts'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { countOf } from './count-of.ts'

interface DeleteWorkspaceProps {
  workspace: { id: string; name: string; videoCount: number }
  onDeleted: () => Promise<void>
}

export function DeleteWorkspace({ workspace, onDeleted }: DeleteWorkspaceProps) {
  const [isAsking, setAsking] = useState(false)

  return (
    <>
      <Button tone="danger-fog" size="lg" onClick={() => setAsking(true)} className="max-w-full">
        <span className="truncate leading-normal">Delete {workspace.name}</span>
      </Button>
      <DeleteWorkspaceDialog
        workspace={workspace}
        isOpen={isAsking}
        onClose={() => setAsking(false)}
        onDeleted={onDeleted}
      />
    </>
  )
}

interface DeleteWorkspaceDialogProps extends DeleteWorkspaceProps {
  isOpen: boolean
  onClose: () => void
}

export function DeleteWorkspaceDialog({ workspace, isOpen, onClose, onDeleted }: DeleteWorkspaceDialogProps) {
  const { id, name, videoCount } = workspace

  async function remove() {
    try {
      await apiFetch(`/api/workspace/${id}`, { method: 'DELETE' })
    } catch {
      toast.error(`Couldn’t delete ${name}`)
      return
    }
    await onDeleted()
  }

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <>
          Delete <em>{name}?</em>
        </>
      }
      text={
        videoCount > 0
          ? `${countOf(videoCount, 'video')} and the comments on ${videoCount === 1 ? 'it' : 'them'} go too. You can’t undo this.`
          : 'You can’t undo this.'
      }
      keepLabel="Keep"
      confirmLabel="Delete"
      onConfirm={remove}
    />
  )
}
