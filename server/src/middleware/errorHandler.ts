import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/AppError'

// express.json() marks the error it throws for a malformed body with this type.
function isInvalidJsonError(err: unknown): boolean {
  return (
    err instanceof Error &&
    'type' in err &&
    err.type === 'entity.parse.failed'
  )
}

/**
 * Central error handler. Registered last in app.ts.
 *
 * Express recognises an error handler by its four parameters, so keep all
 * four. Express 5 also sends rejected promises from async handlers here.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // The response has already started, so we can't send a new one.
  // Express's default handler closes the connection.
  if (res.headersSent) {
    return next(err)
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: err.message,
    })
  }

  if (isInvalidJsonError(err)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON in request body',
    })
  }

  // Unexpected: keep the details in the server log, not in the response.
  console.error(`Unexpected error on ${req.method} ${req.path}:`, err)
  return res.status(500).json({
    success: false,
    error: 'Internal server error',
  })
}
