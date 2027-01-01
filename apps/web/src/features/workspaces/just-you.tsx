import { formatDay } from '#/shared/format.ts'
import justYou from '#/shared/ui/art/just-you.svg'
import { Button } from '#/shared/ui/button.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { MakeRoom } from './make-room.tsx'
import { useInviteLink } from './use-invite-link.ts'
import type { Room } from './use-workspace-members.ts'
import { WorkspaceMenu } from './workspace-menu.tsx'

const TEXTS = {
  open: 'Send a link to your team. Anyone who opens it can join.',
  full: 'You pay for yourself now. Add a place for each person who joins you.',
  'needs-premium': 'A workspace with your team comes with Premium. Everyone in it gets Premium too.',
}

interface JustYouProps {
  workspace: { id: string; name: string; videoCount: number }
  room: Room
  onDeleted: () => Promise<void>
}

/** The page of a workspace with only its owner in it. */
export function JustYou({ workspace, room, onDeleted }: JustYouProps) {
  const { invite, copy } = useInviteLink(workspace.id, room === 'open')

  return (
    <div className="relative">
      <div className="absolute top-0 right-0">
        <WorkspaceMenu workspace={workspace} onDeleted={onDeleted} />
      </div>
      <Message
        art={justYou}
        title={
          <>
            Just you <em>so far</em>
          </>
        }
        text={
          room === 'open' && invite
            ? `Send this link to your team. Anyone who opens it before ${formatDay(invite.expiresAt)} can join.`
            : TEXTS[room]
        }
      >
        {room === 'open' ? (
          <div className="bg-fog flex w-full items-center gap-2 rounded-full py-2 pr-2 pl-6 text-[17px]">
            <span className="min-w-0 flex-1 truncate">
              {invite?.url.replace(/^https?:\/\//, '') ?? 'Making your link'}
            </span>
            <Button tone="cobalt" size="lg" disabled={!invite} onClick={() => void copy()}>
              Copy link
            </Button>
          </div>
        ) : (
          <MakeRoom room={room} size="lg" />
        )}
      </Message>
    </div>
  )
}
