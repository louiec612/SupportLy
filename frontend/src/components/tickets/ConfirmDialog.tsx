import { createPortal } from 'react-dom'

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
            <div className="w-80 rounded bg-white p-4 shadow-lg dark:bg-zinc-800">
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{message}</p>
                <div className="mt-4 flex justify-end gap-2">
                    <button onClick={onCancel} className="rounded px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700">
                        Cancel
                    </button>
                    <button onClick={onConfirm} className="rounded bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700">
                        Confirm
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}