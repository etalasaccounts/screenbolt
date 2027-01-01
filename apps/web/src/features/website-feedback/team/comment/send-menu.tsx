import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import githubLogo from '#/shared/ui/art/github.svg'
import linearLogo from '#/shared/ui/art/linear.svg'
import { Button } from '#/shared/ui/button.tsx'
import { LinkIcon } from '#/shared/ui/icons.tsx'
import { MenuItem, MenuPanel, menuItemStyle, useMenu } from '#/shared/ui/menu.tsx'
import type { FeedbackComment } from '../../types.ts'
import { ChevronDownIcon, MailIcon, SendIcon } from '../icons.tsx'
import { copyText } from '../websites/copy-text.ts'
import { describeComment, makeSendAddresses } from './send-targets.ts'

interface SendMenuProps {
  comment: FeedbackComment
  /** Where issues for this website go. Null when the team has not chosen a repository. */
  githubRepository: string | null
}

/** Opens the comment as a filled-in issue or email, in the tool that the team already uses. */
export function SendMenu({ comment, githubRepository }: SendMenuProps) {
  const { button, panel, close } = useMenu()
  const link = `${window.location.origin}/d/feedback/${comment.id}`
  const addresses = makeSendAddresses(comment, link)

  return (
    <>
      <Button {...button}>
        <SendIcon />
        Send to
        <ChevronDownIcon width={15} height={15} />
      </Button>
      <MenuPanel {...panel} className="mr-2 ml-0 w-64 [position-area:bottom_span-right]">
        {githubRepository && (
          <OutsideLink href={addresses.github(githubRepository)} onClick={close}>
            <Logo src={githubLogo} />
            GitHub issue
          </OutsideLink>
        )}
        {!githubRepository && !comment.website.isRemoved && (
          <Link to="/d/feedback/websites/$id" params={{ id: comment.website.id }} className={menuItemStyle}>
            <Logo src={githubLogo} />
            Set up GitHub
          </Link>
        )}
        <OutsideLink href={addresses.linear} onClick={close}>
          <Logo src={linearLogo} />
          Linear issue
        </OutsideLink>
        <a href={addresses.email} onClick={close} className={menuItemStyle}>
          <MailIcon />
          Email
        </a>
        <MenuItem
          onClick={() => {
            close()
            void copyText(describeComment(comment, link), 'Comment')
          }}
        >
          <LinkIcon />
          Copy for another tool
        </MenuItem>
      </MenuPanel>
    </>
  )
}

function OutsideLink({ href, onClick, children }: { href: string; onClick: () => void; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={menuItemStyle}>
      {children}
    </a>
  )
}

/** The logos are white, for the photos on the landing page. */
function Logo({ src }: { src: string }) {
  return <img src={src} alt="" className="size-[18px] brightness-0" />
}
