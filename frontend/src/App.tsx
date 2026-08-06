import { useState } from 'react'
import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Sidebar } from './components/layout/Sidebar'
import { TicketList } from './components/tickets/TicketList'
import { TicketDetail } from './components/tickets/TicketDetail'
import { TicketDetailRoot } from './components/tickets/TicketDetailRoot'
import { LoginPage } from './components/auth/LoginPage'
import { Spinner } from './components/ui/Spinner'
import { useMe } from './api/auth'
import type { ThreadFilters } from './api/types'
import {
  CATEGORY_OPTIONS,
  parseFilterParam,
  parseViewParam,
  SENTIMENT_OPTIONS,
  URGENCY_OPTIONS,
  viewToFilters,
  type InboxView,
} from './lib/filterOptions'

// Module-scoped, not component state: performance.getEntriesByType('navigation')
// stays 'reload' for the entire life of the document, so this flag is what
// makes the check fire exactly once — on the very first route mount after an
// actual F5 — instead of re-triggering on every later in-app click.
let reloadConsumed = false

function wasFreshHardReload(): boolean {
  if (reloadConsumed) return false
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  if (entry?.type !== 'reload') return false
  reloadConsumed = true
  return true
}

/**
 * `/threads/:id` route element. A hard refresh always resets to the
 * dashboard root instead of re-entering the deep link — TicketDetail never
 * mounts in that case, so its fetches never fire in the first place.
 * Clicking a ticket in-app, or opening a `/threads/:id` link fresh, is
 * unaffected.
 */
function ThreadDetailRoute() {
  const [shouldReset] = useState(wasFreshHardReload)

  if (shouldReset) {
    return <Navigate to="/" replace />
  }
  return <TicketDetail />
}

function App() {
  const { isPending: isMePending, isError: isMeError } = useMe()
  const [searchParams, setSearchParams] = useSearchParams()

  if (isMePending) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-zinc-950">
        <Spinner />
      </div>
    )
  }

  if (isMeError) {
    return <LoginPage />
  }

  const view = parseViewParam(searchParams.get('view'))
  const viewFilters = viewToFilters(view)

  const filters: ThreadFilters = {
    ...viewFilters,
    category: parseFilterParam(searchParams.get('category'), CATEGORY_OPTIONS) ?? viewFilters.category,
    urgency: parseFilterParam(searchParams.get('urgency'), URGENCY_OPTIONS),
    sentiment: parseFilterParam(searchParams.get('sentiment'), SENTIMENT_OPTIONS),
    search: searchParams.get('search') || undefined,
    sort: searchParams.get('sort') === 'oldest' ? 'oldest' : undefined,
  }

  function updateFilter<K extends keyof ThreadFilters>(key: K, value: ThreadFilters[K]) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) {
          next.set(key, String(value))
        } else {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  function updateView(nextView: InboxView) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (nextView === 'all') {
          next.delete('view')
        } else {
          next.set('view', nextView)
        }
        return next
      },
      { replace: true },
    )
  }

  return (
    <AppShell
      sidebar={<Sidebar filters={filters} onFilterChange={updateFilter} view={view} onViewChange={updateView} />}
      list={<TicketList filters={filters} onFilterChange={updateFilter} />}
      detail={
        <Routes>
          <Route path="/" element={<TicketDetailRoot filters={filters} />} />
          <Route path="/threads/:id" element={<ThreadDetailRoute />} />
        </Routes>
      }
    />
  )
}

export default App
