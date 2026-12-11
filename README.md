# NEXUS Agency — Mono-repo

Dépôt unique regroupant le backend **Django + PostgreSQL** et l'espace **Frontend** destiné au site vitrine (Personne A).

## Structure du mono-repo

```text
.
├── backend/              # Backend Django 5.1 + DRF + JWT + PostgreSQL
│   ├── api/v1/           # Endpoints REST (public, devis, mesure, auth, stats)
│   ├── apps/             # Modèles métier (users, media_library, expertises, realisations, demandes, evenements, site_settings)
│   ├── lib/              # Services isolés (e-mail, anti-spam, référence, prévisualisation)
│   ├── nexus/            # Configuration Django (dev / staging / prod)
│   ├── scripts/          # Seed, export JSON, sauvegarde chiffrée, restauration
│   ├── tests/            # Suite de tests automatisés
│   ├── .env.example      # Variables d'environnement sans secrets
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/             # Espace Frontend (Personne A — Next.js / React)
│   ├── components/devis/ # Composant FormulaireDevis + validation + CSS responsive
│   ├── lib/              # Client API TypeScript (getExpertises, getRealisations, suivre, etc.)
│   ├── .env.example      # URL de l'API backend
│   └── README.md
│
└── docs/                 # Documentation technique, exploitation, licences et guide admin
```

## Démarrer le backend en local

```zsh
cd backend
source .venv/bin/activate
python manage.py migrate
python manage.py runserver
```

- Administration Django : `http://127.0.0.1:8000/admin/`
- API REST : `http://127.0.0.1:8000/api/v1/`

## Lancer les tests backend

```zsh
cd backend
source .venv/bin/activate
python manage.py test tests -v 2
```

## Intégrer le frontend (Personne A)

Voir [`frontend/README.md`](frontend/README.md) et [`frontend/components/devis/README.md`](frontend/components/devis/README.md).
