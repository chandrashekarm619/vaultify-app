import VaultItem from "../models/VaultItem.js";

function serializeItem(doc) {
  return {
    id: doc.id,
    encryptedData: doc.encryptedData,
    iv: doc.iv,
    version: doc.version,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function getVaultItems(req, res, next) {
  try {
    const items = VaultItem.findByUser(req.user.id);
    res.json({ items: items.map(serializeItem) });
  } catch (err) {
    next(err);
  }
}

export function createVaultItem(req, res, next) {
  try {
    const { encryptedData, iv, version } = req.body;
    if (!encryptedData || typeof encryptedData !== "string" || !iv || typeof iv !== "string") {
      return res.status(400).json({ message: "Valid encryptedData and iv strings are required." });
    }

    const item = VaultItem.create({
      userId: req.user.id,
      encryptedData,
      iv,
      version: Number(version) || 1,
    });

    res.status(201).json({ item: serializeItem(item) });
  } catch (err) {
    next(err);
  }
}

export function updateVaultItem(req, res, next) {
  try {
    const { encryptedData, iv, version } = req.body;
    if (!encryptedData || typeof encryptedData !== "string" || !iv || typeof iv !== "string") {
      return res.status(400).json({ message: "Valid encryptedData and iv strings are required." });
    }

    const item = VaultItem.updateByIdAndUser(req.params.id, req.user.id, {
      encryptedData,
      iv,
      version: Number(version) || 1,
    });

    if (!item) {
      return res.status(404).json({ message: "Vault entry not found." });
    }

    res.json({ item: serializeItem(item) });
  } catch (err) {
    next(err);
  }
}

export function deleteVaultItem(req, res, next) {
  try {
    const deleted = VaultItem.deleteByIdAndUser(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ message: "Vault entry not found." });
    }

    res.json({ message: "Credential deleted from vault.", id: req.params.id });
  } catch (err) {
    next(err);
  }
}
