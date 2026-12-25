import type { Connection, SentComment } from './api.ts'
import { repliesPanel, threadPanel } from './panels.ts'

interface Setup {
  api: Connection
  origin: string
  comments: SentComment[]
  show: (panel: HTMLElement) => void
  onPoint: () => void
  /** Gives the comments back, because reading and answering changes them. */
  onClose: (comments: SentComment[]) => void
}

/** Where a client reads what the team answered, and answers back. */
export class ReplyDesk {
  #setup: Setup
  #comments: SentComment[]

  constructor(setup: Setup) {
    this.#setup = setup
    this.#comments = setup.comments
  }

  async openList(): Promise<void> {
    const show = () => {
      const close = () => this.#setup.onClose(this.#comments)
      const panel = repliesPanel({
        comments: this.#comments,
        onOpen: (comment) => this.openThread(comment),
        onPoint: () => this.#setup.onPoint(),
        onClose: close,
      })
      panel.addEventListener('keydown', (event) => event.key === 'Escape' && close())
      this.#setup.show(panel)
      panel.querySelector('button')?.focus({ preventScroll: true })
      return panel
    }
    const panel = show()
    this.#comments = await this.#setup.api.listComments().catch(() => this.#comments)
    // The visitor may have opened something else in the meantime.
    if (panel.isConnected) show()
  }

  openThread(comment: SentComment, problem: string | null = null): void {
    const { api, origin } = this.#setup
    for (const reply of comment.replies) reply.isSeen = true
    void api.markSeen(comment.id).catch(() => undefined)

    const act = async (work: Promise<unknown>) => {
      let failure: string | null = null
      try {
        await work
        this.#comments = await api.listComments()
      } catch {
        failure = 'That didn’t send. Try again.'
      }
      const fresh = this.#comments.find(({ id }) => id === comment.id) ?? comment
      if (panel.isConnected) this.openThread(fresh, failure)
    }
    const panel = threadPanel({
      comment,
      origin,
      problem,
      onBack: () => void this.openList(),
      onClose: () => this.#setup.onClose(this.#comments),
      onAnswer: (verdict) => void act(api.answer(comment.id, verdict)),
      onReply: (body) => void act(api.reply(comment.id, body)),
    })
    panel.addEventListener('keydown', (event) => event.key === 'Escape' && this.#setup.onClose(this.#comments))
    this.#setup.show(panel)
    panel.querySelector('button')?.focus({ preventScroll: true })
  }
}
