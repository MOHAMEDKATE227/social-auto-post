"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CalendarClock, Facebook, MessageCircle, Loader2 } from "lucide-react";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "register") {
        await api("/api/auth/register", {
          method: "POST",
          json: { name, email, password },
        });
        toast.success("Compte créé ! Connexion…");
      }
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        toast.error("Email ou mot de passe incorrect");
        setLoading(false);
        return;
      }
      toast.success("Bienvenue 👋");
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || "Une erreur est survenue");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Panneau gauche — branding */}
      <div className="lg:w-1/2 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <CalendarClock className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold">Social Auto Post</span>
          </div>
        </div>
        <div className="relative space-y-6">
          <h1 className="text-3xl lg:text-4xl font-bold leading-tight">
            Programmez vos publications Facebook &amp; WhatsApp en automatique.
          </h1>
          <p className="text-white/80 text-lg">
            Texte, image, vidéo. Une fois par jour, chaque jour ou chaque
            semaine. Calendrier, historique et notifications en temps réel.
          </p>
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-2 bg-white/15 backdrop-blur px-3 py-1.5 rounded-full text-sm">
              <Facebook className="w-4 h-4" /> Facebook Graph API
            </span>
            <span className="inline-flex items-center gap-2 bg-white/15 backdrop-blur px-3 py-1.5 rounded-full text-sm">
              <MessageCircle className="w-4 h-4" /> WhatsApp Business API
            </span>
          </div>
        </div>
        <div className="relative text-white/60 text-xs">
          APIs officielles uniquement • Architecture prête pour Instagram &amp;
          Telegram
        </div>
      </div>

      {/* Panneau droit — formulaire */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <Card className="w-full max-w-md shadow-xl border-0">
          <CardHeader>
            <CardTitle className="text-2xl">
              {mode === "login" ? "Connexion" : "Créer un compte"}
            </CardTitle>
            <CardDescription>
              {mode === "login"
                ? "Accédez à votre tableau de bord"
                : "Démarrez en 30 secondes, sans carte bancaire"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-2">
                  <Label htmlFor="name">Nom complet</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jean Dupont"
                    required
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={loading}
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {mode === "login" ? "Se connecter" : "Créer mon compte"}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <>
                  Pas encore de compte ?{" "}
                  <button
                    onClick={() => setMode("register")}
                    className="text-emerald-600 hover:underline font-medium"
                  >
                    Inscrivez-vous
                  </button>
                </>
              ) : (
                <>
                  Déjà un compte ?{" "}
                  <button
                    onClick={() => setMode("login")}
                    className="text-emerald-600 hover:underline font-medium"
                  >
                    Connectez-vous
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
