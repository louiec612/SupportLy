import { useEffect } from "react"
import { useEditor, useEditorState, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import Link from "@tiptap/extension-link"
import {
    Send,
    Zap,
    Bold,
    Italic,
    Underline as UnderlineIcon,
    List,
    ListOrdered,
    Link as LinkIcon,
    Lock,
} from "lucide-react"
import { useCreateReply, useCreateDraft } from "../../api/tickets"
import Button from "../ui/Button"

function ToolbarButton({
    onClick,
    active,
    disabled,
    children,
}: {
    onClick: () => void
    active: boolean
    disabled?: boolean
    children: React.ReactNode
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={active}
            className={`flex h-7 w-7 items-center justify-center rounded-control transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:pointer-events-none disabled:opacity-40 ${
                active
                    ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400"
                    : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
        >
            {children}
        </button>
    )
}

export function ReplyBox({ threadId, disabledReason }: { threadId: number; disabledReason?: string | null }) {
    const disabled = Boolean(disabledReason)
    const mutation = useCreateReply(threadId)
    const draftMutation = useCreateDraft(threadId)

    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            Link.configure({ openOnClick: false }),
        ],
        content: "",
        editable: !disabled,
        editorProps: {
            attributes: {
                class:
                    "prose-email min-h-[80px] max-h-[400px] overflow-y-auto px-2 py-1.5 text-sm text-zinc-800 outline-none dark:text-zinc-100",
            },
        },
    })

    // useEditorState, not a plain onUpdate/onTransaction + setState — Tiptap's
    // editor mutates internally without React knowing, and a setState call
    // that lands on the same value (e.g. isEmpty unchanged while a mark
    // toggles) gets bailed out by React, so the toolbar's active highlight
    // would never refresh. useEditorState subscribes to the editor directly
    // and only re-renders when the selected values actually change.
    const editorState = useEditorState({
        editor,
        selector: ({ editor }) =>
            editor
                ? {
                      isEmpty: editor.isEmpty,
                      bold: editor.isActive("bold"),
                      italic: editor.isActive("italic"),
                      underline: editor.isActive("underline"),
                      bulletList: editor.isActive("bulletList"),
                      orderedList: editor.isActive("orderedList"),
                      link: editor.isActive("link"),
                  }
                : null,
    })

    useEffect(() => {
        return () => editor?.destroy()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        editor?.setEditable(!disabled)
    }, [disabled, editor])

    function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!editor || editor.isEmpty) return
        mutation.mutate(editor.getHTML())
        editor.commands.clearContent()
    }

    function handleDraft() {
        const instructions = editor && !editor.isEmpty ? editor.getText() : undefined
        draftMutation.mutate(instructions, {
            onSuccess: (data) => {
                editor?.commands.setContent(data.draft)
            },
        })
    }

    function handleLink() {
        if (!editor) return
        const url = window.prompt("Link URL")
        if (!url) return
        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
    }

    if (!editor) return null

    return (
        <div className="relative">
        <form
            onSubmit={handleSubmit}
            className="mx-auto flex w-full flex-col gap-1 rounded-surface border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
            <div className="flex items-center gap-0.5 border-b border-zinc-100 pb-1 dark:border-zinc-800">
                <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editorState?.bold ?? false} disabled={disabled}>
                    <Bold size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editorState?.italic ?? false} disabled={disabled}>
                    <Italic size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} active={editorState?.underline ?? false} disabled={disabled}>
                    <UnderlineIcon size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editorState?.bulletList ?? false} disabled={disabled}>
                    <List size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editorState?.orderedList ?? false} disabled={disabled}>
                    <ListOrdered size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={handleLink} active={editorState?.link ?? false} disabled={disabled}>
                    <LinkIcon size={14} />
                </ToolbarButton>
            </div>

            <div className="relative flex-1">
                {(editorState?.isEmpty ?? true) && (
                    <p className="pointer-events-none absolute left-2 top-1.5 text-sm text-zinc-400 dark:text-zinc-500">
                        Type a reply or use AI Prompt Draft
                    </p>
                )}
                <EditorContent editor={editor} />
            </div>

            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleDraft}
                    disabled={draftMutation.isPending || disabled}
                    className="shrink-0 text-amber-500 hover:bg-amber-50 hover:text-amber-600 dark:text-amber-500 dark:hover:bg-amber-500/10 dark:hover:text-amber-400"
                >
                    <Zap size={16} />
                </Button>
                <Button
                    type="submit"
                    variant="primary"
                    size="icon"
                    disabled={mutation.isPending || (editorState?.isEmpty ?? true) || disabled}
                    className="shrink-0"
                    aria-label="Send reply"
                >
                    <Send size={16} />
                </Button>
                {mutation.isError && <p className="text-xs text-red-500">{String(mutation.error)}</p>}
            </div>
        </form>
        {disabled && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-surface bg-white/90 text-center backdrop-blur-[1px] dark:bg-zinc-900/90">
                <Lock size={16} className="text-zinc-400 dark:text-zinc-500" />
                <p className="max-w-[220px] text-xs font-medium text-zinc-600 dark:text-zinc-300">{disabledReason}</p>
            </div>
        )}
        </div>
    )
}
