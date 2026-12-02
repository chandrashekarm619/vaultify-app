import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, Loader2, RefreshCw, X } from "lucide-react";
import { E_OUT } from "@/components/ui/MotionPrimitives";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Select } from "@/components/ui/label";
import { generateSecurePassword } from "@/lib/crypto";
import { assessPassword } from "@/lib/passwordHealth";
import {
  VAULT_CATEGORIES,
  type CredentialPayload,
  type VaultCategory,
  type VaultEntry,
} from "@/types/vault";

export function CredentialModal({
  entry,
  onClose,
  onSave,
}: {
  entry: VaultEntry;
  onClose: () => void;
  onSave: (id: string, payload: CredentialPayload) => Promise<void>;
}) {
  const [websiteName, setWebsiteName] = useState(entry.websiteName);
  const [websiteUrl, setWebsiteUrl] = useState(entry.websiteUrl);
  const [username, setUsername] = useState(entry.username);
  const [email, setEmail] = useState(entry.email);
  const [password, setPassword] = useState(entry.password);
  const [category, setCategory] = useState<VaultCategory>(entry.category);
  const [notes, setNotes] = useState(entry.notes);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const assessment = assessPassword(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!websiteName.trim()) {
      setError("Website name is required.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }

    setSaving(true);
    try {
      await onSave(entry.id, {
        websiteName: websiteName.trim(),
        websiteUrl: websiteUrl.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        category,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update credential.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] grid place-items-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close modal"
        className="absolute inset-0 cursor-default bg-[rgb(13_24_17/0.42)] backdrop-blur-[3px]"
        onClick={onClose}
      />
      <motion.form
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${entry.websiteName}`}
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16 } }}
        transition={{ duration: 0.35, ease: E_OUT }}
        className="fy-scroll relative grid max-h-[90dvh] w-full max-w-[520px] gap-4 overflow-y-auto rounded-[22px] bg-card p-6 text-foreground shadow-[0_30px_80px_-20px_rgb(19_26_21/0.45)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Edit Credential</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error ? (
          <p className="rounded-xl bg-[var(--fy-rose-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--fy-rose)]">
            {error}
          </p>
        ) : null}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Label>
            Website name
            <Input value={websiteName} onChange={(e) => setWebsiteName(e.target.value)} required />
          </Label>
          <Label>
            Website URL
            <Input
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
            />
          </Label>
          <Label>
            Username
            <Input value={username} onChange={(e) => setUsername(e.target.value)} />
          </Label>
          <Label>
            Email
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Label>
        </div>

        <Label>
          <span className="flex items-center justify-between">
            <span>Password</span>
            <button
              type="button"
              onClick={() =>
                setPassword(
                  generateSecurePassword({
                    length: 18,
                    uppercase: true,
                    lowercase: true,
                    numbers: true,
                    symbols: true,
                    excludeAmbiguous: true,
                  })
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              Generate Strong
            </button>
          </span>
          <div className="relative">
            <Input
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11 font-mono"
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="fy-focus absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span>
              Strength: <b className="text-foreground">{assessment.label}</b>
            </span>
            <span>{assessment.score}/100</span>
          </div>
        </Label>

        <Label>
          Category
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value as VaultCategory)}
          >
            {VAULT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Label>

        <Label>
          Notes
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Label>

        <div className="mt-1 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="fy-ghost fy-focus h-11 rounded-full px-5 text-[15px] font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="fy-primary fy-focus inline-flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save Encrypted
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

export function DeleteConfirmModal({
  entry,
  onClose,
  onConfirm,
}: {
  entry: VaultEntry;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onConfirm(entry.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[60] grid place-items-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close confirmation"
          className="absolute inset-0 cursor-default bg-[rgb(13_24_17/0.42)] backdrop-blur-[3px]"
          onClick={onClose}
        />
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete credential"
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.3, ease: E_OUT }}
          className="relative grid w-full max-w-[400px] gap-4 rounded-[22px] bg-card p-6 text-foreground shadow-[0_30px_80px_-20px_rgb(19_26_21/0.45)]"
        >
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Delete &ldquo;{entry.websiteName}&rdquo;?
          </h2>
          <p className="text-sm text-muted-foreground leading-[1.5]">
            This permanently removes the encrypted record from your cloud vault in MongoDB Atlas.
          </p>
          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="fy-focus inline-flex h-11 items-center gap-2 rounded-full bg-[var(--fy-rose)] px-5 text-sm font-medium text-white disabled:opacity-60"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Delete Credential
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
