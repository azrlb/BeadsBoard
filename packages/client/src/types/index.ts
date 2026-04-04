export interface Issue {
  id: string
  title: string
  description: string | null
  status: string
  priority: number
  type: string
  labels: string[]
  assignee: string | null
  created_at: string
  updated_at: string
  prefix: string
  number: number
  blocked_by: string[]
  blocks: string[]
}

export interface IssueUpdate {
  title?: string
  description?: string | null
  status?: string
  priority?: number
  type?: string
  assignee?: string | null
  labels?: string[]
}

export interface IssueMeta {
  statuses: string[]
  labels: string[]
  prefixes: string[]
}

export interface BeadsProject {
  name: string
  path: string
  beadsDir: string
  prefix: string | null
  database: string | null
  lastModified: string
}

export interface DatabasesResponse {
  databases: string[]
  current: string
}

export interface ActivityEvent {
  id: string
  issue_id: string
  event_type: string
  field: string | null
  old_value: string | null
  new_value: string | null
  created_at: string
  actor: string | null
}

export type Priority = 0 | 1 | 2 | 3

export const PRIORITY_LABELS: Record<Priority, string> = {
  0: 'P0',
  1: 'P1',
  2: 'P2',
  3: 'P3',
}

export const PRIORITY_COLORS: Record<Priority, string> = {
  0: 'bg-red-500 text-white',
  1: 'bg-orange-400 text-white',
  2: 'bg-yellow-400 text-gray-900',
  3: 'bg-gray-500 text-white',
}

export const PRIORITY_BORDER_COLORS: Record<Priority, string> = {
  0: 'border-l-red-500',
  1: 'border-l-orange-400',
  2: 'border-l-yellow-400',
  3: 'border-l-gray-500',
}

// Canonical column order: open > in_progress > done > deferred
// 'done' and 'closed' both map to the Done column (DONE_COLUMN_ID)
export const DONE_COLUMN_ID = 'done'
export const DONE_STATUSES = new Set(['done', 'closed'])

// STATUS_ORDER drives left-to-right column ordering.
// 'closed' maps to same order position as 'done' — both appear in the Done column.
export const STATUS_ORDER: Record<string, number> = {
  'open': 0,
  'in-progress': 1,
  'in_progress': 1,
  'done': 2,
  'closed': 2,
  'deferred': 3,
}

// Canonical column set — what columns are rendered (not raw statuses)
export const CANONICAL_COLUMNS = ['open', 'in_progress', 'in-progress', 'done', 'deferred']

export const STATUS_COLORS: Record<string, string> = {
  'open': 'bg-blue-900/40 border-blue-700',
  'in-progress': 'bg-yellow-900/30 border-yellow-700',
  'in_progress': 'bg-yellow-900/30 border-yellow-700',
  'done': 'bg-green-900/30 border-green-700',
  'closed': 'bg-gray-800/50 border-gray-600',
  'deferred': 'bg-gray-800/50 border-gray-700',
}
