import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold", {
  variants: {
    variant: {
      info: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-200",
      success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
      warning: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-200",
      neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
    },
  },
  defaultVariants: {
    variant: "neutral",
  },
});

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
