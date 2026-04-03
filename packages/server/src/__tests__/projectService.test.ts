import { describe, it, expect, vi, beforeEach } from 'vitest'
import path from 'path'

vi.mock('glob', () => ({
  glob: vi.fn(),
}))

vi.mock('fs', () => ({
  default: {
    existsSync: vi.fn(),
    readFileSync: vi.fn(),
    statSync: vi.fn(),
  },
}))

describe('projectService', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('discovers projects from .beads directories', async () => {
    const { glob } = await import('glob')
    const fs = (await import('fs')).default

    vi.mocked(glob).mockImplementation(async (pattern: string) => {
      if (pattern.includes('/*/.beads')) {
        return ['/projects/MyApp/.beads', '/projects/OtherApp/.beads']
      }
      return []
    })

    vi.mocked(fs.existsSync).mockReturnValue(false)
    vi.mocked(fs.statSync).mockReturnValue({ mtime: new Date('2025-01-01') } as ReturnType<typeof fs.statSync>)

    const { discoverProjects } = await import('../services/projectService.js')
    const projects = await discoverProjects('/projects')

    expect(projects).toHaveLength(2)
    const names = projects.map((p) => p.name)
    expect(names).toContain('MyApp')
    expect(names).toContain('OtherApp')
  })

  it('reads prefix from beads config', async () => {
    const { glob } = await import('glob')
    const fs = (await import('fs')).default

    vi.mocked(glob).mockImplementation(async (pattern: string) => {
      if (pattern.includes('/*/.beads')) return ['/projects/MyApp/.beads']
      return []
    })

    vi.mocked(fs.existsSync).mockImplementation((p) => {
      return String(p).endsWith('config.json')
    })

    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ prefix: 'MAP', database: 'myapp_db' })
    )

    vi.mocked(fs.statSync).mockReturnValue({ mtime: new Date() } as ReturnType<typeof fs.statSync>)

    const { discoverProjects } = await import('../services/projectService.js')
    const projects = await discoverProjects('/projects')

    expect(projects[0]!.prefix).toBe('MAP')
    expect(projects[0]!.database).toBe('myapp_db')
  })

  it('deduplicates projects with same path', async () => {
    const { glob } = await import('glob')
    const fs = (await import('fs')).default

    vi.mocked(glob).mockResolvedValue(['/projects/MyApp/.beads'])
    vi.mocked(fs.existsSync).mockReturnValue(false)
    vi.mocked(fs.statSync).mockReturnValue({ mtime: new Date() } as ReturnType<typeof fs.statSync>)

    const { discoverProjects } = await import('../services/projectService.js')
    const projects = await discoverProjects('/projects')

    // Only one project even though glob is called multiple times with same result
    const uniquePaths = [...new Set(projects.map((p) => p.path))]
    expect(uniquePaths).toHaveLength(projects.length)
  })
})
