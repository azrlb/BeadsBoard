import { getPool } from '../config/db.js'
import type { RowDataPacket } from 'mysql2'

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

export interface ActivityRow extends RowDataPacket {
  id: string
  issue_id: string
  event_type: string
  field: string | null
  old_value: string | null
  new_value: string | null
  created_at: string
  actor: string | null
}

export async function getActivityForIssue(issueId: string, limit = 50): Promise<ActivityEvent[]> {
  const pool = getPool()

  // Try common activity/event table names that bd might use
  const tableNames = ['events', 'activity', 'issue_events', 'audit_log']

  for (const table of tableNames) {
    try {
      const [rows] = await pool.query<ActivityRow[]>(
        `SELECT * FROM ${table} WHERE issue_id = ? ORDER BY created_at DESC LIMIT ?`,
        [issueId, limit]
      )
      return rows.map((r) => ({
        id: r.id,
        issue_id: r.issue_id,
        event_type: r.event_type,
        field: r.field,
        old_value: r.old_value,
        new_value: r.new_value,
        created_at: r.created_at,
        actor: r.actor,
      }))
    } catch {
      // table doesn't exist, try next
    }
  }

  return []
}

export async function getRecentActivity(limit = 100): Promise<ActivityEvent[]> {
  const pool = getPool()
  const tableNames = ['events', 'activity', 'issue_events', 'audit_log']

  for (const table of tableNames) {
    try {
      const [rows] = await pool.query<ActivityRow[]>(
        `SELECT * FROM ${table} ORDER BY created_at DESC LIMIT ?`,
        [limit]
      )
      return rows.map((r) => ({
        id: r.id,
        issue_id: r.issue_id,
        event_type: r.event_type,
        field: r.field,
        old_value: r.old_value,
        new_value: r.new_value,
        created_at: r.created_at,
        actor: r.actor,
      }))
    } catch {
      // table doesn't exist, try next
    }
  }

  return []
}
