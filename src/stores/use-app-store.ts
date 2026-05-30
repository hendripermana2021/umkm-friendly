import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AppTab = "dashboard" | "transactions" | "products" | "debts" | "scanner" | "reports" | "backup";

interface AppState {
  activeTab: AppTab;
  quickAmount: number;
  darkMode: boolean;
  setActiveTab: (tab: AppTab) => void;
  setQuickAmount: (amount: number) => void;
  toggleDarkMode: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeTab: "dashboard",
      quickAmount: 20000,
      darkMode: false,
      setActiveTab: (activeTab) => set({ activeTab }),
      setQuickAmount: (quickAmount) => set({ quickAmount }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
    }),
    {
      name: "umkm-app-state",
    },
  ),
);
