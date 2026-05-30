"use client";

import { BarChart3, Boxes, Camera, HandCoins, Home, ReceiptText, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { type AppTab } from "@/stores/use-app-store";

const tabs: Array<{ key: AppTab; label: string; icon: typeof Home }> = [
  { key: "dashboard", label: "Home", icon: Home },
  { key: "transactions", label: "Catat", icon: ReceiptText },
  { key: "products", label: "Barang", icon: Boxes },
  { key: "debts", label: "Hutang", icon: HandCoins },
  { key: "scanner", label: "Scan", icon: Camera },
  { key: "reports", label: "Laporan", icon: BarChart3 },
  { key: "backup", label: "Backup", icon: RefreshCw },
];

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/40 bg-white/80 px-2 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto grid max-w-3xl grid-cols-7 gap-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "relative flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-medium transition",
              activeTab === key ? "text-slate-950 dark:text-white" : "text-slate-500 dark:text-slate-400",
            )}
          >
            {activeTab === key ? (
              <motion.span
                layoutId="active-nav"
                className="absolute inset-0 rounded-2xl bg-sky-100 dark:bg-slate-800"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            ) : null}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
