import type { FeedbackComment } from '../../types.ts'

/** Servers refuse long addresses, so this is the most that the text of a comment takes in one. */
const MAX_ENCODED_LENGTH = 4000
const MAX_TITLE_LENGTH = 80

type SentComment = Pick<FeedbackComment, 'body' | 'author' | 'pageUrl' | 'browser' | 'screen' | 'website'>

function makeTitle({ body }: SentComment): string {
  const letters = Array.from(body.replace(/\s+/g, ' ').trim())
  return letters.length > MAX_TITLE_LENGTH ? `${letters.slice(0, MAX_TITLE_LENGTH - 1).join('')}…` : letters.join('')
}

/** What someone needs to work on the comment, without a login for Screenbolt. */
export function describeComment(comment: SentComment, link: string, body = comment.body): string {
  const { author, website, pageUrl, browser, screen } = comment
  return [
    body,
    '',
    `From: ${author}, on ${website.name}`,
    `Page: ${pageUrl}`,
    `Browser: ${browser}, ${screen.width} × ${screen.height}`,
    `Screenshot and replies: ${link}`,
  ].join('\n')
}

function shorten(text: string): string {
  let length = 0
  let kept = ''
  for (const letter of text.toWellFormed()) {
    length += encodeURIComponent(letter).length
    if (length > MAX_ENCODED_LENGTH) return `${kept}…`
    kept += letter
  }
  return kept
}

/** `encodeURIComponent` and not `URLSearchParams`, because email apps show the "+" that it writes for a space. */
function makeAddress(start: string, fields: Record<string, string>): string {
  const query = Object.entries(fields).map(([name, value]) => `${name}=${encodeURIComponent(value.toWellFormed())}`)
  return `${start}?${query.join('&')}`
}

/** Addresses that open a filled-in issue or email. The person checks it there and sends it from their own account. */
export function makeSendAddresses(comment: SentComment, link: string) {
  const title = makeTitle(comment)
  const text = describeComment(comment, link, shorten(comment.body))
  return {
    github: (repository: string) => makeAddress(`https://github.com/${repository}/issues/new`, { title, body: text }),
    linear: makeAddress('https://linear.app/new', { title, description: text }),
    email: makeAddress('mailto:', {
      subject: `${comment.website.name}: ${title}`,
      body: text.replaceAll('\n', '\r\n'),
    }),
  }
}
