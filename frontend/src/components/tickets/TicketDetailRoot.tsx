import { Navigate } from 'react-router-dom'
import { useReadyThreads } from '../../hooks/useReadyThreads'
import { Spinner } from '../ui/Spinner'
import { TicketDetailEmpty } from './TicketDetailEmpty'
import type { ThreadFilters } from '../../api/types'

/**
 * Root `/` route: redirects to the most recent ticket, or shows an empty
 * state if none exist. Takes the same `filters` TicketList is showing, so
 * both read from the same underlying query — no separate, redundant fetch
 * of the unfiltered list running in the background.
 */
export function TicketDetailRoot({ filters }: { filters?: ThreadFilters }) {
  const { isPending, tickets } = useReadyThreads(filters)

  if (isPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (tickets.length > 0) {
    return <Navigate to={`/threads/${tickets[0].id}`} replace />
  }

  return <TicketDetailEmpty />
}
