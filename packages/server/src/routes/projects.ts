import { Router } from 'express'
import { asyncHandler } from '../middleware/errorHandler.js'
import { discoverProjects } from '../services/projectService.js'
import { listDatabases, switchDatabase, getCurrentDatabase } from '../config/db.js'

const router = Router()

// GET /api/projects — discover local .beads projects
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const projects = await discoverProjects()
    res.json({ success: true, data: projects })
  })
)

// GET /api/projects/databases — list Dolt databases available on the sql-server
router.get(
  '/databases',
  asyncHandler(async (_req, res) => {
    const databases = await listDatabases()
    const current = getCurrentDatabase()
    res.json({ success: true, data: { databases, current } })
  })
)

// POST /api/projects/switch — switch active database
router.post(
  '/switch',
  asyncHandler(async (req, res) => {
    const { database } = req.body as { database?: string }
    if (!database || typeof database !== 'string') {
      res.status(400).json({ success: false, error: 'database is required' })
      return
    }
    await switchDatabase(database)
    res.json({ success: true, data: { current: database } })
  })
)

export default router
