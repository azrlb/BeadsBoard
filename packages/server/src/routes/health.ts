import { Router } from 'express'
import { getPool, getCurrentDatabase } from '../config/db.js'

const router = Router()

router.get('/', async (_req, res) => {
  const status = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: getCurrentDatabase() || null,
    db_connected: false,
  }

  try {
    const pool = getPool()
    const conn = await pool.getConnection()
    await conn.ping()
    conn.release()
    status.db_connected = true
  } catch {
    status.status = 'degraded'
  }

  const httpStatus = status.db_connected ? 200 : 503
  res.status(httpStatus).json(status)
})

export default router
