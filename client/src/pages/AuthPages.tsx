import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useToast } from "@/hooks/useToast";
import { authService } from "@/services/authService";
import { assessPassword } from "@/lib/passwordHealth";
import { VaultifyLogo } from "@/components/ui/VaultifyLogo";
import { Avatar, E_IN, E_OUT, Magnetic } from "@/components/ui/MotionPrimitives";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthScreen } from "@/types/vault";

export function AuthFlow() {
  const {
    user,
    isAuthenticated,
    registerAccount,
    loginAccount,
    logoutAccount,
    setupMasterPassword,
    unlockVault,
    wipeAndResetVault,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [screen, setScreen] = useState<AuthScreen>("login");

  const activeScreen: AuthScreen = !isAuthenticated
    ? screen === "register" || screen === "forgot-password"
      ? screen
      : "login"
    : !user?.masterKeyConfigured
      ? "master-setup"
      : "unlock-vault";

  return (
    <div className="min-h-[100dvh] w-full bg-background p-3 sm:p-5 flex flex-col justify-center">
      <div className="mx-auto w-full max-w-[1040px]">
        {/* Top bar */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: E_OUT }}
          className="mb-4 flex items-center justify-between rounded-[22px] bg-muted px-4 py-3 shadow-[var(--fy-shadow)] sm:rounded-[26px] sm:px-6"
        >
          <div className="flex items-center gap-3">
            <VaultifyLogo className="h-9 w-9 text-[var(--fy-mark)]" />
            <div>
              <span className="block text-[20px] font-semibold leading-none tracking-[-0.03em]">
                Vaultify
              </span>
              <span className="mt-0.5 block text-[12px] text-muted-foreground">
                Your passwords. One secure vault.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={() => logoutAccount()}
                className="fy-chip fy-focus inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="fy-focus grid h-10 w-10 place-items-center rounded-full bg-card shadow-[var(--fy-shadow)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </motion.header>

        {/* Main 2-column Fernly card grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left brand / security architecture panel */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: E_OUT }}
            className="fy-swirl flex flex-col justify-between rounded-[26px] p-6 sm:p-8 lg:col-span-5"
          >
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-semibold tracking-[0.02em] text-[#e6f5ec]">
                <ShieldCheck className="h-4 w-4" />
                Zero-Knowledge Architecture
              </span>

              <h1 className="mt-5 text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[34px]">
                Encrypted before it ever leaves your device.
              </h1>
              <p className="mt-3 text-[14.5px] leading-[1.55] text-[#cde3d5]">
                Vaultify separates your account login from your vault encryption key. Your Master
                Password derives an AES-256-GCM key locally via Argon2id — MongoDB Atlas stores
                only ciphertext.
              </p>
            </div>

            <div className="mt-8 grid gap-3">
              <div className="rounded-[16px] bg-white/10 p-3.5 backdrop-blur-[2px]">
                <p className="text-sm font-semibold text-white">Client-Side AES-256-GCM</p>
                <p className="mt-0.5 text-xs text-[#c3dccb]">
                  Every credential uses a fresh 96-bit random IV generated in your browser.
                </p>
              </div>
              <div className="rounded-[16px] bg-white/10 p-3.5 backdrop-blur-[2px]">
                <p className="text-sm font-semibold text-white">Argon2id Key Derivation</p>
                <p className="mt-0.5 text-xs text-[#c3dccb]">
                  64 MiB memory-hard key derivation protects against brute-force attacks.
                </p>
              </div>
            </div>
          </motion.section>

          {/* Right active auth form card */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: E_OUT, delay: 0.06 }}
            className="rounded-[26px] bg-card p-6 shadow-[var(--fy-shadow)] sm:p-8 lg:col-span-7"
          >
            <AnimatePresence mode="wait">
              {activeScreen === "login" ? (
                <LoginCard
                  key="login"
                  onSubmit={loginAccount}
                  onGoRegister={() => setScreen("register")}
                  onGoForgot={() => setScreen("forgot-password")}
                />
              ) : activeScreen === "register" ? (
                <RegisterCard
                  key="register"
                  onSubmit={async (d) => {
                    await registerAccount(d);
                    showToast("Account created — now set up your Master Password");
                  }}
                  onGoLogin={() => setScreen("login")}
                />
              ) : activeScreen === "forgot-password" ? (
                <ForgotPasswordCard
                  key="forgot"
                  onGoLogin={() => setScreen("login")}
                  onToast={showToast}
                />
              ) : activeScreen === "master-setup" ? (
                <MasterSetupCard
                  key="master-setup"
                  userName={user?.name || ""}
                  userEmail={user?.email || ""}
                  onSetup={async (mp) => {
                    await setupMasterPassword(mp);
                    showToast("Zero-knowledge vault initialized and unlocked");
                  }}
                />
              ) : (
                <UnlockVaultCard
                  key="unlock-vault"
                  userName={user?.name || ""}
                  userEmail={user?.email || ""}
                  onUnlock={async (mp) => {
                    const ok = await unlockVault(mp);
                    if (ok) showToast("Vault unlocked");
                    return ok;
                  }}
                  onWipeVault={async (phrase) => {
                    await wipeAndResetVault(phrase);
                    showToast("Encrypted vault wiped. Create a new Master Password.");
                  }}
                />
              )}
            </AnimatePresence>
          </motion.section>
        </div>
      </div>
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  id,
  required,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  autoComplete?: string;
  id?: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="fy-focus absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl bg-[var(--fy-rose-bg)] px-3.5 py-3 text-[13.5px] font-medium text-[var(--fy-rose)]"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />
      <span>{message}</span>
    </div>
  );
}

function LoginCard({
  onSubmit,
  onGoRegister,
  onGoForgot,
}: {
  onSubmit: (d: { email: string; loginPassword: string }) => Promise<void>;
  onGoRegister: () => void;
  onGoForgot: () => void;
}) {
  const [email, setEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !loginPassword) {
      setError("Please enter both your email and login password.");
      return;
    }
    setLoading(true);
    try {
      await onSubmit({ email: email.trim(), loginPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: E_IN } }}
      transition={{ duration: 0.35, ease: E_OUT }}
      className="grid gap-5"
    >
      <div>
        <h2 className="text-[26px] font-semibold tracking-[-0.03em]">Welcome back</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in to your Vaultify account, then unlock your encrypted vault locally.
        </p>
      </div>

      {error ? <ErrorAlert message={error} /> : null}

      <Label>
        Email address
        <Input
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Label>

      <Label>
        <span className="flex items-center justify-between">
          <span>Account login password</span>
          <button
            type="button"
            onClick={onGoForgot}
            className="text-xs font-semibold text-[var(--fy-text)] hover:underline"
          >
            Forgot password?
          </button>
        </span>
        <PasswordInput
          value={loginPassword}
          onChange={setLoginPassword}
          placeholder="Enter your account login password"
          autoComplete="current-password"
          required
        />
      </Label>

      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
        <Magnetic type="submit" disabled={loading} className="fy-primary min-w-[170px]">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Magnetic>

        <button
          type="button"
          onClick={onGoRegister}
          className="fy-focus rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Need an account? <b className="text-[var(--fy-text)]">Create one</b>
        </button>
      </div>
    </motion.form>
  );
}

function RegisterCard({
  onSubmit,
  onGoLogin,
}: {
  onSubmit: (d: { name: string; email: string; loginPassword: string }) => Promise<void>;
  onGoLogin: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (loginPassword.length < 8) {
      setError("Account login password must be at least 8 characters.");
      return;
    }
    if (loginPassword !== confirm) {
      setError("Login passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await onSubmit({ name: name.trim(), email: email.trim(), loginPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: E_IN } }}
      transition={{ duration: 0.35, ease: E_OUT }}
      className="grid gap-4"
    >
      <div>
        <h2 className="text-[26px] font-semibold tracking-[-0.03em]">Create your account</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Step 1 of 2: Set your account login credentials. Next, you&apos;ll create a separate
          Master Password for vault encryption.
        </p>
      </div>

      {error ? <ErrorAlert message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Label>
          Full name
          <Input
            type="text"
            placeholder="Alex Morgan"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Label>

        <Label>
          Email address
          <Input
            type="email"
            placeholder="alex@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Label>
          Account login password
          <PasswordInput
            value={loginPassword}
            onChange={setLoginPassword}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            required
          />
        </Label>

        <Label>
          Confirm login password
          <PasswordInput
            value={confirm}
            onChange={setConfirm}
            placeholder="Re-enter password"
            autoComplete="new-password"
            required
          />
        </Label>
      </div>

      <div className="rounded-xl bg-[var(--fy-soft)] px-4 py-3 text-xs leading-[1.5] text-[var(--fy-text)]">
        <b>Security separation:</b> Keep your account login password different from your Master
        Password. Only your login password is verified on the server (via Argon2id).
      </div>

      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
        <Magnetic type="submit" disabled={loading} className="fy-primary min-w-[180px]">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Continue to Step 2
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Magnetic>

        <button
          type="button"
          onClick={onGoLogin}
          className="fy-focus rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Already registered? <b className="text-[var(--fy-text)]">Sign in</b>
        </button>
      </div>
    </motion.form>
  );
}

function ForgotPasswordCard({
  onGoLogin,
  onToast,
}: {
  onGoLogin: () => void;
  onToast: (msg: string) => void;
}) {
  const [mode, setMode] = useState<"login-reset" | "master-info">("login-reset");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPass, setNewPass] = useState("");
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authService.requestLoginReset(email);
      setStep("confirm");
      if (res.devResetCode) setDevCodeHint(res.devResetCode);
      onToast("Reset code generated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request reset code.");
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authService.confirmLoginReset({
        email,
        code,
        newLoginPassword: newPass,
      });
      onToast(res.message);
      onGoLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset login password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: E_IN } }}
      transition={{ duration: 0.35, ease: E_OUT }}
      className="grid gap-5"
    >
      <div>
        <h2 className="text-[26px] font-semibold tracking-[-0.03em]">Account & Key Recovery</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose whether you forgot your account login password or your vault Master Password.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("login-reset")}
          className={`fy-focus rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            mode === "login-reset" ? "fy-primary" : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          Reset Account Login Password
        </button>
        <button
          type="button"
          onClick={() => setMode("master-info")}
          className={`fy-focus rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            mode === "master-info" ? "fy-primary" : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          Forgot Master Password?
        </button>
      </div>

      {mode === "login-reset" ? (
        step === "request" ? (
          <form onSubmit={requestCode} className="grid gap-4">
            {error ? <ErrorAlert message={error} /> : null}
            <div className="rounded-xl bg-muted p-3.5 text-xs leading-[1.5] text-muted-foreground">
              Resetting your <b>account login password</b> lets you sign back into Vaultify, but
              you will still need your original <b>Master Password</b> to decrypt your saved
              credentials.
            </div>
            <Label>
              Account email address
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Magnetic type="submit" disabled={loading} className="fy-primary">
                {loading ? "Generating..." : "Send Login Reset Code"}
              </Magnetic>
              <button
                type="button"
                onClick={onGoLogin}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Back to sign in
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={confirmReset} className="grid gap-4">
            {error ? <ErrorAlert message={error} /> : null}
            {devCodeHint ? (
              <div className="rounded-xl bg-[var(--fy-soft)] px-4 py-3 text-xs text-[var(--fy-text)]">
                <b>Local Development Reset Code:</b> <code className="font-bold">{devCodeHint}</code>{" "}
                (also logged to the Express server console).
              </div>
            ) : null}
            <Label>
              6-digit verification code
              <Input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                required
              />
            </Label>
            <Label>
              New account login password
              <PasswordInput
                value={newPass}
                onChange={setNewPass}
                placeholder="Minimum 8 characters"
                required
              />
            </Label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Magnetic type="submit" disabled={loading} className="fy-primary">
                {loading ? "Updating..." : "Update Login Password"}
              </Magnetic>
              <button
                type="button"
                onClick={() => setStep("request")}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Use another email
              </button>
            </div>
          </form>
        )
      ) : (
        <div className="grid gap-4">
          <div className="rounded-[18px] bg-[var(--fy-rose-bg)] p-4 text-sm text-[var(--fy-rose)]">
            <p className="font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 flex-none" />
              Zero-Knowledge Master Password Policy
            </p>
            <p className="mt-1.5 text-xs leading-[1.55]">
              Your vault is encrypted in your browser with AES-256-GCM using a key derived locally
              from your Master Password via Argon2id. Vaultify never transmits, stores, or has
              access to your Master Password or encryption key — so <b>an encrypted vault cannot
              be recovered without its Master Password.</b>
            </p>
          </div>
          <p className="text-sm text-muted-foreground leading-[1.55]">
            If you permanently forgot your Master Password, sign in with your account login
            password and choose <b>&ldquo;Reset &amp; Wipe Encrypted Vault&rdquo;</b> on the Unlock
            Vault screen to delete the unrecoverable ciphertext and start a fresh vault.
          </p>
          <div>
            <Magnetic type="button" onClick={onGoLogin} className="fy-ghost">
              Back to Sign In
            </Magnetic>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function MasterSetupCard({
  userName,
  userEmail,
  onSetup,
}: {
  userName: string;
  userEmail: string;
  onSetup: (masterPassword: string) => Promise<void>;
}) {
  const [master, setMaster] = useState("");
  const [confirm, setConfirm] = useState("");
  const [ack, setAck] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const assessment = assessPassword(master);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (master.length < 10) {
      setError("Master Password should be at least 10 characters long.");
      return;
    }
    if (master !== confirm) {
      setError("Master Passwords do not match.");
      return;
    }
    if (!ack) {
      setError("Please confirm that you understand Master Passwords cannot be recovered.");
      return;
    }
    setLoading(true);
    try {
      await onSetup(master);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize Master Password.");
    } finally {
      setLoading(false);
    }
  };

  const barColor =
    assessment.level === "excellent" || assessment.level === "strong"
      ? "bg-[var(--fy-600)]"
      : assessment.level === "fair"
        ? "bg-[var(--fy-amber)]"
        : "bg-[var(--fy-rose)]";

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: E_IN } }}
      transition={{ duration: 0.35, ease: E_OUT }}
      className="grid gap-4"
    >
      <div className="flex items-center gap-3">
        <Avatar name={userName} size={44} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
        </div>
      </div>

      <div>
        <h2 className="text-[24px] font-semibold tracking-[-0.03em]">
          Create your Master Password
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Step 2 of 2: This password derives your local AES-256-GCM encryption key via Argon2id.
          It never leaves your browser.
        </p>
      </div>

      {error ? <ErrorAlert message={error} /> : null}

      <Label>
        Master Password (10+ characters recommended)
        <PasswordInput
          value={master}
          onChange={setMaster}
          placeholder="Use a memorable high-entropy passphrase"
          autoComplete="new-password"
          required
        />
      </Label>

      {master ? (
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Strength: <b className="text-foreground">{assessment.label}</b> (
              {assessment.entropyBits} bits)
            </span>
            <span className="font-semibold">{assessment.score}/100</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${assessment.score}%` }}
            />
          </div>
        </div>
      ) : null}

      <Label>
        Confirm Master Password
        <PasswordInput
          value={confirm}
          onChange={setConfirm}
          placeholder="Re-enter your Master Password"
          autoComplete="new-password"
          required
        />
      </Label>

      <label className="flex items-start gap-2.5 rounded-xl bg-[var(--fy-amber-bg)] p-3 text-xs leading-[1.45] text-[var(--fy-amber)] cursor-pointer">
        <input
          type="checkbox"
          checked={ack}
          onChange={(e) => setAck(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[var(--fy-700)]"
        />
        <span>
          I understand that Vaultify uses true zero-knowledge encryption and{" "}
          <b>cannot recover my encrypted vault</b> if I forget my Master Password.
        </span>
      </label>

      <div className="pt-1">
        <Magnetic type="submit" disabled={loading} className="fy-primary w-full sm:w-auto">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Deriving Argon2id Key...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Initialize Encrypted Vault
            </>
          )}
        </Magnetic>
      </div>
    </motion.form>
  );
}

function UnlockVaultCard({
  userName,
  userEmail,
  onUnlock,
  onWipeVault,
}: {
  userName: string;
  userEmail: string;
  onUnlock: (masterPassword: string) => Promise<boolean>;
  onWipeVault: (phrase: string) => Promise<void>;
}) {
  const [master, setMaster] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [wiping, setWiping] = useState(false);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!master) {
      setError("Enter your Master Password to decrypt your vault.");
      return;
    }
    setLoading(true);
    try {
      const ok = await onUnlock(master);
      if (!ok) {
        setError("Incorrect Master Password. Local AES-256-GCM canary verification failed.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unlock vault.");
    } finally {
      setLoading(false);
    }
  };

  const handleWipe = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setWiping(true);
    try {
      await onWipeVault(confirmPhrase);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset vault.");
    } finally {
      setWiping(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: E_IN } }}
      transition={{ duration: 0.35, ease: E_OUT }}
      className="grid gap-5"
    >
      <div className="flex items-center gap-3.5 rounded-2xl bg-muted p-3.5">
        <Avatar name={userName} size={46} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{userName}</p>
          <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold text-[var(--fy-text)] shadow-[inset_0_0_0_1px_var(--border)]">
          <Lock className="h-3.5 w-3.5" />
          Vault Locked
        </span>
      </div>

      {!showReset ? (
        <form onSubmit={handleUnlock} className="grid gap-4">
          <div>
            <h2 className="text-[25px] font-semibold tracking-[-0.03em]">Unlock your vault</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your Master Password to derive your AES-256-GCM decryption key locally in
              memory.
            </p>
          </div>

          {error ? <ErrorAlert message={error} /> : null}

          <Label>
            Master Password
            <PasswordInput
              value={master}
              onChange={setMaster}
              placeholder="Enter your Master Password"
              autoComplete="current-password"
              required
            />
          </Label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Magnetic type="submit" disabled={loading} className="fy-primary min-w-[180px]">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Unlocking (Argon2id)...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Unlock Vault
                </>
              )}
            </Magnetic>

            <button
              type="button"
              onClick={() => {
                setError("");
                setShowReset(true);
              }}
              className="text-xs font-semibold text-muted-foreground hover:text-[var(--fy-rose)]"
            >
              Forgot Master Password?
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleWipe} className="grid gap-4">
          <div className="rounded-2xl bg-[var(--fy-rose-bg)] p-4 text-[var(--fy-rose)]">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="h-4 w-4 flex-none" />
              Irreversible Zero-Knowledge Vault Wipe
            </p>
            <p className="mt-1.5 text-xs leading-[1.5]">
              Because Vaultify never stores your Master Password or encryption key, your existing
              encrypted credentials cannot be recovered. Wiping deletes all stored ciphertext so you
              can set a brand-new Master Password.
            </p>
          </div>

          {error ? <ErrorAlert message={error} /> : null}

          <Label>
            Type <code className="font-semibold text-foreground">WIPE MY VAULT</code> to confirm
            <Input
              type="text"
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              placeholder="WIPE MY VAULT"
              required
            />
          </Label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={wiping || confirmPhrase !== "WIPE MY VAULT"}
              className="fy-focus inline-flex h-11 items-center gap-2 rounded-full bg-[var(--fy-rose)] px-5 text-sm font-medium text-white disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {wiping ? "Wiping vault..." : "Wipe & Reset Master Key"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReset(false);
                setError("");
              }}
              className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </motion.div>
  );
}
