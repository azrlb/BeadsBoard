import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchIssues, fetchIssue, updateIssue, fetchIssueMeta, switchDatabase } from '../services/api.js'

const mockIssue = {
  id: 'TEST-1',
  title: 'Test issue',
  description: 'Description',
  status: 'open',
  priority: 1,
  type: 'feature',
  labels: ['tag1'],
  assignee: null,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
  prefix: 'TEST',
  number: 1,
  blocked_by: [],
  blocks: [],
}

function mockFetch(data: unknown, ok = true) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 400,
    json: vi.fn().mockResolvedValue(ok
      ? { success: true, data }
      : { success: false, error: 'Bad request' }
    ),
  }))
}

describe('api service', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  describe('fetchIssues', () => {
    it('calls /api/issues and returns issues array', async () => {
      mockFetch([mockIssue])
      const issues = await fetchIssues()
      expect(issues).toHaveLength(1)
      expect(issues[0]!.id).toBe('TEST-1')
      const fetchMock = vi.mocked(fetch)
      expect(fetchMock).toHaveBeenCalledWith('/api/issues', expect.any(Object))
    })

    it('builds query string from filters', async () => {
      mockFetch([])
      await fetchIssues({ status: 'open', priority: 1, label: 'epic-1', search: 'hello' })
      const fetchMock = vi.mocked(fetch)
      const url = (fetchMock.mock.calls[0]![0] as string)
      expect(url).toContain('status=open')
      expect(url).toContain('priority=1')
      expect(url).toContain('label=epic-1')
      expect(url).toContain('search=hello')
    })

    it('throws on error response', async () => {
      mockFetch(null, false)
      await expect(fetchIssues()).rejects.toThrow('Bad request')
    })
  })

  describe('fetchIssue', () => {
    it('calls /api/issues/:id', async () => {
      mockFetch(mockIssue)
      const issue = await fetchIssue('TEST-1')
      expect(issue.id).toBe('TEST-1')
      const fetchMock = vi.mocked(fetch)
      expect(fetchMock.mock.calls[0]![0]).toContain('/api/issues/TEST-1')
    })
  })

  describe('updateIssue', () => {
    it('PATCHes /api/issues/:id with updates', async () => {
      mockFetch({ ...mockIssue, status: 'done' })
      const updated = await updateIssue('TEST-1', { status: 'done' })
      expect(updated.status).toBe('done')
      const fetchMock = vi.mocked(fetch)
      const [url, opts] = fetchMock.mock.calls[0]!
      expect(url).toContain('/api/issues/TEST-1')
      expect((opts as RequestInit).method).toBe('PATCH')
      expect(JSON.parse((opts as RequestInit).body as string)).toEqual({ status: 'done' })
    })
  })

  describe('fetchIssueMeta', () => {
    it('returns statuses, labels, and prefixes', async () => {
      mockFetch({ statuses: ['open', 'done'], labels: ['epic-1'], prefixes: ['TEST'] })
      const meta = await fetchIssueMeta()
      expect(meta.statuses).toContain('open')
      expect(meta.labels).toContain('epic-1')
      expect(meta.prefixes).toContain('TEST')
    })
  })

  describe('switchDatabase', () => {
    it('POSTs to /api/projects/switch with database', async () => {
      mockFetch({ current: 'new_db' })
      const result = await switchDatabase('new_db')
      expect(result.current).toBe('new_db')
      const fetchMock = vi.mocked(fetch)
      const [url, opts] = fetchMock.mock.calls[0]!
      expect(url).toContain('/api/projects/switch')
      expect((opts as RequestInit).method).toBe('POST')
      expect(JSON.parse((opts as RequestInit).body as string)).toEqual({ database: 'new_db' })
    })
  })
})
