import type { Category, Sentiment, ThreadFilters, Urgency } from '../api/types'

export interface FilterOption<T extends string> {
  label: string
  value: T | undefined
}

export type InboxView = 'mine' | 'unassigned' | 'all' | 'resolved' | 'spam'

export const VIEW_OPTIONS: { value: InboxView; label: string }[] = [
  { value: 'mine', label: 'Assigned to Me' },
  { value: 'unassigned', label: 'Unassigned Inbox' },
  { value: 'all', label: 'All Inbox' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'spam', label: 'Spam' },
]

/** Primary sidebar nav → the status/assignment/category slice of the active filters. */
export function viewToFilters(
  view: InboxView,
): Pick<ThreadFilters, 'status' | 'mine' | 'unassigned' | 'category'> {
  switch (view) {
    case 'mine':
      return { status: 'open', mine: true, unassigned: undefined, category: undefined }
    case 'unassigned':
      return { status: 'open', mine: undefined, unassigned: true, category: undefined }
    case 'resolved':
      return { status: 'resolved', mine: undefined, unassigned: undefined, category: undefined }
    case 'spam':
      return { status: undefined, mine: undefined, unassigned: undefined, category: 'spam' }
    case 'all':
    default:
      return { status: 'open', mine: undefined, unassigned: undefined, category: undefined }
  }
}

export function parseViewParam(raw: string | null): InboxView {
  return VIEW_OPTIONS.some((option) => option.value === raw) ? (raw as InboxView) : 'all'
}

export const CATEGORY_OPTIONS: FilterOption<Category>[] = [
  { label: 'All categories', value: undefined },
  { label: 'Billing', value: 'billing' },
  { label: 'Technical', value: 'technical' },
  { label: 'General', value: 'general' },
  { label: 'Complaint', value: 'complaint' },
  { label: 'Spam', value: 'spam' },
]

export const URGENCY_OPTIONS: FilterOption<Urgency>[] = [
  { label: 'All urgency', value: undefined },
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
]

export const SENTIMENT_OPTIONS: FilterOption<Sentiment>[] = [
  { label: 'All sentiment', value: undefined },
  { label: 'Positive', value: 'positive' },
  { label: 'Neutral', value: 'neutral' },
  { label: 'Negative', value: 'negative' },
]

/** Validates a raw URL query param against a known option list, so a malformed or hand-edited URL can't produce a filter value the backend would reject. */
export function parseFilterParam<T extends string>(
  raw: string | null,
  options: FilterOption<T>[],
): T | undefined {
  if (!raw) return undefined
  return options.some((option) => option.value === raw) ? (raw as T) : undefined
}
