"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import {
  POST_TYPES,
  RECURRENCES,
  WEEKDAYS,
  PROVIDERS,
  type PostType,
  type Recurrence,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Type,
  Image as ImageIcon,
  Video,
  ImagePlus,
  Clapperboard,
  Upload,
  X,
  Loader2,
  Save,
  Rocket,
  Calendar as CalendarIcon,
} from "lucide-react";

const TYPE_ICON: Record<string, any> = {
  Type,
  Image: ImageIcon,
  Video,
  ImagePlus,
  Clapperboard,
};

type Account = {
  id: string;
  provider: string;
  displayName: string;
  isConnected: boolean;
};

export function PostEditor() {
  const { editingPostId, setView, bumpRefresh } = useApp();
  const isEdit = !!editingPostId;

  const [title, setTitle] = useState("");
  const [type, setType] = useState<PostType>("text");
  const [caption, setCaption] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [targetAccounts, setTargetAccounts] = useState<string[]>([]);
  const [recurrence, setRecurrence] = useState<Recurrence>("none");
  const [recurrenceDays, setRecurrenceDays] = useState<number[]>([]);
  const [recurrenceTime, setRecurrenceTime] = useState("09:00");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("09:00");
  const [publishNow, setPublishNow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);

  // Charge les comptes connectés
  useEffect(() => {
    api<{ accounts: Account[] }>("/api/accounts")
      .then((r) => setAccounts(r.accounts))
      .catch(() => {});
  }, []);

  // Charge le post si édition
  useEffect(() => {
    if (!editingPostId) return;
    let cancelled = false;
    api<{ post: any }>(`/api/posts/${editingPostId}`)
      .then((r) => {
        if (cancelled) return;
        const p = r.post;
        setTitle(p.title);
        setType(p.type);
        setCaption(p.caption || "");
        setMediaUrls(p.mediaUrls || []);
        setTargetAccounts(p.targetAccounts || []);
        setRecurrence(p.recurrence);
        setRecurrenceDays(p.recurrenceDays || []);
        setRecurrenceTime(p.recurrenceTime || "09:00");
        if (p.scheduledAt) {
          const d = new Date(p.scheduledAt);
          setScheduledDate(d.toISOString().slice(0, 10));
          setScheduledTime(
            `${String(d.getHours()).padStart(2, "0")}:${String(
              d.getMinutes()
            ).padStart(2, "0")}`
          );
        }
      })
      .catch((e) => {
        if (!cancelled) toast.error(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editingPostId]);

  const needsMedia = ["image", "video", "image_text", "video_text"].includes(type);
  const needsText = ["text", "image_text", "video_text"].includes(type);

  async function handleUpload(files: FileList) {
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload échoué");
        urls.push(data.url);
      }
      setMediaUrls((prev) => [...prev, ...urls]);
      toast.success(`${urls.length} média(s) ajouté(s)`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUploading(false);
    }
  }

  function buildScheduledAt(): string | null {
    if (recurrence !== "none") return null;
    if (publishNow) return null;
    if (!scheduledDate) return null;
    return `${scheduledDate}T${scheduledTime}:00`;
  }

  function validate(): string | null {
    if (!title.trim()) return "Le titre est requis";
    if (needsMedia && mediaUrls.length === 0)
      return "Au moins un média est requis";
    if (needsText && !caption.trim()) return "Le texte est requis";
    if (recurrence === "none" && !publishNow && !scheduledDate)
      return "La date est requise";
    if (recurrence === "weekly" && recurrenceDays.length === 0)
      return "Sélectionnez au moins un jour";
    if (targetAccounts.length === 0 && accounts.filter((a) => a.isConnected).length === 0)
      return "Connectez d'abord un compte social";
    return null;
  }

  async function save(publish: boolean) {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        title,
        type,
        caption,
        mediaUrls,
        targetAccounts,
        recurrence,
        recurrenceDays,
        recurrenceTime: recurrence !== "none" ? recurrenceTime : null,
        scheduledAt: publish ? null : buildScheduledAt(),
        status: publish ? "scheduled" : recurrence !== "none" || buildScheduledAt() ? "scheduled" : "draft",
      };

      let savedPost: any;
      if (isEdit) {
        const r = await api<{ post: any }>(`/api/posts/${editingPostId}`, {
          method: "PATCH",
          json: payload,
        });
        savedPost = r.post;
      } else {
        const r = await api<{ post: any }>("/api/posts", {
          method: "POST",
          json: payload,
        });
        savedPost = r.post;
      }

      if (publish) {
        toast.info("Publication en cours…");
        const pr = await api(`/api/posts/${savedPost.id}?action=publish`, {
          method: "POST",
        }).catch((e) => ({ ok: false, error: e.message }));
        if (pr.ok) toast.success("Publication envoyée avec succès 🎉");
        else toast.error(pr.error || "Échec de la publication");
      } else {
        toast.success(isEdit ? "Publication mise à jour" : "Publication créée");
      }
      bumpRefresh();
      setView("posts");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const connectedAccounts = accounts.filter((a) => a.isConnected);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          {isEdit ? "Modifier la publication" : "Créer une publication"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configurez le contenu, les comptes cibles et la programmation.
        </p>
      </div>

      <div className="space-y-6">
        {/* Titre */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Titre interne</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Promotion du lundi"
              />
            </div>
          </CardContent>
        </Card>

        {/* Type de publication */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <Label>Type de publication</Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {POST_TYPES.map((t) => {
                const Icon = TYPE_ICON[t.icon] || Type;
                const active = type === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setType(t.id)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-border hover:border-emerald-300"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-medium text-center">
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Contenu texte */}
        {needsText && (
          <Card>
            <CardContent className="p-5 space-y-2">
              <Label htmlFor="caption">Texte de la publication</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Que voulez-vous partager ?"
                rows={5}
                maxLength={5000}
              />
              <div className="text-xs text-muted-foreground text-right">
                {caption.length}/5000
              </div>
            </CardContent>
          </Card>
        )}

        {/* Médias */}
        {needsMedia && (
          <Card>
            <CardContent className="p-5 space-y-4">
              <Label>Médias</Label>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-lg p-8 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors">
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                ) : (
                  <Upload className="w-6 h-6 text-muted-foreground" />
                )}
                <span className="text-sm text-muted-foreground">
                  {uploading
                    ? "Upload en cours…"
                    : "Cliquez pour téléverser (JPG, PNG, MP4, WebM — max 25 Mo)"}
                </span>
                <input
                  type="file"
                  accept={
                    type.includes("video") ? "video/*" : "image/*"
                  }
                  multiple
                  className="hidden"
                  onChange={(e) => e.target.files && handleUpload(e.target.files)}
                />
              </label>
              {mediaUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {mediaUrls.map((url, i) => (
                    <div
                      key={i}
                      className="relative group aspect-square rounded-lg overflow-hidden border bg-muted"
                    >
                      {url.match(/\.(mp4|webm|mov)$/i) ? (
                        <video
                          src={url}
                          className="w-full h-full object-cover"
                          muted
                        />
                      ) : (
                        <img
                          src={url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        onClick={() =>
                          setMediaUrls((prev) => prev.filter((_, j) => j !== i))
                        }
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Comptes cibles */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Label>Comptes cibles</Label>
              <span className="text-xs text-muted-foreground">
                {targetAccounts.length === 0
                  ? "Tous les comptes connectés"
                  : `${targetAccounts.length} sélectionné(s)`}
              </span>
            </div>
            {connectedAccounts.length === 0 ? (
              <div className="text-sm text-muted-foreground p-4 rounded-lg bg-muted/50 text-center">
                Aucun compte connecté.{" "}
                <button
                  onClick={() => useApp.getState().setView("accounts")}
                  className="text-emerald-600 hover:underline font-medium"
                >
                  Connecter un compte
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {connectedAccounts.map((acc) => {
                  const prov = PROVIDERS.find((p) => p.id === acc.provider);
                  const checked = targetAccounts.includes(acc.id);
                  return (
                    <label
                      key={acc.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        checked ? "border-emerald-500 bg-emerald-50" : "hover:bg-muted/50"
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          if (v)
                            setTargetAccounts((prev) => [...prev, acc.id]);
                          else
                            setTargetAccounts((prev) =>
                              prev.filter((id) => id !== acc.id)
                            );
                        }}
                      />
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: prov?.color }}
                      >
                        {acc.provider === "facebook" ? "F" : acc.provider === "whatsapp" ? "W" : acc.provider[0].toUpperCase()}
                      </span>
                      <div className="flex-1">
                        <div className="text-sm font-medium">{acc.displayName}</div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {prov?.label}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Programmation */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <Label>Programmation</Label>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="text-sm font-medium">Publier maintenant</div>
                  <div className="text-xs text-muted-foreground">
                    Envoie immédiatement après enregistrement
                  </div>
                </div>
              </div>
              <Switch checked={publishNow} onCheckedChange={setPublishNow} />
            </div>

            {!publishNow && (
              <>
                <div className="space-y-3">
                  {RECURRENCES.map((r) => (
                    <label
                      key={r.id}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        recurrence === r.id
                          ? "border-emerald-500 bg-emerald-50"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={recurrence === r.id}
                        onChange={() => setRecurrence(r.id)}
                        className="mt-1 accent-emerald-600"
                      />
                      <div>
                        <div className="text-sm font-medium">{r.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {r.description}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>

                {recurrence === "none" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        min={new Date().toISOString().slice(0, 10)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time">Heure</Label>
                      <Input
                        id="time"
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {recurrence !== "none" && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label>Heure quotidienne</Label>
                      <Input
                        type="time"
                        value={recurrenceTime}
                        onChange={(e) => setRecurrenceTime(e.target.value)}
                      />
                    </div>
                    {recurrence === "weekly" && (
                      <div className="space-y-2">
                        <Label>Jours de la semaine</Label>
                        <div className="flex flex-wrap gap-2">
                          {WEEKDAYS.map((day, idx) => {
                            const checked = recurrenceDays.includes(idx);
                            return (
                              <button
                                key={idx}
                                onClick={() =>
                                  setRecurrenceDays((prev) =>
                                    checked
                                      ? prev.filter((d) => d !== idx)
                                      : [...prev, idx]
                                  )
                                }
                                className={`w-12 h-12 rounded-lg text-xs font-medium transition-colors ${
                                  checked
                                    ? "bg-emerald-600 text-white"
                                    : "bg-muted hover:bg-muted/70"
                                }`}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground p-2 rounded bg-muted/50">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Exemple : Lundi 08h00 → Texte, 10h00 → Image, etc. Créez
                      une publication par créneau.
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-end sticky bottom-0 bg-background/80 backdrop-blur p-3 -mx-4 lg:-mx-8 border-t">
          <Button variant="outline" onClick={() => setView("posts")}>
            Annuler
          </Button>
          <Button
            variant="outline"
            onClick={() => save(false)}
            disabled={saving}
          >
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Save className="w-4 h-4 mr-2" />
            {isEdit ? "Enregistrer" : "Enregistrer comme brouillon"}
          </Button>
          <Button
            onClick={() => save(true)}
            disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            <Rocket className="w-4 h-4 mr-2" />
            {publishNow ? "Publier maintenant" : "Programmer & publier"}
          </Button>
        </div>
      </div>
    </div>
  );
}
