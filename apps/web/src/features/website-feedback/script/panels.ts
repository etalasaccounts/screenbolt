import type { SentComment } from './api.ts'
import { button, countOf, make, title } from './dom.ts'
import { icon } from './icons.ts'
import type { Draft } from './store.ts'

const STATUS = { new: 'Sent', doing: 'They’re on it', done: 'Fixed' }

function panel(
  label: string,
  head: HTMLElement,
  body: HTMLElement[],
  foot: (HTMLElement | null)[],
  onClose: () => void,
) {
  return make(
    'section',
    { class: 'card panel', attributes: { role: 'dialog', 'aria-label': label } },
    make(
      'div',
      { class: 'panel-head' },
      head,
      button({ class: 'round', label: 'Close', onClick: onClose }, icon('close')),
    ),
    make('div', { class: 'panel-body' }, ...body),
    make('div', { class: 'panel-foot' }, ...foot),
  )
}

export interface ReviewPanel {
  drafts: Draft[]
  name: string
  /** Set after someone tried to send without a name. */
  isNameMissing: boolean
  onName: (name: string) => void
  onOpen: (draft: Draft) => void
  onAddAnother: () => void
  onSend: () => void
  onClose: () => void
}

export function reviewPanel(options: ReviewPanel): HTMLElement {
  const { drafts, name, isNameMissing, onName, onOpen, onAddAnother, onSend, onClose } = options
  const pages = new Map<string, HTMLElement[]>()
  drafts.forEach((draft, index) => {
    const number = make('span', { class: 'number', attributes: { 'aria-hidden': 'true' } }, String(index + 1))
    const label = `Edit or delete comment ${index + 1}`
    const more = button({ look: 'plain', class: 'round', label, onClick: () => onOpen(draft) }, icon('dots'))
    const item = make('li', { class: 'item' }, number, make('p', {}, draft.body), more)
    pages.set(draft.pageTitle, [...(pages.get(draft.pageTitle) ?? []), item])
  })
  const lists = [...pages].flatMap(([page, items]) => [make('h3', {}, page), make('ul', {}, ...items)])

  const field = make('input', { attributes: { id: 'name', autocomplete: 'name', maxlength: '100' } })
  field.value = name
  field.addEventListener('input', () => onName(field.value))
  field.addEventListener('keydown', (event) => event.key === 'Enter' && onSend())
  if (isNameMissing) {
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', 'name-missing')
  }
  return panel(
    'Look over your comments',
    title('Ready', 'to send?'),
    [...lists, button({ look: 'plain', onClick: onAddAnother }, icon('plus'), 'Add another')],
    [
      make('label', { class: 'name-label', attributes: { for: 'name' } }, 'Your name'),
      field,
      isNameMissing
        ? make(
            'p',
            { class: 'wrong', attributes: { id: 'name-missing', role: 'alert' } },
            'Add a name, so they know who’s talking. No account.',
          )
        : null,
      make('p', { class: 'small' }, 'Screenshots, your browser and your screen size go with them.'),
      button({ look: 'cobalt', class: 'big', onClick: onSend }, `Send ${countOf(drafts.length, 'comment')}`),
    ],
    onClose,
  )
}

export function repliesPanel(options: {
  comments: SentComment[]
  onOpen: (comment: SentComment) => void
  onPoint: () => void
  onClose: () => void
}): HTMLElement {
  const { comments, onOpen, onPoint, onClose } = options
  const items = comments.map((comment) => {
    const unseen = comment.replies.some((reply) => !reply.isOwn && !reply.isSeen)
    const status = make('span', { class: `status ${comment.status}` }, unseen ? 'New reply' : STATUS[comment.status])
    return make(
      'li',
      {},
      make(
        'button',
        { class: 'item', attributes: { type: 'button' }, onClick: () => onOpen(comment) },
        comment.screenshotUrl && make('img', { class: 'shot', attributes: { src: comment.screenshotUrl, alt: '' } }),
        make('p', {}, comment.body, status),
      ),
    )
  })
  const empty = make(
    'div',
    { class: 'empty' },
    title('No comments', 'from you'),
    make('p', { class: 'text' }, 'They’ll be listed here once you send one.'),
  )
  return panel(
    'Your comments',
    title('Your', 'comments'),
    [items.length > 0 ? make('ul', {}, ...items) : empty],
    [button({ look: 'cobalt', class: 'big', onClick: onPoint }, icon('cursor'), 'Point at something')],
    onClose,
  )
}

const formatDay = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function formatLength(seconds: number | null): string {
  const total = Math.round(seconds ?? 0)
  return total ? `, ${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}` : ''
}

function message(options: { author: string; isOwn: boolean; date: string; body: string; video?: HTMLElement | null }) {
  const { author, isOwn, date, body, video = null } = options
  const head = make('div', { class: 'message-head' }, author, make('span', {}, formatDay(date)))
  return make('li', { class: `message ${isOwn ? '' : 'theirs'}` }, head, body, video)
}

export interface ThreadPanel {
  comment: SentComment
  origin: string
  /** What went wrong with the last answer. */
  problem: string | null
  onBack: () => void
  onClose: () => void
  onAnswer: (verdict: 'good' | 'not_yet') => void
  onReply: (body: string) => void
}

export function threadPanel(options: ThreadPanel): HTMLElement {
  const { comment, origin, problem, onBack, onClose, onAnswer, onReply } = options
  const replies = comment.replies.map(({ author, isOwn, createdAt, body, video }) => {
    const attributes = { href: `${origin}/watch/${video?.id}`, target: '_blank', rel: 'noopener' }
    const link = video && make('a', { attributes }, icon('play', 16), `Watch${formatLength(video.duration)}`)
    return message({ author: isOwn ? 'You' : author, isOwn, date: createdAt, body, video: link })
  })
  const isWaiting = comment.verdict === null && (comment.status === 'done' || replies.length > 0)

  const field = make('input', { attributes: { placeholder: 'Reply', 'aria-label': 'Reply', maxlength: '5000' } })
  const send = () => field.value.trim() && onReply(field.value.trim())
  field.addEventListener('keydown', (event) => event.key === 'Enter' && send())

  const heading =
    comment.status === 'done' && !comment.verdict
      ? title('They say', 'it’s fixed')
      : title(comment.body.slice(0, 90), '')
  heading.style.margin = '0 8px 14px'
  return panel(
    'One comment',
    button({ look: 'plain', onClick: onBack }, icon('back'), 'Your comments'),
    [
      heading,
      make('ul', {}, message({ author: 'You', isOwn: true, date: comment.createdAt, body: comment.body }), ...replies),
    ],
    [
      isWaiting
        ? make(
            'div',
            { class: 'row' },
            button({ look: 'leaf', class: 'grow', onClick: () => onAnswer('good') }, icon('check'), 'Looks good'),
            button({ class: 'grow', onClick: () => onAnswer('not_yet') }, 'Not yet'),
          )
        : null,
      problem ? make('p', { class: 'wrong', attributes: { role: 'alert' } }, problem) : null,
      make(
        'div',
        { class: 'answer' },
        field,
        button({ look: 'cobalt', class: 'round', label: 'Send', onClick: send }, icon('send')),
      ),
    ],
    onClose,
  )
}
