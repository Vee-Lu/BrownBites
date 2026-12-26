import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// Locally DATABASE_URL comes from .env.test. In CI there is no such file and
// the workflow sets the variable. A variable that is already set wins.
if (existsSync('.env.test')) {
  process.loadEnvFile('.env.test')
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/globalSetup.ts'],
    // All test files share one database, so run them one at a time.
    fileParallelism: false,
  },
})
