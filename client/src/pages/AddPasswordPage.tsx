import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { Magnetic, MotionCard, ViewHead } from "@/components/ui/MotionPrimitives";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Select } from "@/components/ui/label";
import { generateSecurePassword } from "@/lib/crypto";
import { assessPassword } from "@/lib/passwordHealth";
import { VAULT_CATEGORIES, type NavView, type VaultCategory } from "@/types/vault";

export function AddPasswordPage({ onNavigate }: { onNavigate: (v: NavView) => void }) {
  const { createEntry } = useAuth();
  const { showToast } = useToast();

  const [websiteName, setWebsiteName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [category, setCategory] = useState<VaultCategory>("Work");
  const [notes, setNotes] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{
    websiteName?: string;
    websiteUrl?: string;
    email?: string;
    password?: string;
    form?: string;
  }>({});

  const assessment = assessPassword(password);

  const validate = () => {
    const next: typeof errors = {};
    if (!websiteName.trim()) next.websiteName = "Enter a website or service name.";
    if (
      websiteUrl.trim() &&
      !/^(https?:\/\/)?[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(websiteUrl.trim())
    ) {
      next.websiteUrl = "Enter a valid URL (e.g. https://github.com).";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!password) next.password = "Enter or generate a password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await createEntry({
        websiteName: websiteName.trim(),
        websiteUrl: websiteUrl.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        category,
        notes: notes.trim(),
      });
      showToast(`Encrypted & saved ${websiteName.trim()} to cloud vault`);
      onNavigate("vault");
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Failed to save credential.",
      });
    } finally {
      setSaving(false);
    }
  };

  const strengthColor =
    assessment.level === "excellent" || assessment.level === "strong"
      ? "bg-[var(--fy-600)]"
      : assessment.level === "fair"
        ? "bg-[var(--fy-amber)]"
        : "bg-[var(--fy-rose)]";

  return (
    <>
      <ViewHead
        title="Add Password"
        sub="Encrypt a new credential locally with AES-256-GCM before syncing to your encrypted vault."
        id="vf-h-add-password"
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <MotionCard className="lg:col-span-8" label="Add credential form">
          <form onSubmit={handleSubmit} noValidate className="grid gap-4">
            {errors.form ? (
              <p className="rounded-xl bg-[var(--fy-rose-bg)] px-4 py-3 text-sm font-medium text-[var(--fy-rose)]">
                {errors.form}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Label>
                Website name *
                <Input
                  value={websiteName}
                  onChange={(e) => {
                    setWebsiteName(e.target.value);
                    setErrors((p) => ({ ...p, websiteName: undefined }));
                  }}
                  placeholder="e.g. GitHub, Gmail, Chase Bank"
                  aria-invalid={!!errors.websiteName}
                />
                {errors.websiteName ? (
                  <span className="text-xs text-[var(--fy-rose)]">{errors.websiteName}</span>
                ) : null}
              </Label>

              <Label>
                Website URL
                <Input
                  value={websiteUrl}
                  onChange={(e) => {
                    setWebsiteUrl(e.target.value);
                    setErrors((p) => ({ ...p, websiteUrl: undefined }));
                  }}
                  placeholder="https://github.com"
                  aria-invalid={!!errors.websiteUrl}
                />
                {errors.websiteUrl ? (
                  <span className="text-xs text-[var(--fy-rose)]">{errors.websiteUrl}</span>
                ) : null}
              </Label>

              <Label>
                Username
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="octocat"
                />
              </Label>

              <Label>
                Email
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="alex@example.com"
                  aria-invalid={!!errors.email}
                />
                {errors.email ? (
                  <span className="text-xs text-[var(--fy-rose)]">{errors.email}</span>
                ) : null}
              </Label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Label>
                <span className="flex items-center justify-between">
                  <span>Password *</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(
                        generateSecurePassword({
                          length: 20,
                          uppercase: true,
                          lowercase: true,
                          numbers: true,
                          symbols: true,
                          excludeAmbiguous: true,
                        })
                      );
                      setShowPw(true);
                      setErrors((p) => ({ ...p, password: undefined }));
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fy-text)] hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Generate 20-char
                  </button>
                </span>
                <div className="relative">
                  <Input
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="Enter or generate password"
                    aria-invalid={!!errors.password}
                    className="pr-11 font-mono"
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
                {errors.password ? (
                  <span className="text-xs text-[var(--fy-rose)]">{errors.password}</span>
                ) : null}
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
            </div>

            {/* Password Strength Indicator */}
            <div className="rounded-2xl bg-muted p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Password strength:{" "}
                  <b className="text-foreground">{password ? assessment.label : "Not entered"}</b>{" "}
                  {password ? `(${assessment.entropyBits} bits entropy)` : ""}
                </span>
                <span className="font-semibold">{password ? `${assessment.score}/100` : "0/100"}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
                  style={{ width: `${password ? assessment.score : 0}%` }}
                />
              </div>
              {password && assessment.issues.length > 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Tip: {assessment.issues.join(" · ")}
                </p>
              ) : null}
            </div>

            <Label>
              Notes (encrypted with entry)
              <Textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Recovery codes, security questions, or workspace notes..."
              />
            </Label>

            <div className="mt-2 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => onNavigate("vault")}
                className="fy-ghost fy-focus h-12 rounded-full px-6 text-[15px] font-medium"
              >
                Cancel
              </button>
              <Magnetic type="submit" disabled={saving} className="fy-primary min-w-[170px]">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Encrypting & Saving...
                  </>
                ) : (
                  "Save to Vault"
                )}
              </Magnetic>
            </div>
          </form>
        </MotionCard>

        {/* Right info card */}
        <div className="grid content-start gap-4 lg:col-span-4">
          <div className="fy-swirl rounded-[20px] p-6 shadow-[var(--fy-shadow)]">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em]">
              Client-Side Encryption
            </h2>
            <p className="mt-2 text-sm leading-[1.55] text-[#cde3d5]">
              All fields in this form — including website name, username, password, category, and
              notes — are serialized and encrypted locally in your browser using AES-256-GCM before
              leaving your device.
            </p>
            <ul className="mt-4 grid gap-2 text-xs text-[#b9d4c3]">
              <li>• Fresh 12-byte CSPRNG IV per save</li>
              <li>• Zero plaintext stored in the database</li>
              <li>• Decrypted only while your vault is unlocked</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
