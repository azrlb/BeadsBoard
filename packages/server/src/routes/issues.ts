import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/errorHandler.js'
import {
  listIssues,
  getIssue,
  updateIssue,
  getStatuses,
  getLabels,
  getPrefixes,
} from '../services/issueService.js'

const router = Router()

const ListQuerySchema = z.object({
  status: z.string().optional(),
  priority: z.coerce.number().int().min(0).max(3).optional(),
  label: z.string().optional(),
  search: z.string().optional(),
  prefix: z.string().optional(),
})

const UpdateBodySchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  status: z.string().optional(),
  priority: z.number().int().min(0).max(3).optional(),
  type: z.string().optional(),
  assignee: z.string().nullable().optional(),
  labels: z.array(z.string()).optional(),
})

// GET /api/issues
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = ListQuerySchema.safeParse(req.query)
    if (!query.success) {
      res.status(400).json({ success: false, error: 'Invalid query params', details: query.error.flatten() })
      return
    }
    const issues = await listIssues(query.data)
    res.json({ success: true, data: issues, count: issues.length })
  })
)

// GET /api/issues/meta
router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    const [statuses, labels, prefixes] = await Promise.all([
      getStatuses(),
      getLabels(),
      getPrefixes(),
    ])
    res.json({ success: true, data: { statuses, labels, prefixes } })
  })
)

// GET /api/issues/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const reqId = String(req.params['id'] ?? '')
    const issue = await getIssue(reqId)
    if (!issue) {
      res.status(404).json({ success: false, error: `Issue ${reqId} not found` })
      return
    }
    res.json({ success: true, data: issue })
  })
)

// PATCH /api/issues/:id
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const body = UpdateBodySchema.safeParse(req.body)
    if (!body.success) {
      res.status(400).json({ success: false, error: 'Invalid body', details: body.error.flatten() })
      return
    }
    const issueId = String(req.params['id'] ?? '')
    // Check existence before updating
    const existing = await getIssue(issueId)
    if (!existing) {
      res.status(404).json({ success: false, error: `Issue ${issueId} not found` })
      return
    }
    await updateIssue(issueId, body.data)
    const updated = await getIssue(issueId)
    res.json({ success: true, data: updated })
  })
)

export default router
