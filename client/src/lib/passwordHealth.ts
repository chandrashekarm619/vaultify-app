import {
  VAULT_CATEGORIES,
  type PasswordAssessment,
  type ReusedGroup,
  type SecurityAlert,
  type VaultCategory,
  type VaultEntry,
  type VaultHealthReport,
} from "@/types/vault";
import { formatRelativeDate } from "@/lib/utils";

const COMMON_WEAK = new Set([
  "password",
  "123456",
  "12345678",
  "qwerty",
  "abc123",
  "letmein",
  "admin",
  "welcome",
  "iloveyou",
  "password123",
  "123456789",
  "1234567890",
  "monkey",
  "dragon",
  "passw0rd",
  "qwerty123",
]);

function hasSequentialPattern(pw: string): boolean {
  const lower = pw.toLowerCase();
  const sequences = ["0123456789", "abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
  for (const seq of sequences) {
    for (let i = 0; i <= seq.length - 4; i++) {
      const slice = seq.slice(i, i + 4);
      const rev = [...slice].reverse().join("");
      if (lower.includes(slice) || lower.includes(rev)) return true;
    }
  }
  return false;
}

export function assessPassword(password: string): PasswordAssessment {
  if (!password) {
    return {
      score: 0,
      level: "weak",
      label: "Empty",
      entropyBits: 0,
      issues: ["Password cannot be empty"],
    };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  let charsetSize = 0;
  if (hasLower) charsetSize += 26;
  if (hasUpper) charsetSize += 26;
  if (hasDigit) charsetSize += 10;
  if (hasSymbol) charsetSize += 32;

  const entropyBits = Math.round(password.length * Math.log2(Math.max(charsetSize, 1)));
  const uniqueChars = new Set(password).size;
  const issues: string[] = [];

  let score = 0;
  if (password.length >= 16) score += 40;
  else if (password.length >= 12) score += 32;
  else if (password.length >= 10) score += 22;
  else if (password.length >= 8) score += 12;
  else score += 4;

  const varietyCount = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  score += varietyCount * 12; // up to 48

  if (uniqueChars >= Math.min(password.length * 0.7, 10)) score += 12;
  else if (uniqueChars >= 6) score += 6;

  if (password.length < 10) issues.push("Use at least 12 characters");
  if (!hasUpper) issues.push("Add uppercase letters");
  if (!hasLower) issues.push("Add lowercase letters");
  if (!hasDigit) issues.push("Add numbers");
  if (!hasSymbol) issues.push("Add special characters");

  if (COMMON_WEAK.has(password.toLowerCase())) {
    score = Math.min(score, 15);
    issues.unshift("Found in common breached passwords list");
  }
  if (/(.)\1{2,}/.test(password)) {
    score = Math.max(0, score - 12);
    issues.push("Avoid repeated characters");
  }
  if (hasSequentialPattern(password)) {
    score = Math.max(0, score - 12);
    issues.push("Avoid predictable keyboard or numeric sequences");
  }

  score = Math.max(0, Math.min(100, score));

  let level: PasswordAssessment["level"] = "weak";
  let label = "Weak";
  if (score >= 82) {
    level = "excellent";
    label = "Excellent";
  } else if (score >= 65) {
    level = "strong";
    label = "Strong";
  } else if (score >= 45) {
    level = "fair";
    label = "Fair";
  }

  return { score, level, label, entropyBits, issues };
}

export function analyzeVaultHealth(entries: VaultEntry[]): VaultHealthReport {
  const validEntries = entries.filter((e) => !e.decryptionError);
  const totalCount = validEntries.length;

  const assessments = new Map<string, PasswordAssessment>();
  const passwordBuckets = new Map<string, VaultEntry[]>();

  let strongCount = 0;
  let mediumCount = 0;
  let weakCount = 0;
  let scoreSum = 0;

  const weakEntries: { entry: VaultEntry; assessment: PasswordAssessment }[] = [];

  for (const entry of validEntries) {
    const a = assessPassword(entry.password);
    assessments.set(entry.id, a);
    scoreSum += a.score;

    if (a.level === "strong" || a.level === "excellent") {
      strongCount++;
    } else if (a.level === "fair") {
      mediumCount++;
    } else {
      weakCount++;
      weakEntries.push({ entry, assessment: a });
    }

    if (entry.password) {
      const bucket = passwordBuckets.get(entry.password) ?? [];
      bucket.push(entry);
      passwordBuckets.set(entry.password, bucket);
    }
  }

  const reusedGroups: ReusedGroup[] = [];
  const reusedEntryIds = new Set<string>();
  let reusedCount = 0;

  for (const group of passwordBuckets.values()) {
    if (group.length > 1) {
      reusedGroups.push({ count: group.length, entries: group });
      reusedCount += group.length;
      for (const e of group) {
        reusedEntryIds.add(e.id);
      }
    }
  }

  // Penalize overall score for reused & weak passwords
  const baseAvg = totalCount > 0 ? scoreSum / totalCount : 100;
  const reusePenalty = totalCount > 0 ? (reusedCount / totalCount) * 25 : 0;
  const weakPenalty = totalCount > 0 ? (weakCount / totalCount) * 20 : 0;
  const overallScore =
    totalCount === 0
      ? 100
      : Math.max(0, Math.min(100, Math.round(baseAvg - reusePenalty - weakPenalty)));

  const categoryBreakdown = VAULT_CATEGORIES.map((category: VaultCategory) => {
    const items = validEntries.filter((e) => e.category === category);
    const avg =
      items.length > 0
        ? Math.round(
            items.reduce((acc, item) => acc + (assessments.get(item.id)?.score ?? 0), 0) /
              items.length
          )
        : 0;
    return {
      category,
      count: items.length,
      avgScore: avg,
    };
  });

  const recommendations: VaultHealthReport["recommendations"] = [];
  if (totalCount === 0) {
    recommendations.push({
      id: "rec-empty",
      priority: "good",
      title: "Add your first credential",
      detail: "Your zero-knowledge vault is unlocked and ready. Add logins to start tracking password health.",
      actionLabel: "Add Password",
      targetView: "add-password",
    });
  } else {
    if (weakCount > 0) {
      recommendations.push({
        id: "rec-weak",
        priority: "high",
        title: `Replace ${weakCount} weak password${weakCount > 1 ? "s" : ""}`,
        detail: "Short or predictable passwords can be cracked quickly. Generate 16+ character random credentials.",
        actionLabel: "Fix Weak Passwords",
        targetView: "password-health",
      });
    }
    if (reusedCount > 0) {
      recommendations.push({
        id: "rec-reused",
        priority: "high",
        title: `Eliminate ${reusedGroups.length} reused password group${reusedGroups.length > 1 ? "s" : ""}`,
        detail: `${reusedCount} accounts share passwords. A breach on one site compromises all matching accounts.`,
        actionLabel: "Review Reused",
        targetView: "password-health",
      });
    }
    if (mediumCount > 0) {
      recommendations.push({
        id: "rec-fair",
        priority: "medium",
        title: `Strengthen ${mediumCount} fair password${mediumCount > 1 ? "s" : ""}`,
        detail: "Upgrade fair passwords to 16+ random characters with mixed symbol classes for maximum entropy.",
        actionLabel: "Open Generator",
        targetView: "generator",
      });
    }
    if (weakCount === 0 && reusedCount === 0) {
      recommendations.push({
        id: "rec-healthy",
        priority: "good",
        title: "All vault passwords are unique & strong",
        detail: "Zero weak or reused passwords detected across your encrypted credentials.",
        actionLabel: "Inspect Security Center",
        targetView: "security-center",
      });
    }
  }

  const recentlyUpdated = [...validEntries]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  const alerts: SecurityAlert[] = [];
  for (const { entry, assessment } of weakEntries.slice(0, 4)) {
    alerts.push({
      id: `weak-${entry.id}`,
      severity: "high",
      title: `Weak password on ${entry.websiteName}`,
      description: `${assessment.issues[0] || "Low entropy"} (score ${assessment.score}/100)`,
      entryId: entry.id,
      targetView: "password-health",
      ago: formatRelativeDate(entry.updatedAt),
    });
  }
  for (const group of reusedGroups.slice(0, 3)) {
    const names = group.entries.map((e) => e.websiteName).slice(0, 2).join(" & ");
    alerts.push({
      id: `reused-${group.entries[0].id}`,
      severity: "medium",
      title: `Reused password across ${group.count} sites`,
      description: `Shared by ${names}${group.count > 2 ? ` +${group.count - 2} more` : ""}`,
      entryId: group.entries[0].id,
      targetView: "password-health",
      ago: formatRelativeDate(group.entries[0].updatedAt),
    });
  }

  return {
    totalCount,
    strongCount,
    mediumCount,
    weakCount,
    reusedCount,
    reusedEntryIds,
    weakEntries,
    reusedGroups,
    overallScore,
    distribution: {
      strong: strongCount,
      fair: mediumCount,
      weak: weakCount,
      reused: reusedCount,
    },
    categoryBreakdown,
    recommendations,
    recentlyUpdated,
    alerts,
  };
}
