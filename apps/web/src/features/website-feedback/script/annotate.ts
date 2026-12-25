import { button, make } from './dom.ts'
import { icon } from './icons.ts'
import { describeElement, findElement, placePin, readPageKey, readPageName, readView } from './page.ts'
import type { Marks } from './screenshot.ts'
import type { Area, Draft, Point } from './store.ts'
import { type Tool, Toolbar } from './toolbar.ts'

/** What the visitor pointed at, before they wrote about it. */
export interface Target extends Marks {
  selector: string | null
  /** The green box around it, in the window. Null for a drawing or the whole page. */
  box: DOMRect | null
  spot: Point
  spotInElement: Point | null
}

interface Actions {
  onTarget: (target: Target) => void
  onOpenPin: (draft: Draft) => void
  onBlur: (area: Area) => void
  onReview: () => void
  onStop: () => void
}

const TIPS = { comment: 'Click to comment', draw: 'Draw on the page', blur: 'Drag over anything private' }
const isTouch = () => matchMedia('(pointer: coarse)').matches
const SVG = 'http://www.w3.org/2000/svg'
/** A shorter drag is a click that slipped. */
const MIN_DRAG = 8

const toPage = (point: Point): Point => ({ x: point.x + scrollX, y: point.y + scrollY })

function setBox(element: HTMLElement, { x, y, width, height }: Area, padding = 0): void {
  element.style.left = `${x - padding}px`
  element.style.top = `${y - padding}px`
  element.style.width = `${width + 2 * padding}px`
  element.style.height = `${height + 2 * padding}px`
}

function areaBetween(one: Point, other: Point): Area {
  return {
    x: Math.min(one.x, other.x),
    y: Math.min(one.y, other.y),
    width: Math.abs(one.x - other.x),
    height: Math.abs(one.y - other.y),
  }
}

/** Everything that lies over the page while someone leaves feedback: the frame, the pins, the drawing and the tools. */
export class Annotator {
  readonly element = make('div')
  #host: Element
  #actions: Actions
  #tool: Tool = 'comment'
  #drafts: Draft[] = []
  #target: Target | null = null
  #blurs: Area[] = []
  #layer = make('div', { class: 'layer', attributes: { tabindex: '0', role: 'button' } })
  #outline = make('div', { class: 'outline' })
  #tip = make('div', { class: 'tip', attributes: { 'aria-hidden': 'true' } })
  #marks = make('div')
  #strokes = document.createElementNS(SVG, 'svg')
  #toolbar = new Toolbar()
  #drag: { from: Point; points: Point[] } | null = null

  constructor(host: Element, actions: Actions) {
    this.#host = host
    this.#actions = actions
    this.#strokes.setAttribute('class', 'strokes')
    this.element.append(this.#layer, make('div', { class: 'frame' }), this.#outline, this.#strokes, this.#marks)
    this.element.append(this.#tip, this.#toolbar.element)
    this.#layer.setAttribute(
      'aria-label',
      'Click something to comment on it. Press Enter to comment on the whole page.',
    )
    this.#layer.addEventListener('pointerdown', this.#start)
    this.#layer.addEventListener('pointermove', this.#move)
    this.#layer.addEventListener('pointerup', this.#end)
    this.#layer.addEventListener('pointercancel', this.#cancel)
    this.#layer.addEventListener('pointerleave', () => this.#hideHints())
    this.#layer.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && this.#tool === 'comment') this.#actions.onTarget(this.#wholePage())
    })
  }

  start(): void {
    addEventListener('scroll', this.#place, { capture: true, passive: true })
    addEventListener('resize', this.#place)
    this.#drawTools()
    this.#place()
  }

  stop(): void {
    removeEventListener('scroll', this.#place, { capture: true })
    removeEventListener('resize', this.#place)
    this.element.remove()
  }

  /** Another page opened, without loading the website again. */
  forgetMarks(): void {
    this.#blurs = []
    this.#place()
  }

  show(drafts: Draft[], target: Target | null): void {
    this.#drafts = drafts
    this.#target = target
    this.#hideHints()
    this.#drawTools()
    this.#place()
  }

  focus(): void {
    this.#layer.focus({ preventScroll: true })
  }

  #drawTools(): void {
    this.#layer.style.display = this.#tool === 'links' ? 'none' : ''
    this.#layer.classList.toggle('dragging', this.#tool === 'draw' || this.#tool === 'blur')
    const { onReview, onStop } = this.#actions
    this.#toolbar.show({
      tool: this.#tool,
      count: this.#drafts.length,
      onPick: (tool) => this.#pick(tool),
      onReview,
      onStop,
    })
  }

  #pick(tool: Tool): void {
    this.#tool = tool
    this.#hideHints()
    this.#drawTools()
    this.#toolbar.focus()
    if (tool !== 'links' && isTouch()) this.#showTip({ x: innerWidth / 2 - 90, y: innerHeight - 190 })
  }

  #start = (event: PointerEvent) => {
    if (event.button !== 0) return
    const point = { x: event.clientX, y: event.clientY }
    this.#drag = { from: point, points: [toPage(point)] }
    if (this.#tool !== 'comment') this.#layer.setPointerCapture(event.pointerId)
  }

  #move = (event: PointerEvent) => {
    const point = { x: event.clientX, y: event.clientY }
    if (event.pointerType === 'mouse') this.#showTip({ x: point.x + 18, y: point.y + 18 })
    if (this.#tool === 'comment' && !this.#target && event.pointerType === 'mouse')
      this.#showOutline(findElement(point, this.#host))
    if (!this.#drag) return
    if (this.#tool === 'draw') {
      this.#drag.points.push(toPage(point))
      this.#place()
    }
    if (this.#tool === 'blur') setBox(this.#outline, areaBetween(this.#drag.from, point))
    this.#outline.hidden = this.#tool === 'draw' || (this.#tool === 'comment' && this.#outline.hidden)
  }

  #end = (event: PointerEvent) => {
    const drag = this.#drag
    this.#drag = null
    if (!drag) return
    const point = { x: event.clientX, y: event.clientY }
    if (this.#tool === 'comment') return this.#actions.onTarget(this.#pointAt(point))

    const area = areaBetween(drag.from, point)
    if (this.#tool === 'blur') {
      if (area.width < MIN_DRAG || area.height < MIN_DRAG) return this.#hideHints()
      const onPage = { ...area, ...toPage(area) }
      this.#blurs.push(onPage)
      this.#hideHints()
      this.#place()
      return this.#actions.onBlur(onPage)
    }
    const strokes = [...(this.#target?.strokes ?? []), drag.points]
    if (drag.points.length > 2) this.#actions.onTarget(this.#pointAtDrawing(strokes))
    else this.#place()
  }

  #cancel = () => {
    this.#drag = null
    this.#hideHints()
    this.#place()
  }

  #pointAt(point: Point): Target {
    const element = findElement(point, this.#host)
    if (!element) return { ...this.#wholePage(), spot: toPage(point) }
    const box = element.getBoundingClientRect()
    return {
      selector: describeElement(element),
      box,
      spot: toPage(point),
      spotInElement: { x: (point.x - box.x) / (box.width || 1), y: (point.y - box.y) / (box.height || 1) },
      strokes: [],
      blurs: this.#blurs,
    }
  }

  #pointAtDrawing(strokes: Point[][]): Target {
    const points = strokes.flat()
    const left = Math.min(...points.map(({ x }) => x))
    const right = Math.max(...points.map(({ x }) => x))
    const top = Math.min(...points.map(({ y }) => y))
    const bottom = Math.max(...points.map(({ y }) => y))
    const middle = { x: (left + right) / 2 - scrollX, y: (top + bottom) / 2 - scrollY }
    const element = findElement(middle, this.#host)
    const selector = element && describeElement(element)
    return { selector, box: null, spot: { x: right, y: top }, spotInElement: null, strokes, blurs: this.#blurs }
  }

  #wholePage(): Target {
    const spot = toPage({ x: innerWidth / 2, y: innerHeight / 2 })
    return { selector: null, box: null, spot, spotInElement: null, strokes: [], blurs: this.#blurs }
  }

  #showOutline(element: Element | null): void {
    this.#outline.hidden = !element
    if (element) setBox(this.#outline, element.getBoundingClientRect(), 8)
  }

  #showTip({ x, y }: Point): void {
    if (this.#tool === 'links' || this.#target) return
    this.#tip.hidden = false
    this.#tip.textContent = this.#tool === 'comment' && isTouch() ? 'Tap what you mean' : TIPS[this.#tool]
    this.#tip.style.left = `${Math.min(x, innerWidth - 230)}px`
    this.#tip.style.top = `${Math.min(y, innerHeight - 50)}px`
  }

  #hideHints(): void {
    this.#tip.hidden = true
    this.#outline.hidden = !this.#target?.box
  }

  /** Puts every mark where its part of the page is now. */
  #place = () => {
    const target = this.#target
    if (target?.box) {
      const element = target.selector && document.querySelector(target.selector)
      setBox(this.#outline, element ? element.getBoundingClientRect() : target.box, 8)
    }
    const key = readPageKey()
    const pins = this.#drafts
      .map((draft, index) => ({ draft, number: index + 1 }))
      .filter(({ draft }) => readPageKey(draft.pageUrl) === key)
      .map(({ draft, number }) => this.#makePin(placePin(draft), number, () => this.#actions.onOpenPin(draft)))
    if (target) pins.push(this.#makePin(placePin(target), this.#drafts.length + 1))

    const blurred = this.#blurs.map((area) => {
      const remove = () => {
        this.#blurs = this.#blurs.filter((other) => other !== area)
        this.#place()
      }
      const box = make(
        'div',
        { class: 'blurred' },
        button({ look: 'white', class: 'round', label: 'Remove the blur', onClick: remove }, icon('close')),
      )
      setBox(box, { ...area, x: area.x - scrollX, y: area.y - scrollY })
      return box
    })
    this.#marks.replaceChildren(...blurred, ...pins)

    const live = this.#tool === 'draw' && this.#drag ? [this.#drag.points] : []
    this.#strokes.replaceChildren(...[...(target?.strokes ?? []), ...live].map(drawStroke))
  }

  #makePin({ x, y }: Point, number: number, onClick?: () => void): HTMLElement {
    const attributes = { type: 'button', 'aria-label': `Comment ${number}${onClick ? ', open' : ''}` }
    const pin = make('button', { class: 'pin', attributes, onClick }, String(number))
    pin.style.left = `${x}px`
    pin.style.top = `${y}px`
    return pin
  }
}

function drawStroke(points: Point[]): SVGPathElement {
  const path = document.createElementNS(SVG, 'path')
  path.setAttribute('d', `M${points.map(({ x, y }) => `${x - scrollX} ${y - scrollY}`).join('L')}`)
  return path
}

/** Everything about a new comment except its words. */
export function describeTarget(target: Target): Omit<Draft, 'id' | 'body' | 'screenshot' | 'device' | 'createdAt'> {
  const view = readView()
  const fraction = (value: number) => Math.max(0, Math.min(1, value))
  return {
    pageUrl: location.href.slice(0, 2000),
    pageTitle: readPageName(),
    selector: target.selector,
    spot: target.spot,
    spotInElement: target.spotInElement,
    pinX: fraction((target.spot.x - view.x) / view.width),
    pinY: fraction((target.spot.y - view.y) / view.height),
    view,
  }
}
