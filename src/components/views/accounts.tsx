"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useApp } from "@/lib/store/app-store";
import { PROVIDERS, serializeAccount, type Provider } from "@/lib/types";
import { PageHeader } from "./page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  Plus,
  Trash2,
  Link2,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from "lucide-react";

type Account = ReturnType<typeof serializeAccount>;

export function AccountsView() {
  const { refreshKey, bumpRefresh } = useApp();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [openProvider, setOpenProvider] = useState<Provider | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ accounts: Account[] }>("/api/accounts")
      .then((r) => {
        if (!cancelled) setAccounts(r.accounts);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  async function toggle(acc: Account) {
    await api(`/api/accounts/${acc.id}`, {
      method: "PATCH",
      json: { isConnected: !acc.isConnected },
    });
    bumpRefresh();
  }

  async function remove(acc: Account) {
    await api(`/api/accounts/${acc.id}`, { method: "DELETE" });
    toast.success("Compte supprimé");
    bumpRefresh();
  }

  return (
    <div>
      <PageHeader
        title="Comptes connectés"
        description="Connectez vos comptes Facebook et WhatsApp via leurs APIs officielles"
      />

      {/* Providers disponibles */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {PROVIDERS.map((p) => {
          const count = accounts.filter((a) => a.provider === p.id).length;
          return (
            <Card key={p.id} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.id === "facebook" ? "f" : p.id === "whatsapp" ? "W" : p.id[0].toUpperCase()}
                  </div>
                  {p.available ? (
                    count > 0 ? (
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                        {count} connecté(s)
                      </Badge>
                    ) : (
                      <Badge variant="outline">Disponible</Badge>
                    )
                  ) : (
                    <Badge variant="secondary">Bientôt</Badge>
                  )}
                </div>
                <div className="font-semibold mb-1">{p.label}</div>
                <p className="text-xs text-muted-foreground mb-3 min-h-8">
                  {p.description}
                </p>
                <Button
                  className="w-full"
                  size="sm"
                  variant={p.available ? "outline" : "secondary"}
                  disabled={!p.available}
                  onClick={() => p.available && setOpenProvider(p.id)}
                >
                  {p.available ? (
                    <>
                      <Plus className="w-3.5 h-3.5 mr-1" /> Connecter
                    </>
                  ) : (
                    "À venir"
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Comptes connectés */}
      <h2 className="text-lg font-semibold mb-3">Mes comptes</h2>
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-muted-foreground">
            <Link2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Aucun compte connecté</p>
            <p className="text-xs mt-1">
              Connectez Facebook ou WhatsApp pour commencer à publier.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {accounts.map((acc) => {
            const prov = PROVIDERS.find((p) => p.id === acc.provider);
            return (
              <Card key={acc.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-bold shrink-0"
                    style={{ backgroundColor: prov?.color }}
                  >
                    {acc.provider === "facebook" ? "f" : acc.provider === "whatsapp" ? "W" : acc.provider[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{acc.displayName}</span>
                      {acc.isConnected ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Actif
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Inactif</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {prov?.label}
                      {acc.providerAccountId && ` • ID: ${acc.providerAccountId}`}
                      {acc.metadata?.to && ` • → ${acc.metadata.to}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={acc.isConnected}
                      onCheckedChange={() => toggle(acc)}
                    />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="text-red-600 hover:text-red-700">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Déconnecter ce compte ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            « {acc.displayName} » sera retiré de vos comptes connectés.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => remove(acc)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog de connexion */}
      <ConnectDialog
        provider={openProvider}
        onClose={() => setOpenProvider(null)}
        onDone={() => {
          setOpenProvider(null);
          bumpRefresh();
        }}
      />
    </div>
  );
}

function ConnectDialog({
  provider,
  onClose,
  onDone,
}: {
  provider: Provider | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const prov = PROVIDERS.find((p) => p.id === provider);

  useEffect(() => {
    setForm({});
  }, [provider]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    setSaving(true);
    try {
      const payload: any = {
        provider,
        displayName: form.displayName,
      };
      if (provider === "facebook") {
        payload.providerAccountId = form.pageId;
        payload.accessToken = form.pageToken;
      } else if (provider === "whatsapp") {
        payload.providerAccountId = form.phoneNumberId;
        payload.accessToken = form.systemToken;
        payload.metadata = { to: form.to };
      }
      await api("/api/accounts", { method: "POST", json: payload });
      toast.success(`${prov?.label} connecté 🎉`);
      onDone();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!provider) return null;
  const isFb = provider === "facebook";

  return (
    <Dialog open={!!provider} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: prov?.color }}
            >
              {isFb ? "f" : "W"}
            </span>
            Connecter {prov?.label}
          </DialogTitle>
          <DialogDescription>
            Renseignez les identifiants de votre {prov?.label}. En local sans
            credentials réelles, le mode simulation s'active automatiquement.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-2">
            <Label>Nom affiché</Label>
            <Input
              required
              placeholder={isFb ? "Ma Page Facebook" : "Mon numéro WhatsApp"}
              value={form.displayName || ""}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>

          {isFb ? (
            <>
              <div className="space-y-2">
                <Label>Page ID</Label>
                <Input
                  placeholder="ex: 1234567890"
                  value={form.pageId || ""}
                  onChange={(e) => setForm({ ...form, pageId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Page Access Token</Label>
                <Input
                  type="password"
                  placeholder="EAAG..."
                  value={form.pageToken || ""}
                  onChange={(e) => setForm({ ...form, pageToken: e.target.value })}
                />
              </div>
              <a
                href="https://developers.facebook.com/docs/pages-access-tokens"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline"
              >
                <ExternalLink className="w-3 h-3" /> Comment obtenir un token de Page
              </a>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label>Phone Number ID</Label>
                <Input
                  placeholder="ex: 109234567890"
                  value={form.phoneNumberId || ""}
                  onChange={(e) => setForm({ ...form, phoneNumberId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Token système (permanent)</Label>
                <Input
                  type="password"
                  placeholder="EAAG..."
                  value={form.systemToken || ""}
                  onChange={(e) => setForm({ ...form, systemToken: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Numéro destinataire (avec indicatif)</Label>
                <Input
                  placeholder="ex: 33612345678"
                  value={form.to || ""}
                  onChange={(e) => setForm({ ...form, to: e.target.value })}
                />
              </div>
              <a
                href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline"
              >
                <ExternalLink className="w-3 h-3" /> Configurer WhatsApp Business Cloud API
              </a>
            </>
          )}

          <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            🔒 Vos tokens sont stockés localement et chiffrés en base. Sans
            credentials réelles, le système tourne en{" "}
            <strong>mode simulation</strong> pour tester le pipeline complet.
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Connecter
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
