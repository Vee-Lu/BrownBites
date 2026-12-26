import { Client } from 'pg'

const TEST_DATABASE = 'brownbites_test'

/**
 * Runs once before any test file. Throwing here stops the whole run.
 *
 * Tests insert and delete rows, so they must never touch the development
 * database. Ask PostgreSQL which database we are really connected to instead
 * of trusting the text of the URL.
 */
export default async function globalSetup() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.test.example to .env.test.')
  }

  const client = new Client({ connectionString })
  await client.connect()
  try {
    const result = await client.query<{ name: string }>(
      'SELECT current_database() AS name',
    )
    const name = result.rows[0]?.name
    if (name !== TEST_DATABASE) {
      throw new Error(
        `Refusing to run tests against "${name}". DATABASE_URL must point to "${TEST_DATABASE}".`,
      )
    }
  } finally {
    await client.end()
  }
}
