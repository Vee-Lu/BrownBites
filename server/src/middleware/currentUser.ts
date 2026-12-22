import type { NextFunction, Request, Response } from 'express'

const PLACEHOLDER_USER_ID = 1

/**
 * Sets req.userId for every request. Registered in app.ts before the routes.
 *
 * Until authentication exists, everyone is the built-in user 1. When auth
 * arrives, this file will read the user from the session or token instead.
 */
export function currentUser(req: Request, res: Response, next: NextFunction) {
  req.userId = PLACEHOLDER_USER_ID
  next()
}
