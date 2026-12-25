import type { ReactNode } from 'react'

/** Takes the place of the tools under the video, with one thing to say and what to do about it. */
export function Notice({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <section className="ed-panel ed-notice" role="status">
      <p className="ed-notice-title">
        {title}
        {text && <span>{text}</span>}
      </p>
      {children && <div className="ed-row">{children}</div>}
    </section>
  )
}
