import { AlertTriangle, RotateCw } from 'lucide-react'
import Button from './Button'

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
      <AlertTriangle size={20} className="text-red-500" />
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw size={12} />
          Retry
        </Button>
      )}
    </div>
  )
}
