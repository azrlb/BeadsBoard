import { useState, useCallback } from 'react'
import type { Issue, IssueMeta, BeadsProject } from '../types/index.js'

// Simple React state store — no Zustand/Redux to keep deps minimal
export interface Filters {
  search: string
  priority: number | undefined
  label: string | undefined
  prefix: string | undefined
  status: string | undefined
}

export interface AppState {
  issues: Issue[]
  meta: IssueMeta | null
  projects: BeadsProject[]
  currentDatabase: string | null
  selectedIssueId: string | null
  filters: Filters
  loading: boolean
  error: string | null
}

export interface AppActions {
  setIssues: (issues: Issue[]) => void
  updateIssueLocal: (id: string, updates: Partial<Issue>) => void
  moveIssue: (id: string, newStatus: string) => void
  setMeta: (meta: IssueMeta) => void
  setProjects: (projects: BeadsProject[]) => void
  setCurrentDatabase: (db: string | null) => void
  setSelectedIssueId: (id: string | null) => void
  setFilters: (filters: Partial<Filters>) => void
  resetFilters: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

const defaultFilters: Filters = {
  search: '',
  priority: undefined,
  label: undefined,
  prefix: undefined,
  status: undefined,
}

export function useAppStore(): AppState & AppActions {
  const [issues, setIssuesState] = useState<Issue[]>([])
  const [meta, setMeta] = useState<IssueMeta | null>(null)
  const [projects, setProjects] = useState<BeadsProject[]>([])
  const [currentDatabase, setCurrentDatabase] = useState<string | null>(null)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const [filters, setFiltersState] = useState<Filters>(defaultFilters)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setIssues = useCallback((newIssues: Issue[]) => setIssuesState(newIssues), [])

  const updateIssueLocal = useCallback((id: string, updates: Partial<Issue>) => {
    setIssuesState((prev) =>
      prev.map((issue) => (issue.id === id ? { ...issue, ...updates } : issue))
    )
  }, [])

  const moveIssue = useCallback((id: string, newStatus: string) => {
    setIssuesState((prev) =>
      prev.map((issue) => (issue.id === id ? { ...issue, status: newStatus } : issue))
    )
  }, [])

  const setFilters = useCallback((partial: Partial<Filters>) => {
    setFiltersState((prev) => ({ ...prev, ...partial }))
  }, [])

  const resetFilters = useCallback(() => setFiltersState(defaultFilters), [])

  return {
    issues,
    meta,
    projects,
    currentDatabase,
    selectedIssueId,
    filters,
    loading,
    error,
    setIssues,
    updateIssueLocal,
    moveIssue,
    setMeta,
    setProjects,
    setCurrentDatabase,
    setSelectedIssueId,
    setFilters,
    resetFilters,
    setLoading,
    setError,
  }
}
