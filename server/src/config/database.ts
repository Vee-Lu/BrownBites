import { Pool, types } from "pg";

// Convert Postgres NUMERIC (sent as text) into JS numbers
types.setTypeParser(types.builtins.NUMERIC, (val:string) : number => Number(val));

// Keep Postgres DATE as a 'YYYY-MM-DD' string instead of a JS Date
types.setTypeParser(types.builtins.DATE, (val:string) : string => val);

//Read DATABASE_URL from the environment.
const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
    throw new Error("DATABASE_URL cannot be empty");
}
const pool = new Pool({
    connectionString: databaseUrl
});
export default pool;