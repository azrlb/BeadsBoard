import mysql from 'mysql2/promise'

export interface DoltConfig {
  host: string
  port: number
  user: string
  password: string
  database: string
}

export function getDefaultConfig(): DoltConfig {
  return {
    host: process.env.DOLT_HOST ?? '127.0.0.1',
    port: parseInt(process.env.DOLT_PORT ?? '3306', 10),
    user: process.env.DOLT_USER ?? 'root',
    password: process.env.DOLT_PASSWORD ?? '',
    database: process.env.DOLT_DATABASE ?? '',
  }
}

let pool: mysql.Pool | null = null
let currentDb: string = ''

export function getPool(): mysql.Pool {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initPool() first.')
  }
  return pool
}

export function getCurrentDatabase(): string {
  return currentDb
}

export async function initPool(config: DoltConfig): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
  pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database || undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  })
  currentDb = config.database
  // Verify connection
  const conn = await pool.getConnection()
  await conn.ping()
  conn.release()
}

export async function switchDatabase(dbName: string): Promise<void> {
  const cfg = getDefaultConfig()
  cfg.database = dbName
  await initPool(cfg)
}

export async function listDatabases(): Promise<string[]> {
  const cfg = getDefaultConfig()
  // Connect without a database to list them
  const tempPool = mysql.createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    waitForConnections: true,
    connectionLimit: 1,
  })
  try {
    const [rows] = await tempPool.query<mysql.RowDataPacket[]>('SHOW DATABASES')
    return rows
      .map((r) => r['Database'] as string)
      .filter((name) => !['information_schema', 'mysql', 'performance_schema', 'sys'].includes(name))
  } finally {
    await tempPool.end()
  }
}
