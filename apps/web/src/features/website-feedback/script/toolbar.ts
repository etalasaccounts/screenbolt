import { button, countOf, make } from './dom.ts'
import { type IconName, icon } from './icons.ts'
import type { Point } from './store.ts'

export type Tool = 'comment' | 'draw' | 'blur' | 'links'

const TOOLS: { tool: Tool; icon: IconName; label: string; short?: string }[] = [
  { tool: 'comment', icon: 'comment', label: 'Comment' },
  { tool: 'draw', icon: 'draw', label: 'Draw' },
  { tool: 'blur', icon: 'blur', label: 'Blur' },
  { tool: 'links', icon: 'link', label: 'Open links', short: 'Links' },
]

interface State {
  tool: Tool
  /** How many comments are not sent yet. */
  count: number
  onPick: (tool: Tool) => void
  onReview: () => void
  onStop: () => void
}

/** The tools at the bottom of the page. The person can move them when they cover something. */
export class Toolbar {
  readonly element = make('div', { class: 'tools', attributes: { role: 'toolbar', 'aria-label': 'Feedback tools' } })
  #offset: Point = { x: 0, y: 0 }

  show({ tool: active, count, onPick, onReview, onStop }: State): void {
    const grip = make('span', { class: 'grip', attributes: { 'aria-hidden': 'true' } }, '⠿')
    const head = make(
      'div',
      { class: 'tools-head' },
      grip,
      make('span', { class: 'grow', attributes: { role: 'status' } }, 'You’re leaving feedback'),
      count > 0 && button({ look: 'white', class: 'review', onClick: onReview }, `Review ${count}`),
      button({ look: 'plain', class: 'round', label: 'Stop leaving feedback', onClick: onStop }, icon('close')),
    )
    head.addEventListener('pointerdown', this.#startMove)

    const row = make('div', { class: 'tools-row' })
    for (const { tool, icon: name, label, short } of TOOLS) {
      if (tool === 'links') row.append(make('span', { class: 'line' }))
      const text = short ? [make('span', { class: 'long' }, label), make('span', { class: 'short' }, short)] : [label]
      const attributes = { type: 'button', 'aria-pressed': String(tool === active), 'aria-label': label }
      row.append(make('button', { class: 'tool', attributes, onClick: () => onPick(tool) }, icon(name, 19), ...text))
    }
    if (count > 0) {
      const review = button({ look: 'cobalt', onClick: onReview }, `Review ${count}`)
      review.setAttribute('aria-label', `Review ${countOf(count, 'comment')}`)
      row.append(make('span', { class: 'line' }), review)
    }
    this.element.replaceChildren(head, row)
  }

  focus(): void {
    this.element.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  }

  #startMove = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest('button')) return
    const from = { x: event.clientX - this.#offset.x, y: event.clientY - this.#offset.y }
    const move = (next: PointerEvent) => {
      const box = this.element.getBoundingClientRect()
      const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value))
      this.#offset = {
        x: limit(next.clientX - from.x, (innerWidth - box.width) / 2),
        y: Math.min(0, Math.max(box.height + 56 - innerHeight, next.clientY - from.y)),
      }
      this.element.style.transform = `translate(calc(-50% + ${this.#offset.x}px), ${this.#offset.y}px)`
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', () => removeEventListener('pointermove', move), { once: true })
  }
}
