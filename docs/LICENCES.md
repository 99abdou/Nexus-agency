# Liste des licences — NEXUS Agency Backend

Toutes les bibliothèques retenues utilisent des licences open-source permissives (BSD, MIT, HPND, LGPL-3 en liaison dynamique). Aucune dépendance copyleft forte (GPL/AGPL) n'est présente.

## Dépendances Backend (Python / `requirements.txt`)

| Paquet | Version figée | Rôle | Licence |
|---|---|---|---|
| `Django` | 5.1.4 | Framework web, ORM, Admin, Sécurité | BSD-3-Clause |
| `djangorestframework` | 3.15.2 | API REST et sérialisation | BSD-3-Clause |
| `djangorestframework-simplejwt` | 5.4.0 | Authentification API JWT (Bearer) | MIT |
| `PyJWT` | 2.15.1 | Encodage/décodage JWT | MIT |
| `psycopg` / `psycopg-binary` | 3.3.9 | Pilote PostgreSQL | LGPL-3.0 |
| `django-environ` | 0.11.2 | Gestion des variables d'environnement | MIT |
| `django-cors-headers` | 4.6.0 | En-têtes CORS | MIT |
| `django-filter` | 24.3 | Filtrage des requêtes API | BSD-3-Clause |
| `Pillow` | 11.1.0 | Traitement et recadrage d'images | HPND (MIT-like) |
| `gunicorn` | 22.0.0 | Serveur WSGI de production | MIT |
| `asgiref` | 3.13.0 | Interface ASGI (dépendance Django) | BSD-3-Clause |
| `sqlparse` | 0.6.1 | Analyseur SQL (dépendance Django) | BSD-3-Clause |
| `packaging` | 26.4 | Utilitaires de version (dépendance gunicorn) | Apache-2.0 / BSD-2-Clause |

## Dépendances Frontend (`frontend/package.json`)

| Paquet | Version | Rôle | Licence |
|---|---|---|---|
| `react` / `react-dom` | ^18.3.1 | Bibliothèque UI | MIT |
| `react-router-dom` | ^6.28.0 | Routage client & gardes d'accès | MIT |
| `lucide-react` | ^0.469.0 | Icônes vectorielles | ISC |
| `vite` | ^6.0.6 | Bundler et serveur de dev | MIT |
| `@vitejs/plugin-react` | ^4.3.4 | Plugin React pour Vite | MIT |
| `typescript` | ^5.6.3 | Typage statique | Apache-2.0 |
| `frontend/components/devis/*`, `frontend/lib/*` | — | Contrat formulaire et client API | Code propriétaire NEXUS Agency |

## Export des données pour quitter l'outil (portabilité)

Pour migrer hors de ce backend à tout moment sans perte :
1. **Export JSON structuré des contenus** :
   ```bash
   python scripts/export_data.py --output exports/contenus_nexus.json
   ```
   Ajoutez `--include-leads` uniquement si vous devez également exporter les demandes de devis (données personnelles).
2. **Export SQL brut PostgreSQL** :
   ```bash
   pg_dump "$DATABASE_URL" --no-owner --no-acl -F p -f export_complet.sql
   ```
3. **Export des images originales et recadrées** :
   Copier le dossier `media/` (ou synchroniser le bucket S3/R2 configuré).
