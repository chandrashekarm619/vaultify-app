import crypto from "node:crypto";
import { getDB } from "../config/db.js";

const DEFAULT_KDF_PARAMS = {
  algorithm: "argon2id",
  memorySize: 65536,
  iterations: 3,
  parallelism: 1,
  hashLength: 32,
};

function mapRow(row) {
  if (!row) return null;
  let kdfParams = DEFAULT_KDF_PARAMS;
  try {
    kdfParams = JSON.parse(row.kdf_params);
  } catch {
    kdfParams = DEFAULT_KDF_PARAMS;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    authPasswordHash: row.auth_password_hash,
    masterKeyConfigured: Boolean(row.master_key_configured),
    kdfSalt: row.kdf_salt,
    kdfParams,
    encryptedCanary: row.encrypted_canary,
    canaryIv: row.canary_iv,
    loginResetCodeHash: row.login_reset_code_hash,
    loginResetExpiresAt: row.login_reset_expires_at,
    preferences: {
      theme: row.theme || "light",
      accent: row.accent || "#1d7347",
      autoLockMinutes: Number(row.auto_lock_minutes) || 15,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const User = {
  findById(id) {
    const db = getDB();
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return mapRow(row);
  },

  findByEmail(email) {
    const db = getDB();
    const row = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email.trim().toLowerCase());
    return mapRow(row);
  },

  create({ name, email, authPasswordHash }) {
    const db = getDB();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const normalizedEmail = email.trim().toLowerCase();

    db.prepare(
      `INSERT INTO users (
        id, name, email, auth_password_hash, master_key_configured,
        kdf_params, theme, accent, auto_lock_minutes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 0, ?, 'light', '#1d7347', 15, ?, ?)`
    ).run(
      id,
      name.trim(),
      normalizedEmail,
      authPasswordHash,
      JSON.stringify(DEFAULT_KDF_PARAMS),
      now,
      now
    );

    return this.findById(id);
  },

  setupMasterKey(id, { kdfSalt, kdfParams, encryptedCanary, canaryIv }) {
    const db = getDB();
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users
       SET kdf_salt = ?, kdf_params = ?, encrypted_canary = ?, canary_iv = ?,
           master_key_configured = 1, updated_at = ?
       WHERE id = ?`
    ).run(kdfSalt, JSON.stringify(kdfParams), encryptedCanary, canaryIv, now, id);
    return this.findById(id);
  },

  updateProfile(id, { name, theme, accent, autoLockMinutes }) {
    const db = getDB();
    const current = this.findById(id);
    if (!current) return null;

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users
       SET name = ?, theme = ?, accent = ?, auto_lock_minutes = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name ?? current.name,
      theme ?? current.preferences.theme,
      accent ?? current.preferences.accent,
      autoLockMinutes ?? current.preferences.autoLockMinutes,
      now,
      id
    );
    return this.findById(id);
  },

  setLoginResetCode(id, codeHash, expiresAtIso) {
    const db = getDB();
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users
       SET login_reset_code_hash = ?, login_reset_expires_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(codeHash, expiresAtIso, now, id);
  },

  updateAuthPassword(id, newHash) {
    const db = getDB();
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users
       SET auth_password_hash = ?, login_reset_code_hash = NULL,
           login_reset_expires_at = NULL, updated_at = ?
       WHERE id = ?`
    ).run(newHash, now, id);
  },

  clearMasterKey(id) {
    const db = getDB();
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users
       SET master_key_configured = 0, kdf_salt = NULL,
           encrypted_canary = NULL, canary_iv = NULL, updated_at = ?
       WHERE id = ?`
    ).run(now, id);
    return this.findById(id);
  },
};

export default User;
