import { create } from "zustand";

interface UIState {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  // Global transaction dialog state (open from anywhere).
  transactionDialogOpen: boolean;
  openTransactionDialog: () => void;
  closeTransactionDialog: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  transactionDialogOpen: false,
  openTransactionDialog: () => set({ transactionDialogOpen: true }),
  closeTransactionDialog: () => set({ transactionDialogOpen: false }),
}));
