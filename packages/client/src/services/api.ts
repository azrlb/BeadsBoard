import type {
  Issue,
  IssueUpdate,
  IssueMeta,
  BeadsProject,
  DatabasesResponse,
  ActivityEvent,
} from '../types/index.js'

const BASE = '/api'

async function request<T>(path: string, options?: RequestInit & { signal?: AbortSignal }): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const json = (await res.json()) as { success: boolean; data?: T; error?: string }
  if (!res.ok || !json.success) {
    throw new Error(json.error ?? `HTTP ${res.status}`)
  }
  return json.data as T
}

// Issues
export async function fetchIssues(params?: {
  status?: string
  priority?: number
  label?: string
  search?: string
  prefix?: string
  signal?: AbortSignal
}): Promise<Issue[]> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.priority !== undefined) qs.set('priority', String(params.priority))
  if (params?.label) qs.set('label', params.label)
  if (params?.search) qs.set('search', params.search)
  if (params?.prefix) qs.set('prefix', params.prefix)
  const query = qs.toString() ? `?${qs.toString()}` : ''
  return request<Issue[]>(`/issues${query}`, { signal: params?.signal })
}

export async function fetchIssue(id: string): Promise<Issue> {
  return request<Issue>(`/issues/${id}`)
}

export async function updateIssue(id: string, updates: IssueUpdate): Promise<Issue> {
  return request<Issue>(`/issues/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export async function fetchIssueMeta(): Promise<IssueMeta> {
  return request<IssueMeta>('/issues/meta')
}

// Projects
export async function fetchProjects(): Promise<BeadsProject[]> {
  return request<BeadsProject[]>('/projects')
}

export async function fetchDatabases(): Promise<DatabasesResponse> {
  return request<DatabasesResponse>('/projects/databases')
}

export async function switchDatabase(database: string): Promise<{ current: string }> {
  return request<{ current: string }>('/projects/switch', {
    method: 'POST',
    body: JSON.stringify({ database }),
  })
}

// Activity
export async function fetchRecentActivity(limit?: number): Promise<ActivityEvent[]> {
  const qs = limit ? `?limit=${limit}` : ''
  return request<ActivityEvent[]>(`/activity${qs}`)
}

export async function fetchIssueActivity(issueId: string): Promise<ActivityEvent[]> {
  return request<ActivityEvent[]>(`/activity/${issueId}`)
}

// Health
export async function checkHealth(): Promise<{ status: string; database: string | null; db_connected: boolean }> {
  const res = await fetch('/health')
  return res.json() as Promise<{ status: string; database: string | null; db_connected: boolean }>
}
