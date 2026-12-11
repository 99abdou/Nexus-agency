# Frontend React + Vite — NEXUS Agency

Squelette React + Vite + TypeScript prêt pour recevoir ton design, avec toutes les dépendances installées, le routage complet (public, client, administration par rôle) et les clients API déjà branchés sur le backend Django.

## Démarrer le frontend

> **Prérequis Node.js :** utiliser Node 22+ (installé via nvm : `v22.14.0`).

```zsh
cd /Users/santos/Desktop/nexus-backend/frontend
export PATH="/Users/santos/.nvm/versions/node/v22.14.0/bin:$PATH"
npm run dev
```

Application servie sur `http://localhost:5173`.

Build de vérification :
```zsh
npm run build
```

## Pages créées (coquilles vides sans design)

### Public & Client (`src/pages/`)
- `/` (`HomePage`), `/expertises` (`ExpertisesPage`), `/expertises/:slug` (`ExpertiseDetailPage`)
- `/realisations` (`RealisationsPage`), `/realisations/:slug` (`RealisationDetailPage`)
- `/contact` et `/devis` (`DevisPage`)
- `/connexion` (`ClientLoginPage`), `/inscription` (`ClientRegisterPage`), `/mon-espace` (`MonEspacePage`)
- `/preview/:type/:slug` (`PreviewPage`)

### Administration (`src/pages/admin/`, protégées par rôle JWT)
- `/admin/login` (`AdminLoginPage`)
- `/admin` (`AdminDashboardPage` — `admin`, `editeur`, `commercial`)
- `/admin/demandes` (`AdminDemandesPage` — `admin`, `commercial`)
- `/admin/statistiques` (`AdminStatistiquesPage` — `admin`, `commercial`)
- `/admin/realisations` (`AdminRealisationsPage` — `admin`, `editeur`, `commercial`)
- `/admin/expertises` (`AdminExpertisesPage` — `admin`, `editeur`, `commercial`)
- `/admin/medias` (`AdminMediasPage` — `admin`, `editeur`, `commercial`)
- `/admin/reglages` (`AdminReglagesPage` — `admin`, `editeur`)
- `/admin/utilisateurs` (`AdminUsersPage` — `admin`)

## Clients API & Helpers prêts à l'emploi
- [`lib/api.ts`](lib/api.ts) : `getExpertises`, `getExpertise`, `getRealisations`, `getRealisation`, `getReglagesPublics`, `getPreviewRealisation`, `getPreviewExpertise`, `getSitemapSlugs`
- [`lib/suivre.ts`](lib/suivre.ts) : `suivre(type, cible)`
- [`components/devis/FormulaireDevis.tsx`](components/devis/FormulaireDevis.tsx) + [`components/devis/validation.ts`](components/devis/validation.ts)
- [`src/lib/auth.ts`](src/lib/auth.ts) : `registerClient`, `loginClient`, `loginAdmin`, `refreshAccessToken`, `getMesDemandes`
- [`src/lib/adminApi.ts`](src/lib/adminApi.ts) : CRUD complet `/api/v1/admin/*` et `/api/v1/statistiques/`
