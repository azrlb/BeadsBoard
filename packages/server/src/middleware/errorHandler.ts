import type { Request, Response, NextFunction } from 'express'

export interface ApiError {
  success: false
  error: string
  code?: string
  details?: unknown
}

export function errorHandler(
  err: Error & { status?: number; code?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.status ?? 500
  const response: ApiError = {
    success: false,
    error: err.message ?? 'Internal server error',
    code: err.code,
  }

  if (process.env.NODE_ENV !== 'production') {
    response.details = err.stack
  }

  console.error(`[${new Date().toISOString()}] ERROR ${status}: ${err.message}`)
  res.status(status).json(response)
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ success: false, error: 'Not found' } satisfies ApiError)
}

export function asyncHandler<T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
