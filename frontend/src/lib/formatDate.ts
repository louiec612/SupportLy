// Postgres stores `created_at` as a naive `TIMESTAMP` in UTC (confirmed: DB
// timezone is Etc/UTC), but the API serializes it without a `Z`/offset —
// so it must be parsed as UTC explicitly, or the browser's `Date` parser
// silently treats it as local time instead.
const DISPLAY_TIME_ZONE = 'Asia/Manila' // UTC+8, no DST

function parseUtc(iso: string): Date {
  const hasTimezone = /Z|[+-]\d{2}:\d{2}$/.test(iso)
  return new Date(hasTimezone ? iso : `${iso}Z`)
}

export function formatTimestamp(iso: string): string {
  const date = parseUtc(iso)
  return date.toLocaleString(undefined, {
    timeZone: DISPLAY_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatRelative(iso: string): string {
  const date = parseUtc(iso)
  const diffMs = date.getTime() - Date.now()
  const diffMin = Math.round(diffMs / 60_000)

  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute')
  const diffHour = Math.round(diffMin / 60)
  if (Math.abs(diffHour) < 24) return rtf.format(diffHour, 'hour')
  const diffDay = Math.round(diffHour / 24)
  if (Math.abs(diffDay) < 30) return rtf.format(diffDay, 'day')
  return formatTimestamp(iso)
}
