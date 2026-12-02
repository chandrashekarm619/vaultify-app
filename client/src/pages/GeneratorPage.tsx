import { useCallback, useState } from "react";
import { motion } from "motion/react";
import { Check, Copy, History, RefreshCw, ShieldCheck } from "lucide-react";
import { generateSecurePassword, type GeneratorOptions } from "@/lib/crypto";
import { assessPassword } from "@/lib/passwordHealth";
import { useToast } from "@/hooks/useToast";
import {
  E_OUT,
  Magnetic,
  MotionCard,
  SectionTitle,
  ViewHead,
} from "@/components/ui/MotionPrimitives";
import { Switch } from "@/components/ui/switch";

export function GeneratorPage() {
  const { showToast } = useToast();

  const [opts, setOpts] = useState<GeneratorOptions>({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
    excludeAmbiguous: false,
  });

  const [password, setPassword] = useState(() => generateSecurePassword(opts));
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const regenerate = useCallback(
    (nextOpts: GeneratorOptions = opts) => {
      const pw = generateSecurePassword(nextOpts);
      setHistory((prev) => [password, ...prev].slice(0, 6));
      setPassword(pw);
      setCopied(false);
    },
    [opts, password]
  );

  const updateOpt = <K extends keyof GeneratorOptions>(
    key: K,
    value: GeneratorOptions[K]
  ) => {
    const next = { ...opts, [key]: value };
    // Ensure at least one character set stays active
    if (
      !next.uppercase &&
      !next.lowercase &&
      !next.numbers &&
      !next.symbols
    ) {
      showToast("At least one character set must remain enabled");
      return;
    }
    setOpts(next);
    regenerate(next);
  };

  const copyPassword = async (text = password) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    showToast("Password copied to clipboard");
    window.setTimeout(() => setCopied(false), 1800);
  };

  const assessment = assessPassword(password);
  const strengthBar =
    assessment.level === "excellent" || assessment.level === "strong"
      ? "bg-[var(--fy-600)]"
      : assessment.level === "fair"
        ? "bg-[var(--fy-amber)]"
        : "bg-[var(--fy-rose)]";

  return (
    <>
      <ViewHead
        title="Password Generator"
        sub="Generate high-entropy credentials using your browser's cryptographically secure random number generator (CSPRNG)."
        id="vf-h-generator"
      >
        <Magnetic className="fy-primary" onClick={() => regenerate()}>
          <RefreshCw className="h-5 w-5" />
          Regenerate
        </Magnetic>
        <Magnetic className="fy-ghost" onClick={() => copyPassword()}>
          {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
          {copied ? "Copied" : "Copy Password"}
        </Magnetic>
      </ViewHead>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="grid gap-4 lg:col-span-8">
          {/* Output hero display */}
          <MotionCard className="fy-hero overflow-hidden p-6" label="Generated password">
            <div className="relative z-[1]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#cdeedb]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  crypto.getRandomValues() CSPRNG
                </span>
                <span>
                  {opts.length} characters · ~{assessment.entropyBits} bits entropy
                </span>
              </div>

              <motion.p
                key={password}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: E_OUT }}
                className="my-6 break-all rounded-2xl bg-black/25 px-5 py-5 text-center font-mono text-[20px] font-semibold tracking-[0.04em] text-white sm:text-[24px]"
              >
                {password}
              </motion.p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold">
                  Strength: {assessment.label} ({assessment.score}/100)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => regenerate()}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-medium text-white hover:bg-white/25"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Regenerate
                  </button>
                  <button
                    type="button"
                    onClick={() => copyPassword()}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f1f8f3] px-4 text-sm font-semibold text-[var(--fy-950)] hover:bg-[var(--fy-400)]"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </MotionCard>

          {/* Controls Card */}
          <MotionCard label="Generator options">
            <SectionTitle>Customize Parameters</SectionTitle>

            {/* Strength Meter */}
            <div className="mt-4 rounded-2xl bg-muted p-4">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-muted-foreground">
                  Estimated resistance: <b className="text-foreground">{assessment.label}</b>
                </span>
                <span>{assessment.score}/100</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${strengthBar}`}
                  style={{ width: `${assessment.score}%` }}
                />
              </div>
            </div>

            {/* Length Slider */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label htmlFor="vf-pw-len" className="text-sm font-semibold">
                  Password length
                </label>
                <span className="rounded-full bg-[var(--fy-soft)] px-3 py-1 text-sm font-semibold text-[var(--fy-text)]">
                  {opts.length} chars
                </span>
              </div>
              <input
                id="vf-pw-len"
                type="range"
                min={8}
                max={64}
                value={opts.length}
                onChange={(e) => updateOpt("length", Number(e.target.value))}
                className="mt-3 w-full accent-[var(--fy-700)] cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-xs text-[var(--fy-faint)]">
                <span>8</span>
                <span>16</span>
                <span>24</span>
                <span>32</span>
                <span>48</span>
                <span>64</span>
              </div>
            </div>

            {/* Character Set Switches */}
            <div className="mt-4 divide-y divide-border">
              <Switch
                on={opts.uppercase}
                label="Uppercase letters (A–Z)"
                desc="Includes capital ASCII characters."
                onToggle={() => updateOpt("uppercase", !opts.uppercase)}
              />
              <Switch
                on={opts.lowercase}
                label="Lowercase letters (a–z)"
                desc="Includes lowercase ASCII characters."
                onToggle={() => updateOpt("lowercase", !opts.lowercase)}
              />
              <Switch
                on={opts.numbers}
                label="Numbers (0–9)"
                desc="Includes numeric digits."
                onToggle={() => updateOpt("numbers", !opts.numbers)}
              />
              <Switch
                on={opts.symbols}
                label="Special characters (!@#$%...)"
                desc="Significantly increases brute-force resistance."
                onToggle={() => updateOpt("symbols", !opts.symbols)}
              />
              <Switch
                on={Boolean(opts.excludeAmbiguous)}
                label="Exclude ambiguous characters (0, O, l, 1, I)"
                desc="Helpful when manually typing passwords across devices."
                onToggle={() => updateOpt("excludeAmbiguous", !opts.excludeAmbiguous)}
              />
            </div>
          </MotionCard>
        </div>

        {/* Recent Session History */}
        <div className="lg:col-span-4">
          <MotionCard className="h-full" label="Recent generated passwords">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-[var(--fy-mark)]" />
              <SectionTitle>Recent Generated</SectionTitle>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Stored ephemerally in browser memory only until you refresh or lock.
            </p>

            {history.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
                Click Regenerate to keep a temporary session trail of generated passwords.
              </p>
            ) : (
              <ul className="mt-4 grid gap-2.5">
                {history.map((pw, idx) => (
                  <li
                    key={`${pw}-${idx}`}
                    className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5"
                  >
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">{pw}</span>
                    <button
                      type="button"
                      onClick={() => copyPassword(pw)}
                      aria-label="Copy previous generated password"
                      className="fy-focus grid h-7 w-7 flex-none place-items-center rounded-lg bg-card text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </MotionCard>
        </div>
      </div>
    </>
  );
}
