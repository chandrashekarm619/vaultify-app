import argon2 from "argon2";

/**
 * Hashes the account authentication password with Argon2id.
 * NOTE: This is strictly for server-side authentication.
 * The user's Vault Master Password is NEVER sent to the server and
 * derives a separate AES-256-GCM encryption key exclusively on the client.
 */
export async function hashAuthPassword(password) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MiB
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyAuthPassword(hash, password) {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
