import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { apiFetch } from './client'
import { useMe } from './auth'
import type { Thread, Messages, ThreadFilters } from './types'

export interface ThreadsPageParam {
  offset: number
  limit: number
}

export function getThreadsPage(
  { offset, limit }: ThreadsPageParam,
  filters: ThreadFilters = {},
): Promise<Thread[]> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (filters.status) params.set('status', filters.status)
  if (filters.category) params.set('category', filters.category)
  if (filters.urgency) params.set('urgency', filters.urgency)
  if (filters.sentiment) params.set('sentiment', filters.sentiment)
  if (filters.search) params.set('search', filters.search)
  if (filters.mine) params.set('mine', 'true')
  if (filters.unassigned) params.set('unassigned', 'true')
  if (filters.sort) params.set('sort', filters.sort)
  return apiFetch<Thread[]>(`/api/threads?${params.toString()}`)
}

export function getThread(id: number): Promise<Thread> {
  return apiFetch<Thread>(`/api/threads/${id}`)
}

export function getThreadMessages(id:number): Promise<Messages[]> {
  return apiFetch<Messages[]>(`/api/threads/${id}/messages`)
}

export function assignThread(id: number): Promise<{id: number; assigned: number}>{
  return apiFetch(`/api/threads/${id}/assign`, {method: 'PATCH'})
}

export function unassignThread(id: number): Promise<{message: string}>{
  return apiFetch(`/api/threads/${id}/unassign`, {method: 'PATCH'})
}

export function resolveThread(id:number): Promise<{id: number; resolved_by: number; status:string}>{
  return apiFetch(`/api/threads/${id}/resolve`, {method: 'PATCH'})
}

export function createReply(id:number, body: string): Promise<Messages>{
  return apiFetch<Messages>(`/api/threads/${id}/messages`,{
    method: 'POST',
    body: JSON.stringify({body: body}),
  })
}

export function createDraft(id:number, instruction?: string): Promise<{draft:string}>{
  return apiFetch<{draft:string}>(`/api/threads/${id}/draft`,{
    method: 'POST',
    body: JSON.stringify({instructions: instruction})
  })
}

const FIRST_PAGE_SIZE = 10
const NEXT_PAGE_SIZE = 5

// Shared by both below — a hover-triggered prefetch can land on the exact
// same cache entry a scrolled, multi-page useThreadsInfinite is already
// showing (e.g. hovering "All categories" when no category filter is set
// produces an identical filters object). If that entry has more than one
// page loaded and a refetch can't compute page 2+'s params, it errors —
// and since it's the same cache entry, that error surfaces on the live
// list, not just the prefetch. Keeping one definition means both call
// sites can always resolve every already-loaded page, not just the first.
function getNextThreadsPageParam(lastPage: Thread[], _allPages: Thread[][], lastPageParam: unknown) {
  const { offset, limit } = lastPageParam as ThreadsPageParam
  if (lastPage.length < limit) return undefined
  return { offset: offset + limit, limit: NEXT_PAGE_SIZE }
}

/**
 * Warms the first page of a given filter combination ahead of time (e.g. on
 * hover over a filter option), so clicking it can resolve from cache instead
 * of showing a spinner. Shares the exact query key/shape useThreadsInfinite
 * uses, so a later click reads straight from what this already fetched.
 */
export function prefetchThreadsPage(queryClient: QueryClient, filters: ThreadFilters) {
  return queryClient.prefetchInfiniteQuery({
    queryKey: ['threads', 'infinite', filters],
    queryFn: ({ pageParam }) => getThreadsPage(pageParam as ThreadsPageParam, filters),
    initialPageParam: { offset: 0, limit: FIRST_PAGE_SIZE } as ThreadsPageParam,
    getNextPageParam: getNextThreadsPageParam,
  })
}

export function useThreadsInfinite(filters: ThreadFilters = {}) {
  return useInfiniteQuery({
    queryKey: ['threads', 'infinite', filters],
    queryFn: ({ pageParam }) => getThreadsPage(pageParam as ThreadsPageParam, filters),
    initialPageParam: { offset: 0, limit: FIRST_PAGE_SIZE } as ThreadsPageParam,
    getNextPageParam: getNextThreadsPageParam,
    refetchInterval: 3000,
  })
}

export function useThread(id: number | undefined) {
  return useQuery({
    queryKey: ['thread', id],
    queryFn: () => getThread(id as number),
    enabled: id !== undefined,
    refetchInterval: 10_000,
    staleTime: 30_000,
    refetchOnWindowFocus: false
  })
}


export function useThreadMessages(id:number | undefined){
  return useQuery({
    queryKey: ['thread', id, 'messages'],
    queryFn: () => getThreadMessages(id as number),
    enabled: id !== undefined,
    refetchInterval: 10_000,
    staleTime: 30_000,
    refetchOnWindowFocus: false
  })
}

export function useAssignThread(id: number | undefined){
  const queryClient = useQueryClient()
  const { data: me} = useMe()

  return useMutation({
    mutationFn: () => assignThread(id as number),
    onMutate: async () => {
      await queryClient.cancelQueries({queryKey: ['thread',id]})
      const previousThread = queryClient.getQueryData<Thread>(['thread',id])
      queryClient.setQueryData<Thread>(['thread', id], (old) =>
      old ? { ...old, assigned: me?.id as number, } : old
    )
    return {previousThread}
    },
    onError: (_err, _variables, context) => {
      if (context?.previousThread){
        queryClient.setQueryData(['thread',id], context.previousThread)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['thread',id]})
    }
  })
}

export function useUnassignThread(id: number | undefined){
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => unassignThread(id as number),
    onMutate: async () => {
      await queryClient.cancelQueries({queryKey: ['thread',id]})
      const previousThread = queryClient.getQueryData<Thread>(['thread',id])
      queryClient.setQueryData<Thread>(['thread', id], (old) =>
        old ? { ...old, assigned: null as unknown as number } : old
      )
      return {previousThread}
    },
    onError: (_err, _variables, context) => {
      if (context?.previousThread){
        queryClient.setQueryData(['thread',id], context.previousThread)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['thread',id]})
    }
  })
}

export function useResolveThread(id: number | undefined){
  const queryClient = useQueryClient()
  const { data: me} = useMe()

  return useMutation({
    mutationFn: () => resolveThread(id as number),
    onMutate: async () => {
      await queryClient.cancelQueries({queryKey: ['thread',id]})
      const previousThread = queryClient.getQueryData<Thread>(['thread',id])
      queryClient.setQueryData<Thread>(['thread', id], (old) =>
      old ? { ...old, resolved_by: me?.id as number, status: 'resolved'} : old
    )
    return {previousThread}
    },
    onError: (_err, _variables, context) => {
      if (context?.previousThread){
        queryClient.setQueryData(['thread',id], context.previousThread)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['thread',id]})
    }
  })
}

export function useCreateReply(id:number | undefined){
  const queryClient = useQueryClient()
  const { data: me } = useMe()

  return useMutation({
    mutationFn: (body:string) => createReply(id as number, body as string),
    onMutate: async (body: string) => {
      await queryClient.cancelQueries({queryKey: ['thread',id,'messages']})
      const previousMessages = queryClient.getQueryData<Messages[]>(['thread',id,'messages'])

      const tempId = -Date.now()
      const optimisticMessage: Messages = {
        id: tempId,
        thread_id: id as number,
        sender_email: me?.email ?? '',
        body,
        gid: '',
        created_at: new Date().toISOString(),
        status: 'sending',
      }
      queryClient.setQueryData<Messages[]>(['thread',id,'messages'], (old) =>
        old ? [...old, optimisticMessage] : [optimisticMessage]
      )

      return { previousMessages, tempId }
    },
    onError: (_err, _body, context) => {
      if (!context) return
      queryClient.setQueryData<Messages[]>(['thread',id,'messages'], (old) =>
        old?.map((message) =>
          message.id === context.tempId ? { ...message, status: 'failed' } : message
        )
      )
    },
    onSuccess: (sent, _body, context) => {
      queryClient.setQueryData<Messages[]>(['thread',id,'messages'], (old) =>
        old?.map((message) =>
          message.id === context.tempId ? { ...sent, status: 'sent' } : message
        )
      )
      setTimeout(() => {
        queryClient.invalidateQueries({queryKey: ['thread',id,'messages']})
      }, 800)
    }
  })
}

export function useCreateDraft(id: number | undefined){
  return useMutation({
    mutationFn: (instructions?:string) => createDraft(id as number,instructions),
  })
}
