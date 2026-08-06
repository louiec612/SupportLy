import { LogIn } from 'lucide-react'
import { BASE_URL } from '../../api/client'

export function LoginPage() {
  return (
    <div className="flex h-screen items-center justify-center bg-white dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-6 rounded-surface border border-zinc-200 p-8 text-center dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Supportly</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Sign in to view and manage support tickets.
          </p>
        </div>

        <a
          href={`${BASE_URL}/login`}
          className="flex w-full items-center justify-center gap-2 rounded-control border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <LogIn size={16} />
          Sign in with Google
        </a>
      </div>
    </div>
  )
}
