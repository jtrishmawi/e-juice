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
  // The key comes from the screen, to tell a repeated request from a new one.
  // A withdrawal outlives its vial, to keep which bottle finished it.
  `CREATE TABLE bottles (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     key TEXT NOT NULL UNIQUE,
     confirmed_at INTEGER NOT NULL,
     proposed_volume REAL NOT NULL,
     volume REAL NOT NULL,
     nicotine REAL NOT NULL
   ) STRICT;
   CREATE TABLE ingredients (
     bottle_id INTEGER NOT NULL REFERENCES bottles ON DELETE CASCADE,
     position INTEGER NOT NULL,
     kind TEXT NOT NULL,
     name TEXT NOT NULL,
     brand TEXT NOT NULL,
     volume REAL NOT NULL,
     PRIMARY KEY (bottle_id, position)
   ) STRICT;
   CREATE TABLE withdrawals (
     bottle_id INTEGER NOT NULL,
     position INTEGER NOT NULL,
     vial_id INTEGER NOT NULL,
     volume REAL NOT NULL,
     is_finished INTEGER NOT NULL,
     PRIMARY KEY (bottle_id, position, vial_id),
     FOREIGN KEY (bottle_id, position) REFERENCES ingredients ON DELETE CASCADE
   ) STRICT;`,
  // Per flavor and not per vial. Blank when a search found nothing.
  `CREATE TABLE tastes (
     flavor_key TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     brand TEXT NOT NULL,
     tastes TEXT NOT NULL
   ) STRICT;
   ALTER TABLE bottles ADD COLUMN is_proposed INTEGER NOT NULL DEFAULT 0;`,
  // A bottle takes its mix off the list, and gives it back when cancelled.
  `CREATE TABLE kept_mixes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     mix_key TEXT NOT NULL UNIQUE,
     flavors TEXT NOT NULL,
     reason TEXT NOT NULL,
     bottle_id INTEGER REFERENCES bottles ON DELETE SET NULL
   ) STRICT;
   CREATE TABLE flavor_ratings (
     flavor_key TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     brand TEXT NOT NULL,
     verdict TEXT NOT NULL,
     comment TEXT NOT NULL
   ) STRICT;
   ALTER TABLE bottles ADD COLUMN verdict TEXT;
   ALTER TABLE bottles ADD COLUMN comment TEXT NOT NULL DEFAULT '';`,
];

/** Does all of it or nothing. Takes the write lock first. */
const inTransaction = (database: DatabaseSync, action: () => void) => {
  database.exec("BEGIN IMMEDIATE");
  try {
    action();
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
};

// Two versions can overlap during a deployment, hence the transaction.
const migrate = (database: DatabaseSync) =>
  inTransaction(database, () => {
    const version = Number(
      database.prepare("PRAGMA user_version").get()?.user_version
    );
    for (const migration of MIGRATIONS.slice(version)) database.exec(migration);
    // Never lowered, so that going back to an older version stays possible.
    if (version < MIGRATIONS.length) {
      database.exec(`PRAGMA user_version = ${MIGRATIONS.length}`);
    }
  });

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

export const transact = (action: () => void) =>
  inTransaction(getDatabase(), action);
