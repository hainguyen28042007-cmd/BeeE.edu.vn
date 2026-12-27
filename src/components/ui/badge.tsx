import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[6px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
        solid:
          "bg-[var(--color-primary)] text-white",
        success:
          "border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]",
        wrong:
          "border border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]",
        warning:
          "bg-[var(--status-flagged)] text-[var(--color-accent)]",
        neutral:
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { badgeVariants };
