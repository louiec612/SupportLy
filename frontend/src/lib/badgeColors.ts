export interface BadgeStyle {
  bg: string
  text: string
  border: string
}

// Tailwind's build-time scanner only picks up class names that appear
// literally in source, so each style is spelled out in full here rather
// than assembled from a color variable — a dynamic `bg-${color}-100`
// would silently produce no CSS.
const DEFAULT_BADGE: BadgeStyle = {
  bg: 'bg-zinc-100 dark:bg-zinc-800',
  text: 'text-zinc-600 dark:text-zinc-400',
  border: 'border-zinc-200 dark:border-zinc-700',
}

const AMBER: BadgeStyle = {
  bg: 'bg-amber-100 dark:bg-amber-500/10',
  text: 'text-amber-700 dark:text-amber-400',
  border: 'border-amber-200 dark:border-amber-500/20',
}

const INDIGO: BadgeStyle = {
  bg: 'bg-indigo-100 dark:bg-indigo-500/10',
  text: 'text-indigo-700 dark:text-indigo-400',
  border: 'border-indigo-200 dark:border-indigo-500/20',
}

const ROSE: BadgeStyle = {
  bg: 'bg-rose-100 dark:bg-rose-500/10',
  text: 'text-rose-700 dark:text-rose-400',
  border: 'border-rose-200 dark:border-rose-500/20',
}

const GREEN: BadgeStyle = {
  bg: 'bg-green-100 dark:bg-green-500/10',
  text: 'text-green-700 dark:text-green-400',
  border: 'border-green-200 dark:border-green-500/20',
}

const RED: BadgeStyle = {
  bg: 'bg-red-100 dark:bg-red-500/10',
  text: 'text-red-700 dark:text-red-400',
  border: 'border-red-200 dark:border-red-500/20',
}

const CATEGORY_BADGES: Record<string, BadgeStyle> = {
  billing: AMBER,
  technical: INDIGO,
  general: DEFAULT_BADGE,
  complaint: ROSE,
}

const URGENCY_BADGES: Record<string, BadgeStyle> = {
  low: GREEN,
  medium: AMBER,
  high: RED,
}

const SENTIMENT_BADGES: Record<string, BadgeStyle> = {
  positive: GREEN,
  neutral: DEFAULT_BADGE,
  negative: RED,
}

export function categoryBadge(value: string): BadgeStyle {
  return CATEGORY_BADGES[value] ?? DEFAULT_BADGE
}

export function urgencyBadge(value: string): BadgeStyle {
  return URGENCY_BADGES[value] ?? DEFAULT_BADGE
}

export function sentimentBadge(value: string): BadgeStyle {
  return SENTIMENT_BADGES[value] ?? DEFAULT_BADGE
}
