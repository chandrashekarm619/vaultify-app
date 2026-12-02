import { useId } from "react";
import { motion } from "motion/react";

export function Switch({
  on,
  label,
  desc,
  onToggle,
}: {
  on: boolean;
  label: string;
  desc?: string;
  onToggle: () => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p id={`${id}-t`} className="text-[15px] font-semibold">
          {label}
        </p>
        {desc ? (
          <p id={`${id}-d`} className="mt-0.5 text-[13.5px] text-muted-foreground">
            {desc}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-t`}
        aria-describedby={desc ? `${id}-d` : undefined}
        onClick={onToggle}
        className={`fy-focus relative h-8 w-[52px] flex-none rounded-full transition-[background-color,box-shadow] duration-300 ${
          on
            ? "bg-[var(--fy-700)]"
            : "bg-[var(--border)] shadow-[inset_0_0_0_1.5px_var(--fy-hatch)]"
        }`}
      >
        <motion.span
          aria-hidden="true"
          className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]"
          initial={false}
          animate={{ x: on ? 20 : 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
      </button>
    </div>
  );
}
