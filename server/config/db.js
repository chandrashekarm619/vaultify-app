import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let dbInstance = null;

export function connectDB() {
  if (dbInstance) return dbInstance;

  const configured = process.env.SQLITE_PATH;
  const dbPath = configured
    ? path.resolve(__dirname, "../../", configured)
    : path.resolve(__dirname, "../data/vaultify.db");

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      auth_password_hash TEXT NOT NULL,
      master_key_configured INTEGER NOT NULL DEFAULT 0,
      kdf_salt TEXT,
      kdf_params TEXT NOT NULL,
      encrypted_canary TEXT,
      canary_iv TEXT,
      login_reset_code_hash TEXT,
      login_reset_expires_at TEXT,
      theme TEXT NOT NULL DEFAULT 'light',
      accent TEXT NOT NULL DEFAULT '#1d7347',
      auto_lock_minutes INTEGER NOT NULL DEFAULT 15,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vault_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      encrypted_data TEXT NOT NULL,
      iv TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_vault_items_user_id ON vault_items(user_id);
  `);

  dbInstance = db;
  console.log(`SQLite vault database ready: ${dbPath}`);
  return dbInstance;
}

export function getDB() {
  return dbInstance ?? connectDB();
}
