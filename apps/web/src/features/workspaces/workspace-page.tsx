import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import didNotLoad from '#/shared/ui/art/did-not-load.svg'
import house from '#/shared/ui/art/workspace.svg'
import { Button } from '#/shared/ui/button.tsx'
import { LinkIcon } from '#/shared/ui/icons.tsx'
import { Message } from '#/shared/ui/message.tsx'
import { PageHeader } from '#/shared/ui/page-header.tsx'
import { Section } from '#/shared/ui/section.tsx'
import { countOf } from './count-of.ts'
import { DeleteWorkspace } from './delete-workspace.tsx'
import { JustYou } from './just-you.tsx'
import { MakeRoom } from './make-room.tsx'
import { NameForm } from './name-form.tsx'
import { displayName, PeopleList } from './people-list.tsx'
import { useInviteLink } from './use-invite-link.ts'
import { useWorkspaceMembers } from './use-workspace-members.ts'

const ROOM_TEXTS = {
  open: 'Anyone with the invite link can join.',
  full: 'Every place is taken. Add one for each person who joins.',
  'needs-premium': 'Everyone here stays. Inviting more people comes with Premium.',
}

interface WorkspacePageProps {
  workspace: { id: string; name: string; memberCount: number; videoCount: number }
  viewerId: string
}

export function WorkspacePage({ workspace, viewerId }: WorkspacePageProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data, isError, refetch } = useWorkspaceMembers()
  const { invite, copy } = useInviteLink(workspace.id, data?.room === 'open')

  /** Everything in memory belongs to a workspace that the person can no longer open. */
  async function openNextWorkspace() {
    await router.navigate({ to: '/d' })
    await queryClient.resetQueries()
  }

  if (isError) {
    return (
      <Message
        art={didNotLoad}
        title={
          <>
            Your workspace <em>didn’t load</em>
          </>
        }
        text="This is on our side, or your internet."
      >
        <Button tone="cobalt" size="lg" onClick={() => void refetch()}>
          Try again
        </Button>
      </Message>
    )
  }

  if (!data) {
    return (
      <div role="status" aria-label="Loading your workspace" className="mx-auto max-w-[860px] animate-pulse">
        <div className="bg-mist mt-2.5 h-16 w-2/3 rounded-3xl" />
        <div className="bg-mist mt-24 h-[72px] rounded-3xl" />
        <div className="bg-mist mt-2 h-[72px] rounded-3xl" />
      </div>
    )
  }

  const { members, room } = data
  const isOwner = data.viewerRole === 'owner'
  if (isOwner && members.length === 1) {
    return <JustYou workspace={workspace} room={room} onDeleted={openNextWorkspace} />
  }

  const owner = members.find((member) => member.role === 'owner')
  const [ownerName = 'The owner'] = owner ? displayName(owner).split(' ') : []
  const nameParts = workspace.name.trim().split(' ')
  const lastWord = nameParts.pop()

  return (
    <div className="mx-auto max-w-[860px] pt-2.5">
      <PageHeader>
        <img src={house} alt="" className="w-16" />
        <div className="min-w-0 flex-[1_1_200px]">
          <h1 className="serif-title text-[40px] [overflow-wrap:anywhere]">
            {nameParts.join(' ')} <em>{lastWord}</em>
          </h1>
          <p className="text-ash mt-1 text-base">
            {countOf(members.length, 'person', 'people')}, {countOf(workspace.videoCount, 'video').toLowerCase()}
          </p>
        </div>
        {room === 'open' && (
          <Button tone="cobalt" disabled={!invite} onClick={() => void copy()}>
            <LinkIcon />
            Copy invite link
          </Button>
        )}
        {room !== 'open' && isOwner && <MakeRoom room={room} />}
      </PageHeader>
      <Section title="People" text={isOwner ? ROOM_TEXTS[room] : `${ownerName} looks after this workspace.`}>
        <PeopleList
          workspace={workspace}
          members={members}
          viewerId={viewerId}
          isOwner={isOwner}
          onLeft={openNextWorkspace}
        />
      </Section>

      <Section title="Name" text={isOwner ? 'Everyone in the workspace sees it.' : `Only ${ownerName} can change it.`}>
        {isOwner ? (
          <NameForm key={workspace.id} initialName={workspace.name} />
        ) : (
          <p className="bg-fog rounded-[18px] px-5 py-4 text-base [overflow-wrap:anywhere]">{workspace.name}</p>
        )}
      </Section>
      {isOwner && (
        <Section title="Delete this workspace" text="Its videos and comments go too.">
          <DeleteWorkspace workspace={workspace} onDeleted={openNextWorkspace} />
        </Section>
      )}
    </div>
  )
}
