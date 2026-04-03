export const ENV = {
  PORT: parseInt(process.env.PORT ?? '3001', 10),
  HOST: process.env.HOST ?? '127.0.0.1',
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  // Dolt connection — see db.ts for defaults
  DOLT_HOST: process.env.DOLT_HOST ?? '127.0.0.1',
  DOLT_PORT: parseInt(process.env.DOLT_PORT ?? '3306', 10),
  DOLT_USER: process.env.DOLT_USER ?? 'root',
  DOLT_PASSWORD: process.env.DOLT_PASSWORD ?? '',
  DOLT_DATABASE: process.env.DOLT_DATABASE ?? '',
  // Project discovery
  PROJECTS_ROOT: process.env.PROJECTS_ROOT ?? '/media/bob/I/AI_Projects',
}
