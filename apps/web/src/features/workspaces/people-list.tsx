import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { apiFetch, apiPost } from '#/shared/http/api-fetch.ts'
import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { ConfirmDialog } from '#/shared/ui/confirm-dialog.tsx'
import { Row } from '#/shared/ui/section.tsx'
import { type WorkspaceMember, workspaceMembersQuery } from './use-workspace-members.ts'

interface PeopleListProps {
  workspace: { id: string; name: string }
  members: WorkspaceMember[]
  viewerId: string
  isOwner: boolean
  /** The viewer is no longer in the workspace. */
  onLeft: () => Promise<void>
}

export function displayName(member: Pick<WorkspaceMember, 'name' | 'email'>): string {
  return member.name ?? member.email ?? 'Someone'
}

export function PeopleList({ workspace, members, viewerId, isOwner, onLeft }: PeopleListProps) {
  const queryClient = useQueryClient()
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null)
  const [isLeaving, setLeaving] = useState(false)

  async function remove() {
    if (!removing) return
    try {
      await apiFetch(`/api/workspace/members/${removing.id}`, { method: 'DELETE' })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: workspaceMembersQuery.queryKey }),
        // Counts the people.
        queryClient.invalidateQueries({ queryKey: ['shell'] }),
      ])
      toast.success(`${removing.name} is out`)
    } catch {
      toast.error(`Couldn’t remove ${removing.name}`)
    }
  }

  async function leave() {
    try {
      await apiPost(`/api/workspace/${workspace.id}/leave`, {})
    } catch {
      toast.error(`Couldn’t leave ${workspace.name}`)
      return
    }
    await onLeft()
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {members.map((member, index) => {
          const name = displayName(member)
          const isViewer = member.userId === viewerId
          return (
            <Row
              key={member.userId}
              media={<Avatar name={name} image={member.image} tone={index % 2 ? 'leaf' : 'sky'} />}
              title={isViewer ? `${name} (you)` : name}
              {...(member.email && { text: member.email })}
            >
              <span className="text-ash px-2 text-[15px]">{member.role === 'owner' ? 'Owner' : 'Member'}</span>
              {isOwner && !isViewer && (
                <Button
                  tone="danger-white"
                  aria-label={`Remove ${name}`}
                  onClick={() => setRemoving({ id: member.userId, name })}
                >
                  Remove
                </Button>
              )}
              {isViewer && !isOwner && (
                <Button tone="white" onClick={() => setLeaving(true)}>
                  Leave
                </Button>
              )}
            </Row>
          )
        })}
      </ul>
      <ConfirmDialog
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        title={
          <>
            Remove <em>{removing?.name}?</em>
          </>
        }
        text="They can’t open this workspace anymore. The videos they made stay."
        keepLabel="Keep"
        confirmLabel="Remove"
        onConfirm={remove}
      />
      <ConfirmDialog
        isOpen={isLeaving}
        onClose={() => setLeaving(false)}
        title={
          <>
            Leave <em>{workspace.name}?</em>
          </>
        }
        text="You need a new invite to come back."
        keepLabel="Stay"
        confirmLabel="Leave"
        onConfirm={leave}
      />
    </>
  )
}
