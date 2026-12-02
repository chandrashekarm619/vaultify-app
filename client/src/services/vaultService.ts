import { apiRequest } from "@/services/api";
import type { EncryptedVaultItem } from "@/types/vault";

export const vaultService = {
  list() {
    return apiRequest<{ items: EncryptedVaultItem[] }>("/api/vault");
  },

  create(payload: { encryptedData: string; iv: string; version: number }) {
    return apiRequest<{ item: EncryptedVaultItem }>("/api/vault", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: { encryptedData: string; iv: string; version: number }) {
    return apiRequest<{ item: EncryptedVaultItem }>(`/api/vault/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove(id: string) {
    return apiRequest<{ message: string; id: string }>(`/api/vault/${id}`, {
      method: "DELETE",
    });
  },
};
