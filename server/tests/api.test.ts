import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app'
import pool from '../src/config/database'

// Supertest calls the Express app directly, so no server has to be running:
//   const response = await request(app).get('/api/v1/health')
//   response.status, response.body

afterAll(async () => {
  await pool.end()
})

describe('GET /api/v1/dining-locations', () => {
  beforeEach(async () => {
    //Put the table in a known state.
    // 1. Remove existing rows. Other tables have foreign keys to this one.
    await pool.query(`TRUNCATE TABLE dining_locations CASCADE`);
    // 2. Insert a few locations, NOT in alphabetical order.
    await pool.query(`
      INSERT INTO dining_locations(name)
      VALUES
        ('Rheta''s Market'),
        ('Four Lakes Market'),
        ('Gordon''s Dining Center');
    `);
  })

  //200, success is true, and the rows come back ordered by name.
  it('returns all dining locations ordered by name', async () => {
    //Check response status is correct
    const response = await request(app).get('/api/v1/dining-locations');
    expect(response.body.success).toBe(true);
    expect(response.status).toBe(200);

    //Check dining hall names are in alphabetical order
    const names = response.body.data.map((dining_hall: {name: string}) => dining_hall.name);
    expect(names).toEqual(['Four Lakes Market', 'Gordon\'s Dining Center', 'Rheta\'s Market']);
  })

})

describe('error responses', () => {
  // Each one checks the status AND the { success: false, error } body.
  it('returns 400 when the id is not a number', async() => {
    const response = await request(app).get('/api/v1/dining-locations/abc');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ 
      success: false,
      error: `Invalid id: must be a whole number from 1 to 2147483647`
    });
  })

  it('returns 400 when the id is larger than a PostgreSQL INTEGER', async () => {
    const response = await request(app).get('/api/v1/dining-locations/99999999999');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      error:  `Invalid id: must be a whole number from 1 to 2147483647`
    })
  })

  it('returns 404 for an unknown route', async() => {
    const response = await request(app).get('/api/v1/dining-loc');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
        success: false,
        error: `Route not found: GET /api/v1/dining-loc`
    })
  });

  //Create and post a malformed/incorrect JSON body to dining-locations
  it('returns 400 for a malformed JSON body', async() => {
    const response = await request(app)
      .post('/api/v1/dining-locations')
      .set('Content-Type', 'application/json')
      .send('{name: "Pizza"}')
    
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        error: 'Invalid JSON in request body'
      })
  });
})
