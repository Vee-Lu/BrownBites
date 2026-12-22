import { AppError } from './AppError'

// Largest value a PostgreSQL INTEGER column can hold (2^31 - 1).
const MAX_INTEGER = 2_147_483_647

/**
 * Turns an id from the URL into a number, or throws a 400.
 *
 *   const id = parseId(req.params.id)
 */
export function parseId(value: unknown): number {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0 || id > MAX_INTEGER) {
    throw new AppError(400, `Invalid id: must be a whole number from 1 to ${MAX_INTEGER}`)
  }
  return id
}
