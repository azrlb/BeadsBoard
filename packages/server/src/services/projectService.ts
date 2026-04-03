import fs from 'fs'
import path from 'path'
import { glob } from 'glob'
import { ENV } from '../config/env.js'

export interface BeadsProject {
  name: string
  path: string
  beadsDir: string
  prefix: string | null
  database: string | null
  lastModified: string
}

interface BeadsConfig {
  prefix?: string
  database?: string
  dolt?: { database?: string }
}

function readBeadsConfig(beadsDir: string): BeadsConfig {
  const configFiles = ['config.json', 'config.yaml', 'config.yml', '.config']
  for (const file of configFiles) {
    const configPath = path.join(beadsDir, file)
    if (fs.existsSync(configPath)) {
      try {
        const content = fs.readFileSync(configPath, 'utf-8')
        if (file.endsWith('.json')) {
          return JSON.parse(content) as BeadsConfig
        }
        // Simple yaml key: value parser for prefix and database
        const cfg: BeadsConfig = {}
        for (const line of content.split('\n')) {
          const match = line.match(/^(\w+):\s*(.+)$/)
          if (match) {
            const [, key, val] = match
            if (key === 'prefix') cfg.prefix = val!.trim().replace(/['"]/g, '')
            if (key === 'database') cfg.database = val!.trim().replace(/['"]/g, '')
          }
        }
        return cfg
      } catch {
        // ignore parse errors
      }
    }
  }
  return {}
}

export async function discoverProjects(rootDir?: string): Promise<BeadsProject[]> {
  const searchRoot = rootDir ?? ENV.PROJECTS_ROOT

  // Find all .beads directories recursively (max depth 4 to avoid deep traversal)
  const patterns = [
    `${searchRoot}/*/.beads`,
    `${searchRoot}/*/*/.beads`,
    `${searchRoot}/*/*/*/.beads`,
  ]

  const found: string[] = []
  for (const pattern of patterns) {
    try {
      const matches = await glob(pattern, { maxDepth: 5 })
      found.push(...matches)
    } catch {
      // ignore glob errors for individual patterns
    }
  }

  const projects: BeadsProject[] = []
  const seen = new Set<string>()

  for (const beadsDir of found) {
    const projectPath = path.dirname(beadsDir)
    if (seen.has(projectPath)) continue
    seen.add(projectPath)

    const name = path.basename(projectPath)
    const cfg = readBeadsConfig(beadsDir)

    let lastModified = ''
    try {
      const stat = fs.statSync(beadsDir)
      lastModified = stat.mtime.toISOString()
    } catch {
      lastModified = new Date().toISOString()
    }

    // Try to figure out the Dolt database name from config or project name
    const database = cfg.database ?? cfg.dolt?.database ?? null

    projects.push({
      name,
      path: projectPath,
      beadsDir,
      prefix: cfg.prefix ?? null,
      database,
      lastModified,
    })
  }

  // Sort by most recently modified
  projects.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime())
  return projects
}

export async function getProjectDatabases(): Promise<Array<{ project: BeadsProject; database: string }>> {
  const projects = await discoverProjects()
  return projects
    .filter((p) => p.database !== null)
    .map((p) => ({ project: p, database: p.database! }))
}
