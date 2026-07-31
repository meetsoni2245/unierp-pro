import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.ts";

const { Pool } = pg;

// Connection variables
const host = process.env.POSTGRES_HOST || process.env.SQL_HOST || "localhost";
const port = process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT, 10) : 5432;
const database = process.env.POSTGRES_DB || process.env.SQL_DB_NAME || "unierp";
const user = process.env.POSTGRES_USER || process.env.SQL_USER || "postgres";
const password = process.env.POSTGRES_PASSWORD || process.env.SQL_PASSWORD;
const connectionString = process.env.DATABASE_URL;

console.log(`[Postgres] Connecting to database options - Host: ${host}, Port: ${port}, DB: ${database}, User: ${user}`);

// Create pg connection pool using Object method
export const pool = new Pool(
  connectionString && connectionString.startsWith("postgres")
    ? { connectionString, connectionTimeoutMillis: 15000 }
    : {
      host,
      port,
      database,
      user,
      password,
      connectionTimeoutMillis: 15000,
    }
);

// Prevent unhandled pool idle errors
pool.on("error", (err) => {
  console.error("Unexpected error on idle PostgreSQL connection pool client:", err);
});

// Configure Drizzle Node-Postgres instance
export const postgresDb = drizzle(pool, { schema });

export const db = postgresDb;
export default db;
