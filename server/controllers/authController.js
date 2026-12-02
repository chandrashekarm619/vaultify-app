import crypto from "node:crypto";
import User from "../models/User.js";
import VaultItem from "../models/VaultItem.js";
import { hashAuthPassword, verifyAuthPassword } from "../utils/crypto.js";
import { signAuthToken, setAuthCookie, clearAuthCookie } from "../utils/generateToken.js";

function sanitizeUser(user) {
  return {
    id: String(user._id),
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
    if (loginPassword.length < 8) {
      return res.status(400).json({ message: "Login password must be at least 8 characters." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const authPasswordHash = await hashAuthPassword(loginPassword);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      authPasswordHash,
    });

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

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

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+authPasswordHash");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or login password." });
    }

    const valid = await verifyAuthPassword(user.authPasswordHash, loginPassword);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or login password." });
    }

    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    res.json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: "Logged out successfully." });
}

export function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export async function setupMasterKey(req, res, next) {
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

    req.user.kdfSalt = kdfSalt;
    req.user.kdfParams = {
      algorithm: "argon2id",
      memorySize: Number(kdfParams?.memorySize) || 65536,
      iterations: Number(kdfParams?.iterations) || 3,
      parallelism: Number(kdfParams?.parallelism) || 1,
      hashLength: Number(kdfParams?.hashLength) || 32,
    };
    req.user.encryptedCanary = encryptedCanary;
    req.user.canaryIv = canaryIv;
    req.user.masterKeyConfigured = true;
    await req.user.save();

    res.json({
      user: sanitizeUser(req.user),
      message: "Master password initialized. Your zero-knowledge vault is ready.",
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, preferences } = req.body;
    if (typeof name === "string" && name.trim()) {
      req.user.name = name.trim().slice(0, 60);
    }
    if (preferences && typeof preferences === "object") {
      if (preferences.theme === "light" || preferences.theme === "dark") {
        req.user.preferences.theme = preferences.theme;
      }
      if (typeof preferences.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(preferences.accent)) {
        req.user.preferences.accent = preferences.accent;
      }
      if (typeof preferences.autoLockMinutes === "number") {
        const mins = Math.min(120, Math.max(1, Math.round(preferences.autoLockMinutes)));
        req.user.preferences.autoLockMinutes = mins;
      }
    }
    await req.user.save();
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
}

/**
 * Resets ONLY the server-side account login password.
 * Explicitly does NOT recover or modify the Master Password or encrypted vault.
 */
export async function requestLoginReset(req, res, next) {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ message: "Please enter your account email address." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      // Do not reveal account existence
      return res.json({
        message:
          "If an account exists for that email, a login-password reset code has been generated. Note: Your Master Password cannot be reset via email due to zero-knowledge encryption.",
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    user.loginResetCodeHash = await hashAuthPassword(code);
    user.loginResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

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

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      "+loginResetCodeHash +loginResetExpiresAt"
    );
    if (!user || !user.loginResetCodeHash || !user.loginResetExpiresAt) {
      return res.status(400).json({ message: "Invalid or expired reset code." });
    }
    if (user.loginResetExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ message: "Reset code has expired. Please request a new one." });
    }

    const valid = await verifyAuthPassword(user.loginResetCodeHash, code.trim());
    if (!valid) {
      return res.status(400).json({ message: "Invalid reset code." });
    }

    user.authPasswordHash = await hashAuthPassword(newLoginPassword);
    user.loginResetCodeHash = null;
    user.loginResetExpiresAt = null;
    await user.save();

    res.json({
      message:
        "Account login password updated. Sign in and enter your existing Master Password to unlock your vault.",
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Irreversible vault wipe when a user permanently loses their Master Password.
 * Zero-knowledge security prevents decrypting existing ciphertext without the key.
 */
export async function resetVaultAndMasterKey(req, res, next) {
  try {
    const { confirmPhrase } = req.body;
    if (confirmPhrase !== "WIPE MY VAULT") {
      return res.status(400).json({
        message: 'Confirmation phrase must match "WIPE MY VAULT" exactly.',
      });
    }

    await VaultItem.deleteMany({ userId: req.user._id });
    req.user.masterKeyConfigured = false;
    req.user.kdfSalt = null;
    req.user.encryptedCanary = null;
    req.user.canaryIv = null;
    await req.user.save();

    res.json({
      user: sanitizeUser(req.user),
      message: "Encrypted vault wiped. You can now set up a new Master Password.",
    });
  } catch (err) {
    next(err);
  }
}
