import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import * as dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

async function main() {
  const host = process.env.POSTGRES_HOST || process.env.SQL_HOST || "localhost";
  const port = process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT, 10) : 5432;
  const database = process.env.POSTGRES_DB || process.env.SQL_DB_NAME || "unierp";
  const user = process.env.POSTGRES_USER || process.env.SQL_USER || "postgres";
  const password = process.env.POSTGRES_PASSWORD || process.env.SQL_PASSWORD || "postgres";
  const connectionString = process.env.DATABASE_URL;

  const pool = new Pool(
    connectionString && connectionString.startsWith("postgres")
      ? { connectionString }
      : { host, port, database, user, password }
  );

  const db = drizzle(pool);

  console.log("[Drizzle Migrate] Executing PostgreSQL migrations from ./drizzle folder...");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("[Drizzle Migrate] Migrations completed successfully!");
  
  await pool.end();
}

main().catch((err) => {
  console.error("[Drizzle Migrate] Failed running migrations:", err);
  process.exit(1);
});
