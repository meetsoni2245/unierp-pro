import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import Database from "better-sqlite3";
import * as schemaPostgres from "./schema.ts";
import * as schemaSqlite from "./schema-sqlite.ts";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

// Detect if we should use PostgreSQL
const activeUrl = process.env.DATABASE_URL || "";
export const USE_POSTGRES = 
  activeUrl.startsWith("postgres:") || 
  activeUrl.startsWith("postgresql:") ||
  !!process.env.POSTGRES_HOST || 
  !!process.env.SQL_HOST;

console.log(`[Database Engine] Initializing database in ${USE_POSTGRES ? "POSTGRESQL" : "SQLITE"} mode.`);

let dbInstance: any;

if (USE_POSTGRES) {
  // Use PostgreSQL database
  const { db: pgDb } = require("./postgres.ts");
  dbInstance = pgDb;
} else {
  // Fallback / legacy SQLite database setup
  const dbPath = process.env.DATABASE_URL?.startsWith("sqlite:") 
    ? (process.env.DATABASE_URL === "sqlite:" ? "sqlite.db" : process.env.DATABASE_URL.replace("sqlite:", ""))
    : "sqlite.db";

  function tryConnect(pathStr: string): Database.Database {
    const conn = new Database(pathStr);
    conn.pragma("journal_mode = WAL");
    const check = conn.prepare("PRAGMA integrity_check").get() as any;
    if (!check || check.integrity_check !== "ok") {
      throw new Error(`Integrity check failed: ${JSON.stringify(check)}`);
    }
    return conn;
  }

  function checkRequiredTablesExist(dbConn: Database.Database): boolean {
    try {
      const requiredTables = [
        "campuses",
        "campus_settings",
        "departments",
        "batches",
        "users",
        "students",
        "courses",
        "enrollments",
        "audit_logs",
        "fee_structures",
        "transactions",
        "attendance",
        "timetables",
        "notifications",
        "applications",
        "academic_sessions",
        "exams",
        "exam_registrations",
        "exam_seating",
        "exam_results",
        "grade_scales",
        "result_revisions",
        "semester_gpa",
        "cumulative_gpa",
        "transcripts",
        "transcript_snapshots",
        "graduation_status",
        "guardians",
        "student_guardians",
        "degree_verifications",
        "verification_audit_logs",
        "transcript_verifications"
      ];
      const existingTableRows = dbConn.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
      const existingTableNames = new Set(existingTableRows.map(t => t.name.toLowerCase()));
      
      // Check if every required table exists
      for (const table of requiredTables) {
        if (!existingTableNames.has(table.toLowerCase())) {
          console.log(`[Database] Missing required table: ${table}`);
          return false;
        }
      }
      return true;
    } catch (error: any) {
      console.error(`[Database] Failed to verify required tables existence:`, error.message);
      return false;
    }
  }

  function initializeSchema(dbConn: Database.Database, pathStr: string) {
    console.log("[Database] Initializing database schema...");
    const dbInstanceSqlite = drizzleSqlite(dbConn, { schema: schemaSqlite });
    const migrationsFolder = path.resolve(process.cwd(), "drizzle");
    
    let success = false;
    
    // First try running the migrations using drizzle-orm migrator
    if (fs.existsSync(migrationsFolder)) {
      try {
        console.log("[Database] Applying migrations from folder...");
        migrate(dbInstanceSqlite, { migrationsFolder });
        console.log("[Database] Migrations applied successfully.");
        success = checkRequiredTablesExist(dbConn);
      } catch (err: any) {
        console.error("[DatabaseError] Migration folder application failed:", err.message);
      }
    } else {
      console.warn(`[Database] Migration folder not found at ${migrationsFolder}.`);
    }
    
    // If migrations didn't succeed or didn't create all tables, do a fallback schema push
    if (!success) {
      try {
        console.log("[Database] Executing fallback schema push with drizzle-kit...");
        const schemaPath = path.resolve(process.cwd(), "src/db/schema-sqlite.ts");
        const command = `npx drizzle-kit push --dialect=sqlite --schema="${schemaPath}" --url="${pathStr}"`;
        console.log(`[Database] Executing: ${command}`);
        const output = execSync(command, { encoding: "utf-8" });
        console.log(`[Database] Fallback schema push completed successfully:\n`, output);
        success = checkRequiredTablesExist(dbConn);
      } catch (pushErr: any) {
        console.error("[DatabaseError] Fallback schema push failed:", pushErr.message);
      }
    }
    
    if (!success) {
      throw new Error("Failed to initialize database schema: some required tables are still missing.");
    }
  }

  let sqliteConnection: Database.Database;

  try {
    sqliteConnection = tryConnect(dbPath);
    console.log(`[Database] Connection to ${dbPath} established successfully and integrity check passed.`);

    // Verify that required tables exist. If any are missing, force schema initialization.
    if (!checkRequiredTablesExist(sqliteConnection)) {
      console.log("[Database] Required tables are missing. Forcing schema initialization...");
      initializeSchema(sqliteConnection, dbPath);
    }

    // Auto-upgrade schema to make sure new audit_logs columns exist
    try {
      const columns = sqliteConnection.prepare("PRAGMA table_info(audit_logs)").all() as any[];
      const columnNames = columns.map(c => c.name);
      const missingColumns = [
        { name: "user_role", type: "TEXT" },
        { name: "entity_type", type: "TEXT" },
        { name: "entity_id", type: "TEXT" },
        { name: "previous_value", type: "TEXT" },
        { name: "new_value", type: "TEXT" },
        { name: "ip_address", type: "TEXT" }
      ];
      for (const col of missingColumns) {
        if (!columnNames.includes(col.name)) {
          console.log(`[Database] Adding missing column ${col.name} to audit_logs table.`);
          sqliteConnection.exec(`ALTER TABLE audit_logs ADD COLUMN ${col.name} ${col.type}`);
        }
      }
    } catch (schemaErr: any) {
      console.error("[Database] Error ensuring audit_logs columns exist:", schemaErr.message);
    }

    // Auto-upgrade schemas to make sure campus_id exists in all major tables
    const tablesForCampusId = [
      "departments",
      "batches",
      "users",
      "students",
      "courses",
      "enrollments",
      "attendance",
      "exams",
      "exam_results",
      "transcripts",
      "graduation_status",
      "transactions",
      "notifications",
      "applications"
    ];
    for (const table of tablesForCampusId) {
      try {
        const cols = sqliteConnection.prepare(`PRAGMA table_info(${table})`).all() as any[];
        const colNames = cols.map(c => c.name);
        if (!colNames.includes("campus_id")) {
          console.log(`[Database] Adding missing column campus_id to table: ${table}`);
          // Default to MAIN campus (ID=1)
          sqliteConnection.exec(`ALTER TABLE ${table} ADD COLUMN campus_id INTEGER DEFAULT 1`);
        }
      } catch (err: any) {
        console.warn(`[Database] Could not add campus_id column to table ${table}:`, err.message);
      }
    }

    // Ensure default Main Campus exists (id = 1) and settings are seeded
    try {
      const mainCampus = sqliteConnection.prepare("SELECT * FROM campuses WHERE id = 1").get();
      if (!mainCampus) {
        console.log("[Database] Seeding default Main Campus (ID=1).");
        sqliteConnection.exec(`INSERT INTO campuses (id, name, code, status, created_at) VALUES (1, 'Main Campus', 'MAIN', 'active', strftime('%s', 'now'))`);
        sqliteConnection.exec(`INSERT INTO campus_settings (campus_id, grading_scheme, attendance_threshold, updated_at) VALUES (1, 'standard', 75.0, strftime('%s', 'now'))`);
      }
    } catch (err: any) {
      console.error("[Database] Error seeding default campus:", err.message);
    }
  } catch (error: any) {
    console.error(`[Database] Connection failed, schema check failed, or database is corrupt (${dbPath}):`, error.message);
    
    let recovered = false;
    try {
      console.log(`[Database] Attempting recovery using 'VACUUM'...`);
      const tempConn = new Database(dbPath);
      tempConn.exec("VACUUM;");
      tempConn.close();
      
      sqliteConnection = tryConnect(dbPath);
      console.log(`[Database] Successfully recovered database using VACUUM!`);
      recovered = true;
    } catch (vacuumError: any) {
      console.error(`[Database] 'VACUUM' recovery failed:`, vacuumError.message);
    }

    if (!recovered) {
      console.log(`[Database] Re-creating a fresh database instance...`);
      if (fs.existsSync(dbPath)) {
        const backupPath = `${dbPath}.corrupt-${Date.now()}`;
        try {
          fs.renameSync(dbPath, backupPath);
          console.log(`[Database] Backed up corrupted database to ${backupPath}`);
        } catch (renameErr: any) {
          console.error(`[Database] Failed to rename corrupted database:`, renameErr.message);
          try {
            fs.unlinkSync(dbPath);
            console.log(`[Database] Unlinked corrupted database file directly.`);
          } catch (unlinkErr: any) {
            console.error(`[Database] Critical: Failed to delete corrupted database file:`, unlinkErr.message);
          }
        }
      }

      try {
        sqliteConnection = new Database(dbPath);
        sqliteConnection.pragma("journal_mode = WAL");
        console.log(`[Database] Fresh database connection opened.`);
      } catch (recreateError: any) {
        console.error(`[Database] CRITICAL: Failed to recreate database:`, recreateError.message);
        throw recreateError;
      }
    }
    
    // Under recovery, also ensure schema exists
    if (!checkRequiredTablesExist(sqliteConnection!)) {
      console.log("[Database] Required tables missing in recovered/recreated database. Forcing schema initialization...");
      initializeSchema(sqliteConnection!, dbPath);
    }
  }

  dbInstance = drizzleSqlite(sqliteConnection!, { schema: schemaSqlite });
}

export const db = dbInstance;
export default db;
