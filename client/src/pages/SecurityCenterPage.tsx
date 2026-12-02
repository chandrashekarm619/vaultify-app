import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  E_OUT,
  Magnetic,
  MotionCard,
  SectionTitle,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { SecurityGaugeCard } from "@/components/dashboard/SecurityGaugeCard";
import { SiteIcon } from "@/components/ui/SiteIcon";
import { Badge } from "@/components/ui/badge";
import { CredentialModal } from "@/components/vault/CredentialModal";
import { formatRelativeDate } from "@/lib/utils";
import type { NavView, VaultEntry } from "@/types/vault";

export function SecurityCenterPage({ onNavigate }: { onNavigate: (v: NavView) => void }) {
  const { healthReport, updateEntry } = useAuth();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<VaultEntry | null>(null);

  const total = Math.max(healthReport.totalCount, 1);
  const distBars = [
    {
      label: "Strong & Excellent",
      count: healthReport.strongCount,
      pct: healthReport.totalCount ? Math.round((healthReport.strongCount / total) * 100) : 0,
      color: "bg-[var(--fy-700)]",
    },
    {
      label: "Fair",
      count: healthReport.mediumCount,
      pct: healthReport.totalCount ? Math.round((healthReport.mediumCount / total) * 100) : 0,
      color: "bg-[var(--fy-400)]",
    },
    {
      label: "Weak",
      count: healthReport.weakCount,
      pct: healthReport.totalCount ? Math.round((healthReport.weakCount / total) * 100) : 0,
      color: "bg-[var(--fy-rose)]",
    },
    {
      label: "Reused",
      count: healthReport.reusedCount,
      pct: healthReport.totalCount ? Math.round((healthReport.reusedCount / total) * 100) : 0,
      color: "bg-[var(--fy-amber)]",
    },
  ];

  return (
    <>
      <ViewHead
        title="Security Center"
        sub="Live vulnerability analysis computed locally from your decrypted vault entries."
        id="vf-h-security-center"
      >
        <Magnetic className="fy-primary" onClick={() => onNavigate("password-health")}>
          <HeartPulse className="h-5 w-5" />
          Open Password Health
        </Magnetic>
      </ViewHead>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Overall Health Score Gauge */}
        <div className="lg:col-span-4">
          <SecurityGaugeCard report={healthReport} />
        </div>

        {/* Strength Distribution */}
        <MotionCard className="lg:col-span-8 flex flex-col justify-between" label="Password strength distribution">
          <div>
            <SectionTitle>Password Strength Distribution</SectionTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Calculated dynamically across {healthReport.totalCount} saved credential
              {healthReport.totalCount === 1 ? "" : "s"}.
            </p>
          </div>

          <div className="mt-5 grid gap-4">
            {distBars.map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{bar.label}</span>
                  <span className="text-muted-foreground">
                    <b className="text-foreground">{bar.count}</b> ({bar.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${bar.pct}%` }}
                    transition={{ duration: 0.75, ease: E_OUT }}
                    className={`h-full rounded-full ${bar.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </MotionCard>

        {/* Weak Password Detection */}
        <MotionCard className="lg:col-span-6" label="Weak password detection">
          <div className="flex items-center justify-between">
            <SectionTitle>Weak Password Detection</SectionTitle>
            <Badge variant={healthReport.weakCount > 0 ? "weak" : "strong"}>
              {healthReport.weakCount} detected
            </Badge>
          </div>

          {healthReport.weakEntries.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--fy-soft)] p-4 text-sm text-[var(--fy-text)]">
              <CheckCircle2 className="h-5 w-5 flex-none" />
              <span>No weak passwords detected in your vault.</span>
            </div>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {healthReport.weakEntries.map(({ entry, assessment }) => (
                <li
                  key={entry.id}
                  className="flex items-center gap-3 rounded-2xl bg-muted p-3"
                >
                  <SiteIcon name={entry.websiteName} category={entry.category} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{entry.websiteName}</p>
                    <p className="truncate text-xs text-[var(--fy-rose)]">
                      {assessment.issues[0] || "Low strength"} · {assessment.score}/100
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(entry)}
                    className="fy-focus inline-flex h-8 items-center gap-1.5 rounded-full bg-card px-3 text-xs font-semibold shadow-[var(--fy-shadow)] hover:bg-[var(--fy-soft)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Fix
                  </button>
                </li>
              ))}
            </ul>
          )}
        </MotionCard>

        {/* Reused Password Detection */}
        <MotionCard className="lg:col-span-6" label="Reused password detection">
          <div className="flex items-center justify-between">
            <SectionTitle>Reused Password Detection</SectionTitle>
            <Badge variant={healthReport.reusedCount > 0 ? "medium" : "strong"}>
              {healthReport.reusedGroups.length} group
              {healthReport.reusedGroups.length === 1 ? "" : "s"}
            </Badge>
          </div>

          {healthReport.reusedGroups.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[var(--fy-soft)] p-4 text-sm text-[var(--fy-text)]">
              <ShieldCheck className="h-5 w-5 flex-none" />
              <span>Every saved account uses a unique password.</span>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3">
              {healthReport.reusedGroups.map((group, idx) => (
                <li key={idx} className="rounded-2xl bg-muted p-3.5">
                  <p className="flex items-center gap-2 text-xs font-semibold text-[var(--fy-amber)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Shared across {group.count} accounts
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {group.entries.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => setEditing(e)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium shadow-[var(--fy-shadow)] hover:bg-[var(--fy-soft)]"
                      >
                        {e.websiteName}
                        <Edit3 className="h-3 w-3 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </MotionCard>

        {/* Security Recommendations */}
        <MotionCard className="lg:col-span-6" label="Security recommendations">
          <SectionTitle>Actionable Recommendations</SectionTitle>
          <ul className="mt-4 grid gap-3">
            {healthReport.recommendations.map((rec) => (
              <li
                key={rec.id}
                className="flex items-start gap-3 rounded-2xl bg-muted p-3.5"
              >
                <span
                  className={`grid h-9 w-9 flex-none place-items-center rounded-full ${
                    rec.priority === "high"
                      ? "bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                      : rec.priority === "medium"
                        ? "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]"
                        : "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                  }`}
                >
                  {rec.priority === "good" ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{rec.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{rec.detail}</p>
                </div>
                {rec.targetView !== "security-center" ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(rec.targetView)}
                    className="fy-focus flex-none rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-[var(--fy-shadow)] hover:bg-[var(--fy-soft)]"
                  >
                    {rec.actionLabel}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </MotionCard>

        {/* Recently Updated Credentials */}
        <MotionCard className="lg:col-span-6" label="Recently updated credentials">
          <SectionTitle>Recently Updated Credentials</SectionTitle>
          {healthReport.recentlyUpdated.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No credentials saved yet.
            </p>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {healthReport.recentlyUpdated.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center gap-3 rounded-2xl bg-muted p-3"
                >
                  <SiteIcon name={entry.websiteName} category={entry.category} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{entry.websiteName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {entry.email || entry.username || "No username"}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--fy-faint)]">
                    {formatRelativeDate(entry.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </MotionCard>
      </div>

      <AnimatePresence>
        {editing ? (
          <CredentialModal
            entry={editing}
            onClose={() => setEditing(null)}
            onSave={async (id, payload) => {
              await updateEntry(id, payload);
              showToast(`Updated ${payload.websiteName}`);
            }}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
