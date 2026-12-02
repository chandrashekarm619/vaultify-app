import { ArrowUpRight, ShieldAlert, ShieldCheck, Copy, Lock } from "lucide-react";
import { CountUp, MotionCard } from "@/components/ui/MotionPrimitives";

export function StatCard({
  title,
  value,
  note,
  badgeText,
  tone = "neutral",
  hero,
  area,
  onOpen,
}: {
  title: string;
  value: number;
  note: string;
  badgeText?: string;
  tone?: "good" | "warn" | "bad" | "neutral";
  hero?: boolean;
  area: string;
  onOpen: () => void;
}) {
  const toneCls = hero
    ? "text-[#b9e6cb]"
    : tone === "good"
      ? "text-[var(--fy-text)]"
      : tone === "warn"
        ? "text-[var(--fy-amber)]"
        : tone === "bad"
          ? "text-[var(--fy-rose)]"
          : "text-muted-foreground";

  const Icon =
    tone === "good" ? ShieldCheck : tone === "bad" ? ShieldAlert : tone === "warn" ? Copy : Lock;

  return (
    <MotionCard
      as="article"
      area={area}
      lift
      className={`flex min-h-[150px] flex-col xl:min-h-[164px] ${hero ? "fy-hero" : ""}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16.5px]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open details for ${title}`}
          className={`fy-focus grid h-[30px] w-[30px] flex-none place-items-center rounded-full transition-[transform,background-color,color] duration-300 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:rotate-45 sm:h-[38px] sm:w-[38px] ${
            hero
              ? "bg-[#f1f8f3] text-[var(--fy-950)] hover:bg-[var(--fy-400)]"
              : "shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-foreground hover:text-card"
          }`}
        >
          <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      </div>

      <p className="mb-2 mt-auto pt-3 text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[48px]">
        <CountUp value={value} />
      </p>

      <p className={`flex items-center gap-2 text-[11.5px] sm:text-[13px] ${toneCls}`}>
        {badgeText ? (
          <span className="inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
            <Icon className="h-2.5 w-2.5 flex-none" strokeWidth={2.5} />
            {badgeText}
          </span>
        ) : null}
        <span className="truncate">{note}</span>
      </p>
    </MotionCard>
  );
}
