import dropboxLogo from '#/shared/ui/art/dropbox.svg'
import driveLogo from '#/shared/ui/art/google-drive.svg'
import { Button } from '#/shared/ui/button.tsx'
import { DotsIcon, LinkIcon, PenIcon, TrashIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, useMenu } from '#/shared/ui/menu.tsx'

interface VideoMenuProps {
  title: string
  isOwner: boolean
  onCopyLink: () => void
  onRename: () => void
  onSaveTo: (provider: 'drive' | 'dropbox') => void
  onDelete: () => void
}

export function VideoMenu({ title, isOwner, onCopyLink, onRename, onSaveTo, onDelete }: VideoMenuProps) {
  const { button, panel, close } = useMenu()

  function choose(action: () => void) {
    close()
    action()
  }

  return (
    <div className="-mt-2">
      <Button tone="plain" size="icon" aria-label={`Actions for ${title}`} {...button}>
        <DotsIcon />
      </Button>
      <MenuPanel {...panel} className="w-[240px]">
        <MenuItem onClick={() => choose(onCopyLink)}>
          <LinkIcon width={20} height={20} />
          Copy link
        </MenuItem>
        {isOwner && (
          <>
            <MenuItem onClick={() => choose(onRename)}>
              <PenIcon width={20} height={20} />
              Rename
            </MenuItem>
            <MenuItem onClick={() => choose(() => onSaveTo('drive'))}>
              <img src={driveLogo} alt="" className="w-5" />
              Save to Drive
            </MenuItem>
            <MenuItem onClick={() => choose(() => onSaveTo('dropbox'))}>
              <img src={dropboxLogo} alt="" className="w-5" />
              Save to Dropbox
            </MenuItem>
            <MenuItem isDanger onClick={() => choose(onDelete)}>
              <TrashIcon width={20} height={20} />
              Delete
            </MenuItem>
          </>
        )}
      </MenuPanel>
    </div>
  )
}
