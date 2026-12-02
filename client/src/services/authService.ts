import { apiRequest } from "@/services/api";
import type { AuthUser, KdfParams, UserPreferences } from "@/types/vault";

export const authService = {
  register(payload: { name: string; email: string; loginPassword: string }) {
    return apiRequest<{ user: AuthUser; message: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; loginPassword: string }) {
    return apiRequest<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return apiRequest<{ message: string }>("/api/auth/logout", {
      method: "POST",
    });
  },

  me() {
    return apiRequest<{ user: AuthUser }>("/api/auth/me");
  },

  setupMaster(payload: {
    kdfSalt: string;
    kdfParams: KdfParams;
    encryptedCanary: string;
    canaryIv: string;
  }) {
    return apiRequest<{ user: AuthUser; message: string }>("/api/auth/master-setup", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateProfile(payload: {
    name?: string;
    preferences?: Partial<UserPreferences>;
  }) {
    return apiRequest<{ user: AuthUser }>("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  requestLoginReset(email: string) {
    return apiRequest<{ message: string; devResetCode?: string }>(
      "/api/auth/forgot-login-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  },

  confirmLoginReset(payload: {
    email: string;
    code: string;
    newLoginPassword: string;
  }) {
    return apiRequest<{ message: string }>("/api/auth/reset-login-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  resetVault(confirmPhrase: string) {
    return apiRequest<{ user: AuthUser; message: string }>("/api/auth/reset-vault", {
      method: "POST",
      body: JSON.stringify({ confirmPhrase }),
    });
  },
};
