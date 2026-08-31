"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import {
  serializePost,
  STATUS_META,
  PROVIDERS,
  type PostStatus,
} from "@/lib/types";
import { PageHeader } from "./page-header";
import { StatusBadge, TypeBadge, TypeIcon } from "./shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PlusCircle,
  Search,
  Pencil,
  Trash2,
  Copy,
  Rocket,
  Loader2,
  Clock,
  RefreshCw,
} from "lucide-react";

type Post = ReturnType<typeof serializePost>;

export function PostsListView() {
  const { setView, openEditor, bumpRefresh, refreshKey } = useApp();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ posts: Post[] }>("/api/posts")
      .then((r) => {
        if (!cancelled) setPosts(r.posts);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const filtered = posts.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  async function duplicate(p: Post) {
    setBusyId(p.id);
    try {
      await api(`/api/posts/${p.id}/duplicate`, { method: "POST" });
      toast.success("Publication dupliquée");
      bumpRefresh();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function publishNow(p: Post) {
    setBusyId(p.id);
    try {
      toast.info("Publication en cours…");
      const r = await api(`/api/posts/${p.id}?action=publish`, {
        method: "POST",
      }).catch((e) => ({ ok: false, error: e.message }));
      if (r.ok) toast.success("Publié 🎉");
      else toast.error(r.error || "Échec");
      bumpRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(p: Post) {
    setBusyId(p.id);
    try {
      await api(`/api/posts/${p.id}`, { method: "DELETE" });
      toast.success("Publication supprimée");
      bumpRefresh();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Mes publications"
        description={`${posts.length} publication(s) au total`}
        action={
          <Button
            onClick={() => openEditor(null)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Nouvelle
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par titre…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="draft">Brouillons</SelectItem>
            <SelectItem value="scheduled">Programmées</SelectItem>
            <SelectItem value="published">Publiées</SelectItem>
            <SelectItem value="failed">Échecs</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="text-muted-foreground mb-3">
              Aucune publication {search || statusFilter !== "all" ? "ne correspond" : "pour le moment"}
            </div>
            <Button
              onClick={() => openEditor(null)}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <PlusCircle className="w-4 h-4 mr-2" />
              Créer ma première publication
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              busy={busyId === p.id}
              onEdit={() => openEditor(p.id)}
              onDuplicate={() => duplicate(p)}
              onPublish={() => publishNow(p)}
              onDelete={() => remove(p)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PostCard({
  post,
  busy,
  onEdit,
  onDuplicate,
  onPublish,
  onDelete,
}: {
  post: Post;
  busy: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onPublish: () => void;
  onDelete: () => void;
}) {
  const status = post.status as PostStatus;
  const canPublish = status === "scheduled" || status === "draft" || status === "failed";
  const canEdit = status === "draft" || status === "scheduled" || status === "failed";

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Miniature média */}
          <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
            {post.mediaUrls && post.mediaUrls.length > 0 ? (
              post.mediaUrls[0].match(/\.(mp4|webm|mov)$/i) ? (
                <video src={post.mediaUrls[0]} className="w-full h-full object-cover" muted />
              ) : (
                 
                <img src={post.mediaUrls[0]} alt="" className="w-full h-full object-cover" />
              )
            ) : (
              <TypeIcon type={post.type} className="w-6 h-6 text-muted-foreground" />
            )}
          </div>

          {/* Contenu */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold truncate">{post.title}</h3>
                  <TypeBadge type={post.type} />
                </div>
                {post.caption && (
                  <p className="text-sm text-muted-foreground truncate mt-0.5">
                    {post.caption}
                  </p>
                )}
              </div>
              <StatusBadge status={status} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
              {post.scheduledAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(post.scheduledAt).toLocaleString("fr-FR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
              {post.recurrence !== "none" && (
                <Badge variant="secondary" className="text-xs">
                  {post.recurrence === "daily" ? "Quotidien" : "Hebdo"}{" "}
                  {post.recurrenceTime}
                </Badge>
              )}
              {post.publishedAt && (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  Publié le{" "}
                  {new Date(post.publishedAt).toLocaleDateString("fr-FR")}
                </span>
              )}
              {post.errorMessage && (
                <span className="inline-flex items-center gap-1 text-red-600 truncate max-w-xs">
                  ⚠ {post.errorMessage}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Button size="sm" variant="outline" onClick={onEdit} disabled={!canEdit || busy}>
                <Pencil className="w-3.5 h-3.5 mr-1" /> Modifier
              </Button>
              <Button size="sm" variant="outline" onClick={onDuplicate} disabled={busy}>
                {busy ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                Dupliquer
              </Button>
              {canPublish && (
                <Button
                  size="sm"
                  onClick={onPublish}
                  disabled={busy}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Rocket className="w-3.5 h-3.5 mr-1" />}
                  Publier
                </Button>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="outline" disabled={busy} className="text-red-600 hover:text-red-700">
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Supprimer
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer cette publication ?</AlertDialogTitle>
                    <AlertDialogDescription>
                      « {post.title} » sera définitivement supprimée. Cette action est irréversible.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={onDelete}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Supprimer
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
