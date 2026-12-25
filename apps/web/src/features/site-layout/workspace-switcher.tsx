import { type FormEvent, useState } from 'react'

import { Avatar } from '#/shared/ui/avatar.tsx'
import { Button } from '#/shared/ui/button.tsx'
import { CheckIcon, PlusIcon, UpDownIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, useMenu } from '#/shared/ui/menu.tsx'
import { TextField } from '#/shared/ui/text-field.tsx'

interface Workspace {
  id: string
  name: string
}

export interface WorkspaceSwitcherProps {
  workspaces: Workspace[]
  activeWorkspace: Workspace
  /** Both open the other workspace when they are done. They report their own failure. */
  onSwitchWorkspace: (workspace: Workspace) => Promise<void>
  onCreateWorkspace: (name: string) => Promise<void>
}

export function WorkspaceSwitcher({
  workspaces,
  activeWorkspace,
  onSwitchWorkspace,
  onCreateWorkspace,
}: WorkspaceSwitcherProps) {
  const { isOpen, setOpen, ref } = useMenu()
  const [isNaming, setNaming] = useState(false)
  const [isBusy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    await action()
    setBusy(false)
    setOpen(false)
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (name) void run(() => onCreateWorkspace(name))
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Switch workspace, current: ${activeWorkspace.name}`}
        aria-expanded={isOpen}
        onClick={() => {
          setNaming(false)
          setOpen(!isOpen)
        }}
        className="bg-mist flex h-16 w-full cursor-pointer items-center gap-3 rounded-3xl pr-4 pl-3 text-left text-lg md:h-[54px] md:gap-[11px] md:rounded-[20px] md:pr-3.5 md:pl-2.5 md:text-base"
      >
        <Avatar
          name={activeWorkspace.name}
          tone="cobalt"
          className="size-10 text-[15px] md:size-[34px] md:text-[13px]"
        />
        <span className="min-w-0 flex-1 truncate">{activeWorkspace.name}</span>
        <UpDownIcon width={17} height={17} className="flex-none" />
      </button>

      {isOpen && (
        <MenuPanel className="inset-x-0 top-full mt-2 md:right-auto md:w-[280px]">
          {isNaming ? (
            <form onSubmit={create} className="p-1.5">
              <TextField label="What’s it called?" name="name" required maxLength={100} autoFocus />
              <p className="text-ash mx-[18px] mt-2 mb-4 text-[15px] leading-[1.45]">
                It starts empty. Your plan comes with you.
              </p>
              <Button type="submit" tone="cobalt" size="lg" disabled={isBusy} className="w-full">
                Create it
              </Button>
            </form>
          ) : (
            <>
              <div className="max-h-[50vh] overflow-y-auto">
                {workspaces.map((workspace) => {
                  const isActive = workspace.id === activeWorkspace.id
                  return (
                    <MenuItem
                      key={workspace.id}
                      disabled={isBusy}
                      aria-current={isActive || undefined}
                      onClick={() => (isActive ? setOpen(false) : void run(() => onSwitchWorkspace(workspace)))}
                    >
                      <Avatar name={workspace.name} tone={isActive ? 'cobalt' : 'sky'} className="size-8 text-xs" />
                      <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
                      {isActive && <CheckIcon width={19} height={19} className="text-cobalt flex-none" />}
                    </MenuItem>
                  )
                })}
              </div>
              <MenuItem disabled={isBusy} onClick={() => setNaming(true)}>
                <PlusIcon width={20} height={20} className="mx-1.5" />
                New workspace
              </MenuItem>
            </>
          )}
        </MenuPanel>
      )}
    </div>
  )
}
