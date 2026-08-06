export interface User {
  id: number
  email: string
  name: string
  picture: string
}

export type Category = 'billing' | 'technical' | 'general' | 'complaint' | 'spam'
export type Urgency = 'low' | 'medium' | 'high'
export type Sentiment = 'positive' | 'neutral' | 'negative'
export type Status = 'open' | 'resolved'
export type SortOrder = 'newest' | 'oldest'

export interface ThreadFilters {
  status?: Status
  category?: Category
  urgency?: Urgency
  sentiment?: Sentiment
  search?: string
  mine?: boolean
  unassigned?: boolean
  sort?: SortOrder
}

export interface Thread {
  id: number
  thread_id: string
  sender_email: string
  name: string
  subject: string
  category: Category | (string & {})
  urgency: Urgency | (string & {})
  sentiment: Sentiment | (string & {})
  summary: string
  assigned: number
  assigned_name: string | null
  status: Status | (string & {})
  resolved_by: number
  created_at: string
  updated_at: string
}

export interface Messages{
  id: number,
  thread_id: number,
  sender_email:string,
  body: string,
  gid: string,
  created_at: string,
  // Client-only: absent on real server data, present only on an optimistic entry mid-flight.
  status?: 'sending' | 'sent' | 'failed'
}
