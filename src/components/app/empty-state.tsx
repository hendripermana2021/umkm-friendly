import { Inbox } from "lucide-react";

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300/70 bg-white/70 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <Inbox className="mx-auto mb-2 h-5 w-5 text-slate-400" />
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">{title}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}
