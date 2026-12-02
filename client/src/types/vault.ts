export type Theme = "light" | "dark";

export type NavView =
  | "overview"
  | "vault"
  | "add-password"
  | "generator"
  | "security-center"
  | "password-health"
  | "settings"
  | "help";

export type AuthScreen =
  | "login"
  | "register"
  | "forgot-password"
  | "master-setup"
  | "unlock-vault";

export type VaultCategory =
  | "Work"
  | "Banking"
  | "Social"
  | "Developer"
  | "Shopping"
  | "Personal";

export const VAULT_CATEGORIES: VaultCategory[] = [
  "Work",
  "Banking",
  "Social",
  "Developer",
  "Shopping",
  "Personal",
];

export interface KdfParams {
  algorithm: "argon2id";
  memorySize: number;
  iterations: number;
  parallelism: number;
  hashLength: number;
}

export interface UserPreferences {
  theme: Theme;
  accent: string;
  autoLockMinutes: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  masterKeyConfigured: boolean;
  kdfSalt: string | null;
  kdfParams: KdfParams;
  encryptedCanary: string | null;
  canaryIv: string | null;
  preferences: UserPreferences;
  createdAt: string;
}

export interface CredentialPayload {
  websiteName: string;
  websiteUrl: string;
  username: string;
  email: string;
  password: string;
  category: VaultCategory;
  notes: string;
}

export interface EncryptedVaultItem {
  id: string;
  encryptedData: string;
  iv: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface VaultEntry extends CredentialPayload {
  id: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  decryptionError?: boolean;
}

export type StrengthLevel = "weak" | "fair" | "strong" | "excellent";

export interface PasswordAssessment {
  score: number; // 0..100
  level: StrengthLevel;
  label: string;
  entropyBits: number;
  issues: string[];
}

export interface ReusedGroup {
  count: number;
  entries: VaultEntry[];
}

export interface SecurityAlert {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  entryId?: string;
  targetView: NavView;
  ago: string;
}

export interface VaultHealthReport {
  totalCount: number;
  strongCount: number;
  mediumCount: number;
  weakCount: number;
  reusedCount: number;
  reusedEntryIds: Set<string>;
  weakEntries: { entry: VaultEntry; assessment: PasswordAssessment }[];
  reusedGroups: ReusedGroup[];
  overallScore: number;
  distribution: {
    strong: number;
    fair: number;
    weak: number;
    reused: number;
  };
  categoryBreakdown: {
    category: VaultCategory;
    count: number;
    avgScore: number;
  }[];
  recommendations: {
    id: string;
    priority: "high" | "medium" | "good";
    title: string;
    detail: string;
    actionLabel: string;
    targetView: NavView;
  }[];
  recentlyUpdated: VaultEntry[];
  alerts: SecurityAlert[];
}
