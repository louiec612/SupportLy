import clsx from 'clsx'
import type { BadgeStyle } from '../../lib/badgeColors'

export function Badge({ label, style }: { label: string; style: BadgeStyle }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium',
        style.bg,
        style.text,
        style.border,
      )}
    >
      {label}
    </span>
  )
}
