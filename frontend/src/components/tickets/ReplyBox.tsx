import { useEffect, useState } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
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
} from "lucide-react"
import { useCreateReply, useCreateDraft } from "../../api/tickets"

// Gemini returns plain text — this turns it into safe, line-break-preserving
// HTML before it's dropped into the rich text editor.
function plainTextToHtml(text: string): string {
    const escaped = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
    return escaped
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`)
        .join("")
}

function ToolbarButton({
    onClick,
    active,
    children,
}: {
    onClick: () => void
    active: boolean
    children: React.ReactNode
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex h-7 w-7 items-center justify-center rounded transition ${
                active
                    ? "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-400"
                    : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-700/40"
            }`}
        >
            {children}
        </button>
    )
}

export function ReplyBox({ threadId }: { threadId: number }) {
    const [isEmpty, setIsEmpty] = useState(true)
    const mutation = useCreateReply(threadId)
    const draftMutation = useCreateDraft(threadId)

    const editor = useEditor({
        extensions: [
            StarterKit,
            Underline,
            Link.configure({ openOnClick: false }),
        ],
        content: "",
        onUpdate: ({ editor }) => setIsEmpty(editor.isEmpty),
        editorProps: {
            attributes: {
                class:
                    "min-h-[80px] max-h-[400px] overflow-y-auto px-2 py-1.5 text-sm text-zinc-800 outline-none dark:text-zinc-100 " +
                    "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:text-teal-600 [&_a]:underline",
            },
        },
    })

    useEffect(() => {
        return () => editor?.destroy()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!editor || editor.isEmpty) return
        mutation.mutate(editor.getHTML())
        editor.commands.clearContent()
        setIsEmpty(true)
    }

    function handleDraft() {
        const instructions = editor && !editor.isEmpty ? editor.getText() : undefined
        draftMutation.mutate(instructions, {
            onSuccess: (data) => {
                editor?.commands.setContent(plainTextToHtml(data.draft))
                setIsEmpty(false)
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
        <form
            onSubmit={handleSubmit}
            className="mx-auto flex w-full flex-col gap-1 rounded border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-600 dark:bg-zinc-800"
        >
            <div className="flex items-center gap-0.5 border-b border-zinc-100 pb-1 dark:border-zinc-700">
                <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")}>
                    <Bold size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")}>
                    <Italic size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")}>
                    <UnderlineIcon size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")}>
                    <List size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")}>
                    <ListOrdered size={14} />
                </ToolbarButton>
                <ToolbarButton onClick={handleLink} active={editor.isActive("link")}>
                    <LinkIcon size={14} />
                </ToolbarButton>
            </div>

            <div className="relative flex-1">
                {isEmpty && (
                    <p className="pointer-events-none absolute left-2 top-1.5 text-sm text-zinc-400 dark:text-zinc-500">
                        Type a reply or use AI Prompt Draft
                    </p>
                )}
                <EditorContent editor={editor} />
            </div>

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={handleDraft}
                    disabled={draftMutation.isPending}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-amber-500 transition hover:bg-amber-50 disabled:opacity-50 dark:hover:bg-amber-500/10"
                >
                    <Zap size={16} />
                </button>
                <button
                    type="submit"
                    disabled={mutation.isPending || isEmpty}
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-black transition hover:bg-teal-700 disabled:opacity-50"
                >
                    <Send size={16} />
                </button>
                {mutation.isError && <p className="text-xs text-red-500">{String(mutation.error)}</p>}
            </div>
        </form>
    )
}
