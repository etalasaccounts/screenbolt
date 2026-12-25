import type { Area, Draft, Point } from './store.ts'

/** The part of the page that is in view. */
export const readView = (): Area => ({ x: scrollX, y: scrollY, width: innerWidth, height: innerHeight })

/** What tells two pages apart. Leaves out our own parameter, and the part after #. */
export function readPageKey(address = location.href): string {
  const url = new URL(address)
  url.searchParams.delete('feedback')
  return `${url.origin}${url.pathname}${url.search}`
}

/** "Cabins", from a title such as "Cabins | Harbor & Pine". */
export function readPageName(): string {
  const isHome = location.pathname === '/'
  const name = document.title.split(/\s[|–—·-]\s/)[0]?.trim()
  return (isHome ? 'Home' : name || location.pathname).slice(0, 200)
}

/** The element of the website under a point of the window, below everything that we draw. */
export function findElement(point: Point, host: Element): Element | null {
  const found = document.elementsFromPoint(point.x, point.y).find((element) => element !== host)
  return found && found !== document.documentElement && found !== document.body ? found : null
}

/** A selector that finds this element again, such as "#prices > div:nth-of-type(2) > a:nth-of-type(1)". */
export function describeElement(element: Element): string | null {
  const steps: string[] = []
  for (let current: Element | null = element; current && current !== document.body; current = current.parentElement) {
    if (current.id && document.querySelectorAll(`#${CSS.escape(current.id)}`).length === 1) {
      steps.unshift(`#${CSS.escape(current.id)}`)
      break
    }
    const { localName, parentElement } = current
    const twins = [...(parentElement?.children ?? [])].filter((sibling) => sibling.localName === localName)
    const step = CSS.escape(localName)
    steps.unshift(twins.length > 1 ? `${step}:nth-of-type(${twins.indexOf(current) + 1})` : step)
  }
  const selector = steps.join(' > ')
  return selector.length <= 1000 ? selector : null
}

/** Where a pin stands in the window now. It follows its element when the page changes. */
export function placePin({ selector, spot, spotInElement }: Pick<Draft, 'selector' | 'spot' | 'spotInElement'>): Point {
  const box = selector && spotInElement ? document.querySelector(selector)?.getBoundingClientRect() : undefined
  if (box?.width && spotInElement) {
    return { x: box.x + box.width * spotInElement.x, y: box.y + box.height * spotInElement.y }
  }
  return { x: spot.x - scrollX, y: spot.y - scrollY }
}
