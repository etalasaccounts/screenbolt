type Child = Node | string | null | false | undefined

interface Options {
  class?: string | undefined
  /** Text, names and states for assistive technology, such as `aria-label`. */
  attributes?: Record<string, string | boolean | undefined>
  onClick?: ((event: MouseEvent) => void) | undefined
}

/**
 * Makes an element. Everything a person wrote goes in as text, never as HTML.
 * A plain function instead of React, which is ten times the size of this script.
 */
export function make<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  { class: className, attributes = {}, onClick }: Options = {},
  ...children: Child[]
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag)
  if (className) element.className = className
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== false) element.setAttribute(name, value === true ? '' : value)
  }
  if (onClick) element.addEventListener('click', onClick as EventListener)
  element.append(...children.filter((child) => child !== null && child !== undefined && child !== false))
  return element
}

interface ButtonOptions {
  look?: 'cobalt' | 'leaf' | 'fog' | 'white' | 'plain' | 'danger' | 'danger-plain'
  class?: string
  label?: string
  isDisabled?: boolean
  onClick: () => void
}

export function button(
  { look = 'fog', class: className = '', label, isDisabled, onClick }: ButtonOptions,
  ...children: Child[]
): HTMLButtonElement {
  const attributes = { type: 'button', 'aria-label': label, disabled: isDisabled ?? false }
  return make('button', { class: `button ${look} ${className}`, attributes, onClick }, ...children)
}

/** A heading in two voices: the last words are in italics. */
export function title(lead: string, stressed: string): HTMLHeadingElement {
  return make('h2', { class: 'title' }, lead, stressed && ' ', stressed && make('em', {}, stressed))
}

export const countOf = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
