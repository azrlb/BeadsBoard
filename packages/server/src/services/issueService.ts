import { getPool } from '../config/db.js'
import type { RowDataPacket } from 'mysql2'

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

export interface IssueRow extends RowDataPacket {
  id: string
  title: string
  description: string | null
  status: string
  priority: number
  type: string        // aliased from issue_type in SELECT
  labels: string | null
  assignee: string | null
  created_at: string
  updated_at: string
}

export interface DependencyRow extends RowDataPacket {
  blocker_id: string
  blocked_id: string
}

export interface ListIssuesOptions {
  status?: string
  priority?: number
  label?: string
  search?: string
  prefix?: string
}

async function fetchDependencies(): Promise<{ blockedBy: Map<string, string[]>; blocks: Map<string, string[]> }> {
  const pool = getPool()
  const blockedBy = new Map<string, string[]>()
  const blocks = new Map<string, string[]>()

  try {
    // Try common beads dependency table names
    const [rows] = await pool.query<DependencyRow[]>(
      'SELECT blocker_id, blocked_id FROM dependencies'
    )
    for (const row of rows) {
      if (!blockedBy.has(row.blocked_id)) blockedBy.set(row.blocked_id, [])
      blockedBy.get(row.blocked_id)!.push(row.blocker_id)
      if (!blocks.has(row.blocker_id)) blocks.set(row.blocker_id, [])
      blocks.get(row.blocker_id)!.push(row.blocked_id)
    }
  } catch {
    // Table may not exist or have different name — silently skip
  }
  return { blockedBy, blocks }
}

export async function listIssues(options: ListIssuesOptions = {}): Promise<Issue[]> {
  const pool = getPool()

  // Use COALESCE for optional columns — issue_type aliased as type, labels falls back to NULL
  let sql = `
    SELECT id, title, description, status, priority,
           COALESCE(issue_type, '') AS type,
           NULL AS labels,
           assignee, created_at, updated_at
    FROM issues
    WHERE 1=1
  `
  const params: unknown[] = []

  if (options.status) {
    sql += ' AND status = ?'
    params.push(options.status)
  }
  if (options.priority !== undefined) {
    sql += ' AND priority = ?'
    params.push(options.priority)
  }
  if (options.label) {
    // no-op for now — labels not in Beads schema
  }
  if (options.search) {
    sql += ' AND (title LIKE ? OR description LIKE ?)'
    params.push(`%${options.search}%`, `%${options.search}%`)
  }
  if (options.prefix) {
    sql += ' AND id LIKE ?'
    params.push(`${options.prefix}-%`)
  }

  sql += ' ORDER BY priority ASC, created_at DESC'

  const [rows] = await pool.query<IssueRow[]>(sql, params)
  const { blockedBy, blocks } = await fetchDependencies()

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    status: r.status,
    priority: r.priority,
    type: r.type,
    labels: r.labels ? r.labels.split(',').map((l) => l.trim()).filter(Boolean) : [],
    assignee: r.assignee,
    created_at: r.created_at,
    updated_at: r.updated_at,
    prefix: r.id.split('-')[0] ?? '',
    number: parseInt(r.id.split('-')[1] ?? '0', 10),
    blocked_by: blockedBy.get(r.id) ?? [],
    blocks: blocks.get(r.id) ?? [],
  }))
}

export async function getIssue(id: string): Promise<Issue | null> {
  const pool = getPool()
  const [rows] = await pool.query<IssueRow[]>(
    `SELECT id, title, description, status, priority,
            COALESCE(issue_type, '') AS type,
            NULL AS labels,
            assignee, created_at, updated_at
     FROM issues WHERE id = ? LIMIT 1`,
    [id]
  )
  if (rows.length === 0) return null
  const r = rows[0]!
  const { blockedBy, blocks } = await fetchDependencies()

  return {
    id: r.id,
    title: r.title,
    description: r.description,
    status: r.status,
    priority: r.priority,
    type: r.type,
    labels: r.labels ? r.labels.split(',').map((l) => l.trim()).filter(Boolean) : [],
    assignee: r.assignee,
    created_at: r.created_at,
    updated_at: r.updated_at,
    prefix: r.id.split('-')[0] ?? '',
    number: parseInt(r.id.split('-')[1] ?? '0', 10),
    blocked_by: blockedBy.get(r.id) ?? [],
    blocks: blocks.get(r.id) ?? [],
  }
}

export async function updateIssue(
  id: string,
  updates: Partial<Pick<Issue, 'title' | 'description' | 'status' | 'priority' | 'type' | 'assignee' | 'labels'>>
): Promise<void> {
  const pool = getPool()
  const fields: string[] = []
  const params: unknown[] = []

  if (updates.title !== undefined) { fields.push('title = ?'); params.push(updates.title) }
  if (updates.description !== undefined) { fields.push('description = ?'); params.push(updates.description) }
  if (updates.status !== undefined) { fields.push('status = ?'); params.push(updates.status) }
  if (updates.priority !== undefined) { fields.push('priority = ?'); params.push(updates.priority) }
  if (updates.type !== undefined) { fields.push('issue_type = ?'); params.push(updates.type) }
  if (updates.assignee !== undefined) { fields.push('assignee = ?'); params.push(updates.assignee) }
  if (updates.labels !== undefined) { fields.push('labels = ?'); params.push(updates.labels.join(',')) }

  if (fields.length === 0) return

  fields.push('updated_at = NOW()')
  params.push(id)

  await pool.query(`UPDATE issues SET ${fields.join(', ')} WHERE id = ?`, params)
}

export async function getStatuses(): Promise<string[]> {
  const pool = getPool()
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT status FROM issues ORDER BY status')
    return rows.map((r) => r['status'] as string)
  } catch {
    return ['open', 'in-progress', 'review', 'done', 'closed']
  }
}

export async function getLabels(): Promise<string[]> {
  const pool = getPool()
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT labels FROM issues WHERE labels IS NOT NULL AND labels != ""')
    const labelSet = new Set<string>()
    for (const row of rows) {
      const lblStr = row['labels'] as string
      lblStr.split(',').map((l) => l.trim()).filter(Boolean).forEach((l) => labelSet.add(l))
    }
    return [...labelSet].sort()
  } catch {
    return []
  }
}

export async function getPrefixes(): Promise<string[]> {
  const pool = getPool()
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT LEFT(id, LOCATE("-", id) - 1) as prefix FROM issues WHERE id LIKE "%-%"')
    return rows.map((r) => r['prefix'] as string).filter(Boolean).sort()
  } catch {
    return []
  }
}
