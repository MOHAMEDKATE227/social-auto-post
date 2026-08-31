"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import { serializeNotification, type NotificationType } from "@/lib/types";
import { PageHeader } from "./page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CheckCheck,
  Bell,
  CheckCircle2,
  XCircle,
  Info,
  Loader2,
} from "lucide-react";

type Notif = ReturnType<typeof serializeNotification>;

const ICONS: Record<NotificationType, any> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};
const COLORS: Record<NotificationType, string> = {
  success: "bg-emerald-50 text-emerald-600",
  error: "bg-red-50 text-red-600",
  info: "bg-blue-50 text-blue-600",
};

export function NotificationsView() {
  const { refreshKey, bumpRefresh } = useApp();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api<{ notifications: Notif[] }>("/api/notifications")
      .then((r) => {
        if (!cancelled) setItems(r.notifications);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function markAll() {
    await api("/api/notifications", { method: "POST" });
    bumpRefresh();
  }

  async function markOne(id: string) {
    await api(`/api/notifications/${id}/read`, { method: "POST" });
    bumpRefresh();
  }

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unread} non lue(s) sur ${items.length}`}
        action={
          unread > 0 && (
            <Button variant="outline" onClick={markAll}>
              <CheckCheck className="w-4 h-4 mr-2" /> Tout marquer comme lu
            </Button>
          )
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Aucune notification</p>
            <p className="text-xs mt-1">
              Soyez notifié à chaque succès ou échec de publication.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const Icon = ICONS[n.type];
            return (
              <Card
                key={n.id}
                className={!n.isRead ? "border-l-4 border-l-emerald-500" : "opacity-75"}
              >
                <CardContent className="p-4 flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${COLORS[n.type]}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{n.title}</span>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {n.message}
                    </p>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(n.createdAt).toLocaleString("fr-FR")}
                    </div>
                  </div>
                  {!n.isRead && (
                    <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                      <CheckCheck className="w-4 h-4" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
