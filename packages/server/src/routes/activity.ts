import { Router } from 'express'
import { asyncHandler } from '../middleware/errorHandler.js'
import { getActivityForIssue, getRecentActivity } from '../services/activityService.js'

const router = Router()

// GET /api/activity — recent activity across all issues
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rawLimit = Array.isArray(req.query['limit']) ? req.query['limit'][0] : req.query['limit']
    const limit = Math.min(parseInt((rawLimit as string) ?? '100', 10), 500)
    const events = await getRecentActivity(limit)
    res.json({ success: true, data: events })
  })
)

// GET /api/activity/:issueId — activity for a specific issue
router.get(
  '/:issueId',
  asyncHandler(async (req, res) => {
    const rawLimit2 = Array.isArray(req.query['limit']) ? req.query['limit'][0] : req.query['limit']
    const limit = Math.min(parseInt((rawLimit2 as string) ?? '50', 10), 200)
    const events = await getActivityForIssue(String(req.params['issueId'] ?? ''), limit)
    res.json({ success: true, data: events })
  })
)

export default router
