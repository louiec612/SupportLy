import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  ChevronDown,
  CheckCircle2,
  Inbox,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  UserX,
} from 'lucide-react'
import clsx from 'clsx'
import { useMe } from '../../api/auth'
import { BASE_URL } from '../../api/client'
import { prefetchThreadsPage } from '../../api/tickets'
import type { ThreadFilters } from '../../api/types'
import {
  CATEGORY_OPTIONS,
  SENTIMENT_OPTIONS,
  URGENCY_OPTIONS,
  VIEW_OPTIONS,
  viewToFilters,
  type FilterOption,
  type InboxView,
} from '../../lib/filterOptions'

const VIEW_ICONS: Record<InboxView, typeof Inbox> = {
  mine: UserRound,
  unassigned: UserX,
  all: Inbox,
  resolved: CheckCircle2,
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="px-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      {children}
    </div>
  )
}

function FilterDropdown<T extends string>({
  value,
  options,
  onChange,
  onHoverOption,
}: {
  value: T | undefined
  options: FilterOption<T>[]
  onChange: (value: T | undefined) => void
  onHoverOption: (value: T | undefined) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const active = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded border border-zinc-200 px-3 py-1.5 text-sm dark:border-zinc-600"
      >
        <span className="truncate">{active.label}</span>
        <ChevronDown size={14} className="shrink-0" />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-10 mt-1 w-full min-w-max overflow-hidden rounded border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-600 dark:bg-zinc-800">
          {options.map((option) => (
            <button
              key={option.label}
              onMouseEnter={() => onHoverOption(option.value)}
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}
              className={clsx(
                'block w-full px-3 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-700',
                option.value === value && 'font-medium',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Sidebar({
  filters,
  onFilterChange,
  view,
  onViewChange,
}: {
  filters: ThreadFilters
  onFilterChange: <K extends keyof ThreadFilters>(key: K, value: ThreadFilters[K]) => void
  view: InboxView
  onViewChange: (view: InboxView) => void
}) {
  const { data: me } = useMe()
  const [collapsed, setCollapsed] = useState(false)
  const queryClient = useQueryClient()

  function prefetchFilter<K extends keyof ThreadFilters>(key: K, value: ThreadFilters[K]) {
    prefetchThreadsPage(queryClient, { ...filters, [key]: value })
  }

  // Eager, not hover-triggered — there are only 4 fixed views, so the cost of
  // warming all of them is small, and unlike hover this actually reaches
  // touch and keyboard-only users, who never fire mouseenter at all. Runs
  // once per dashboard load, one view at a time, only during idle time, so
  // it never competes with a real click.
  useEffect(() => {
    let cancelled = false
    let handle: number | undefined

    function prefetchNext(index: number) {
      if (cancelled || index >= VIEW_OPTIONS.length) return
      const nextView = VIEW_OPTIONS[index].value
      handle = requestIdleCallback(() => {
        prefetchThreadsPage(queryClient, { ...filters, ...viewToFilters(nextView) }).finally(() => {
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
  }, [])

  return (
    <aside
      className={clsx(
        'flex shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900',
        collapsed ? 'w-14' : 'w-56',
      )}
    >
      <div
        className={clsx(
          'flex items-center gap-2 border-b border-zinc-200 py-3 dark:border-zinc-600',
          collapsed ? 'justify-center px-0' : 'px-4',
        )}
      >
        <img
          src={me?.picture}
          alt=""
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.src = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(me?.name ?? '?')}`
          }}
          className="size-8 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700"
        />
        {!collapsed && (
          <span className="truncate text-sm font-medium">{me?.name ?? 'Loading…'}</span>
        )}
      </div>

      <nav
        className={clsx(
          'space-y-0.5 border-b border-zinc-200 py-3 dark:border-zinc-600',
          collapsed ? 'px-2' : 'px-3',
        )}
      >
        {VIEW_OPTIONS.map((option) => {
          const Icon = VIEW_ICONS[option.value]
          const active = option.value === view
          return (
            <button
              key={option.value}
              onClick={() => onViewChange(option.value)}
              title={collapsed ? option.label : undefined}
              className={clsx(
                'flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm',
                collapsed && 'justify-center',
                active
                  ? 'bg-teal-50 font-medium text-teal-700 dark:bg-teal-500/10 dark:text-teal-400'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800',
              )}
            >
              <Icon size={16} className="shrink-0" />
              {!collapsed && <span className="truncate">{option.label}</span>}
            </button>
          )
        })}
      </nav>

      {!collapsed && (
        <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          <p className="px-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Refine
          </p>

          <FilterGroup label="Category">
            <FilterDropdown
              value={filters.category}
              options={CATEGORY_OPTIONS}
              onChange={(value) => onFilterChange('category', value)}
              onHoverOption={(value) => prefetchFilter('category', value)}
            />
          </FilterGroup>

          <FilterGroup label="Urgency">
            <FilterDropdown
              value={filters.urgency}
              options={URGENCY_OPTIONS}
              onChange={(value) => onFilterChange('urgency', value)}
              onHoverOption={(value) => prefetchFilter('urgency', value)}
            />
          </FilterGroup>

          <FilterGroup label="Sentiment">
            <FilterDropdown
              value={filters.sentiment}
              options={SENTIMENT_OPTIONS}
              onHoverOption={(value) => prefetchFilter('sentiment', value)}
              onChange={(value) => onFilterChange('sentiment', value)}
            />
          </FilterGroup>
        </div>
      )}
      {collapsed && <div className="flex-1" />}

      <div className="border-t border-zinc-200 px-3 py-3 dark:border-zinc-600">
        <button
          onClick={() => setCollapsed((current) => !current)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="mb-1 flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          {!collapsed && 'Collapse'}
        </button>
        <a
          href={`${BASE_URL}/logout`}
          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <LogOut size={14} />
          {!collapsed && 'Logout'}
        </a>
      </div>
    </aside>
  )
}
