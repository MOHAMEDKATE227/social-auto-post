"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import { PROVIDERS } from "@/lib/types";
import { PageHeader } from "./page-header";
import { TypeIcon } from "./shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  History as HistoryIcon,
  RotateCw,
} from "lucide-react";

type Log = {
  id: string;
  postId: string;
  postTitle: string;
  postType: string | null;
  provider: string;
  status: string;
  message: string | null;
  publishedAt: string;
};

export function HistoryView() {
  const { refreshKey, openEditor } = useApp();
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "published" | "failed">("all");

  useEffect(() => {
    let cancelled = false;
    api<{ logs: Log[] }>("/api/history")
      .then((r) => {
        if (!cancelled) setLogs(r.logs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const filtered = logs.filter((l) => filter === "all" || l.status === filter);
  const successCount = logs.filter((l) => l.status === "published").length;
  const failCount = logs.filter((l) => l.status === "failed").length;

  // Groupe par jour
  const grouped: Record<string, Log[]> = {};
  for (const l of filtered) {
    const day = new Date(l.publishedAt).toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    (grouped[day] ||= []).push(l);
  }

  return (
    <div>
      <PageHeader
        title="Historique"
        description={`${logs.length} tentative(s) — ${successCount} réussie(s), ${failCount} échec(s)`}
      />

      <div className="flex gap-2 mb-5">
        {(["all", "published", "failed"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className={filter === f ? "bg-emerald-600 hover:bg-emerald-700" : ""}
          >
            {f === "all" ? "Tout" : f === "published" ? "Réussies" : "Échecs"}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <HistoryIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Aucun historique pour le moment</p>
            <p className="text-xs mt-1">
              Les publications envoyées apparaîtront ici.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([day, dayLogs]) => (
            <div key={day}>
              <h3 className="text-sm font-semibold text-muted-foreground capitalize mb-2 sticky top-0 bg-background/80 backdrop-blur py-1 z-10">
                {day}
              </h3>
              <div className="space-y-2">
                {dayLogs.map((l) => {
                  const prov = PROVIDERS.find((p) => p.id === l.provider);
                  const ok = l.status === "published";
                  return (
                    <Card key={l.id}>
                      <CardContent className="p-3 flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            ok
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {ok ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <XCircle className="w-5 h-5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {l.postType && (
                              <TypeIcon type={l.postType} className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                            <button
                              className="text-sm font-medium hover:underline truncate"
                              onClick={() => openEditor(l.postId)}
                            >
                              {l.postTitle}
                            </button>
                            {prov && (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded text-white"
                                style={{ backgroundColor: prov.color }}
                              >
                                {prov.label}
                              </span>
                            )}
                          </div>
                          {l.message && (
                            <p
                              className={`text-xs mt-0.5 ${
                                ok ? "text-muted-foreground" : "text-red-600"
                              }`}
                            >
                              {l.message}
                            </p>
                          )}
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {new Date(l.publishedAt).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                        {!ok && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              api(`/api/posts/${l.postId}?action=publish`, {
                                method: "POST",
                              })
                                .then(() => useApp.getState().bumpRefresh())
                                .catch(() => {});
                            }}
                          >
                            <RotateCw className="w-3 h-3 mr-1" /> Réessayer
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
