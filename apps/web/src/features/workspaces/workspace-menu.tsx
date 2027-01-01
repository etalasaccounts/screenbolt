import { useState } from 'react'

import { Button } from '#/shared/ui/button.tsx'
import { DotsIcon, PenIcon, TrashIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, useMenu } from '#/shared/ui/menu.tsx'
import { DeleteWorkspaceDialog } from './delete-workspace.tsx'
import { NameForm } from './name-form.tsx'

interface WorkspaceMenuProps {
  workspace: { id: string; name: string; videoCount: number }
  onDeleted: () => Promise<void>
}

/** What the sections Name and Delete do on the page of a team. */
export function WorkspaceMenu({ workspace, onDeleted }: WorkspaceMenuProps) {
  const { button, panel, close } = useMenu()
  const [isNaming, setNaming] = useState(false)
  const [isDeleting, setDeleting] = useState(false)

  return (
    <>
      <Button
        tone="plain"
        size="icon"
        aria-label={`Actions for ${workspace.name}`}
        {...button}
        // Only on the way in. On the way out, the form would change into the list while it fades.
        onClick={() => panel.isOpen || setNaming(false)}
      >
        <DotsIcon />
      </Button>
      <MenuPanel {...panel} className="w-[280px]">
        {isNaming ? (
          <div className="p-1.5">
            <NameForm initialName={workspace.name} autoFocus onSaved={close} />
          </div>
        ) : (
          <>
            <MenuItem onClick={() => setNaming(true)}>
              <PenIcon width={20} height={20} />
              Rename workspace
            </MenuItem>
            <MenuItem
              isDanger
              onClick={() => {
                close()
                setDeleting(true)
              }}
            >
              <TrashIcon width={20} height={20} />
              Delete workspace
            </MenuItem>
          </>
        )}
      </MenuPanel>
      <DeleteWorkspaceDialog
        workspace={workspace}
        isOpen={isDeleting}
        onClose={() => setDeleting(false)}
        onDeleted={onDeleted}
      />
    </>
  )
}
