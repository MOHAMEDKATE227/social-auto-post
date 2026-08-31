"use client";

import { create } from "zustand";

export type View =
  | "dashboard"
  | "create"
  | "posts"
  | "calendar"
  | "history"
  | "accounts"
  | "notifications"
  | "settings";

type AppState = {
  view: View;
  setView: (v: View) => void;
  editingPostId: string | null;
  openEditor: (postId?: string | null) => void;
  closeEditor: () => void;
  refreshKey: number;
  bumpRefresh: () => void;
};

export const useApp = create<AppState>((set) => ({
  view: "dashboard",
  setView: (v) => set({ view: v, editingPostId: null }),
  editingPostId: null,
  openEditor: (postId = null) =>
    set({ view: "create", editingPostId: postId }),
  closeEditor: () => set({ editingPostId: null }),
  refreshKey: 0,
  bumpRefresh: () => set((s) => ({ refreshKey: s.refreshKey + 1 })),
}));
