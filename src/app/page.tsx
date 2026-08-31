"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardView } from "@/components/views/dashboard";
import { PostEditor } from "@/components/views/post-editor";
import { PostsListView } from "@/components/views/posts-list";
import { CalendarView } from "@/components/views/calendar";
import { HistoryView } from "@/components/views/history";
import { NotificationsView } from "@/components/views/notifications";
import { AccountsView } from "@/components/views/accounts";
import { useApp } from "@/lib/store/app-store";
import { Loader2 } from "lucide-react";

export default function Home() {
  const { data: session, status } = useSession();
  const { view } = useApp();
  const [unread, setUnread] = useState(0);

  // Poller: déclenche le scheduler toutes les 30s + rafraîchit les notifs
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (status !== "authenticated") return;

    async function tick() {
      try {
        await fetch("/api/scheduler/tick", { method: "POST" }).catch(() => {});
        const r = await fetch("/api/notifications?unread=1").catch(() => null);
        if (r && r.ok) {
          const d = await r.json();
          setUnread(d.unreadCount || 0);
        }
      } catch {}
    }

    tick();
    tickRef.current = setInterval(tick, 30_000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [status]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (status !== "authenticated" || !session) {
    return <AuthScreen />;
  }

  return (
    <AppShell unreadCount={unread}>
      {view === "dashboard" && <DashboardView />}
      {view === "create" && <PostEditor />}
      {view === "posts" && <PostsListView />}
      {view === "calendar" && <CalendarView />}
      {view === "history" && <HistoryView />}
      {view === "accounts" && <AccountsView />}
      {view === "notifications" && <NotificationsView />}
    </AppShell>
  );
}
