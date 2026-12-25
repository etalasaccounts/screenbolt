import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { CheckIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, useMenu } from '#/shared/ui/menu.tsx'
import { Notice } from '#/shared/ui/notice.tsx'
import type { FeedbackComment } from '../../types.ts'
import { firstName } from '../format.ts'
import { ChevronDownIcon, NobodyIcon } from '../icons.tsx'
import type { TeamMember } from '../use-websites.ts'

interface AssigneeMenuProps {
  assignee: FeedbackComment['assignee']
  members: TeamMember[]
  viewerId: string
  onChange: (id: string | null) => void
}

export function AssigneeMenu({ assignee, members, viewerId, onChange }: AssigneeMenuProps) {
  const { isOpen, setOpen, ref } = useMenu()
  const current = assignee?.hasLeft ? null : assignee
  const isViewer = current?.id === viewerId

  function choose(id: string | null) {
    setOpen(false)
    onChange(id)
  }

  return (
    <>
      <div ref={ref} className="relative mt-2.5">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
          className="focus-visible:outline-cobalt flex h-14 w-full cursor-pointer items-center gap-[11px] rounded-full bg-white pr-[18px] pl-2.5 text-left text-base focus-visible:outline-2"
        >
          {current ? (
            <Avatar name={current.name} image={current.image} className="size-9 text-sm" />
          ) : (
            <span className="bg-fog flex size-9 flex-none items-center justify-center rounded-full">
              <NobodyIcon />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate">
            {isViewer && 'You’re on it'}
            {current && !isViewer && `${firstName(current.name)} is on it`}
            {!current && (assignee ? 'Nobody is on it' : 'Who takes this?')}
          </span>
          <ChevronDownIcon width={15} height={15} />
        </button>
        {isOpen && (
          <MenuPanel className="inset-x-0 top-[calc(100%+6px)] max-h-80 overflow-y-auto">
            {members.map((member) => (
              <MenuItem key={member.id} onClick={() => choose(member.id)}>
                <Avatar name={member.name} image={member.image} className="size-7 text-[11px]" />
                <span className="min-w-0 flex-1 truncate">
                  {member.id === viewerId ? `${member.name} (you)` : member.name}
                </span>
                {member.id === current?.id && <CheckIcon className="text-cobalt flex-none" />}
              </MenuItem>
            ))}
            {current && (
              <MenuItem onClick={() => choose(null)}>
                <NobodyIcon width={28} height={20} />
                Nobody
              </MenuItem>
            )}
          </MenuPanel>
        )}
      </div>
      {assignee?.hasLeft && (
        <div className="mt-2.5">
          <Notice>
            <p>{firstName(assignee.name)} left the workspace, so this needs someone new.</p>
            <Button tone="cobalt" className="mt-3" onClick={() => choose(viewerId)}>
              I’ll take it
            </Button>
          </Notice>
        </div>
      )}
    </>
  )
}
