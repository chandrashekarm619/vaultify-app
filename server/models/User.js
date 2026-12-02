import mongoose from "mongoose";

const kdfParamsSchema = new mongoose.Schema(
  {
    algorithm: { type: String, default: "argon2id" },
    memorySize: { type: Number, default: 65536 },
    iterations: { type: Number, default: 3 },
    parallelism: { type: Number, default: 1 },
    hashLength: { type: Number, default: 32 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email address"],
    },
    // Server-side Argon2id hash of the account LOGIN password only.
    // Separate from the client-side Master Password used to encrypt the vault.
    authPasswordHash: {
      type: String,
      required: true,
      select: false,
    },
    masterKeyConfigured: {
      type: Boolean,
      default: false,
    },
    // Client-generated random salt & encrypted canary for zero-knowledge master key verification.
    kdfSalt: {
      type: String,
      default: null,
    },
    kdfParams: {
      type: kdfParamsSchema,
      default: () => ({}),
    },
    encryptedCanary: {
      type: String,
      default: null,
    },
    canaryIv: {
      type: String,
      default: null,
    },
    // Optional reset code for account login password (never recovers master key)
    loginResetCodeHash: {
      type: String,
      default: null,
      select: false,
    },
    loginResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    preferences: {
      theme: { type: String, enum: ["light", "dark"], default: "light" },
      accent: { type: String, default: "#1d7347" },
      autoLockMinutes: { type: Number, default: 15, min: 1, max: 120 },
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
