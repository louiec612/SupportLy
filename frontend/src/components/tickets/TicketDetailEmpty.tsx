import { MousePointerClick } from 'lucide-react'
import { EmptyState } from '../ui/EmptyState'

export function TicketDetailEmpty() {
  return (
    <div className="flex h-full items-center justify-center">
      <EmptyState message="Select a ticket to view its AI analysis" icon={MousePointerClick} />
    </div>
  )
}
