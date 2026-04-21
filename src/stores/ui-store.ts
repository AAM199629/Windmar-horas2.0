"use client";

import { create } from "zustand";
import type { TimeFilter } from "@/types";

interface UIState {
  // Sidebar
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  // Search modal (Cmd+K)
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  // Global time filter
  timeFilter: TimeFilter;
  setTimeFilter: (filter: TimeFilter) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  searchOpen: false,
  setSearchOpen: (open) => set({ searchOpen: open }),

  timeFilter: { period: "this_month" },
  setTimeFilter: (filter) => set({ timeFilter: filter }),
}));
