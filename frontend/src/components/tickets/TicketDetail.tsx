import { useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { ChevronDown, Sparkles, X } from 'lucide-react'
import { useThread, useThreadMessages, useAssignThread, useUnassignThread, useResolveThread } from '../../api/tickets'
import { useMe } from '../../api/auth'
import { Spinner } from '../ui/Spinner'
import { ErrorState } from '../ui/ErrorState'
import { ApiError } from '../../api/client'
import { Badge } from './Badge'
import { EmailBody } from './EmailBody'
import { ReplyBox } from './ReplyBox'
import { categoryBadge, urgencyBadge, sentimentBadge } from '../../lib/badgeColors'
import type { BadgeStyle } from '../../lib/badgeColors'
import { formatTimestamp } from '../../lib/formatDate'
import { ConfirmDialog } from './ConfirmDialog'
import type { InboxView } from '../../lib/filterOptions'

const NEUTRAL_PILL: BadgeStyle = {
  bg: 'bg-zinc-100 dark:bg-zinc-800',
  text: 'text-zinc-600 dark:text-zinc-400',
  border: 'border-zinc-200 dark:border-zinc-700',
}
const TEAL_PILL: BadgeStyle = {
  bg: 'bg-teal-50 dark:bg-teal-500/10',
  text: 'text-teal-700 dark:text-teal-400',
  border: 'border-teal-200 dark:border-teal-800/40',
}
const AMBER_PILL: BadgeStyle = {
  bg: 'bg-amber-50 dark:bg-amber-500/10',
  text: 'text-amber-700 dark:text-amber-400',
  border: 'border-amber-200 dark:border-amber-800/40',
}
const GREEN_PILL: BadgeStyle = {
  bg: 'bg-green-50 dark:bg-green-500/10',
  text: 'text-green-700 dark:text-green-400',
  border: 'border-green-200 dark:border-green-800/40',
}

export function TicketDetail() {
  //useState for AI Classification card
  const [showClassification, setClassification] = useState(false)

  const { id } = useParams()
  const threadId = id ? Number(id) : undefined
  const [, setSearchParams] = useSearchParams()

  const scrollRef = useRef<HTMLDivElement>(null)

  const { data: me } = useMe()
  const assignMutation = useAssignThread(threadId)
  const unassignMutation = useUnassignThread(threadId)
  const resolveMutation = useResolveThread(threadId)

  //useState for Action Button Dropdown Menu
  const [menuOpen, setMenuOpen] = useState(false)
  //useState for the Confirmation Dialog Box
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Switches the ticket LIST panel's view, not the detail route — App.tsx
  // renders the sidebar/list/detail panels together off one URL, so setting
  // `view` here while still on /threads/:id updates the list beside it
  // without navigating away from the ticket you're looking at.
  function goToView(nextView: InboxView) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.set('view', nextView)
      return next
    }, { replace: true })
  }

  function handleAssignClick() {
    setMenuOpen(false)
    if (assignmentLabel === 'Assigned to another agent') {
      setConfirmOpen(true)
    } else {
      // Redirect from mutate's own onSuccess, not right after calling it —
      // the view switch triggers a GET for the new view, and firing that
      // before the PATCH has actually committed can race ahead of it and
      // come back missing the ticket. onSuccess only runs once the backend
      // has confirmed the write, so the subsequent GET is guaranteed correct.
      assignMutation.mutate(undefined, { onSuccess: () => goToView('mine') })
    }
  }

  function handleUnassignClick() {
    setMenuOpen(false)
    unassignMutation.mutate(undefined, { onSuccess: () => goToView('unassigned') })
  }

  function handleResolveClick(){
    resolveMutation.mutate()
  }
  const {
    data: thread,
    isPending: threadPending,
    isError: threadIsError,
    error: threadError,
    refetch: refetchThread
  } = useThread(threadId)

  const {
    data: messages,
    isPending: messagesPending,
    isError: messageIsError,
    error: messagesError,
    refetch: refetchMessages
  } = useThreadMessages(threadId)


  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
    }
  }, [messages])

  if (threadId == undefined || threadPending || messagesPending) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (threadIsError) {
    const notFound = threadError instanceof ApiError && threadError.status === 404
    return (
      <ErrorState
        message={threadError instanceof ApiError ? threadError.message : 'Failed to load this ticket.'}
        onRetry={notFound ? undefined : () => refetchThread()}
      />
    )
  }

  if (messageIsError) {
    const notFound = messagesError instanceof ApiError && messagesError.status === 404
    return (
      <ErrorState
        message={messagesError instanceof ApiError ? messagesError.message : 'Failed to load messages.'}
        onRetry={notFound ? undefined : () => refetchMessages()}
      />
    )
  }

  const assignmentLabel = thread.assigned === undefined || thread.assigned === null
    ? 'Unassigned'
    : thread.assigned === me?.id
      ? 'Assigned to you'
      : 'Assigned to another agent'

  const resolvedLabel = thread.resolved_by === undefined || thread.resolved_by === null
    ? 'Unresolved'
    : thread.resolved_by === me?.id
      ? 'Resolved by me'
      : 'Resolved by another agent'

  const assignmentPillStyle =
    assignmentLabel === 'Assigned to you' ? TEAL_PILL
    : assignmentLabel === 'Assigned to another agent' ? AMBER_PILL
    : NEUTRAL_PILL

  const resolvedPillStyle = resolvedLabel === 'Unresolved' ? NEUTRAL_PILL : GREEN_PILL

  const replyDisabledReason =
    assignmentLabel === 'Assigned to you'
      ? null
      : assignmentLabel === 'Assigned to another agent'
        ? 'This ticket is assigned to another agent.'
        : 'Assign this ticket to yourself to reply.'

  return (
    <div className="relative h-full">
      <div ref={scrollRef} className="h-full overflow-y-auto pb-40">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur-sm dark:border-zinc-600 dark:bg-zinc-800/95">
          <div className="mx-auto max-w-2xl px-8 py-4">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-xl font-semibold leading-tight text-zinc-900 dark:text-zinc-100">
                {thread.subject}
              </h1>
              <span className="mt-0.5 shrink-0 text-xs text-zinc-400 dark:text-zinc-500">
                {formatTimestamp(thread.created_at)}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              From <span className="text-zinc-700 dark:text-zinc-300">{thread.sender_email}</span>
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge label={assignmentLabel} style={assignmentPillStyle} />
              <Badge label={resolvedLabel} style={resolvedPillStyle} />

              <div className="relative ml-auto">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700/40"
                >
                  Actions
                  <ChevronDown size={14} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 z-10 mt-1 w-44 rounded border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-600 dark:bg-zinc-800">
                    <button
                      onClick={() => {
                        if (assignmentLabel === 'Assigned to you') {
                          handleUnassignClick()
                        } else {
                          handleAssignClick()
                        }
                      }}
                      className="block w-full px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-700/40"
                    >
                      {assignmentLabel === 'Assigned to you' ? 'Remove assignment' : 'Assign to myself'}
                    </button>
                    <button
                      onClick={() => { handleResolveClick() }}
                      disabled={resolvedLabel === 'Resolved by me' || resolvedLabel === 'Resolved by another agent' || assignmentLabel !== 'Assigned to you'}
                      title={assignmentLabel !== 'Assigned to you' && resolvedLabel === 'Unresolved' ? 'Assign this ticket to yourself first' : undefined}
                      className="block w-full px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-700/40"
                    >
                      Resolve
                    </button>
                  </div>
                )}
                {confirmOpen && (
                  <ConfirmDialog
                    message="This ticket is currently assigned to another agent. Overwrite the assignment?"
                    onConfirm={() => { assignMutation.mutate(undefined, { onSuccess: () => goToView('mine') }); setConfirmOpen(false) }}
                    onCancel={() => setConfirmOpen(false)}
                  />
                )}
              </div>
            </div>

            {!showClassification ? (
              <button
                onClick={() => setClassification(true)}
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 transition hover:bg-teal-100 dark:bg-teal-500/10 dark:text-teal-400 dark:hover:bg-teal-500/20"
              >
                <Sparkles size={13} />
                Summary
              </button>
            ) : (
              <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/70 p-3 dark:border-teal-800/40 dark:bg-teal-500/10">
                <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={13} />
                    AI classification
                  </div>
                  <button
                    onClick={() => setClassification(false)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-teal-600 transition hover:bg-teal-200/60 dark:text-teal-400 dark:hover:bg-teal-500/20"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge label={thread.category} style={categoryBadge(thread.category)} />
                  <Badge label={thread.urgency} style={urgencyBadge(thread.urgency)} />
                  <Badge label={thread.sentiment} style={sentimentBadge(thread.sentiment)} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{thread.summary}</p>
              </div>
            )}
          </div>
        </header>

        <div className="mx-auto max-w-2xl px-8 pb-15">
          <EmailBody messages={messages} customerEmail={thread.sender_email}></EmailBody>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-12 mx-auto w-full max-w-2xl px-8">
        <ReplyBox threadId={threadId} disabledReason={replyDisabledReason} />
      </div>
    </div>
  )
}
