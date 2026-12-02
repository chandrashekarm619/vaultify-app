import mongoose from "mongoose";

/**
 * Zero-Knowledge Vault Item Schema
 * All credential fields (websiteName, websiteUrl, username, email, password, category, notes)
 * are serialized and encrypted client-side using AES-256-GCM before transmission.
 * MongoDB Atlas never stores plaintext credentials or decryption keys.
 */
const vaultItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    encryptedData: {
      type: String,
      required: [true, "Encrypted payload is required"],
    },
    iv: {
      type: String,
      required: [true, "Initialization vector (IV) is required"],
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

const VaultItem = mongoose.model("VaultItem", vaultItemSchema);
export default VaultItem;
