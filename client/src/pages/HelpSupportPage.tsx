import { useState } from "react";
import { ChevronDown, KeyRound, Lock, Search, ShieldCheck } from "lucide-react";
import { MotionCard, SectionTitle, ViewHead } from "@/components/ui/MotionPrimitives";

const FAQS = [
  {
    q: "How does Vaultify zero-knowledge encryption work?",
    a: "When you unlock your vault, your browser derives a 256-bit AES-GCM key from your Master Password using Argon2id and a unique 16-byte random salt. All credentials (including website names, usernames, passwords, and notes) are encrypted locally before being sent to the Express API and stored as ciphertext in the SQLite vault database.",
  },
  {
    q: "Why are my Account Login Password and Master Password separate?",
    a: "Your Account Login Password authenticates you to the Vaultify API (hashed server-side with Argon2id) so you can sync your encrypted vault blobs. Your Master Password never leaves your browser and is used exclusively to derive the AES-256-GCM encryption key. Even if the server or database were compromised, attackers cannot decrypt your vault.",
  },
  {
    q: "What happens if I forget my Master Password?",
    a: "Because Vaultify never transmits or stores your Master Password or encryption key, nobody — including Vaultify administrators — can recover an encrypted vault without the Master Password. If you forget your login password, you can reset it while keeping your vault; if you forget your Master Password, you can wipe the unrecoverable vault and initialize a new Master Password.",
  },
  {
    q: "How are Dashboard & Security Center statistics calculated?",
    a: "All totals, strong/weak counts, reused password groups, entropy estimates, and health scores are computed directly in memory from your actual decrypted vault entries. No placeholder or hardcoded security figures are used.",
  },
  {
    q: "How random is the Password Generator?",
    a: "Vaultify uses the Web Crypto API's cryptographically secure pseudo-random number generator (crypto.getRandomValues) with rejection sampling and a CSPRNG Fisher-Yates shuffle to guarantee unbiased character selection.",
  },
];

export function HelpSupportPage() {
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = FAQS.filter(
    (f) =>
      !query.trim() ||
      `${f.q} ${f.a}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <ViewHead
        title="Help & Support"
        sub="Learn how Vaultify protects your credentials with zero-knowledge cryptography."
        id="vf-h-help"
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <MotionCard className="lg:col-span-8" label="Frequently asked questions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle>Security & Architecture FAQ</SectionTitle>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search help topics..."
                className="h-10 w-full rounded-full bg-muted pl-9 pr-3 text-sm outline-none focus-visible:shadow-[0_0_0_2px_var(--fy-600)]"
              />
            </div>
          </div>

          <div className="mt-4 divide-y divide-border">
            {filtered.map((item, i) => {
              const isOpen = openIdx === i;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 text-left text-[15px] font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 flex-none text-muted-foreground transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <p className="mt-2.5 text-sm leading-[1.6] text-muted-foreground">
                      {item.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {filtered.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">No topics match your search.</p>
            ) : null}
          </div>
        </MotionCard>

        <div className="grid content-start gap-4 lg:col-span-4">
          <div className="fy-swirl rounded-[20px] p-6 shadow-[var(--fy-shadow)]">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-[20px] font-semibold">Zero-Knowledge Checklist</h2>
            <ul className="mt-3 grid gap-2.5 text-xs leading-[1.5] text-[#cde3d5]">
              <li className="flex items-start gap-2">
                <KeyRound className="mt-0.5 h-3.5 w-3.5 flex-none" />
                Use a unique 12+ character passphrase as your Master Password.
              </li>
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 flex-none" />
                Lock your vault whenever stepping away from a shared machine.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
