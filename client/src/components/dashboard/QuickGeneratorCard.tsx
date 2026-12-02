import { useState } from "react";
import { motion } from "motion/react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { cardV } from "@/components/ui/MotionPrimitives";
import { generateSecurePassword } from "@/lib/crypto";
import { useToast } from "@/hooks/useToast";

export function QuickGeneratorCard({ onOpenFull }: { onOpenFull: () => void }) {
  const { showToast } = useToast();
  const [password, setPassword] = useState(() =>
    generateSecurePassword({
      length: 18,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    })
  );
  const [copied, setCopied] = useState(false);

  const regenerate = () => {
    setPassword(
      generateSecurePassword({
        length: 18,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
        excludeAmbiguous: true,
      })
    );
    setCopied(false);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    showToast("Generated password copied to clipboard");
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.section
      variants={cardV}
      style={{ gridArea: "tr" }}
      aria-label="Quick password generator"
      className="fy-swirl flex min-h-[206px] flex-col rounded-[20px] p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-medium tracking-[-0.02em]">Quick Generator</h2>
        <button
          type="button"
          onClick={onOpenFull}
          className="text-xs font-semibold text-[#cbe5d4] hover:text-white hover:underline"
        >
          Customize
        </button>
      </div>

      <div className="my-auto pt-3">
        <p className="rounded-2xl bg-black/25 px-3.5 py-3 text-center font-mono text-[15px] font-semibold tracking-[0.03em] text-[#f1f8f3] break-all shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]">
          {password}
        </p>
        <p className="mt-2 text-center text-[11.5px] text-[#b9d4c3]">
          18 chars · CSPRNG · ~114 bits entropy
        </p>
      </div>

      <div className="mt-3 flex justify-center gap-3.5">
        <motion.button
          type="button"
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          onClick={copy}
          aria-label="Copy generated password"
          className="grid h-[48px] w-[48px] place-items-center rounded-full bg-[#f1f8f3] text-[var(--fy-950)] outline-none focus-visible:shadow-[0_0_0_3px_var(--fy-deep),0_0_0_5px_#f1f8f3]"
        >
          {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ scale: 1.07, rotate: 45 }}
          whileTap={{ scale: 0.94 }}
          onClick={regenerate}
          aria-label="Regenerate password"
          className="grid h-[48px] w-[48px] place-items-center rounded-full bg-[var(--fy-800)] text-[#f1f8f3] outline-none hover:bg-[var(--fy-700)] focus-visible:shadow-[0_0_0_3px_var(--fy-deep),0_0_0_5px_#f1f8f3]"
        >
          <RefreshCw className="h-5 w-5" />
        </motion.button>
      </div>
    </motion.section>
  );
}
