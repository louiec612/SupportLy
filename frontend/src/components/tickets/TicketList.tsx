import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useReadyThreads } from '../../hooks/useReadyThreads'
import { Spinner } from '../ui/Spinner'
import { ErrorState } from '../ui/ErrorState'
import { EmptyState } from '../ui/EmptyState'
import { TicketListItem } from './TicketListItem'
import { ApiError } from '../../api/client'
import type { ThreadFilters } from '../../api/types'

const SEARCH_DEBOUNCE_MS = 400

export function TicketList({
  filters,
  onFilterChange,
}: {
  filters?: ThreadFilters
  onFilterChange?: <K extends keyof ThreadFilters>(key: K, value: ThreadFilters[K]) => void
}) {
  const {
    tickets,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useReadyThreads(filters)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Local buffer so typing feels instant; the parent (and therefore the
  // network request) only hears about it once typing pauses.
  const [searchInput, setSearchInput] = useState(filters?.search ?? '')

  useEffect(() => {
    setSearchInput(filters?.search ?? '')
  }, [filters?.search])

  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput !== (filters?.search ?? '')) {
        onFilterChange?.('search', searchInput || undefined)
      }
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-zinc-200 p-2 dark:border-zinc-600">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search tickets…"
            className="w-full rounded border border-zinc-200 bg-white py-1.5 pr-3 pl-8 text-sm outline-none focus:border-zinc-400 dark:border-zinc-600 dark:bg-zinc-900 dark:focus:border-zinc-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isPending && (
          <div className="flex items-center justify-center p-8">
            <Spinner />
          </div>
        )}

        {isError && (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Failed to load tickets.'}
            onRetry={() => refetch()}
          />
        )}

        {!isPending && tickets.length === 0 && <EmptyState message="No tickets yet" />}

        {tickets.length > 0 && (
          <div>
            {tickets.map((ticket) => (
              <TicketListItem key={ticket.id} ticket={ticket} />
            ))}
            <div ref={sentinelRef} className="h-1" />
            {isFetchingNextPage && (
              <div className="flex items-center justify-center p-4">
                <Spinner />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
