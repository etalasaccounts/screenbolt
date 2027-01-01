import { Link } from '@tanstack/react-router'
import { buttonStyle } from '#/shared/ui/button.tsx'

/** Leads the owner to the plan that lets more people in. */
export function MakeRoom({ room, size = 'md' }: { room: 'full' | 'needs-premium'; size?: 'md' | 'lg' }) {
  return (
    <Link
      to="/d/settings/billing"
      search={room === 'full' ? {} : { plan: 'premium' }}
      className={buttonStyle({ tone: 'cobalt', size })}
    >
      {room === 'full' ? 'Add people' : 'Go Premium'}
    </Link>
  )
}
