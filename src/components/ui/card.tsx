import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-2xl border border-white/30 bg-white/70 p-4 shadow-[0_12px_30px_-18px_rgba(12,74,110,0.35)] backdrop-blur", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-sm font-semibold text-slate-800 dark:text-slate-100", className)} {...props} />;
}

export function CardValue({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xl font-bold tracking-tight text-slate-950 dark:text-white", className)} {...props} />;
}
