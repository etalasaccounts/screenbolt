import { Link } from '@tanstack/react-router'

import { Avatar } from '#/shared/ui/avatar.tsx'
import { CardIcon, DotsIcon, LogoutIcon, UserIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, menuItemStyle, useMenu } from '#/shared/ui/menu.tsx'

export function AccountMenu({
  user,
  onSignOut,
}: {
  user: { name: string; image: string | null }
  onSignOut: () => void
}) {
  const { isOpen, setOpen, ref } = useMenu()

  return (
    <div ref={ref} className="relative">
      {isOpen && (
        <MenuPanel className="inset-x-0 bottom-full mb-2">
          <Link to="/d/settings" onClick={() => setOpen(false)} className={menuItemStyle}>
            <UserIcon width={20} height={20} />
            Your account
          </Link>
          <Link to="/d/settings/billing" onClick={() => setOpen(false)} className={menuItemStyle}>
            <CardIcon width={20} height={20} />
            Your plan
          </Link>
          <MenuItem onClick={onSignOut}>
            <LogoutIcon width={20} height={20} />
            Log out
          </MenuItem>
        </MenuPanel>
      )}
      <button
        type="button"
        aria-label={`${user.name}, open your account menu`}
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
        className="hover:bg-mist flex min-h-[52px] w-full cursor-pointer items-center gap-[11px] rounded-full py-1 pr-3 pl-[7px] text-left transition-colors"
      >
        <Avatar name={user.name} image={user.image} className="size-[38px] text-sm" />
        <span className="min-w-0 flex-1 truncate text-[15px] leading-[1.3]">{user.name}</span>
        <DotsIcon className="flex-none" />
      </button>
    </div>
  )
}
