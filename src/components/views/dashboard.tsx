"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import { PageHeader } from "./page-header";
import { TypeIcon, StatusBadge } from "./shared";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  PlusCircle,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Link2,
  Clock,
  TrendingUp,
  Zap,
} from "lucide-react";

type Stats = {
  counts: {
    total: number;
    scheduled: number;
    published: number;
    failed: number;
    draft: number;
    accounts: number;
    connectedAccounts: number;
    unreadNotifications: number;
    todayPosts: number;
  };
  accountsByProvider: { provider: string; count: number }[];
  upcoming: {
    id: string;
    title: string;
    type: string;
    scheduledAt: string | null;
    recurrence: string;
  }[];
};

export function DashboardView() {
  const { setView, openEditor, refreshKey } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>("/api/stats")
      .then(setStats)
      .catch(() => {});
  }, [refreshKey]);

  const c = stats?.counts;

  const cards = [
    {
      label: "Programmées",
      value: c?.scheduled ?? 0,
      icon: CalendarClock,
      color: "text-blue-600 bg-blue-50",
      onClick: () => setView("posts"),
    },
    {
      label: "Publiées",
      value: c?.published ?? 0,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
      onClick: () => setView("history"),
    },
    {
      label: "Échecs",
      value: c?.failed ?? 0,
      icon: XCircle,
      color: "text-red-600 bg-red-50",
      onClick: () => setView("history"),
    },
    {
      label: "Comptes connectés",
      value: c?.connectedAccounts ?? 0,
      icon: Link2,
      color: "text-purple-600 bg-purple-50",
      onClick: () => setView("accounts"),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de votre activité de publication"
        action={
          <Button
            onClick={() => openEditor(null)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Créer une publication
          </Button>
        }
      />

      {/* Cartes de stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.label}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={card.onClick}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold">{card.value}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {card.label}
                    </div>
                  </div>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Publications à venir */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Prochaines publications</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setView("calendar")}>
              Voir le calendrier
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {!stats?.upcoming || stats.upcoming.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Aucune publication à venir</p>
                <Button
                  variant="link"
                  onClick={() => openEditor(null)}
                  className="mt-2 text-emerald-600"
                >
                  Programmer maintenant
                </Button>
              </div>
            ) : (
              stats.upcoming.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => useApp.getState().openEditor(p.id)}
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <TypeIcon type={p.type} className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.scheduledAt &&
                        new Date(p.scheduledAt).toLocaleString("fr-FR", {
                          weekday: "short",
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      {p.recurrence !== "none" && (
                        <span className="ml-2">• {p.recurrence === "daily" ? "Quotidien" : "Hebdo"}</span>
                      )}
                    </div>
                  </div>
                  <StatusBadge status="scheduled" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Aujourd'hui + raccourcis */}
        <div className="space-y-6">
          <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-5 h-5" />
                <span className="font-semibold">Aujourd'hui</span>
              </div>
              <div className="text-4xl font-bold mb-1">{c?.todayPosts ?? 0}</div>
              <div className="text-sm text-white/80">
                publication(s) planifiées aujourd'hui
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Raccourcis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => openEditor(null)}
              >
                <PlusCircle className="w-4 h-4 mr-2" /> Nouvelle publication
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setView("calendar")}
              >
                <CalendarClock className="w-4 h-4 mr-2" /> Voir le calendrier
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setView("accounts")}
              >
                <Link2 className="w-4 h-4 mr-2" /> Connecter un compte
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
