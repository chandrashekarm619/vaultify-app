import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { CheckCircle2, Edit3, KeyRound, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  Magnetic,
  MotionCard,
  Seg,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { CategoryBadge, SiteIcon } from "@/components/ui/SiteIcon";
import { Badge } from "@/components/ui/badge";
import { CredentialModal } from "@/components/vault/CredentialModal";
import { assessPassword } from "@/lib/passwordHealth";
import type { NavView, VaultEntry } from "@/types/vault";

type HealthFilter = "issues" | "weak" | "reused" | "all";

export function PasswordHealthPage({ onNavigate }: { onNavigate: (v: NavView) => void }) {
  const { entries, healthReport, updateEntry } = useAuth();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<HealthFilter>("issues");
  const [editing, setEditing] = useState<VaultEntry | null>(null);

  const items = useMemo(() => {
    return entries
      .filter((e) => !e.decryptionError)
      .map((entry) => ({
        entry,
        assessment: assessPassword(entry.password),
        reused: healthReport.reusedEntryIds.has(entry.id),
      }))
      .filter((item) => {
        if (filter === "weak") return item.assessment.level === "weak";
        if (filter === "reused") return item.reused;
        if (filter === "issues") {
          return (
            item.assessment.level === "weak" ||
            item.assessment.level === "fair" ||
            item.reused
          );
        }
        return true;
      })
      .sort((a, b) => a.assessment.score - b.assessment.score);
  }, [entries, filter, healthReport.reusedEntryIds]);

  return (
    <>
      <ViewHead
        title="Password Health"
        sub="Inspect individual password strength scores, entropy bits, and remediate weak or reused credentials."
        id="vf-h-password-health"
      >
        <Magnetic className="fy-primary" onClick={() => onNavigate("generator")}>
          <KeyRound className="h-5 w-5" />
          Open Generator
        </Magnetic>
      </ViewHead>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Seg<HealthFilter>
          id="vf-health-filter"
          label="Filter password health"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "issues", label: "Needs Attention" },
            { id: "weak", label: `Weak (${healthReport.weakCount})` },
            { id: "reused", label: `Reused (${healthReport.reusedCount})` },
            { id: "all", label: `All (${healthReport.totalCount})` },
          ]}
        />
      </div>

      {items.length === 0 ? (
        <MotionCard className="grid place-items-center p-10 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-[20px] font-semibold">
            {entries.length === 0 ? "No passwords to audit yet" : "Everything looks healthy"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {entries.length === 0
              ? "Add credentials to your vault to run real-time password health checks."
              : "No credentials matched this risk filter."}
          </p>
        </MotionCard>
      ) : (
        <div className="grid gap-3">
          {items.map(({ entry, assessment, reused }) => (
            <MotionCard
              key={entry.id}
              className="flex flex-wrap items-center gap-4 !p-4"
            >
              <SiteIcon name={entry.websiteName} category={entry.category} size={42} />

              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{entry.websiteName}</p>
                  <CategoryBadge category={entry.category} />
                  <Badge
                    variant={
                      assessment.level === "weak"
                        ? "weak"
                        : assessment.level === "fair"
                          ? "medium"
                          : "strong"
                    }
                  >
                    {assessment.label} · {assessment.score}/100
                  </Badge>
                  {reused ? (
                    <Badge variant="medium">
                      <ShieldAlert className="h-3 w-3" />
                      Reused
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {entry.email || entry.username || "No username"} ·{" "}
                  {assessment.entropyBits} bits entropy
                  {assessment.issues.length > 0
                    ? ` · ${assessment.issues.slice(0, 2).join(", ")}`
                    : ""}
                </p>
              </div>

              <div className="w-full sm:w-40">
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${
                      assessment.level === "weak"
                        ? "bg-[var(--fy-rose)]"
                        : assessment.level === "fair"
                          ? "bg-[var(--fy-amber)]"
                          : "bg-[var(--fy-600)]"
                    }`}
                    style={{ width: `${assessment.score}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditing(entry)}
                className="fy-ghost fy-focus inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              >
                <Edit3 className="h-4 w-4" />
                Update Password
              </button>
            </MotionCard>
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing ? (
          <CredentialModal
            entry={editing}
            onClose={() => setEditing(null)}
            onSave={async (id, payload) => {
              await updateEntry(id, payload);
              showToast(`Updated & re-encrypted ${payload.websiteName}`);
            }}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
