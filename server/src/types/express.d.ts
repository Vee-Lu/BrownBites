// Adds `userId` to Express's Request type (declaration merging).
// Set by middleware/currentUser.ts on every request.
export {}

declare global {
  namespace Express {
    interface Request {
      userId: number
    }
  }
}
