import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { AppProviders } from "@/components/providers/app-providers";
import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Social Auto Post — Programmation automatique Facebook & WhatsApp",
  description:
    "SaaS de programmation automatique de publications sur Facebook et WhatsApp. Texte, image, vidéo, calendrier, récurrences, historique et notifications.",
  keywords: [
    "social auto post",
    "programmation facebook",
    "programmation whatsapp",
    "planificateur réseaux sociaux",
    "scheduler",
  ],
  authors: [{ name: "Social Auto Post" }],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Récupère la session côté serveur et la passe au SessionProvider
  // pour éviter que useSession ne suspende le SSR.
  const session = await getServerSession(authOptions);

  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${inter.variable} antialiased bg-background text-foreground`}
      >
        <AppProviders session={session}>{children}</AppProviders>
        <Toaster />
        <SonnerToaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
