import { useId } from "react";
import { motion } from "motion/react";
import { E_INOUT, MotionCard, SectionTitle, useCountUp } from "@/components/ui/MotionPrimitives";
import type { VaultHealthReport } from "@/types/vault";

export function SecurityGaugeCard({
  report,
  area = "pg",
}: {
  report: VaultHealthReport;
  area?: string;
}) {
  const raw = useId();
  const pid = `vf-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const total = report.totalCount;

  const strongPct = total ? (report.strongCount / total) * 100 : 100;
  const fairPct = total ? (report.mediumCount / total) * 100 : 0;
  const weakPct = total ? (report.weakCount / total) * 100 : 0;

  const animatedScore = useCountUp(report.overallScore, { duration: 1.1, delay: 0.3 });

  let offset = 0;
  const segs = [
    { k: "strong" as const, len: strongPct, off: 0 },
    { k: "fair" as const, len: fairPct, off: 0 },
    { k: "weak" as const, len: weakPct, off: 0 },
  ].map((s) => {
    const out = { ...s, off: -offset };
    offset += s.len;
    return out;
  });

  const stroke = {
    strong: "var(--fy-700)",
    fair: "var(--fy-strong)",
    weak: `url(#${pid})`,
  };
  const D = "M32 120a98 98 0 0 1 196 0";

  return (
    <MotionCard area={area} className="flex flex-col" label="Vault health score">
      <SectionTitle>Password Health</SectionTitle>
      <div className="relative mx-auto mt-3 grid w-full max-w-[290px] flex-1 place-items-end">
        <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
          <defs>
            <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
              <rect width="8" height="8" style={{ fill: "var(--card)" }} />
              <path
                d="M-2 2l4-4M0 8l8-8M6 10l4-4"
                style={{ stroke: "var(--fy-hatch)", strokeWidth: 2 }}
              />
            </pattern>
          </defs>
          <path
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={44}
            strokeLinecap="round"
            style={{ stroke: "var(--muted)" }}
          />
          {[...segs].reverse().map((s, i) => (
            <motion.path
              key={s.k}
              d={D}
              pathLength={100}
              fill="none"
              strokeWidth={44}
              strokeLinecap="round"
              style={{ stroke: stroke[s.k] }}
              initial={{ strokeDasharray: "0 100", strokeDashoffset: 0, opacity: 0 }}
              animate={{
                strokeDasharray: `${s.len} 100`,
                strokeDashoffset: s.off,
                opacity: s.len < 0.5 ? 0 : 1,
              }}
              transition={{ duration: 1.1, ease: E_INOUT, delay: 0.35 + (2 - i) * 0.08 }}
            />
          ))}
        </svg>
        <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
          <span className="text-[42px] font-semibold leading-none tracking-[-0.05em] xl:text-[46px]">
            {Math.round(animatedScore)}%
          </span>
          <span className="mt-1 text-[13px] text-muted-foreground">Health Score</span>
        </p>
      </div>

      <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
        <li className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full bg-[var(--fy-700)]" />
          Strong ({report.strongCount})
        </li>
        <li className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full bg-[var(--fy-strong)]" />
          Fair ({report.mediumCount})
        </li>
        <li className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="fy-sw-hatch h-3.5 w-3.5 rounded-full" />
          Weak ({report.weakCount})
        </li>
      </ul>
    </MotionCard>
  );
}
