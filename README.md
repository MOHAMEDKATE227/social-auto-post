# 📱 Social Auto Post

> SaaS de **programmation automatique de publications** sur **Facebook** et **WhatsApp**, via leurs **APIs officielles** uniquement.

Architecture prête pour ajouter **Instagram** et **Telegram** plus tard. Aucun abonnement, aucun paiement, aucun crédit.

---

## ✨ Fonctionnalités

- ✅ Inscription / connexion (NextAuth, mots de passe hachés bcrypt)
- ✅ Dashboard avec statistiques en temps réel
- ✅ Création de publications :
  - Texte
  - Image
  - Vidéo
  - Image + Texte
  - Vidéo + Texte
- ✅ Plusieurs publications le même jour
- ✅ Programmation :
  - **Une seule fois** (date + heure précises)
  - **Tous les jours** (heure fixe)
  - **Chaque semaine** (jours + heure)
- ✅ Calendrier mensuel des publications
- ✅ Modifier / Supprimer / Dupliquer une publication
- ✅ Publier maintenant
- ✅ Historique des publications (timeline)
- ✅ Statuts : `brouillon`, `programmée`, `publication…`, `publiée`, `échec`
- ✅ Notifications in-app en cas de succès ou d'erreur
- ✅ Connexion des comptes Facebook / WhatsApp
- ✅ Interface moderne et responsive (mobile + desktop)
- ✅ Footer sticky en bas de page

### Exemple : le « Lundi »

Créez 5 publications avec récurrence **hebdomadaire** (jour = Lundi) :

| Heure  | Type            |
|--------|-----------------|
| 08h00  | Texte           |
| 10h00  | Image + texte   |
| 14h00  | Vidéo + texte   |
| 18h00  | Image           |
| 21h00  | Texte           |

Elles apparaîtront dans le calendrier et se publieront **automatiquement** chaque lundi.

---

## 🛠️ Stack technique

| Domaine         | Technologie                                  |
|-----------------|----------------------------------------------|
| Framework       | **Next.js 16** (App Router)                  |
| Langage         | **TypeScript 5**                             |
| Style           | **Tailwind CSS 4** + **shadcn/ui**           |
| Base de données | **Prisma ORM** (SQLite dev / MySQL prod)     |
| Auth            | **NextAuth.js v4** (credentials + JWT)       |
| État client     | **Zustand** + **TanStack Query**             |
| Icons           | Lucide React                                 |
| Notifications   | Sonner (toasts)                              |

---

## 🚀 Installation en local (Windows + WampServer)

### Prérequis

1. **Node.js 18+** — <https://nodejs.org>
2. **WampServer** (pour MySQL + phpMyAdmin) — <https://www.wampserver.com>
3. **VS Code** — <https://code.visualstudio.com>
4. **Git** — <https://git-scm.com>

### Étape 1 — Cloner le projet

```bash
git clone https://github.com/VOTRE-UTILISATEUR/social-auto-post.git
cd social-auto-post
```

### Étape 2 — Installer les dépendances

```bash
npm install
```

### Étape 3 — Configurer MySQL via WampServer

1. Démarrez **WampServer** (icône verte dans la barre des tâches)
2. Ouvrez **phpMyAdmin** : <http://localhost/phpmyadmin>
3. Cliquez sur **« Nouvelle base de données »**
4. Nommez-la `social_auto_post`
5. Interclassement : `utf8mb4_unicode_ci`
6. Cliquez sur **Créer**

### Étape 4 — Configurer Prisma pour MySQL

Ouvrez `prisma/schema.prisma` et changez le provider (ligne ~12) :

```prisma
datasource db {
  provider = "mysql"   // ← était "sqlite"
  url      = env("DATABASE_URL")
}
```

### Étape 5 — Configurer les variables d'environnement

Copiez le template :

```bash
copy .env.example .env
```

Puis éditez `.env` :

```bash
# Remplacez la ligne DATABASE_URL par :
DATABASE_URL="mysql://root:@localhost:3306/social_auto_post"
#                             ↑↑↑  ↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑
#                          utilisateur  mot de passe (vide par défaut sur Wamp)

# Générez une clé secrète aléatoire pour NextAuth :
NEXTAUTH_SECRET="votre-cle-aleatoire-ici"

NEXTAUTH_URL="http://localhost:3000"
```

> 💡 Pour générer une clé secrète, dans Git Bash : `openssl rand -base64 32`

### Étape 6 — Créer les tables en base

```bash
npx prisma db push
```

Cette commande crée toutes les tables (`User`, `SocialAccount`, `Post`, `PostLog`, `Notification`) dans MySQL. Vous pouvez les vérifier dans phpMyAdmin.

### Étape 7 — Lancer le serveur de développement

```bash
npm run dev
```

Ouvrez <http://localhost:3000> dans votre navigateur. 🎉

---

## 🔌 Configurer de VRAIES publications (optionnel)

Par défaut, l'app fonctionne en **mode simulation** : le pipeline complet tourne (scheduling → dispatch → logs → notifications) mais n'envoie rien réellement. Idéal pour tester.

Pour publier **réellement**, renseignez vos credentials Meta dans `.env` (ou via l'UI « Comptes connectés ») :

### Facebook (Page)

1. Allez sur <https://developers.facebook.com>
2. Créez une app → ajoutez le produit **Facebook Login** + **Pages**
3. Récupérez un **Page Access Token** (longue durée)
4. Notez votre **Page ID**

```bash
FB_PAGE_ID=1234567890
FB_PAGE_ACCESS_TOKEN=EAAG...
```

📄 Doc : <https://developers.facebook.com/docs/pages-access-tokens>

### WhatsApp Business Cloud API

1. Allez sur <https://developers.facebook.com>
2. Créez une app business → ajoutez **WhatsApp**
3. Récupérez le **Phone Number ID** et le **Token système**

```bash
WHATSAPP_PHONE_NUMBER_ID=109234567890
WHATSAPP_TOKEN=EAAG...
```

📄 Doc : <https://developers.facebook.com/docs/whatsapp/cloud-api>

Dès que ces variables sont présentes, le mode simulation se désactive automatiquement.

---

## ⏰ Le scheduler (publication automatique)

En développement, un poller côté client appelle `/api/scheduler/tick` toutes les 30 secondes. Cet endpoint :

1. Trouve toutes les publications `scheduled` dont `scheduledAt ≤ maintenant`
2. Pour chacune, appelle la couche d'intégration (`src/lib/social/index.ts`)
3. Met à jour le statut (`published` ou `failed`)
4. Crée un log dans `PostLog`
5. Crée une notification (succès/échec)
6. Pour les publications récurrentes, calcule la prochaine occurrence

### En production

Configurez un **cron externe** qui appelle `POST /api/scheduler/tick` toutes les minutes :

- **cron-job.org** (gratuit, simple)
- **Vercel Cron** si déployé sur Vercel
- **systemd timer** sur un VPS
- **Task Scheduler** sur Windows

---

## 📁 Structure du projet

```
social-auto-post/
├── prisma/
│   └── schema.prisma              # Schéma de la base de données
├── public/
│   └── uploads/                   # Médias uploadés (git-ignoré)
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Layout racine (SessionProvider SSR)
│   │   ├── page.tsx               # SPA (auth gate + routing par vues)
│   │   ├── globals.css
│   │   └── api/
│   │       ├── auth/[...nextauth]/ # NextAuth (credentials + JWT)
│   │       ├── auth/register/      # Inscription (bcrypt)
│   │       ├── me/                 # Profil courant
│   │       ├── posts/              # CRUD publications
│   │       ├── posts/[id]/         # GET/PATCH/DELETE + ?action=publish
│   │       ├── posts/[id]/duplicate/
│   │       ├── scheduler/tick/     # ⭐ Traite les publications dues
│   │       ├── accounts/           # Comptes sociaux (CRUD)
│   │       ├── history/            # Logs de publication
│   │       ├── notifications/      # + marquer comme lu
│   │       ├── stats/              # Dashboard
│   │       └── upload/             # Upload médias
│   ├── components/
│   │   ├── auth/auth-screen.tsx    # Login / inscription
│   │   ├── layout/app-shell.tsx    # Sidebar + header + footer sticky
│   │   ├── providers/app-providers.tsx
│   │   └── views/                  # Dashboard, PostEditor, PostsList,
│   │                               # Calendar, History, Notifications, Accounts
│   └── lib/
│       ├── auth.ts                 # Config NextAuth
│       ├── db.ts                   # Client Prisma
│       ├── social/index.ts         # ⭐ Couche APIs officielles (FB + WA)
│       ├── types/index.ts          # Types + constantes partagées
│       ├── api-client.ts           # Wrapper fetch
│       └── store/app-store.ts      # Zustand (navigation SPA)
├── .env.example                    # Template des variables d'env
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🗄️ Modèle de données

```
User                Utilisateurs (email, passwordHash, name, timezone)
  │
  ├── SocialAccount   Comptes FB/WA connectés (provider, tokens, isConnected)
  │                   Architecture extensible : instagram, telegram
  │
  ├── Post            Publications (type, caption, mediaUrls, scheduledAt,
  │                   recurrence, recurrenceDays, recurrenceTime, status)
  │   ├── PostLog        Historique des tentatives (provider, status, message)
  │   └── Notification   Notification in-app (type, title, message, isRead)
  │
  └── Notification   Notifications hors post
```

---

## 🔒 Sécurité

- ✅ Mots de passe hachés avec **bcrypt** (10 rounds)
- ✅ Sessions **JWT** (pas de session en base)
- ✅ Validation des entrées avec **Zod**
- ✅ Chaque route API vérifie l'authentification (`requireUser()`)
- ✅ Isolation des données par `userId`
- ✅ `.env` et `db/` exclus du versioning
- ✅ APIs officielles uniquement (pas de scraping, pas de méthodes non officielles)

---

## ➕ Ajouter Instagram ou Telegram plus tard

L'architecture est déjà prête. Deux étapes :

### 1. Débloquer le provider dans `src/lib/types/index.ts`

```typescript
{ id: "instagram", label: "Instagram", color: "#E4405F", available: true, ... },
{ id: "telegram", label: "Telegram", color: "#229ED9", available: true, ... },
```

### 2. Implémenter l'adaptateur dans `src/lib/social/index.ts`

```typescript
async function publishToInstagram(p: SocialPayload): Promise<DispatchResult> {
  // Appel à l'API Graph officielle Instagram
  // POST /{ig-user-id}/media + /media_publish
}

async function publishToTelegram(p: SocialPayload): Promise<DispatchResult> {
  // Appel à l'API Bot officielle Telegram
  // POST https://api.telegram.org/bot{token}/sendMessage
}
```

Ajoutez ensuite les `case` correspondants dans `dispatchPost`. C'est tout — l'UI, le scheduler, les notifications fonctionnent déjà.

---

## 📜 Scripts disponibles

| Commande             | Description                                  |
|----------------------|----------------------------------------------|
| `npm run dev`        | Démarre le serveur de dev (port 3000)        |
| `npm run build`      | Build de production                          |
| `npm run start`      | Démarre le serveur de production             |
| `npm run lint`       | Vérifie la qualité du code (ESLint)          |
| `npx prisma db push` | Synchronise le schéma avec la base           |
| `npx prisma studio`  | Ouvre Prisma Studio (UI pour la base)        |
| `npx prisma generate`| Régénère le client Prisma                    |

---

## 🤝 Contribution

1. Forkez le projet
2. Créez une branche : `git checkout -b feature/ma-feature`
3. Commitez : `git commit -m "feat: ma feature"`
4. Poussez : `git push origin feature/ma-feature`
5. Ouvrez une Pull Request

---

## 📄 Licence

MIT — Utilisez librement pour vos projets personnels et commerciaux.

---

**Fait avec ❤️ — APIs officielles uniquement, zéro méthode non officielle.**
