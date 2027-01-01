import { Button } from '#/shared/ui/button.tsx'
import { LinkIcon } from '#/shared/ui/icons.tsx'
import type { Website } from '../../types.ts'
import { useWebsiteActions } from '../use-websites.ts'
import { copyText } from './copy-text.ts'
import { makeClientLink } from './embed-code.ts'

const choices = [
  { value: 'everyone', title: 'Everyone who opens the website', text: 'Best for a staging site.' },
  { value: 'link', title: 'Only people with your link', text: 'Best for a live site. Visitors see nothing.' },
] as const

export function AudienceForm({ website }: { website: Website }) {
  const { update } = useWebsiteActions(website.id)
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">Who sees the button</legend>
      {choices.map(({ value, title, text }) => (
        <div
          key={value}
          className="bg-fog hover:bg-mist flex min-h-[72px] flex-wrap items-center gap-3 rounded-3xl py-3 pr-3.5 pl-5 transition-colors"
        >
          <label className="flex min-w-0 flex-[1_1_220px] cursor-pointer items-center gap-3.5 text-[17px] leading-[1.3]">
            <input
              type="radio"
              name="audience"
              checked={website.audience === value}
              onChange={() => void update({ audience: value })}
              className="accent-cobalt size-[22px] flex-none"
            />
            <span>
              {title}
              <span className="text-ash mt-0.5 block text-sm leading-[1.4]">{text}</span>
            </span>
          </label>
          {value === 'link' && website.audience === 'link' && (
            <Button tone="white" onClick={() => void copyText(makeClientLink(website.host), 'Link')}>
              <LinkIcon />
              Copy link
            </Button>
          )}
        </div>
      ))}
    </fieldset>
  )
}
