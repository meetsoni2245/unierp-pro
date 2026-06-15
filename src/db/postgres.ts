import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.ts";

const { Pool } = pg;

// Connection variables
const host = process.env.POSTGRES_HOST || process.env.SQL_HOST || "localhost";
const port = process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT, 10) : 5432;
const database = process.env.POSTGRES_DB || process.env.SQL_DB_NAME || "unierp";
const user = process.env.POSTGRES_USER || process.env.SQL_USER || "postgres";
const password =
  process.env.POSTGRES_PASSWORD ??
  process.env.SQL_PASSWORD;

if (!password) {
  throw new Error(
    "POSTGRES_PASSWORD or SQL_PASSWORD environment variable is required."
  );
}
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

// BACKWARD COMPATIBILITY PATCH FOR .all() IN DRIZZLE POSTGRES
// This intercepts the Drizzle sqlite .all() and .run() calls and safely bypasses them to avoid runtime crashes.
try {
  const patchAll = (obj: any) => {
    if (obj) {
      const proto = Object.getPrototypeOf(obj);
      if (proto) {
        proto.all = function () {
          return this;
        };
        proto.run = function () {
          return this;
        };
      }
    }
  };

  // Run dynamic patch on each query builder type
  patchAll(postgresDb.select());
  patchAll(postgresDb.insert(schema.campuses).values({ name: "temp", code: "TEMP" }));
  patchAll(postgresDb.update(schema.campuses).set({ name: "temp" }));
  patchAll(postgresDb.delete(schema.campuses));

  console.log("[Postgres] Successfully patched QueryBuilder prototypes for .all() and .run() compatibility.");
} catch (err: any) {
  console.warn("[Postgres] Failed to patch QueryBuilder prototypes:", err.message);
}

export const db = postgresDb;
export default db;
