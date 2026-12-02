import { argon2id } from "hash-wasm";
import type { CredentialPayload, KdfParams } from "@/types/vault";

export const DEFAULT_KDF_PARAMS: KdfParams = {
  algorithm: "argon2id",
  memorySize: 65536, // 64 MiB
  iterations: 3,
  parallelism: 1,
  hashLength: 32, // 256 bits for AES-256-GCM
};

const CANARY_PLAINTEXT = "VAULTIFY_CANARY_V1";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomSalt(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64(bytes);
}

/**
 * Derives a non-extractable AES-256-GCM CryptoKey from the user's Master Password
 * using Argon2id exclusively in the browser.
 */
export async function deriveVaultKey(
  masterPassword: string,
  saltBase64: string,
  params: KdfParams = DEFAULT_KDF_PARAMS
): Promise<CryptoKey> {
  const salt = fromBase64(saltBase64);
  const rawKey = await argon2id({
    password: masterPassword,
    salt,
    parallelism: params.parallelism,
    iterations: params.iterations,
    memorySize: params.memorySize,
    hashLength: params.hashLength,
    outputType: "binary",
  });

  const keyCopy = new Uint8Array(rawKey);
  try {
    return await crypto.subtle.importKey(
      "raw",
      keyCopy,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  } finally {
    // Zero raw key material in JS typed arrays immediately
    rawKey.fill(0);
    keyCopy.fill(0);
  }
}

export async function encryptText(
  plaintext: string,
  key: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(plaintext);

  const encryptedBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  return {
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
    iv: toBase64(iv),
  };
}

export async function decryptText(
  ciphertextBase64: string,
  ivBase64: string,
  key: CryptoKey
): Promise<string> {
  const ciphertext = fromBase64(ciphertextBase64);
  const iv = fromBase64(ivBase64);

  const decryptedBuf = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ciphertext as BufferSource
  );

  return new TextDecoder().decode(decryptedBuf);
}

/**
 * Creates a client-side verification canary encrypted with the derived AES-256-GCM key.
 * Allows local verification of the Master Password on unlock without ever sending the
 * Master Password or key to the backend.
 */
export async function createMasterCanary(masterPassword: string): Promise<{
  key: CryptoKey;
  kdfSalt: string;
  kdfParams: KdfParams;
  encryptedCanary: string;
  canaryIv: string;
}> {
  const kdfSalt = generateRandomSalt(16);
  const kdfParams = { ...DEFAULT_KDF_PARAMS };
  const key = await deriveVaultKey(masterPassword, kdfSalt, kdfParams);
  const { ciphertext, iv } = await encryptText(CANARY_PLAINTEXT, key);

  return {
    key,
    kdfSalt,
    kdfParams,
    encryptedCanary: ciphertext,
    canaryIv: iv,
  };
}

export async function verifyAndUnlockVault(
  masterPassword: string,
  kdfSalt: string,
  kdfParams: KdfParams,
  encryptedCanary: string,
  canaryIv: string
): Promise<CryptoKey | null> {
  const key = await deriveVaultKey(masterPassword, kdfSalt, kdfParams);
  try {
    const plain = await decryptText(encryptedCanary, canaryIv, key);
    if (plain !== CANARY_PLAINTEXT) return null;
    return key;
  } catch {
    return null;
  }
}

export async function encryptCredential(
  payload: CredentialPayload,
  key: CryptoKey
): Promise<{ encryptedData: string; iv: string; version: number }> {
  const serialized = JSON.stringify(payload);
  const { ciphertext, iv } = await encryptText(serialized, key);
  return {
    encryptedData: ciphertext,
    iv,
    version: 1,
  };
}

export async function decryptCredential(
  encryptedData: string,
  iv: string,
  key: CryptoKey
): Promise<CredentialPayload> {
  const json = await decryptText(encryptedData, iv, key);
  return JSON.parse(json) as CredentialPayload;
}

export interface GeneratorOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous?: boolean;
}

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const NUMS = "0123456789";
const SYMS = "!@#$%^&*()-_=+[]{}|;:,.<>?";
const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I"]);

function csprngIndex(max: number): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % max;
    }
  }
}

export function generateSecurePassword(options: GeneratorOptions): string {
  const filterChars = (chars: string) =>
    options.excludeAmbiguous
      ? [...chars].filter((c) => !AMBIGUOUS.has(c)).join("")
      : chars;

  const sets: string[] = [];
  if (options.uppercase) sets.push(filterChars(UPPER));
  if (options.lowercase) sets.push(filterChars(LOWER));
  if (options.numbers) sets.push(filterChars(NUMS));
  if (options.symbols) sets.push(filterChars(SYMS));

  const activeSets = sets.filter((s) => s.length > 0);
  if (activeSets.length === 0) {
    activeSets.push(filterChars(LOWER), filterChars(NUMS));
  }

  const length = Math.max(8, Math.min(64, Math.round(options.length)));
  const pool = activeSets.join("");
  const chars: string[] = [];

  // Guarantee at least one character from each enabled set
  for (const set of activeSets) {
    if (chars.length < length) {
      chars.push(set[csprngIndex(set.length)]);
    }
  }

  while (chars.length < length) {
    chars.push(pool[csprngIndex(pool.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = csprngIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}
