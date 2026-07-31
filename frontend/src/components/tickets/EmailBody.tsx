import { useState } from 'react'
import DOMPurify from 'dompurify'
import type { Messages } from '../../api/types'
import { formatTimestamp } from '../../lib/formatDate'

const LATEST_COUNT = 3

function StatusTag({ status }: { status: NonNullable<Messages['status']> }) {
  if (status === 'sending') {
    return <span className="italic text-zinc-400 dark:text-zinc-500">Sending…</span>
  }
  if (status === 'sent') {
    return <span className="text-teal-600 dark:text-teal-400">Sent</span>
  }
  return <span className="font-medium text-red-500">Failed to send</span>
}

function MessageCard({message, isAgent}: {message: Messages, isAgent: boolean}){
  return(
    <div className={`mb-4 flex ${isAgent ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded border p-3 transition-opacity ${
        message.status === 'sending' ? 'opacity-60' : ''
      } ${
        message.status === 'failed'
          ? 'border-red-300 bg-red-50 dark:border-red-800/40 dark:bg-red-500/10'
          : isAgent
            ? 'border-teal-200 bg-teal-50 dark:border-teal-800/40 dark:bg-teal-500/10'
            : 'border-zinc-200 bg-white dark:border-zinc-600 dark:bg-zinc-800'
      }`}>
        <div className="mb-1 flex items-baseline justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">{message.sender_email}</span>
          {message.status ? <StatusTag status={message.status} /> : <span>{formatTimestamp(message.created_at)}</span>}
        </div>
        <div
          className="whitespace-pre-wrap break-words text-sm text-zinc-800 dark:text-zinc-200 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:text-teal-600 [&_a]:underline [&_p]:mb-2 [&_p:last-child]:mb-0"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.body) }}
        />
      </div>
    </div>
  )
}
export function EmailBody({ messages, customerEmail }: { messages: Messages[]; customerEmail:string }) {
  const [expanded, setExpanded] = useState(false)

  const showFirstSeparately = messages.length > LATEST_COUNT
  const first = messages[0]
  const latest = messages.slice(-LATEST_COUNT)
  const middle = showFirstSeparately ? messages.slice(1,-LATEST_COUNT) : []
  
    return (
      <div className="mt-6">
        {showFirstSeparately && (
          <MessageCard message={first} isAgent={first.sender_email !== customerEmail}/>
        )}
        {middle.length > 0 && !expanded && (
          <button
            onClick={() => setExpanded(true)}  
            className="mb-4 w-full rounded border border-dashed border-zinc-300 py-2 text-xs text-zinc-500 hover:bg-zinc-50 dark:border-zinc-600 
            dark:text-zinc-400 dark:hover:bg-zinc-700/40"
          >
            {middle.length} earlier {middle.length === 1 ? 'message' : 'messages'} hidden - click to expand
          </button>
        )}
        {expanded && middle.map((message) => (
        <MessageCard key={message.id} message={message} isAgent={message.sender_email !== customerEmail} />
      ))}
      {latest.map((message) => (
        <MessageCard key={message.id} message={message} isAgent={message.sender_email !== customerEmail} />
      ))}
      </div>
    )
}
