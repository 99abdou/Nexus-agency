# Options d'hébergement, e-mail et stockage persistant

> [!IMPORTANT]
> **Décisions en attente de validation par NEXUS Agency** (`À VALIDER PAR NEXUS`).
> Le code backend isole ces trois briques par configuration d'environnement (`.env`) afin de ne dépendre d'aucun fournisseur unique.

---

## 1. Hébergeur (Django + PostgreSQL)

| Option | Coût mensuel estimé | Avantages | Limites |
|---|---|---|---|
| **Railway** *(Recommandé pour simplicité)* | ~5 à 10 USD / mois (selon consommation) | PostgreSQL managé inclus, déploiement Git automatique, threads arrière-plan conservés, volume persistant possible | Coût variable au-delà du forfait de base |
| **Render** | Web ~7 USD/mois + PostgreSQL ~7 USD/mois (~14 USD/mois ; offre gratuite limitée qui s'endort) | PostgreSQL managé, disque persistant en option payante, interface simple | L'offre gratuite met l'instance en veille (à éviter en prod) |
| **VPS Hetzner / OVH / DigitalOcean** | ~4 à 6 EUR / mois (+ ~1 à 2 EUR pour snapshots) | Coût fixe très bas, disque persistant natif, contrôle complet de `cron` pour les sauvegardes | Demande une administration système (Nginx, TLS Let's Encrypt, systemd) |

**Séparation des environnements :** prévoir 3 environnements distincts (`dev`, `préproduction`, `production`) avec bases PostgreSQL et `DJANGO_SECRET_KEY` séparées.

---

## 2. Service d'e-mail transactionnel

Module isolé dans [`backend/lib/email_service.py`](file:///Users/santos/Desktop/nexus-backend/backend/lib/email_service.py), sélectionnable par `EMAIL_PROVIDER` (`django`, `brevo`, `resend`).

| Fournisseur | Coût | Quota gratuit | Points clés |
|---|---|---|---|
| **Brevo** *(Recommandé)* | Gratuit jusqu'à 300 e-mails/jour ; puis ~19 EUR/mois | 300 e-mails / jour | Serveurs européens, API HTTP simple (`EMAIL_PROVIDER=brevo`), bonne délivrabilité |
| **Resend** | Gratuit jusqu'à 100 e-mails/jour (3 000/mois) ; puis 20 USD/mois | 100 e-mails / jour | API moderne (`EMAIL_PROVIDER=resend`), mise en place rapide avec domaine vérifié |
| **Postmark** | ~15 USD / mois (10 000 e-mails) | Essai 100 e-mails/mois | Référence pour les e-mails transactionnels critiques (via SMTP `EMAIL_PROVIDER=django`) |
| **SMTP Gmail / Workspace** | Inclus si Google Workspace (~6-12 USD/utilisateur/mois) | 500 e-mails / jour | Moins adapté au transactionnel pur ; nécessite mot de passe d'application |

---

## 3. Stockage persistant des images (`media/`)

Ne jamais stocker les images sur un disque éphémère (ex. système de fichiers temporaire d'un conteneur sans volume).

| Option | Coût mensuel estimé | Cas d'usage |
|---|---|---|
| **Cloudflare R2** *(Recommandé si PaaS type Railway/Render)* | 0 USD jusqu'à 10 Go stockés, trafic sortant gratuit | Stockage objet compatible S3, durable et quasi gratuit |
| **Amazon S3 / Scaleway Object Storage** | ~0,01 à 0,023 EUR / Go / mois | Standard industriel, réplication multi-zones |
| **Volume persistant / Disque VPS** | Inclus dans VPS ou ~0,25 USD / Go sur PaaS | Simple si hébergement mono-serveur avec sauvegarde quotidienne `scripts/backup.sh` |
