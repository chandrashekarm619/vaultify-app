import crypto from "node:crypto";
import User from "../models/User.js";
import VaultItem from "../models/VaultItem.js";
import { hashAuthPassword, verifyAuthPassword } from "../utils/crypto.js";
import { signAuthToken, setAuthCookie, clearAuthCookie } from "../utils/generateToken.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    masterKeyConfigured: user.masterKeyConfigured,
    kdfSalt: user.kdfSalt,
    kdfParams: user.kdfParams,
    encryptedCanary: user.encryptedCanary,
    canaryIv: user.canaryIv,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, loginPassword } = req.body;
    if (!name?.trim() || !email?.trim() || !loginPassword) {
      return res.status(400).json({ message: "Name, email, and login password are required." });
    }
    if (!EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (loginPassword.length < 8) {
      return res.status(400).json({ message: "Login password must be at least 8 characters." });
    }

    const existing = User.findByEmail(email);
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const authPasswordHash = await hashAuthPassword(loginPassword);
    const user = User.create({
      name: name.trim(),
      email,
      authPasswordHash,
    });

    const token = signAuthToken(user.id);
    setAuthCookie(res, token, req);

    res.status(201).json({
      user: sanitizeUser(user),
      message: "Account created. Now configure your zero-knowledge Master Password.",
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, loginPassword } = req.body;
    if (!email?.trim() || !loginPassword) {
      return res.status(400).json({ message: "Email and login password are required." });
    }

    const user = User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or login password." });
    }

    const valid = await verifyAuthPassword(user.authPasswordHash, loginPassword);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or login password." });
    }

    const token = signAuthToken(user.id);
    setAuthCookie(res, token, req);

    res.json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  clearAuthCookie(res, req);
  res.json({ message: "Logged out successfully." });
}

export function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export function setupMasterKey(req, res, next) {
  try {
    const { kdfSalt, kdfParams, encryptedCanary, canaryIv } = req.body;
    if (!kdfSalt || !encryptedCanary || !canaryIv) {
      return res.status(400).json({
        message: "Missing KDF salt or encrypted verification canary.",
      });
    }

    if (req.user.masterKeyConfigured) {
      return res.status(409).json({
        message: "Master password is already configured for this vault.",
      });
    }

    const updated = User.setupMasterKey(req.user.id, {
      kdfSalt,
      kdfParams: {
        algorithm: "argon2id",
        memorySize: Number(kdfParams?.memorySize) || 65536,
        iterations: Number(kdfParams?.iterations) || 3,
        parallelism: Number(kdfParams?.parallelism) || 1,
        hashLength: Number(kdfParams?.hashLength) || 32,
      },
      encryptedCanary,
      canaryIv,
    });

    res.json({
      user: sanitizeUser(updated),
      message: "Master password initialized. Your zero-knowledge vault is ready.",
    });
  } catch (err) {
    next(err);
  }
}

export function updateProfile(req, res, next) {
  try {
    const { name, preferences } = req.body;
    const cleanName =
      typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : undefined;
    const theme =
      preferences?.theme === "light" || preferences?.theme === "dark"
        ? preferences.theme
        : undefined;
    const accent =
      typeof preferences?.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(preferences.accent)
        ? preferences.accent
        : undefined;
    const autoLockMinutes =
      typeof preferences?.autoLockMinutes === "number"
        ? Math.min(120, Math.max(1, Math.round(preferences.autoLockMinutes)))
        : undefined;

    const updated = User.updateProfile(req.user.id, {
      name: cleanName,
      theme,
      accent,
      autoLockMinutes,
    });

    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
}

export async function requestLoginReset(req, res, next) {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ message: "Please enter your account email address." });
    }

    const user = User.findByEmail(email);
    if (!user) {
      return res.json({
        message:
          "If an account exists for that email, a login-password reset code has been generated. Note: Your Master Password cannot be reset via email due to zero-knowledge encryption.",
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = await hashAuthPassword(code);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    User.setLoginResetCode(user.id, codeHash, expiresAt);

    if (process.env.NODE_ENV !== "production") {
      console.log(`[Vaultify Dev] Account login reset code for ${user.email}: ${code}`);
    }

    res.json({
      message:
        "Login reset code generated (valid 15 minutes). Remember: resetting your login password will NOT reset or decrypt your Master Password.",
      ...(process.env.NODE_ENV !== "production" ? { devResetCode: code } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmLoginReset(req, res, next) {
  try {
    const { email, code, newLoginPassword } = req.body;
    if (!email?.trim() || !code?.trim() || !newLoginPassword) {
      return res.status(400).json({ message: "Email, reset code, and new login password are required." });
    }
    if (newLoginPassword.length < 8) {
      return res.status(400).json({ message: "New login password must be at least 8 characters." });
    }

    const user = User.findByEmail(email);
    if (!user || !user.loginResetCodeHash || !user.loginResetExpiresAt) {
      return res.status(400).json({ message: "Invalid or expired reset code." });
    }
    if (new Date(user.loginResetExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({ message: "Reset code has expired. Please request a new one." });
    }

    const valid = await verifyAuthPassword(user.loginResetCodeHash, code.trim());
    if (!valid) {
      return res.status(400).json({ message: "Invalid reset code." });
    }

    const newHash = await hashAuthPassword(newLoginPassword);
    User.updateAuthPassword(user.id, newHash);

    res.json({
      message:
        "Account login password updated. Sign in and enter your existing Master Password to unlock your vault.",
    });
  } catch (err) {
    next(err);
  }
}

export function resetVaultAndMasterKey(req, res, next) {
  try {
    const { confirmPhrase } = req.body;
    if (confirmPhrase !== "WIPE MY VAULT") {
      return res.status(400).json({
        message: 'Confirmation phrase must match "WIPE MY VAULT" exactly.',
      });
    }

    VaultItem.deleteAllByUser(req.user.id);
    const updated = User.clearMasterKey(req.user.id);

    res.json({
      user: sanitizeUser(updated),
      message: "Encrypted vault wiped. You can now set up a new Master Password.",
    });
  } catch (err) {
    next(err);
  }
}
