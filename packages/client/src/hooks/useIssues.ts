import { useEffect, useCallback, useRef } from 'react'
import { fetchIssues, fetchIssueMeta, updateIssue as apiUpdateIssue } from '../services/api.js'
import type { Filters, AppActions } from '../store/useAppStore.js'
import type { IssueUpdate } from '../types/index.js'

interface UseIssuesOptions {
  filters: Filters
  currentDatabase: string | null
  actions: Pick<AppActions, 'setIssues' | 'setMeta' | 'updateIssueLocal' | 'setLoading' | 'setError'>
}

export function useIssues({ filters, currentDatabase, actions }: UseIssuesOptions) {
  const abortRef = useRef<AbortController | null>(null)

  const loadIssues = useCallback(async () => {
    if (!currentDatabase) return
    // Cancel previous request
    abortRef.current?.abort()
    abortRef.current = new AbortController()

    actions.setLoading(true)
    actions.setError(null)
    const signal = abortRef.current.signal
    try {
      const [issues, meta] = await Promise.all([
        fetchIssues({
          search: filters.search || undefined,
          priority: filters.priority,
          label: filters.label,
          prefix: filters.prefix,
          status: filters.status,
          signal,
        }),
        fetchIssueMeta(),
      ])
      actions.setIssues(issues)
      actions.setMeta(meta)
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        actions.setError((err as Error).message)
      }
    } finally {
      actions.setLoading(false)
    }
  }, [currentDatabase, filters, actions])

  useEffect(() => {
    void loadIssues()
    // Poll every 30 seconds
    const interval = setInterval(() => void loadIssues(), 30_000)
    return () => {
      clearInterval(interval)
      abortRef.current?.abort()
    }
  }, [loadIssues])

  const updateIssue = useCallback(
    async (id: string, updates: IssueUpdate) => {
      // Optimistic update
      actions.updateIssueLocal(id, updates as Parameters<typeof actions.updateIssueLocal>[1])
      try {
        const updated = await apiUpdateIssue(id, updates)
        actions.updateIssueLocal(id, updated)
      } catch (err) {
        // Revert — reload all
        actions.setError((err as Error).message)
        void loadIssues()
      }
    },
    [actions, loadIssues]
  )

  return { loadIssues, updateIssue }
}
