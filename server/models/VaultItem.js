import crypto from "node:crypto";
import { getDB } from "../config/db.js";

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    encryptedData: row.encrypted_data,
    iv: row.iv,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const VaultItem = {
  findByUser(userId) {
    const db = getDB();
    const rows = db
      .prepare("SELECT * FROM vault_items WHERE user_id = ? ORDER BY updated_at DESC")
      .all(userId);
    return rows.map(mapRow);
  },

  create({ userId, encryptedData, iv, version = 1 }) {
    const db = getDB();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO vault_items (id, user_id, encrypted_data, iv, version, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, userId, encryptedData, iv, version, now, now);

    const row = db.prepare("SELECT * FROM vault_items WHERE id = ?").get(id);
    return mapRow(row);
  },

  updateByIdAndUser(id, userId, { encryptedData, iv, version = 1 }) {
    const db = getDB();
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `UPDATE vault_items
         SET encrypted_data = ?, iv = ?, version = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .run(encryptedData, iv, version, now, id, userId);

    if (info.changes === 0) return null;
    const row = db.prepare("SELECT * FROM vault_items WHERE id = ?").get(id);
    return mapRow(row);
  },

  deleteByIdAndUser(id, userId) {
    const db = getDB();
    const info = db
      .prepare("DELETE FROM vault_items WHERE id = ? AND user_id = ?")
      .run(id, userId);
    return info.changes > 0;
  },

  deleteAllByUser(userId) {
    const db = getDB();
    db.prepare("DELETE FROM vault_items WHERE user_id = ?").run(userId);
  },
};

export default VaultItem;
