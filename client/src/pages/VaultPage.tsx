import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  Table2,
  Trash2,
  Vault,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  cardV,
  E_OUT,
  fileV,
  Highlight,
  Magnetic,
  Seg,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { CategoryBadge, SiteIcon } from "@/components/ui/SiteIcon";
import { Badge } from "@/components/ui/badge";
import { CredentialModal, DeleteConfirmModal } from "@/components/vault/CredentialModal";
import { assessPassword } from "@/lib/passwordHealth";
import { formatShortDate } from "@/lib/utils";
import {
  VAULT_CATEGORIES,
  type NavView,
  type VaultCategory,
  type VaultEntry,
} from "@/types/vault";

type LayoutMode = "cards" | "table";
type CategoryFilter = "All" | VaultCategory;

export function VaultPage({
  searchQuery,
  onSearchChange,
  onNavigate,
}: {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onNavigate: (v: NavView) => void;
}) {
  const { entries, vaultLoading, updateEntry, deleteEntry, healthReport } = useAuth();
  const { showToast } = useToast();

  const [layout, setLayout] = useState<LayoutMode>("cards");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<VaultEntry | null>(null);
  const [deleting, setDeleting] = useState<VaultEntry | null>(null);

  const q = searchQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (category !== "All" && e.category !== category) return false;
      if (!q) return true;
      return `${e.websiteName} ${e.websiteUrl} ${e.username} ${e.email} ${e.category} ${e.notes}`
        .toLowerCase()
        .includes(q);
    });
  }, [entries, category, q]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyValue = async (key: string, text: string, label: string) => {
    if (!text) {
      showToast(`No ${label.toLowerCase()} saved for this entry`);
      return;
    }
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast(`${label} copied to clipboard`);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1600);
  };

  return (
    <>
      <ViewHead
        title="My Vault"
        sub="All credentials are decrypted locally in browser memory using your AES-256-GCM key."
        id="vf-h-vault"
      >
        <Magnetic className="fy-primary" onClick={() => onNavigate("add-password")}>
          <Plus className="h-5 w-5" />
          Add Password
        </Magnetic>
      </ViewHead>

      {/* Filter & View Bar */}
      <motion.div
        variants={fileV}
        className="mb-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Seg<CategoryFilter>
            id="vf-cat-filter"
            label="Filter by category"
            value={category}
            onChange={setCategory}
            options={[
              { id: "All", label: "All" },
              ...VAULT_CATEGORIES.map((c) => ({ id: c, label: c })),
            ]}
          />
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter vault..."
              className="h-10 w-48 rounded-full bg-card pl-9 pr-3 text-sm outline-none shadow-[var(--fy-shadow)] focus-visible:shadow-[0_0_0_2px_var(--fy-600)]"
            />
          </div>

          <div className="inline-flex rounded-full bg-card p-1 shadow-[var(--fy-shadow)]">
            <button
              type="button"
              onClick={() => setLayout("cards")}
              aria-label="Card view"
              aria-pressed={layout === "cards"}
              className={`fy-focus grid h-8 w-9 place-items-center rounded-full transition-colors ${
                layout === "cards" ? "fy-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("table")}
              aria-label="Table view"
              aria-pressed={layout === "table"}
              className={`fy-focus grid h-8 w-9 place-items-center rounded-full transition-colors ${
                layout === "table" ? "fy-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Table2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Vault Content */}
      {vaultLoading ? (
        <div className="grid place-items-center rounded-[20px] bg-card p-12 shadow-[var(--fy-shadow)]">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--fy-mark)]" />
          <p className="mt-3 text-sm text-muted-foreground">
            Decrypting vault records locally...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <motion.div
          variants={cardV}
          className="grid place-items-center rounded-[20px] bg-card p-10 text-center shadow-[var(--fy-shadow)]"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
            <Vault className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em]">
            {entries.length === 0 ? "Your vault is empty" : "No matching credentials"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            {entries.length === 0
              ? "Save your first login credential. Everything is encrypted with AES-256-GCM before syncing to the vault database."
              : "Try clearing your search filter or selecting a different category."}
          </p>
          <div className="mt-5 flex gap-3">
            {entries.length === 0 ? (
              <Magnetic className="fy-primary" onClick={() => onNavigate("add-password")}>
                <Plus className="h-4 w-4" />
                Add First Password
              </Magnetic>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCategory("All");
                  onSearchChange("");
                }}
                className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium"
              >
                Reset filters
              </button>
            )}
          </div>
        </motion.div>
      ) : layout === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {filtered.map((item) => {
              const revealed = revealedIds.has(item.id);
              const assessment = assessPassword(item.password);
              const isReused = healthReport.reusedEntryIds.has(item.id);
              const accountLabel = item.email || item.username || "—";

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: E_OUT }}
                  whileHover={{ y: -3 }}
                  className="flex flex-col rounded-[20px] bg-card p-5 shadow-[var(--fy-shadow)]"
                >
                  <div className="flex items-start gap-3.5">
                    <SiteIcon name={item.websiteName} category={item.category} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-[16px] font-semibold tracking-[-0.015em]">
                          <Highlight text={item.websiteName} q={q} />
                        </h3>
                        {item.websiteUrl ? (
                          <a
                            href={
                              item.websiteUrl.startsWith("http")
                                ? item.websiteUrl
                                : `https://${item.websiteUrl}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${item.websiteName}`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        <Highlight text={accountLabel} q={q} />
                      </p>
                    </div>
                    <CategoryBadge category={item.category} />
                  </div>

                  {/* Masked / Revealed Password Box */}
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5">
                    <span className="min-w-0 flex-1 truncate font-mono text-sm">
                      {revealed ? item.password : "••••••••••••••"}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleReveal(item.id)}
                      aria-label={revealed ? "Hide password" : "View password"}
                      className="fy-focus grid h-7 w-7 flex-none place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
                    >
                      {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Strength & Updated meta */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <Badge
                      variant={
                        assessment.level === "weak"
                          ? "weak"
                          : assessment.level === "fair"
                            ? "medium"
                            : "strong"
                      }
                    >
                      {assessment.label}
                    </Badge>
                    {isReused ? <Badge variant="medium">Reused</Badge> : null}
                    <span className="ml-auto text-[11.5px] text-[var(--fy-faint)]">
                      Updated {formatShortDate(item.updatedAt)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex items-center gap-1.5 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(`user-${item.id}`, item.username || item.email, "Username")
                      }
                      className="fy-focus inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full bg-muted px-2.5 text-xs font-medium hover:bg-[var(--fy-soft)]"
                    >
                      {copiedKey === `user-${item.id}` ? (
                        <Check className="h-3.5 w-3.5 text-[var(--fy-text)]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      User
                    </button>
                    <button
                      type="button"
                      onClick={() => copyValue(`pw-${item.id}`, item.password, "Password")}
                      className="fy-focus inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full bg-[var(--fy-soft)] px-2.5 text-xs font-semibold text-[var(--fy-text)] hover:brightness-95"
                    >
                      {copiedKey === `pw-${item.id}` ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Password
                    </button>

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        aria-label={`Edit ${item.websiteName}`}
                        className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        aria-label={`Delete ${item.websiteName}`}
                        className="fy-focus grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        /* Table layout */
        <motion.div
          variants={cardV}
          className="overflow-hidden rounded-[20px] bg-card shadow-[var(--fy-shadow)]"
        >
          <div className="fy-scroll overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-[0.05em] text-[var(--fy-faint)]">
                  <th className="px-5 py-3.5 font-semibold">Website</th>
                  <th className="px-4 py-3.5 font-semibold">Username / Email</th>
                  <th className="px-4 py-3.5 font-semibold">Password</th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Updated</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((item) => {
                  const revealed = revealedIds.has(item.id);
                  const accountLabel = item.email || item.username || "—";
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <SiteIcon name={item.websiteName} category={item.category} size={36} />
                          <span className="font-semibold">
                            <Highlight text={item.websiteName} q={q} />
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span className="max-w-[180px] truncate">
                            <Highlight text={accountLabel} q={q} />
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyValue(
                                `tuser-${item.id}`,
                                item.username || item.email,
                                "Username"
                              )
                            }
                            aria-label={`Copy username for ${item.websiteName}`}
                            className="rounded-md p-1 hover:bg-muted"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span>{revealed ? item.password : "••••••••••••"}</span>
                          <button
                            type="button"
                            onClick={() => toggleReveal(item.id)}
                            aria-label={revealed ? "Hide password" : "View password"}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            {revealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyValue(`tpw-${item.id}`, item.password, "Password")
                            }
                            aria-label={`Copy password for ${item.websiteName}`}
                            className="rounded-md p-1 text-[var(--fy-text)] hover:bg-[var(--fy-soft)]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <CategoryBadge category={item.category} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {formatShortDate(item.updatedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(item)}
                            aria-label={`Edit ${item.websiteName}`}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item)}
                            aria-label={`Delete ${item.websiteName}`}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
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

      {deleting ? (
        <DeleteConfirmModal
          entry={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={async (id) => {
            await deleteEntry(id);
            showToast(`Deleted ${deleting.websiteName}`);
          }}
        />
      ) : null}
    </>
  );
}
