"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import { serializePost, WEEKDAYS, type PostStatus } from "@/lib/types";
import { PageHeader } from "./page-header";
import { TypeIcon, StatusBadge } from "./shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  CalendarDays,
} from "lucide-react";

type Post = ReturnType<typeof serializePost>;

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function CalendarView() {
  const { openEditor, refreshKey } = useApp();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));

  useEffect(() => {
    api<{ posts: Post[] }>("/api/posts").then((r) => setPosts(r.posts));
  }, [refreshKey]);

  // Indexe les posts par YYYY-MM-DD (en incluant les récurrents futurs du mois)
  const postsByDay = useMemo(() => {
    const map: Record<string, Post[]> = {};
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    for (const p of posts) {
      if (p.status !== "scheduled") continue;

      // Post unique
      if (p.recurrence === "none" && p.scheduledAt) {
        const d = new Date(p.scheduledAt);
        if (d.getFullYear() === year && d.getMonth() === month) {
          const key = keyOf(d);
          (map[key] ||= []).push(p);
        }
      }

      // Récurrents: génère les occurrences du mois
      if (p.recurrence !== "none" && p.recurrenceTime && p.scheduledAt) {
        const [h, m] = p.recurrenceTime.split(":").map(Number);
        for (let day = 1; day <= lastDay.getDate(); day++) {
          const d = new Date(year, month, day, h, m);
          if (d < new Date(p.scheduledAt)) continue;
          if (d < firstDay || d > lastDay) continue;
          let match = false;
          if (p.recurrence === "daily") match = true;
          if (p.recurrence === "weekly" && p.recurrenceDays.includes(d.getDay()))
            match = true;
          if (match) {
            const key = keyOf(d);
            (map[key] ||= []).push(p);
          }
        }
      }
    }
    // Trie par heure
    for (const k in map) {
      map[k].sort((a, b) => {
        const ta = a.recurrence !== "none" ? a.recurrenceTime! : a.scheduledAt!;
        const tb = b.recurrence !== "none" ? b.recurrenceTime! : b.scheduledAt!;
        return ta.localeCompare(tb);
      });
    }
    return map;
  }, [posts, cursor]);

  const monthLabel = cursor.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  // Grille: premier jour de la semaine (lundi en France)
  const firstWeekday = (new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const today = new Date();
  const todayKey = keyOf(today);

  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div>
      <PageHeader
        title="Calendrier"
        description="Visualisez toutes vos publications programmées"
        action={
          <Button
            onClick={() => openEditor(null)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" /> Programmer
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          {/* Navigation mois */}
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold capitalize">{monthLabel}</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursor(startOfMonth(new Date()))}
              >
                Aujourd'hui
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* En-têtes jours */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
              <div
                key={wd}
                className="text-center text-xs font-semibold text-muted-foreground py-2"
              >
                {WEEKDAYS[wd]}
              </div>
            ))}
          </div>

          {/* Grille */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, i) => {
              if (!date) return <div key={i} className="min-h-24 rounded bg-muted/20" />;
              const key = keyOf(date);
              const dayPosts = postsByDay[key] || [];
              const isToday = key === todayKey;
              return (
                <div
                  key={i}
                  className={`min-h-24 rounded-lg border p-1.5 flex flex-col gap-1 ${
                    isToday ? "border-emerald-400 bg-emerald-50/40" : "border-border"
                  }`}
                >
                  <div
                    className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday ? "bg-emerald-600 text-white" : "text-muted-foreground"
                    }`}
                  >
                    {date.getDate()}
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto max-h-20">
                    {dayPosts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => useApp.getState().openEditor(p.id)}
                        className="w-full text-left flex items-center gap-1 px-1.5 py-1 rounded text-[10px] bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors truncate"
                        title={p.title}
                      >
                        <TypeIcon type={p.type} className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {(p.recurrence !== "none"
                            ? p.recurrenceTime
                            : p.scheduledAt &&
                              new Date(p.scheduledAt).toLocaleTimeString("fr-FR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              }))}
                          {" "}
                          {p.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function keyOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
