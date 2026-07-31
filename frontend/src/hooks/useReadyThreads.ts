import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useThreadsInfinite, getThread, getThreadMessages } from '../api/tickets'
import type { ThreadFilters } from '../api/types'

const WARM_COUNT = 3

/**
 * Wraps the paginated thread list. The list itself renders as soon as it
 * arrives — it never waits on prefetching. Only the WARM_COUNT most recent
 * tickets get their thread + messages prefetched, and that happens in the
 * background alongside the list render, not before it. Shared by TicketList
 * and TicketDetailRoot so both read from the same underlying query.
 */
export function useReadyThreads(filters: ThreadFilters = {}) {
  const infinite = useThreadsInfinite(filters)
  const { data } = infinite
  const queryClient = useQueryClient()

  const tickets = data ? data.pages.flat() : []
  const warmTickets = tickets.slice(0, WARM_COUNT)
  const warmKey = warmTickets.map((ticket) => ticket.id).join(',')

  useEffect(() => {
    warmTickets.forEach((ticket) => {
      queryClient.prefetchQuery({
        queryKey: ['thread', ticket.id],
        queryFn: () => getThread(ticket.id),
        staleTime: 30_000,
      })
      queryClient.prefetchQuery({
        queryKey: ['thread', ticket.id, 'messages'],
        queryFn: () => getThreadMessages(ticket.id),
        staleTime: 30_000,
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warmKey, queryClient])

  // Everything past the warm set still gets prefetched eventually, but as a
  // low-priority trickle: one ticket at a time, only during browser idle
  // time, so it never competes with an actual click or the warm prefetch.
  useEffect(() => {
    const coldTickets = tickets.slice(WARM_COUNT)
    let cancelled = false
    let handle: number | undefined

    function prefetchNext(index: number) {
      if (cancelled || index >= coldTickets.length) return
      const ticket = coldTickets[index]
      handle = requestIdleCallback(() => {
        Promise.all([
          queryClient.prefetchQuery({
            queryKey: ['thread', ticket.id],
            queryFn: () => getThread(ticket.id),
            staleTime: 30_000,
          }),
          queryClient.prefetchQuery({
            queryKey: ['thread', ticket.id, 'messages'],
            queryFn: () => getThreadMessages(ticket.id),
            staleTime: 30_000,
          }),
        ]).finally(() => {
          prefetchNext(index + 1)
        })
      })
    }

    prefetchNext(0)

    return () => {
      cancelled = true
      if (handle !== undefined) cancelIdleCallback(handle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets.length, queryClient])

  return {
    ...infinite,
    tickets,
  }
}
