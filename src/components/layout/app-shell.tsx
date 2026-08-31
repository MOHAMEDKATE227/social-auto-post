"use client";

import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { toast } from "sonner";
import { useApp, type View } from "@/lib/store/app-store";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  LayoutDashboard,
  PlusCircle,
  ListTodo,
  CalendarDays,
  History,
  Link2,
  Bell,
  CalendarClock,
  Menu,
  LogOut,
} from "lucide-react";

type NavItem = { id: View; label: string; icon: any };

const NAV: NavItem[] = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "create", label: "Créer une publication", icon: PlusCircle },
  { id: "posts", label: "Mes publications", icon: ListTodo },
  { id: "calendar", label: "Calendrier", icon: CalendarDays },
  { id: "history", label: "Historique", icon: History },
  { id: "accounts", label: "Comptes connectés", icon: Link2 },
  { id: "notifications", label: "Notifications", icon: Bell },
];

function Brand() {
  return (
    <div className="flex items-center gap-2 px-5 h-16 border-b">
      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
        <CalendarClock className="w-5 h-5" />
      </div>
      <div className="leading-tight">
        <div className="font-bold text-sm">Social Auto Post</div>
        <div className="text-[10px] text-muted-foreground">
          Planificateur FB &amp; WhatsApp
        </div>
      </div>
    </div>
  );
}

function NavList({
  view,
  unreadCount,
  onNavigate,
}: {
  view: View;
  unreadCount: number;
  onNavigate?: (v: View) => void;
}) {
  const setView = useApp((s) => s.setView);
  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = view === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              setView(item.id);
              onNavigate?.(item.id);
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors w-full text-left ${
              active
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.id === "notifications" && unreadCount > 0 && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  active ? "bg-white/20" : "bg-red-500 text-white"
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

function UserCard({ name, email }: { name: string; email: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="p-3 border-t">
      <div className="flex items-center gap-3 p-2 rounded-lg">
        <Avatar className="w-9 h-9">
          <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{name}</div>
          <div className="text-xs text-muted-foreground truncate">{email}</div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Se déconnecter"
          onClick={() => {
            signOut({ redirect: false }).then(() => {
              toast.success("Déconnecté");
              window.location.reload();
            });
          }}
        >
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  unreadCount,
}: {
  children: React.ReactNode;
  unreadCount: number;
}) {
  const { view, setView } = useApp();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const name = (session?.user?.name as string) || "Utilisateur";
  const email = (session?.user?.email as string) || "";

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      {/* Header mobile */}
      <header className="lg:hidden flex items-center justify-between h-14 px-4 bg-background border-b sticky top-0 z-30">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <div className="flex flex-col h-full">
              <Brand />
              <div className="flex-1 overflow-y-auto">
                <NavList
                  view={view}
                  unreadCount={unreadCount}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
              <UserCard name={name} email={email} />
            </div>
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
            <CalendarClock className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm">Social Auto Post</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          onClick={() => setView("notifications")}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </Button>
      </header>

      <div className="flex flex-1">
        {/* Sidebar desktop */}
        <aside className="hidden lg:flex w-64 flex-col bg-background border-r shrink-0">
          <Brand />
          <div className="flex-1 overflow-y-auto">
            <NavList view={view} unreadCount={unreadCount} />
          </div>
          <UserCard name={name} email={email} />
        </aside>

        {/* Contenu principal */}
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 p-4 lg:p-8">{children}</div>
          {/* Footer sticky en bas */}
          <footer className="border-t bg-background px-4 lg:px-8 py-4 text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              © {new Date().getFullYear()} Social Auto Post — APIs officielles
              Facebook &amp; WhatsApp
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Mode local actif
              </span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
