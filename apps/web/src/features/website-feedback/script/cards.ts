import { button, countOf, make, title } from './dom.ts'
import { icon } from './icons.ts'
import type { Point } from './store.ts'

const CARD_WIDTH = 360
const CARD_HEIGHT = 210
const GAP = 16

/** Beside the pin, on the side with room. A phone puts the card at the bottom instead. */
export function placeCard(card: HTMLElement, pin: Point): void {
  const hasRoomRight = pin.x + 44 + GAP + CARD_WIDTH < innerWidth
  const left = hasRoomRight ? pin.x + 44 + GAP : pin.x - GAP - CARD_WIDTH
  card.style.left = `${Math.max(GAP, Math.min(left, innerWidth - CARD_WIDTH - GAP))}px`
  card.style.top = `${Math.max(GAP, Math.min(pin.y - 44, innerHeight - CARD_HEIGHT - 120))}px`
}

export interface WriteCard {
  number: number
  text: string
  /** Taking the picture, or it failed and the comment can go without it. */
  phase: 'writing' | 'busy' | 'no-screenshot'
  addLabel?: string
  onInput: (text: string) => void
  onAdd: () => void
  onCancel: () => void
}

export function writeCard({ number, text, phase, addLabel = 'Add', onInput, onAdd, onCancel }: WriteCard): HTMLElement {
  const field = make('textarea', { attributes: { rows: '3', maxlength: '5000', placeholder: 'What should change?' } })
  field.setAttribute('aria-label', 'What should change?')
  field.value = text
  field.readOnly = phase === 'busy'
  const add = button(
    { look: 'cobalt', isDisabled: !text.trim(), onClick: onAdd },
    phase === 'no-screenshot' ? 'Add without it' : addLabel,
  )
  field.addEventListener('input', () => {
    add.disabled = !field.value.trim()
    onInput(field.value)
  })
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && field.value.trim() && phase !== 'busy') onAdd()
  })
  return make(
    'section',
    { class: 'card write', attributes: { role: 'dialog', 'aria-label': `Comment ${number}` } },
    field,
    phase === 'no-screenshot' &&
      notice('We couldn’t take a picture of this page. They’ll still see where you pointed.'),
    make(
      'div',
      { class: 'row' },
      phase === 'busy'
        ? make('span', { class: 'busy', attributes: { role: 'status' } }, 'Taking the screenshot')
        : make('div', { class: 'row' }, button({ look: 'plain', onClick: onCancel }, 'Cancel'), add),
    ),
  )
}

function notice(text: string): HTMLElement {
  return make('div', { class: 'notice', attributes: { role: 'status' } }, icon('info', 20), make('div', {}, text))
}

export function pinCard(options: { number: number; body: string; onEdit: () => void; onDelete: () => void }) {
  const { number, body, onEdit, onDelete } = options
  return make(
    'section',
    { class: 'card write pin-card', attributes: { role: 'dialog', 'aria-label': `Comment ${number}` } },
    make('p', {}, body),
    make('p', { class: 'text' }, 'Not sent yet'),
    make(
      'div',
      { class: 'row' },
      button({ class: 'grow', onClick: onEdit }, icon('draw'), 'Edit'),
      button({ look: 'danger-plain', class: 'grow', onClick: onDelete }, icon('trash'), 'Delete'),
    ),
  )
}

export interface Choice {
  look: 'cobalt' | 'fog' | 'danger' | 'danger-plain'
  label: string
  onClick: () => void
}

/** A short text in the middle, with what the visitor can do next. */
export function dialog(lead: string, stressed: string, text: string, choices: Choice[]): HTMLElement {
  return make(
    'div',
    {},
    make('div', { class: 'shade' }),
    make(
      'section',
      { class: 'card dialog', attributes: { role: 'alertdialog', 'aria-label': `${lead} ${stressed}` } },
      title(lead, stressed),
      make('p', { class: 'text' }, text),
      make(
        'div',
        { class: 'stack' },
        ...choices.map(({ look, label, onClick }) => button({ look, class: 'big', onClick }, label)),
      ),
    ),
  )
}

export function sendingDialog(done: number, total: number): HTMLElement {
  const card = dialog('Sending', countOf(total, 'comment'), 'Keep this page open for a moment.', [])
  const progress = make('span', { class: 'busy', attributes: { role: 'status' } }, `${done} of ${total}`)
  card.querySelector('.stack')?.append(progress)
  return card
}

/** The button at the edge of the website. `count` is what waits for the visitor. */
export function tab(count: number, label: string, onClick: () => void): HTMLElement {
  return make(
    'button',
    { class: 'tab', attributes: { type: 'button', 'aria-label': label }, onClick },
    icon('logo', 32),
    count > 0 && make('span', { class: 'badge', attributes: { 'aria-hidden': 'true' } }, String(count)),
  )
}

/** A card next to the button. */
export function hint(
  text: string,
  options: { detail?: string; isDone?: boolean; choices?: Choice[]; onClose?: () => void },
) {
  const { detail, isDone, choices = [], onClose } = options
  return make(
    'div',
    { class: `card hint ${choices.length > 0 ? 'tall' : ''}`, attributes: { role: 'status' } },
    isDone && make('span', { class: 'round-check' }, icon('check', 24)),
    make('div', {}, make('p', {}, text), detail && make('p', { class: 'text' }, detail)),
    onClose && button({ class: 'round', label: 'Close', onClick: onClose }, icon('close')),
    choices.length > 0 &&
      make(
        'div',
        { class: 'row' },
        ...choices.map(({ look, label, onClick }) => button({ look, class: 'grow', onClick }, label)),
      ),
  )
}
