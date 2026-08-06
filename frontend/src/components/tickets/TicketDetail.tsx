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
import {
  categoryBadge,
  urgencyBadge,
  sentimentBadge,
  NEUTRAL_BADGE,
  TEAL_BADGE,
  AMBER_BADGE,
  GREEN_BADGE,
} from '../../lib/badgeColors'
import { formatTimestamp } from '../../lib/formatDate'
import { ConfirmDialog } from './ConfirmDialog'
import { menuItemClass, menuPanelClass } from '../ui/menu'
import Button from '../ui/Button'
import type { InboxView } from '../../lib/filterOptions'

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
    if (assignmentState === 'other') {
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

  const assignmentState: 'unassigned' | 'you' | 'other' =
    thread.assigned === undefined || thread.assigned === null
      ? 'unassigned'
      : thread.assigned === me?.id
        ? 'you'
        : 'other'

  const assignmentLabel =
    assignmentState === 'unassigned'
      ? 'Unassigned'
      : assignmentState === 'you'
        ? 'Assigned to you'
        : `Assigned to ${thread.assigned_name ?? 'another agent'}`

  const resolvedLabel = thread.resolved_by === undefined || thread.resolved_by === null
    ? 'Unresolved'
    : thread.resolved_by === me?.id
      ? 'Resolved by me'
      : 'Resolved by another agent'

  const assignmentPillStyle =
    assignmentState === 'you' ? TEAL_BADGE
    : assignmentState === 'other' ? AMBER_BADGE
    : NEUTRAL_BADGE

  const resolvedPillStyle = resolvedLabel === 'Unresolved' ? NEUTRAL_BADGE : GREEN_BADGE

  const replyDisabledReason =
    assignmentState === 'you'
      ? null
      : assignmentState === 'other'
        ? 'This ticket is assigned to another agent.'
        : 'Assign this ticket to yourself to reply.'

  return (
    <div className="relative h-full">
      <div ref={scrollRef} className="h-full overflow-y-auto pb-40">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95">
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
                <Button variant="outline" size="sm" onClick={() => setMenuOpen(!menuOpen)}>
                  Actions
                  <ChevronDown size={14} />
                </Button>
                {menuOpen && (
                  <div className={`absolute right-0 w-44 ${menuPanelClass}`}>
                    <button
                      onClick={() => {
                        if (assignmentState === 'you') {
                          handleUnassignClick()
                        } else {
                          handleAssignClick()
                        }
                      }}
                      className={menuItemClass}
                    >
                      {assignmentState === 'you' ? 'Remove assignment' : 'Assign to myself'}
                    </button>
                    <button
                      onClick={() => { handleResolveClick() }}
                      disabled={resolvedLabel === 'Resolved by me' || resolvedLabel === 'Resolved by another agent' || assignmentState !== 'you'}
                      title={assignmentState !== 'you' && resolvedLabel === 'Unresolved' ? 'Assign this ticket to yourself first' : undefined}
                      className={menuItemClass}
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
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 transition-colors duration-150 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 dark:bg-teal-500/10 dark:text-teal-400 dark:hover:bg-teal-500/15"
              >
                <Sparkles size={13} />
                Summary
              </button>
            ) : (
              <div className="mt-3 rounded-surface border border-teal-200 bg-teal-50/70 p-3 dark:border-teal-500/20 dark:bg-teal-500/10">
                <div className="flex items-center justify-between gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <div className="flex items-center gap-1.5">
                    <Sparkles size={13} />
                    AI classification
                  </div>
                  <button
                    onClick={() => setClassification(false)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-teal-600 transition-colors duration-150 hover:bg-teal-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 dark:text-teal-400 dark:hover:bg-teal-500/20"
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
        <ReplyBox key={threadId} threadId={threadId} disabledReason={replyDisabledReason} />
      </div>
    </div>
  )
}
