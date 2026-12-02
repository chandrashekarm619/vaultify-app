import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cardV, E_OUT, E_P4, SectionTitle } from "@/components/ui/MotionPrimitives";
import type { VaultHealthReport } from "@/types/vault";

export function StrengthBarsCard({ report }: { report: VaultHealthReport }) {
  const cardRef = useRef<HTMLElement | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [sel, setSel] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const id = useId();

  const bars = report.categoryBreakdown.map((item, idx) => {
    const hasItems = item.count > 0;
    const heightPct = hasItems ? Math.max(24, item.avgScore) : 22;
    const kind = !hasItems
      ? "empty"
      : item.avgScore >= 80
        ? "dark"
        : item.avgScore >= 60
          ? "mid"
          : "light";
    return {
      short: item.category.slice(0, 3),
      full: item.category,
      count: item.count,
      score: item.avgScore,
      heightPct,
      kind,
      idx,
    };
  });

  useLayoutEffect(() => {
    const place = () => {
      const c = cardRef.current;
      const b = barRefs.current[sel];
      const t = tipRef.current;
      if (!c || !b || !t) return;
      const cr = c.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      setPos({
        x: br.left + br.width / 2 - cr.left - t.offsetWidth / 2,
        y: br.top - cr.top - t.offsetHeight - 12,
      });
    };
    place();
    const c = cardRef.current;
    if (!c) return;
    const ro = new ResizeObserver(place);
    ro.observe(c);
    return () => ro.disconnect();
  }, [sel, ready, report.totalCount]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 650);
    return () => window.clearTimeout(t);
  }, []);

  const active = bars[sel] ?? bars[0];

  return (
    <motion.section
      ref={(el: HTMLElement | null) => {
        cardRef.current = el;
      }}
      variants={cardV}
      style={{ gridArea: "an" }}
      aria-labelledby={`${id}-h`}
      className="relative flex min-w-0 flex-col rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <SectionTitle id={`${id}-h`}>Category Security Score</SectionTitle>
        <span className="text-xs text-muted-foreground">
          {report.totalCount} total saved
        </span>
      </div>

      <ol className="mt-5 grid min-h-[170px] flex-1 grid-cols-6 gap-2 sm:gap-3 xl:min-h-[155px]">
        {bars.map((bar, i) => (
          <li key={bar.full} className="grid min-w-0 grid-rows-[1fr_auto] gap-2.5">
            <button
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              type="button"
              aria-label={`${bar.full}, ${bar.count} credentials, average strength ${bar.score}%`}
              aria-pressed={sel === i}
              onPointerEnter={() => setSel(i)}
              onFocus={() => setSel(i)}
              onClick={() => setSel(i)}
              style={{ height: `${bar.heightPct}%` }}
              className="fy-focus relative min-h-10 w-full self-end overflow-hidden rounded-full [-webkit-tap-highlight-color:transparent]"
            >
              <motion.span
                initial={{ y: "101%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.9, ease: E_P4, delay: 0.3 + i * 0.06 }}
                className={`absolute inset-0 rounded-[inherit] transition-[filter] hover:brightness-110 ${
                  bar.kind === "empty"
                    ? "fy-hatch"
                    : bar.kind === "mid"
                      ? "bg-[var(--fy-700)]"
                      : bar.kind === "light"
                        ? "bg-[var(--fy-400)]"
                        : "bg-[var(--fy-strong)]"
                }`}
              />
            </button>
            <span
              aria-hidden="true"
              className={`text-center text-xs sm:text-sm ${
                sel === i ? "font-semibold text-foreground" : "text-[var(--fy-faint)]"
              }`}
            >
              {bar.short}
            </span>
          </li>
        ))}
      </ol>

      <motion.div
        ref={tipRef}
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ x: pos.x, y: pos.y, opacity: ready ? 1 : 0, scale: ready ? 1 : 0.8 }}
        transition={{
          x: { duration: 0.4, ease: E_OUT },
          y: { duration: 0.4, ease: E_OUT },
          opacity: { duration: 0.25 },
          scale: { type: "spring", bounce: 0, duration: 0.4 },
        }}
        className="fy-stem pointer-events-none absolute left-0 top-0 z-[2] whitespace-nowrap rounded-[7px] bg-card px-2.5 py-[3px] text-[11px] font-semibold shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgb(19_26_21/0.35)]"
      >
        {active.count === 0 ? `${active.full}: Empty` : `${active.full}: ${active.score}% (${active.count})`}
      </motion.div>
    </motion.section>
  );
}
