import type { Request } from 'express'
import { AppError } from '../utils/AppError'

/**
 * Catch-all for requests that no route matched. Registered in app.ts after
 * all routes. Throws so that errorHandler builds every error response.
 */
export function notFound(req: Request) {
  throw new AppError(404, `Route not found: ${req.method} ${req.path}`)
}
