import type { Category, Sentiment, Status, Urgency } from '../api/types'

export interface FilterOption<T extends string> {
  label: string
  value: T | undefined
}

export const STATUS_OPTIONS: FilterOption<Status>[] = [
  { label: 'All', value: undefined },
  { label: 'In Progress', value: 'open' },
  { label: 'Closed', value: 'resolved' },
]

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
