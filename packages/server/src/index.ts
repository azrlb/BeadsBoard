import express from 'express'
import cors from 'cors'
import { ENV } from './config/env.js'
import { initPool, getDefaultConfig } from './config/db.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import issueRoutes from './routes/issues.js'
import projectRoutes from './routes/projects.js'
import activityRoutes from './routes/activity.js'
import healthRoutes from './routes/health.js'

async function bootstrap() {
  // Try to connect to Dolt if a database is configured
  if (ENV.DOLT_DATABASE) {
    try {
      await initPool(getDefaultConfig())
      console.log(`[BeadsBoard] Connected to Dolt database: ${ENV.DOLT_DATABASE}`)
    } catch (err) {
      console.warn(`[BeadsBoard] Could not connect to Dolt on startup: ${(err as Error).message}`)
      console.warn('[BeadsBoard] Use POST /api/projects/switch to connect later.')
    }
  } else {
    console.log('[BeadsBoard] No DOLT_DATABASE set. Use POST /api/projects/switch to connect.')
  }

  const app = express()

  // Middleware
  app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }))
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Routes
  app.use('/health', healthRoutes)
  app.use('/api/issues', issueRoutes)
  app.use('/api/projects', projectRoutes)
  app.use('/api/activity', activityRoutes)

  // Serve built client in production
  if (ENV.NODE_ENV === 'production') {
    const { default: path } = await import('path')
    const { default: fs } = await import('fs')
    const clientDist = path.join(process.cwd(), '../../dist/client')
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist))
      // Only serve index.html for non-API routes — prevents wildcard from shadowing API 404s
      app.get(/^(?!\/api\/).*$/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')))
    }
  }

  // Error handlers (must be last)
  app.use(notFoundHandler)
  app.use(errorHandler)

  app.listen(ENV.PORT, ENV.HOST, () => {
    console.log(`[BeadsBoard] Server running on http://${ENV.HOST}:${ENV.PORT}`)
    console.log(`[BeadsBoard] Health check: http://${ENV.HOST}:${ENV.PORT}/health`)
    if (ENV.NODE_ENV === 'development') {
      console.log(`[BeadsBoard] Frontend dev server: http://localhost:5173`)
    }
  })
}

bootstrap().catch((err) => {
  console.error('[BeadsBoard] Fatal startup error:', err)
  process.exit(1)
})
