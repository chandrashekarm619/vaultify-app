import { useEffect, useId, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Lock,
  Moon,
  Palette,
  Shield,
  Sun,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ACCENT_PRESETS, useTheme } from "@/hooks/useTheme";
import { useToast } from "@/hooks/useToast";
import {
  Avatar,
  E_IN,
  E_OUT,
  MotionCard,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Theme } from "@/types/vault";

type SetTab = "profile" | "security" | "appearance";

const SET_TABS: { id: SetTab; label: string; icon: LucideIcon }[] = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "security", label: "Security & Lock", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
];

export function SettingsPage() {
  const { user, updateUserProfile, lockVault } = useAuth();
  const { theme, accent, setTheme, setAccent } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SetTab>("profile");
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [autoLockMinutes, setAutoLockMinutes] = useState(
    user?.preferences?.autoLockMinutes || 15
  );
  const uid = useId();

  useEffect(() => {
    if (user) {
      setName(user.name);
      setAutoLockMinutes(user.preferences?.autoLockMinutes || 15);
    }
  }, [user]);

  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 1600);
    return () => window.clearTimeout(t);
  }, [saved]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateUserProfile({ name: name.trim() });
      setSaved(true);
      showToast("Profile updated");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = async (next: Theme) => {
    setTheme(next);
    try {
      await updateUserProfile({ preferences: { theme: next } });
    } catch {
      // local preference already applied
    }
  };

  const handleAccentChange = async (hex: string) => {
    setAccent(hex);
    const label = ACCENT_PRESETS.find((a) => a.hex === hex)?.label || "custom";
    showToast(`Accent set to ${label}`);
    try {
      await updateUserProfile({ preferences: { accent: hex } });
    } catch {
      // local preference already applied
    }
  };

  const handleAutoLockChange = async (mins: number) => {
    setAutoLockMinutes(mins);
    try {
      await updateUserProfile({ preferences: { autoLockMinutes: mins } });
      showToast(`Auto-lock timeout set to ${mins} minutes`);
    } catch {
      showToast("Could not update auto-lock preference");
    }
  };

  return (
    <>
      <ViewHead
        title="Settings"
        sub="Manage your Vaultify profile, zero-knowledge lock timer, and theme preferences."
        id="vf-h-settings"
      />

      <div className="fy-set">
        <MotionCard className="!p-2 sm:!p-2.5 md:self-start" label="Settings sections">
          <div role="tablist" aria-label="Settings sections" className="grid grid-cols-3 gap-1 md:flex md:flex-col">
            {SET_TABS.map((t) => {
              const on = t.id === tab;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(t.id)}
                  className={`fy-focus-in relative flex h-11 min-w-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-2 text-[13.5px] font-medium transition-colors duration-300 sm:px-4 sm:text-[14.5px] md:flex-none md:justify-start ${
                    on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {on ? (
                    <motion.span
                      layoutId="vf-set-pill"
                      className="fy-primary absolute inset-0 rounded-full"
                      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
                    />
                  ) : null}
                  <Icon
                    className="relative hidden h-[18px] w-[18px] flex-none sm:block"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span className="relative truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </MotionCard>

        <MotionCard className="min-h-[380px] overflow-hidden" label="Settings panel">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: E_OUT } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: E_IN } }}
            >
              {tab === "profile" ? (
                <form onSubmit={saveProfile} className="grid gap-5">
                  <div className="flex items-center gap-4">
                    <Avatar name={name.trim() || user?.name || "VF"} tint="#cdeedb" size={62} />
                    <div className="min-w-0">
                      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Profile</h2>
                      <p className="mt-0.5 text-[14px] text-muted-foreground">
                        Your Vaultify account identity.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Label>
                      Full name
                      <Input
                        value={name}
                        maxLength={60}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </Label>
                    <Label>
                      Email address
                      <Input value={user?.email || ""} disabled />
                    </Label>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="fy-primary fy-focus h-11 min-w-[140px] rounded-full px-5 text-[15px] font-medium"
                    >
                      {saved ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-4 w-4" />
                          Saved
                        </span>
                      ) : saving ? (
                        "Saving..."
                      ) : (
                        "Save changes"
                      )}
                    </button>
                  </div>
                </form>
              ) : tab === "security" ? (
                <div className="grid gap-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
                      Zero-Knowledge Security
                    </h2>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">
                      Configure automatic vault locking and inspect cryptographic parameters.
                    </p>
                  </div>

                  <div>
                    <p className="text-[13.5px] font-semibold text-muted-foreground">
                      Auto-lock vault after inactivity
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {[5, 15, 30, 60].map((mins) => {
                        const on = autoLockMinutes === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => handleAutoLockChange(mins)}
                            className={`fy-focus inline-flex h-11 items-center rounded-full px-5 text-[14.5px] font-medium transition-all ${
                              on
                                ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]"
                                : "bg-muted text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] hover:text-foreground"
                            }`}
                          >
                            {mins} minutes
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-muted p-4">
                    <h3 className="text-sm font-semibold">Cryptographic Profile</h3>
                    <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-muted-foreground">Vault Cipher</dt>
                        <dd className="font-semibold">AES-256-GCM (96-bit random IV)</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Key Derivation</dt>
                        <dd className="font-semibold">
                          Argon2id ({Math.round((user?.kdfParams?.memorySize || 65536) / 1024)} MiB,{" "}
                          {user?.kdfParams?.iterations || 3} passes)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Auth Password Hash</dt>
                        <dd className="font-semibold">Server-side Argon2id (isolated from vault key)</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Cloud Storage</dt>
                        <dd className="font-semibold">MongoDB Atlas (ciphertext only)</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        lockVault();
                        showToast("Vault locked");
                      }}
                      className="fy-ghost fy-focus inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium"
                    >
                      <Lock className="h-4 w-4" />
                      Lock Vault Immediately
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-7">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Appearance</h2>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">
                      Switch between light/dark themes or re-tint the whole Fernly-inspired
                      workspace.
                    </p>
                  </div>

                  <div>
                    <p id={`${uid}-theme`} className="text-[13.5px] font-semibold text-muted-foreground">
                      Theme
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {(
                        [
                          { id: "light", label: "Light", icon: Sun },
                          { id: "dark", label: "Dark", icon: Moon },
                        ] as const
                      ).map((opt) => {
                        const on = theme === opt.id;
                        const Icon = opt.icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleThemeChange(opt.id)}
                            className={`fy-focus inline-flex h-11 items-center gap-2.5 rounded-full pl-2 pr-4 text-[14.5px] font-medium transition-all ${
                              on
                                ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]"
                                : "bg-muted text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] hover:text-foreground"
                            }`}
                          >
                            <span
                              className={`grid h-7 w-7 place-items-center rounded-full ${
                                on ? "fy-primary" : "bg-card"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p id={`${uid}-accent`} className="text-[13.5px] font-semibold text-muted-foreground">
                      Accent
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {ACCENT_PRESETS.map((a) => {
                        const on = a.hex.toLowerCase() === accent.toLowerCase();
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => handleAccentChange(a.hex)}
                            className={`fy-focus inline-flex h-11 items-center gap-2.5 rounded-full pl-2 pr-4 text-[14.5px] font-medium transition-all ${
                              on
                                ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]"
                                : "bg-muted text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] hover:text-foreground"
                            }`}
                          >
                            <span
                              className="grid h-7 w-7 place-items-center rounded-full text-white"
                              style={{ background: a.hex }}
                            >
                              {on ? <Check className="h-4 w-4" strokeWidth={2.5} /> : null}
                            </span>
                            {a.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </MotionCard>
      </div>
    </>
  );
}
