import { Annotator, describeTarget, type Target } from './annotate.ts'
import { type Connection, RequestError, type SentComment } from './api.ts'
import { readBrowserName } from './browser-name.ts'
import { type Choice, dialog, hint, pinCard, placeCard, sendingDialog, tab, writeCard } from './cards.ts'
import { countOf } from './dom.ts'
import { placePin, readPageKey, readPageName } from './page.ts'
import { reviewPanel } from './panels.ts'
import { ReplyDesk } from './reply-desk.ts'
import { blurScreenshot, takeScreenshot } from './screenshot.ts'
import { type Area, type Draft, type Memory, makeId, drafts as saved } from './store.ts'

interface Setup {
  /** The element on the website that holds everything we draw. */
  host: HTMLElement
  root: HTMLElement
  origin: string
  api: Connection
  memory: Memory
}

/** The feedback button on one website, and all that opens from it. */
export class FeedbackApp {
  #setup: Setup
  #drafts: Draft[] = []
  #comments: SentComment[] = []
  #annotator: Annotator | null = null
  #page = readPageKey()
  #watcher: ReturnType<typeof setInterval> | undefined

  constructor(setup: Setup) {
    this.#setup = setup
  }

  async start(): Promise<void> {
    const { api, memory } = this.#setup
    this.#drafts = await saved.list()
    if (memory.get('token')) this.#comments = await api.listComments().catch(() => [])
    addEventListener('online', () => this.#sendWaiting())

    if (memory.get('mode') && this.#drafts.length > 0) return this.#resume()
    if (memory.get('waiting') && this.#drafts.length > 0 && navigator.onLine) return this.#send()
    this.#showButton()
  }

  // The button ----------------------------------------------------------------

  /** Shows one thing over the website, and nothing else. */
  #show(...elements: HTMLElement[]): void {
    this.#setup.root.replaceChildren(...elements)
  }

  #showButton(card?: HTMLElement): void {
    const answered = this.#comments.filter(({ replies }) => replies.some((reply) => !reply.isOwn && !reply.isSeen))
    const count = this.#drafts.length || answered.length
    const label = this.#drafts.length > 0 ? `Leave feedback, ${count} not sent` : 'Leave feedback'
    const button = tab(count, label, () => this.#openButton())
    this.#show(button, ...[card ?? this.#makeHint(answered)].filter((element) => element !== null))
  }

  #makeHint(answered: SentComment[]): HTMLElement | null {
    const { memory } = this.#setup
    if (this.#drafts.length > 0) {
      const choices: Choice[] = [
        { look: 'cobalt', label: 'Carry on', onClick: () => this.#annotate() },
        { look: 'fog', label: 'Send', onClick: () => this.#review() },
      ]
      const isOne = this.#drafts.length === 1
      const text = `${countOf(this.#drafts.length, 'comment')} ${isOne ? 'isn’t' : 'aren’t'} sent yet`
      return hint(text, { detail: 'Pick up where you stopped.', choices })
    }
    const [first] = answered
    if (first) {
      const reply = first.replies.findLast(({ isOwn, isSeen }) => !isOwn && !isSeen)
      const choices: Choice[] = [{ look: 'cobalt', label: 'See it', onClick: () => this.#openReplies(first) }]
      return hint(`${reply?.author} replied to you`, { detail: first.body.slice(0, 80) || 'With a video', choices })
    }
    return memory.get('hint') ? null : this.#makeIntro()
  }

  #makeIntro(): HTMLElement {
    const { memory } = this.#setup
    const onClose = () => {
      memory.set('hint', 'seen')
      this.#showButton()
    }
    return hint('See something? Point at it.', { onClose })
  }

  #openReplies(comment?: SentComment): void {
    const { api, origin } = this.#setup
    const desk = new ReplyDesk({
      api,
      origin,
      comments: this.#comments,
      show: (panel) => this.#show(panel),
      onPoint: () => this.#annotate(),
      onClose: (comments) => {
        this.#comments = comments
        this.#showButton()
      },
    })
    if (comment) desk.openThread(comment)
    else void desk.openList()
  }

  #openButton(): void {
    this.#setup.memory.set('hint', 'seen')
    if (this.#drafts.length === 0 && this.#comments.length > 0) this.#openReplies()
    else this.#annotate()
  }

  // Leaving feedback ------------------------------------------------------------

  #annotate(): Annotator {
    if (!this.#annotator) {
      this.#setup.memory.set('mode', 'on')
      this.#annotator = new Annotator(this.#setup.host, {
        onTarget: (target) => this.#write(target),
        onOpenPin: (draft) => this.#openPin(draft),
        onBlur: (area) => void this.#blurDrafts(area),
        onReview: () => this.#review(),
        onStop: () => this.#stop(),
      })
      this.#annotator.start()
      this.#page = readPageKey()
      this.#watcher = setInterval(() => this.#checkPage(), 500)
    }
    this.#annotator.show(this.#drafts, null)
    this.#show(this.#annotator.element)
    this.#annotator.focus()
    return this.#annotator
  }

  #leaveMode(): void {
    clearInterval(this.#watcher)
    this.#annotator?.stop()
    this.#annotator = null
    this.#setup.memory.set('mode', null)
  }

  /** The visitor opened a link while leaving feedback. */
  #resume(): void {
    const annotator = this.#annotate()
    const last = this.#drafts.at(-1)
    if (!last || readPageKey(last.pageUrl) === readPageKey()) return
    const count = this.#drafts.length
    const onLast = this.#drafts.filter(({ pageTitle }) => pageTitle === last.pageTitle).length
    const text = `Your ${countOf(onLast, 'comment')} on ${last.pageTitle} ${onLast === 1 ? 'is' : 'are'} safe.`
    const moved = dialog('Now on', readPageName(), text, [
      { look: 'cobalt', label: 'Keep commenting', onClick: () => this.#annotate() },
      { look: 'fog', label: `Review ${count}`, onClick: () => this.#review() },
    ])
    this.#show(annotator.element, moved)
  }

  /** A website can open another page without loading again. */
  #checkPage(): void {
    if (readPageKey() === this.#page) return
    this.#page = readPageKey()
    this.#annotator?.forgetMarks()
  }

  #write(target: Target, text = '', phase: 'writing' | 'busy' | 'no-screenshot' = 'writing'): void {
    const annotator = this.#annotate()
    annotator.show(this.#drafts, target)
    let words = text
    const card = writeCard({
      number: this.#drafts.length + 1,
      text,
      phase,
      onInput: (value) => {
        words = value
      },
      onAdd: () => void this.#add(target, words, phase === 'no-screenshot'),
      onCancel: () => (words.trim() ? this.#askThrowAway(target, words) : this.#annotate()),
    })
    placeCard(card, placePin(target))
    this.#showCard(annotator, card, () => (words.trim() ? this.#askThrowAway(target, words) : this.#annotate()))
  }

  #showCard(annotator: Annotator, card: HTMLElement, onEscape: () => void): void {
    card.addEventListener('keydown', (event) => event.key === 'Escape' && onEscape())
    this.#show(annotator.element, card)
    const field = card.querySelector<HTMLElement>('textarea, button')
    field?.focus({ preventScroll: true })
  }

  #askThrowAway(target: Target, words: string): void {
    const ask = dialog('Throw', 'this away?', 'You wrote something and haven’t added it.', [
      { look: 'fog', label: 'Keep writing', onClick: () => this.#write(target, words) },
      { look: 'danger', label: 'Throw away', onClick: () => this.#annotate() },
    ])
    this.#show(this.#annotate().element, ask)
  }

  async #add(target: Target, words: string, isWithoutPicture: boolean): Promise<void> {
    const described = describeTarget(target)
    let screenshot: Blob | null = null
    if (!isWithoutPicture) {
      this.#write(target, words, 'busy')
      try {
        screenshot = await takeScreenshot(this.#setup.origin, described.view, target)
      } catch (error) {
        console.warn('Screenbolt could not take a screenshot', error)
        return this.#write(target, words, 'no-screenshot')
      }
    }
    const draft: Draft = {
      ...described,
      id: makeId(),
      body: words.trim(),
      screenshot,
      device: {
        browser: readBrowserName(navigator.userAgent),
        screenWidth: screen.width,
        screenHeight: screen.height,
      },
      createdAt: Date.now(),
    }
    this.#drafts = [...this.#drafts, draft]
    await saved.save(draft)
    this.#annotate()
  }

  #openPin(draft: Draft): void {
    const annotator = this.#annotate()
    const number = this.#drafts.indexOf(draft) + 1
    const card = pinCard({
      number,
      body: draft.body,
      onEdit: () => this.#edit(draft),
      onDelete: () => void this.#delete(draft),
    })
    placeCard(card, placePin(draft))
    this.#showCard(annotator, card, () => this.#annotate())
  }

  #edit(draft: Draft): void {
    const annotator = this.#annotate()
    let words = draft.body
    const card = writeCard({
      number: this.#drafts.indexOf(draft) + 1,
      text: draft.body,
      phase: 'writing',
      addLabel: 'Save',
      onInput: (value) => {
        words = value
      },
      onAdd: () => {
        draft.body = words.trim()
        void saved.save(draft)
        this.#annotate()
      },
      onCancel: () => this.#annotate(),
    })
    placeCard(card, placePin(draft))
    this.#showCard(annotator, card, () => this.#annotate())
  }

  async #delete(draft: Draft): Promise<void> {
    this.#drafts = this.#drafts.filter((other) => other !== draft)
    await saved.remove(draft.id)
    this.#annotate()
  }

  /** Something private may also be on the pictures that were taken before it was blurred. */
  async #blurDrafts(area: Area): Promise<void> {
    const key = readPageKey()
    for (const draft of this.#drafts) {
      if (!draft.screenshot || readPageKey(draft.pageUrl) !== key) continue
      // Without this picture, nothing private can leave the browser.
      draft.screenshot = await blurScreenshot(draft.screenshot, draft.view, area).catch(() => null)
      await saved.save(draft)
    }
  }

  #stop(): void {
    if (this.#drafts.length === 0) {
      this.#finishLater()
      return
    }
    const isOne = this.#drafts.length === 1
    const ask = dialog(
      countOf(this.#drafts.length, 'comment'),
      `${isOne ? 'isn’t' : 'aren’t'} sent yet`,
      `${isOne ? 'It stays' : 'They stay'} in this browser, so you can finish later.`,
      [
        { look: 'cobalt', label: `Send ${isOne ? 'it' : 'them'} now`, onClick: () => this.#review() },
        { look: 'fog', label: 'Finish later', onClick: () => this.#finishLater() },
        { look: 'danger-plain', label: `Throw ${isOne ? 'it' : 'them'} away`, onClick: () => void this.#throwAway() },
      ],
    )
    this.#show(this.#annotate().element, ask)
  }

  #finishLater(): void {
    this.#leaveMode()
    this.#showButton()
  }

  async #throwAway(): Promise<void> {
    await Promise.all(this.#drafts.map(({ id }) => saved.remove(id)))
    this.#drafts = []
    this.#finishLater()
  }

  // Sending ---------------------------------------------------------------------

  #review(isNameMissing = false): void {
    if (this.#drafts.length === 0) return void this.#annotate()
    const { memory } = this.#setup
    const annotator = this.#annotate()
    const panel = reviewPanel({
      drafts: this.#drafts,
      name: memory.get('name') ?? '',
      isNameMissing,
      onName: (name) => memory.set('name', name),
      onOpen: (draft) => this.#openPin(draft),
      onAddAnother: () => this.#annotate(),
      onSend: () => (memory.get('name')?.trim() ? void this.#send() : this.#review(true)),
      onClose: () => this.#annotate(),
    })
    panel.addEventListener('keydown', (event) => event.key === 'Escape' && this.#annotate())
    this.#show(annotator.element, panel)
    panel.querySelector('input')?.focus({ preventScroll: true })
  }

  #sendWaiting(): void {
    if (this.#setup.memory.get('waiting') && this.#drafts.length > 0) void this.#send()
  }

  async #send(): Promise<void> {
    const { api, memory } = this.#setup
    const name = memory.get('name')?.trim()
    if (!name) return this.#review(true)
    memory.set('waiting', 'on')
    this.#leaveMode()

    const waiting = [...this.#drafts]
    let sent = 0
    let problem = ''
    for (const draft of waiting) {
      this.#show(sendingDialog(sent, waiting.length))
      try {
        await api.send(draft, name)
      } catch (error) {
        if (error instanceof RequestError && error.isOffline) return this.#showOffline()
        problem = error instanceof RequestError ? error.message : 'Something went wrong on our side.'
        continue
      }
      sent += 1
      this.#drafts = this.#drafts.filter((other) => other !== draft)
      await saved.remove(draft.id)
    }
    memory.set('waiting', null)
    if (this.#drafts.length > 0) return this.#showFailed(sent, problem)

    this.#comments = await api.listComments().catch(() => this.#comments)
    this.#showButton(hint(`${countOf(sent, 'comment')} sent`, { detail: 'Replies show up here.', isDone: true }))
    setTimeout(() => this.#setup.root.querySelector('.round-check') && this.#showButton(), 6000)
  }

  #showOffline(): void {
    const { length } = this.#drafts
    const text = `Your ${countOf(length, 'comment')} ${length === 1 ? 'sends itself' : 'send themselves'} when you’re back.`
    this.#show(dialog('You’re', 'offline', text, [{ look: 'fog', label: 'Got it', onClick: () => this.#showButton() }]))
  }

  #showFailed(sent: number, problem: string): void {
    const { length } = this.#drafts
    const again = length === 1 ? 'Try that one again' : 'Try those again'
    this.#show(
      dialog(
        sent > 0 ? `${sent} sent,` : countOf(length, 'comment'),
        sent > 0 ? `${length} didn’t` : 'didn’t send',
        `${problem} Your words are still here.`,
        [
          { look: 'cobalt', label: again, onClick: () => void this.#send() },
          { look: 'fog', label: 'Finish later', onClick: () => this.#showButton() },
        ],
      ),
    )
  }
}
