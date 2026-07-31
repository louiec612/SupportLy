import type { ReactNode } from 'react'
import { ThemeToggle } from './ThemeToggle'

export function AppShell({
  sidebar,
  list,
  detail,
}: {
  sidebar: ReactNode
  list: ReactNode
  detail: ReactNode
}) {
  return (
    <div className="flex h-screen flex-col bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-600">
        <span className="text-sm text-zinc-500 dark:text-zinc-400">Supportly</span>
        <ThemeToggle />
      </header>

      <div className="flex min-h-0 flex-1">
        {sidebar}
        <aside className="w-80 shrink-0 border-r border-zinc-200 dark:border-zinc-600">
          {list}
        </aside>
        <main className="min-w-0 flex-1 overflow-hidden">{detail}</main>
      </div>
    </div>
  )
}
