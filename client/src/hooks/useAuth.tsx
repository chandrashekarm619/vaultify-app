import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authService } from "@/services/authService";
import { vaultService } from "@/services/vaultService";
import {
  createMasterCanary,
  decryptCredential,
  encryptCredential,
  verifyAndUnlockVault,
} from "@/lib/crypto";
import { analyzeVaultHealth } from "@/lib/passwordHealth";
import { useTheme } from "@/hooks/useTheme";
import type {
  AuthUser,
  CredentialPayload,
  EncryptedVaultItem,
  UserPreferences,
  VaultEntry,
  VaultHealthReport,
} from "@/types/vault";

interface AuthContextValue {
  user: AuthUser | null;
  booting: boolean;
  isAuthenticated: boolean;
  isVaultUnlocked: boolean;
  entries: VaultEntry[];
  vaultLoading: boolean;
  healthReport: VaultHealthReport;
  unlockedAt: number | null;
  registerAccount: (data: {
    name: string;
    email: string;
    loginPassword: string;
  }) => Promise<void>;
  loginAccount: (data: { email: string; loginPassword: string }) => Promise<void>;
  logoutAccount: () => Promise<void>;
  setupMasterPassword: (masterPassword: string) => Promise<void>;
  unlockVault: (masterPassword: string) => Promise<boolean>;
  lockVault: () => void;
  refreshVault: () => Promise<void>;
  createEntry: (payload: CredentialPayload) => Promise<VaultEntry>;
  updateEntry: (id: string, payload: CredentialPayload) => Promise<VaultEntry>;
  deleteEntry: (id: string) => Promise<void>;
  updateUserProfile: (data: {
    name?: string;
    preferences?: Partial<UserPreferences>;
  }) => Promise<void>;
  wipeAndResetVault: (confirmPhrase: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setTheme, setAccent } = useTheme();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [unlockedAt, setUnlockedAt] = useState<number | null>(null);

  const keyRef = useRef<CryptoKey | null>(null);
  keyRef.current = vaultKey;

  const syncPrefs = useCallback(
    (u: AuthUser) => {
      if (u.preferences?.theme) setTheme(u.preferences.theme);
      if (u.preferences?.accent) setAccent(u.preferences.accent);
    },
    [setTheme, setAccent]
  );

  // Restore session cookie on page load (note: vaultKey is NEVER persisted, user unlocks vault locally)
  useEffect(() => {
    let active = true;
    authService
      .me()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        syncPrefs(res.user);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, [syncPrefs]);

  const decryptItems = useCallback(
    async (encryptedItems: EncryptedVaultItem[], key: CryptoKey): Promise<VaultEntry[]> => {
      const decrypted = await Promise.all(
        encryptedItems.map(async (item): Promise<VaultEntry> => {
          try {
            const payload = await decryptCredential(item.encryptedData, item.iv, key);
            return {
              id: item.id,
              version: item.version,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              ...payload,
            };
          } catch {
            return {
              id: item.id,
              version: item.version,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
              websiteName: "Encrypted Entry (Key Mismatch)",
              websiteUrl: "",
              username: "",
              email: "",
              password: "",
              category: "Personal",
              notes: "",
              decryptionError: true,
            };
          }
        })
      );
      return decrypted;
    },
    []
  );

  const loadVaultWithKey = useCallback(
    async (key: CryptoKey) => {
      setVaultLoading(true);
      try {
        const { items } = await vaultService.list();
        const decrypted = await decryptItems(items, key);
        setEntries(decrypted);
      } finally {
        setVaultLoading(false);
      }
    },
    [decryptItems]
  );

  const lockVault = useCallback(() => {
    setVaultKey(null);
    setEntries([]);
    setUnlockedAt(null);
  }, []);

  // Auto-lock after configured inactivity
  useEffect(() => {
    if (!vaultKey || !user) return;
    const timeoutMs = (user.preferences?.autoLockMinutes || 15) * 60 * 1000;
    let timer = window.setTimeout(lockVault, timeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, timeoutMs);
    };

    const events = ["pointerdown", "keydown", "scroll"];
    for (const ev of events) window.addEventListener(ev, resetTimer, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) window.removeEventListener(ev, resetTimer);
    };
  }, [vaultKey, user, lockVault]);

  const registerAccount = useCallback(
    async (data: { name: string; email: string; loginPassword: string }) => {
      const res = await authService.register(data);
      setUser(res.user);
      syncPrefs(res.user);
      lockVault();
    },
    [syncPrefs, lockVault]
  );

  const loginAccount = useCallback(
    async (data: { email: string; loginPassword: string }) => {
      const res = await authService.login(data);
      setUser(res.user);
      syncPrefs(res.user);
      lockVault();
    },
    [syncPrefs, lockVault]
  );

  const logoutAccount = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      lockVault();
    }
  }, [lockVault]);

  const setupMasterPassword = useCallback(async (masterPassword: string) => {
    const { key, kdfSalt, kdfParams, encryptedCanary, canaryIv } =
      await createMasterCanary(masterPassword);
    const res = await authService.setupMaster({
      kdfSalt,
      kdfParams,
      encryptedCanary,
      canaryIv,
    });
    setUser(res.user);
    setVaultKey(key);
    setUnlockedAt(Date.now());
    setEntries([]);
  }, []);

  const unlockVault = useCallback(
    async (masterPassword: string): Promise<boolean> => {
      if (!user || !user.kdfSalt || !user.encryptedCanary || !user.canaryIv) {
        throw new Error("Master password is not configured for this account.");
      }
      const key = await verifyAndUnlockVault(
        masterPassword,
        user.kdfSalt,
        user.kdfParams,
        user.encryptedCanary,
        user.canaryIv
      );
      if (!key) return false;

      setVaultKey(key);
      setUnlockedAt(Date.now());
      await loadVaultWithKey(key);
      return true;
    },
    [user, loadVaultWithKey]
  );

  const refreshVault = useCallback(async () => {
    if (!keyRef.current) return;
    await loadVaultWithKey(keyRef.current);
  }, [loadVaultWithKey]);

  const createEntry = useCallback(async (payload: CredentialPayload): Promise<VaultEntry> => {
    const key = keyRef.current;
    if (!key) throw new Error("Vault is locked. Unlock your vault first.");
    const encrypted = await encryptCredential(payload, key);
    const { item } = await vaultService.create(encrypted);
    const entry: VaultEntry = {
      id: item.id,
      version: item.version,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      ...payload,
    };
    setEntries((prev) => [entry, ...prev]);
    return entry;
  }, []);

  const updateEntry = useCallback(
    async (id: string, payload: CredentialPayload): Promise<VaultEntry> => {
      const key = keyRef.current;
      if (!key) throw new Error("Vault is locked. Unlock your vault first.");
      const encrypted = await encryptCredential(payload, key);
      const { item } = await vaultService.update(id, encrypted);
      const updated: VaultEntry = {
        id: item.id,
        version: item.version,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        ...payload,
      };
      setEntries((prev) => prev.map((e) => (e.id === id ? updated : e)));
      return updated;
    },
    []
  );

  const deleteEntry = useCallback(async (id: string) => {
    await vaultService.remove(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateUserProfile = useCallback(
    async (data: { name?: string; preferences?: Partial<UserPreferences> }) => {
      const res = await authService.updateProfile(data);
      setUser(res.user);
      syncPrefs(res.user);
    },
    [syncPrefs]
  );

  const wipeAndResetVault = useCallback(
    async (confirmPhrase: string) => {
      const res = await authService.resetVault(confirmPhrase);
      setUser(res.user);
      lockVault();
    },
    [lockVault]
  );

  const healthReport = useMemo(() => analyzeVaultHealth(entries), [entries]);

  return (
    <AuthContext.Provider
      value={{
        user,
        booting,
        isAuthenticated: !!user,
        isVaultUnlocked: !!vaultKey,
        entries,
        vaultLoading,
        healthReport,
        unlockedAt,
        registerAccount,
        loginAccount,
        logoutAccount,
        setupMasterPassword,
        unlockVault,
        lockVault,
        refreshVault,
        createEntry,
        updateEntry,
        deleteEntry,
        updateUserProfile,
        wipeAndResetVault,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
