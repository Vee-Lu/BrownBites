/**
 * An error we throw on purpose, with the HTTP status the client should get.
 *
 *   throw new AppError(404, 'Dining location not found')
 *
 * middleware/errorHandler.ts turns it into { success: false, error: message }.
 * The message is sent to the client, so never put internal details in it.
 */
export class AppError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'AppError'
    this.status = status
  }
}
