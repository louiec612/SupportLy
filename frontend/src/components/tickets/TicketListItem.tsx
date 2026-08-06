import { NavLink, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import type { Thread } from '../../api/types'
import { Badge } from './Badge'
import { categoryBadge, urgencyBadge, sentimentBadge } from '../../lib/badgeColors'
import { formatRelative } from '../../lib/formatDate'

export function TicketListItem({ ticket }: { ticket: Thread }) {
  const location = useLocation()

  return (
    <NavLink
      to={{ pathname: `/threads/${ticket.id}`, search: location.search }}
      className={({ isActive }) =>
        clsx(
          'mb-0.5 block rounded-control px-3 py-2.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500',
          isActive
            ? 'bg-teal-50 dark:bg-teal-500/10'
            : 'hover:bg-zinc-100 dark:hover:bg-zinc-800',
        )
      }
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {ticket.name}
        </p>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {ticket.subject}
        </p>
        <span className="shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500">
          {formatRelative(ticket.updated_at)}
        </span>
      </div>
      <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
        {ticket.sender_email}
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        <Badge label={ticket.category} style={categoryBadge(ticket.category)} />
        <Badge label={ticket.urgency} style={urgencyBadge(ticket.urgency)} />
        <Badge label={ticket.sentiment} style={sentimentBadge(ticket.sentiment)} />
      </div>
    </NavLink>
  )
}