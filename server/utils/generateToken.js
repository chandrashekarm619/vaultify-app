import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let cachedSecret = null;

export function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (cachedSecret) return cachedSecret;

  const secretPath = path.resolve(__dirname, "../data/.jwt_secret");
  try {
    if (fs.existsSync(secretPath)) {
      const stored = fs.readFileSync(secretPath, "utf8").trim();
      if (stored.length >= 32) {
        cachedSecret = stored;
        return cachedSecret;
      }
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    cachedSecret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, cachedSecret, { mode: 0o600 });
    console.warn(
      "[Vaultify] JWT_SECRET env var not set — generated and persisted local secret in server/data/.jwt_secret."
    );
  } catch {
    cachedSecret = crypto.randomBytes(32).toString("hex");
    console.warn("[Vaultify] JWT_SECRET env var not set — using ephemeral runtime secret.");
  }

  return cachedSecret;
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function isHttpsRequest(req) {
  if (!req) return process.env.NODE_ENV === "production";
  return Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
}

export function setAuthCookie(res, token, req) {
  res.cookie("vaultify_token", token, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearAuthCookie(res, req) {
  res.clearCookie("vaultify_token", {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "lax",
    path: "/",
  });
}
