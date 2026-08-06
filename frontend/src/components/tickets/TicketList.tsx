import { useEffect, useRef, useState } from 'react'
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Search } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useReadyThreads } from '../../hooks/useReadyThreads'
import Button from '../ui/Button'
import { Spinner } from '../ui/Spinner'
import { ErrorState } from '../ui/ErrorState'
import { EmptyState } from '../ui/EmptyState'
import { TicketListItem } from './TicketListItem'
import { ApiError } from '../../api/client'
import { prefetchThreadsPage } from '../../api/tickets'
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
  const queryClient = useQueryClient()

  const sortOrder = filters?.sort ?? 'newest'
  const nextSortOrder = sortOrder === 'newest' ? 'oldest' : 'newest'

  function toggleSort() {
    onFilterChange?.('sort', nextSortOrder === 'newest' ? undefined : nextSortOrder)
  }

  function prefetchSort() {
    prefetchThreadsPage(queryClient, { ...filters, sort: nextSortOrder === 'newest' ? undefined : nextSortOrder })
  }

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
      <div className="flex shrink-0 items-center gap-1.5 border-b border-zinc-200 p-2 dark:border-zinc-800">
        <div className="relative flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search tickets…"
            className="w-full rounded-control border border-zinc-200 bg-white py-1.5 pr-3 pl-8 text-sm transition-colors duration-150 outline-none focus:border-teal-500/60 focus:ring-2 focus:ring-teal-500/15 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={toggleSort}
          onMouseEnter={prefetchSort}
          title={sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          aria-label={`Sort by date, currently ${sortOrder === 'newest' ? 'newest first' : 'oldest first'}`}
          className="shrink-0 text-zinc-500 dark:text-zinc-400"
        >
          {sortOrder === 'newest' ? <ArrowDownWideNarrow size={15} /> : <ArrowUpWideNarrow size={15} />}
        </Button>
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
          <div className="p-1.5">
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
