import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  Chip,
  Highlight,
  Magnetic,
  MotionCard,
  rowV,
  SectionTitle,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { SiteIcon, CategoryBadge } from "@/components/ui/SiteIcon";
import { StatCard } from "@/components/dashboard/StatCard";
import { StrengthBarsCard } from "@/components/dashboard/StrengthBarsCard";
import { SecurityGaugeCard } from "@/components/dashboard/SecurityGaugeCard";
import { QuickGeneratorCard } from "@/components/dashboard/QuickGeneratorCard";
import { formatRelativeDate } from "@/lib/utils";
import type { NavView } from "@/types/vault";

export function OverviewPage({
  searchQuery,
  onNavigate,
}: {
  searchQuery: string;
  onNavigate: (v: NavView) => void;
}) {
  const { entries, healthReport, refreshVault, vaultLoading } = useAuth();
  const { showToast } = useToast();
  const q = searchQuery.trim().toLowerCase();

  const filteredEntries = entries.filter(
    (e) =>
      !q ||
      `${e.websiteName} ${e.username} ${e.email} ${e.category}`
        .toLowerCase()
        .includes(q)
  );

  const recent = [...filteredEntries]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const topWeak = healthReport.weakEntries[0];

  return (
    <>
      <ViewHead
        title="Overview"
        sub="Your encrypted cloud vault, password health, and security posture at a glance."
        id="vf-h-overview"
      >
        <Magnetic className="fy-primary" onClick={() => onNavigate("add-password")}>
          <Plus className="h-5 w-5" />
          Add Password
        </Magnetic>
        <Magnetic className="fy-ghost" onClick={() => onNavigate("generator")}>
          <KeyRound className="h-5 w-5" />
          Generate Password
        </Magnetic>
      </ViewHead>

      <div className="fy-grid">
        <StatCard
          area="s1"
          hero
          title="Total Saved Passwords"
          value={healthReport.totalCount}
          badgeText="AES-256"
          note="Client-side encrypted in cloud"
          onOpen={() => onNavigate("vault")}
        />
        <StatCard
          area="s2"
          title="Strong Passwords"
          value={healthReport.strongCount}
          tone="good"
          badgeText={
            healthReport.totalCount
              ? `${Math.round((healthReport.strongCount / healthReport.totalCount) * 100)}%`
              : "100%"
          }
          note="High entropy & unique"
          onOpen={() => onNavigate("password-health")}
        />
        <StatCard
          area="s3"
          title="Weak Passwords"
          value={healthReport.weakCount}
          tone={healthReport.weakCount > 0 ? "bad" : "good"}
          badgeText={healthReport.weakCount > 0 ? "Action" : "Clean"}
          note={
            healthReport.weakCount > 0 ? "Needs stronger password" : "No weak passwords found"
          }
          onOpen={() => onNavigate("password-health")}
        />
        <StatCard
          area="s4"
          title="Reused Passwords"
          value={healthReport.reusedCount}
          tone={healthReport.reusedCount > 0 ? "warn" : "good"}
          badgeText={
            healthReport.reusedGroups.length > 0
              ? `${healthReport.reusedGroups.length} grp`
              : "Unique"
          }
          note={
            healthReport.reusedCount > 0
              ? "Shared across multiple sites"
              : "Every login is unique"
          }
          onOpen={() => onNavigate("security-center")}
        />

        <StrengthBarsCard report={healthReport} />

        {/* Security Spotlight Card (Fernly "re" card slot) */}
        <MotionCard area="re" className="flex flex-col" label="Security spotlight">
          <SectionTitle>Security Audit</SectionTitle>
          {topWeak ? (
            <>
              <p className="mt-5 flex items-center gap-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--fy-rose)]">
                <ShieldAlert className="h-5 w-5 flex-none" />
                {topWeak.entry.websiteName} is weak
              </p>
              <p className="mb-5 mt-2 text-[14px] text-muted-foreground">
                {topWeak.assessment.issues[0] || "Low entropy"} · Score {topWeak.assessment.score}/100
              </p>
              <button
                type="button"
                onClick={() => onNavigate("password-health")}
                className="fy-primary fy-focus mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-medium"
              >
                <ShieldAlert className="h-4 w-4" />
                Review Weak Passwords
              </button>
            </>
          ) : healthReport.reusedCount > 0 ? (
            <>
              <p className="mt-5 flex items-center gap-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--fy-amber)]">
                <AlertTriangle className="h-5 w-5 flex-none" />
                {healthReport.reusedCount} reused credentials
              </p>
              <p className="mb-5 mt-2 text-[14px] text-muted-foreground">
                Duplicate passwords multiply risk across services.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("password-health")}
                className="fy-primary fy-focus mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-medium"
              >
                Resolve Duplicates
              </button>
            </>
          ) : (
            <>
              <p className="mt-5 flex items-center gap-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--fy-text)]">
                <ShieldCheck className="h-5 w-5 flex-none" />
                {healthReport.totalCount === 0
                  ? "Vault Ready to Protect"
                  : "Zero-Knowledge Vault Healthy"}
              </p>
              <p className="mb-5 mt-2 text-[14px] text-muted-foreground">
                {healthReport.totalCount === 0
                  ? "Add your first credential to activate automated health scoring."
                  : `All ${healthReport.totalCount} saved credentials are encrypted and healthy.`}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNavigate(healthReport.totalCount === 0 ? "add-password" : "security-center")
                }
                className="fy-primary fy-focus mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-medium"
              >
                {healthReport.totalCount === 0 ? (
                  <>
                    <Plus className="h-4 w-4" />
                    Add First Password
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Open Security Center
                  </>
                )}
              </button>
            </>
          )}
        </MotionCard>

        {/* Right column stack matching Fernly's fy-side */}
        <div className="fy-side">
          <MotionCard area="pr" className="fy-grow flex flex-col" label="Recent credentials">
            <div className="flex items-center justify-between gap-2">
              <SectionTitle>Recent Vault Items</SectionTitle>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => refreshVault().then(() => showToast("Vault synced"))}
                  aria-label="Sync vault from cloud"
                  className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RefreshCw className={`h-4 w-4 ${vaultLoading ? "animate-spin" : ""}`} />
                </button>
                <Chip icon={Plus} onClick={() => onNavigate("add-password")}>
                  New
                </Chip>
              </div>
            </div>

            {recent.length === 0 ? (
              <div className="my-auto py-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {q ? "No credentials match your search." : "No saved passwords yet."}
                </p>
                {!q ? (
                  <button
                    type="button"
                    onClick={() => onNavigate("add-password")}
                    className="mt-2 text-sm font-semibold text-[var(--fy-text)] hover:underline"
                  >
                    + Add your first password
                  </button>
                ) : null}
              </div>
            ) : (
              <ul className="fy-scroll mt-4 grid max-h-[244px] gap-3 overflow-y-auto overscroll-contain pr-1">
                <AnimatePresence initial={false}>
                  {recent.map((item, i) => (
                    <motion.li
                      key={item.id}
                      layout="position"
                      custom={i}
                      variants={rowV}
                      className="flex items-center gap-3 rounded-xl p-1 transition-colors hover:bg-muted/70"
                    >
                      <SiteIcon name={item.websiteName} category={item.category} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-medium leading-[1.3]">
                          <Highlight text={item.websiteName} q={q} />
                        </p>
                        <p className="truncate text-xs text-[var(--fy-faint)]">
                          <Highlight text={item.email || item.username || "No username"} q={q} /> ·{" "}
                          {formatRelativeDate(item.updatedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(item.password);
                          showToast(`Copied password for ${item.websiteName}`);
                        }}
                        aria-label={`Copy password for ${item.websiteName}`}
                        className="fy-focus grid h-8 w-8 flex-none place-items-center rounded-full bg-muted text-muted-foreground hover:bg-[var(--fy-soft)] hover:text-foreground"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </MotionCard>

          <QuickGeneratorCard onOpenFull={() => onNavigate("generator")} />
        </div>

        {/* Security Recommendations Card (Fernly "tm" slot) */}
        <MotionCard area="tm" label="Security recommendations">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle>Security Recommendations</SectionTitle>
            <Chip icon={ShieldCheck} onClick={() => onNavigate("security-center")}>
              View All
            </Chip>
          </div>
          <ul className="mt-4 grid gap-3">
            {healthReport.recommendations.map((rec, i) => (
              <motion.li
                key={rec.id}
                custom={i}
                variants={rowV}
                className="flex items-center gap-3.5 rounded-2xl bg-muted/60 p-3"
              >
                <span
                  className={`grid h-10 w-10 flex-none place-items-center rounded-full ${
                    rec.priority === "high"
                      ? "bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                      : rec.priority === "medium"
                        ? "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]"
                        : "bg-[var(--fy-soft)] text-[var(--fy-text)]"
                  }`}
                >
                  {rec.priority === "good" ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold leading-tight">{rec.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{rec.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(rec.targetView)}
                  className="fy-focus flex-none rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[var(--fy-soft)]"
                >
                  {rec.actionLabel}
                </button>
              </motion.li>
            ))}
          </ul>
        </MotionCard>

        <SecurityGaugeCard report={healthReport} area="pg" />
      </div>

      {/* Category pill summary row */}
      {entries.length > 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 flex flex-wrap items-center gap-2 px-1"
        >
          <span className="text-xs font-medium text-muted-foreground">Vault categories:</span>
          {healthReport.categoryBreakdown
            .filter((c) => c.count > 0)
            .map((c) => (
              <button
                key={c.category}
                type="button"
                onClick={() => onNavigate("vault")}
                className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium shadow-[var(--fy-shadow)] hover:bg-[var(--fy-soft)]"
              >
                <CategoryBadge category={c.category} />
                <span className="text-muted-foreground">{c.count}</span>
              </button>
            ))}
        </motion.div>
      ) : null}
    </>
  );
}
