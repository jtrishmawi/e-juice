import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Applied in order, once each. Never change one that has been deployed: add
 * another at the end. Dates are in milliseconds since the epoch.
 */
const MIGRATIONS = [
  `CREATE TABLE vials (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     brand TEXT NOT NULL,
     size REAL NOT NULL,
     remaining REAL NOT NULL,
     dosage REAL NOT NULL,
     vg_percentage REAL NOT NULL
   ) STRICT;
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     expires_at INTEGER NOT NULL
   ) STRICT;
   CREATE TABLE failed_logins (failed_at INTEGER NOT NULL) STRICT;`,
];

const migrate = (database: DatabaseSync) => {
  // Takes the write lock first: two versions can overlap during a deployment.
  database.exec("BEGIN IMMEDIATE");
  try {
    const version = Number(
      database.prepare("PRAGMA user_version").get()?.user_version
    );
    for (const migration of MIGRATIONS.slice(version)) database.exec(migration);
    // Never lowered, so that going back to an older version stays possible.
    if (version < MIGRATIONS.length) {
      database.exec(`PRAGMA user_version = ${MIGRATIONS.length}`);
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
};

let database: DatabaseSync | undefined;

/** Opened on first use, as the build has no database. */
export const getDatabase = () => {
  if (!database) {
    const path = process.env.DATABASE_PATH || "data/juice.db";
    mkdirSync(dirname(path), { recursive: true });
    const opened = new DatabaseSync(path, { timeout: 5000 });
    migrate(opened);
    database = opened;
  }
  return database;
};
