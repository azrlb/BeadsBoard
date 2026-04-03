import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the db module before importing the service
vi.mock('../config/db.js', () => {
  const mockQuery = vi.fn()
  const mockGetConnection = vi.fn().mockResolvedValue({ ping: vi.fn(), release: vi.fn() })
  return {
    getPool: vi.fn(() => ({ query: mockQuery, getConnection: mockGetConnection })),
    getCurrentDatabase: vi.fn(() => 'test_db'),
    initPool: vi.fn(),
    switchDatabase: vi.fn(),
    listDatabases: vi.fn().mockResolvedValue(['test_db', 'another_db']),
    getDefaultConfig: vi.fn(() => ({ host: '127.0.0.1', port: 3306, user: 'root', password: '', database: 'test_db' })),
  }
})

const mockIssueRows = [
  {
    id: 'TEST-1',
    title: 'First issue',
    description: 'A test issue',
    status: 'open',
    priority: 1,
    type: 'feature',
    labels: 'tag1,tag2',
    assignee: null,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'TEST-2',
    title: 'Second issue',
    description: null,
    status: 'in-progress',
    priority: 0,
    type: 'bug',
    labels: null,
    assignee: 'bob',
    created_at: '2025-01-02T00:00:00Z',
    updated_at: '2025-01-02T00:00:00Z',
  },
]

describe('issueService', () => {
  let mockQuery: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    const { getPool } = await import('../config/db.js')
    const pool = getPool()
    mockQuery = (pool as unknown as { query: ReturnType<typeof vi.fn> }).query
    mockQuery.mockReset()
  })

  describe('listIssues', () => {
    it('returns parsed issues with labels as arrays', async () => {
      mockQuery
        .mockResolvedValueOnce([mockIssueRows])
        .mockRejectedValueOnce(new Error('no table')) // dependency query fails gracefully

      const { listIssues } = await import('../services/issueService.js')
      const issues = await listIssues()

      expect(issues).toHaveLength(2)
      expect(issues[0]!.id).toBe('TEST-1')
      expect(issues[0]!.labels).toEqual(['tag1', 'tag2'])
      expect(issues[1]!.labels).toEqual([])
    })

    it('parses prefix and number from issue id', async () => {
      mockQuery
        .mockResolvedValueOnce([[mockIssueRows[0]]])
        .mockRejectedValueOnce(new Error('no table'))

      const { listIssues } = await import('../services/issueService.js')
      const issues = await listIssues()

      expect(issues[0]!.prefix).toBe('TEST')
      expect(issues[0]!.number).toBe(1)
    })

    it('handles missing labels gracefully', async () => {
      mockQuery
        .mockResolvedValueOnce([[mockIssueRows[1]]])
        .mockRejectedValueOnce(new Error('no table'))

      const { listIssues } = await import('../services/issueService.js')
      const issues = await listIssues()

      expect(issues[0]!.labels).toEqual([])
      expect(issues[0]!.assignee).toBe('bob')
    })
  })

  describe('getIssue', () => {
    it('returns null when issue not found', async () => {
      mockQuery
        .mockResolvedValueOnce([[]])
        .mockRejectedValueOnce(new Error('no table'))

      const { getIssue } = await import('../services/issueService.js')
      const result = await getIssue('NONEXISTENT-99')

      expect(result).toBeNull()
    })

    it('returns issue with dependency data', async () => {
      const depRows = [{ blocker_id: 'TEST-1', blocked_id: 'TEST-2' }]
      mockQuery
        .mockResolvedValueOnce([[mockIssueRows[1]]])
        .mockResolvedValueOnce([depRows])

      const { getIssue } = await import('../services/issueService.js')
      const issue = await getIssue('TEST-2')

      expect(issue).not.toBeNull()
      expect(issue!.blocked_by).toContain('TEST-1')
    })
  })

  describe('updateIssue', () => {
    it('does nothing when no fields to update', async () => {
      const { updateIssue } = await import('../services/issueService.js')
      await updateIssue('TEST-1', {})
      expect(mockQuery).not.toHaveBeenCalled()
    })

    it('updates status and sets updated_at', async () => {
      mockQuery.mockResolvedValueOnce([{ affectedRows: 1 }])

      const { updateIssue } = await import('../services/issueService.js')
      await updateIssue('TEST-1', { status: 'done' })

      expect(mockQuery).toHaveBeenCalledOnce()
      const [sql, params] = mockQuery.mock.calls[0] as [string, unknown[]]
      expect(sql).toContain('UPDATE issues')
      expect(sql).toContain('status = ?')
      expect(params).toContain('done')
      expect(params).toContain('TEST-1')
    })

    it('serializes labels array to comma-separated string', async () => {
      mockQuery.mockResolvedValueOnce([{ affectedRows: 1 }])

      const { updateIssue } = await import('../services/issueService.js')
      await updateIssue('TEST-1', { labels: ['epic-1', 'needs-review'] })

      const [, params] = mockQuery.mock.calls[0] as [string, unknown[]]
      expect(params).toContain('epic-1,needs-review')
    })
  })
})
