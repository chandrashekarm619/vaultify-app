import VaultItem from "../models/VaultItem.js";

function serializeItem(doc) {
  return {
    id: String(doc._id),
    encryptedData: doc.encryptedData,
    iv: doc.iv,
    version: doc.version,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getVaultItems(req, res, next) {
  try {
    const items = await VaultItem.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json({ items: items.map(serializeItem) });
  } catch (err) {
    next(err);
  }
}

export async function createVaultItem(req, res, next) {
  try {
    const { encryptedData, iv, version } = req.body;
    if (!encryptedData || typeof encryptedData !== "string" || !iv || typeof iv !== "string") {
      return res.status(400).json({ message: "Valid encryptedData and iv strings are required." });
    }

    const item = await VaultItem.create({
      userId: req.user._id,
      encryptedData,
      iv,
      version: Number(version) || 1,
    });

    res.status(201).json({ item: serializeItem(item) });
  } catch (err) {
    next(err);
  }
}

export async function updateVaultItem(req, res, next) {
  try {
    const { encryptedData, iv, version } = req.body;
    if (!encryptedData || typeof encryptedData !== "string" || !iv || typeof iv !== "string") {
      return res.status(400).json({ message: "Valid encryptedData and iv strings are required." });
    }

    const item = await VaultItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        encryptedData,
        iv,
        version: Number(version) || 1,
      },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ message: "Vault entry not found." });
    }

    res.json({ item: serializeItem(item) });
  } catch (err) {
    next(err);
  }
}

export async function deleteVaultItem(req, res, next) {
  try {
    const deleted = await VaultItem.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Vault entry not found." });
    }

    res.json({ message: "Credential deleted from cloud vault.", id: String(deleted._id) });
  } catch (err) {
    next(err);
  }
}
