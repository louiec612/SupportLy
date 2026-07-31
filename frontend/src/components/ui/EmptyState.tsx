import type { LucideIcon } from 'lucide-react'
import { Inbox } from 'lucide-react'

export function EmptyState({ message, icon: Icon = Inbox }: { message: string; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
      <Icon size={20} className="text-zinc-300 dark:text-zinc-700" />
      <p className="text-sm text-zinc-400 dark:text-zinc-600">{message}</p>
    </div>
  )
}
