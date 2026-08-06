import { createPortal } from 'react-dom'
import Button from '../ui/Button'

export function ConfirmDialog({
    message,
    onConfirm,
    onCancel
}: {
    message: string
    onConfirm: () => void
    onCancel: () => void
}) {
    // Portaled to document.body — a `fixed inset-0` element nested under an
    // ancestor with `backdrop-filter` (the ticket header's backdrop-blur) is
    // scoped to that ancestor's box instead of the viewport, since a
    // backdrop-filter establishes a containing block for fixed descendants.
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-80 rounded-surface border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-700 dark:bg-zinc-800 dark:shadow-zinc-950/50">
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{message}</p>
                <div className="mt-4 flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={onCancel} className="text-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700">
                        Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={onConfirm}>
                        Confirm
                    </Button>
                </div>
            </div>
        </div>,
        document.body
    )
}