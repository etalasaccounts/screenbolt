import type { ReactNode } from 'react'

import { Button, buttonStyle } from '#/shared/ui/button.tsx'

interface PanelProps {
  label: string
  title: string
  text: string
  children: ReactNode
}

/** The card under the tools. */
export function Panel({ label, title, text, children }: PanelProps) {
  return (
    <section aria-label={label} className="mt-3 rounded-[28px] bg-white p-5">
      <h2 className="text-lg leading-[1.35] [overflow-wrap:anywhere]">{title}</h2>
      <p role="status" className="text-ash mt-1 mb-4 text-base leading-[1.45]">
        {text}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

const offers = {
  cut: 'Cutting out a part comes with Premium',
  crop: 'Cropping comes with Premium',
  music: 'Adding music comes with Premium',
}

/** Stands in for a tool that the plan does not have. */
export function ProOffer({ tool, onClose }: { tool: keyof typeof offers; onClose: () => void }) {
  return (
    <Panel label="Premium" title={offers[tool]} text="Muting and trimming are free.">
      <a
        href="/d/settings/billing"
        target="_blank"
        rel="noopener"
        className={buttonStyle({ tone: 'cobalt', className: 'flex-1' })}
      >
        Go Premium
      </a>
      <Button onClick={onClose}>Not now</Button>
    </Panel>
  )
}
