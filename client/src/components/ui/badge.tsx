import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold leading-4 whitespace-nowrap",
  {
    variants: {
      variant: {
        strong: "bg-[var(--fy-soft)] text-[var(--fy-text)]",
        medium: "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]",
        weak: "bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]",
        neutral: "bg-muted text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
