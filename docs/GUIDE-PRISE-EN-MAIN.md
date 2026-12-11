# Guide de prise en main — Administration NEXUS Agency

Interface d'administration : `https://<votre-domaine>/admin/` (intégralement en français).

> **Important :** Les comptes sont nominatifs et créés uniquement par un **Administrateur** (aucune inscription publique).

---

## 1. Les 3 rôles et leurs droits

| Rôle | Ce qu'il peut faire | Ce qui lui est bloqué |
|---|---|---|
| **Administrateur (`admin`)** | Tout gérer : comptes et rôles, réglages du site, expertises, réalisations, médias, lecture et suppression des demandes, relance des notifications, statistiques | — |
| **Éditeur (`editeur`)** | Créer, recadrer et légender des médias ; créer/modifier/prévisualiser/publier des expertises et réalisations ; éditer Accueil et Agence | Demandes de devis, statistiques, comptes utilisateurs, réglage site |
| **Commercial (`commercial`)** | Consulter les demandes de devis, consulter le tableau des statistiques mensuelles, lire les contenus publiés | Modifier ou supprimer quoi que ce soit, voir les brouillons, gérer les comptes ou le réglage site |

---

## 2. Publier une réalisation (Éditeur / Admin)

1. Allez dans **Médiathèque → Médias → Ajouter** pour téléverser les images.
   - Renseignez toujours le **texte alternatif** (obligatoire pour l'accessibilité).
   - Ajustez si besoin le **point focal** (`0.0` à `1.0`) et les coordonnées de **recadrage** (X, Y, largeur, hauteur en pixels).
2. Allez dans **Réalisations → Ajouter une réalisation**.
   - Sélectionnez une ou plusieurs **Expertises**.
   - Remplissez le contexte, la mission de NEXUS, les livrables et les crédits.
   - Ajoutez les **Visuels** (avec leur légende) et éventuellement des **Vidéos** (une **image fixe** est obligatoire pour chaque vidéo).
   - **Règle client :** si le champ **Client** est rempli, vous devez impérativement cocher **Autorisation de citer le client** pour pouvoir passer le statut à **Publié** (sinon le serveur bloque l'enregistrement).
3. Utilisez le lien **Prévisualisation brouillon** dans la fiche pour partager un aperçu sécurisé avant publication.

---

## 3. Gérer les demandes de devis et alertes (Commercial / Admin)

- Allez dans **Demandes de devis** : chaque soumission possède une référence unique (`NX-AAAA-XXXXXX`).
- **Alertes e-mail :** si un bandeau d'avertissement orange/rouge signale des notifications en **Échec** ou **En attente prolongée (> 5 min)** :
  1. Un administrateur coche les demandes concernées.
  2. Choisit l'action **« Relancer l'envoi de notification e-mail »** puis clique sur **Exécuter**.
- **Suppression :** seul un administrateur peut supprimer une demande (avec écran de confirmation Django Admin).

---

## 4. Consulter les statistiques mensuelles

- Rendez-vous sur `/admin/statistiques/` (ou via le bouton **« Voir le tableau mensuel (Africa/Dakar) »** dans **Événements de mesure**).
- Les indicateurs sont regroupés par mois sur le fuseau `Africa/Dakar` et séparés :
  - Vues fiches expertises
  - Vues fiches réalisations
  - Demandes confirmées
  - Clics WhatsApp *(Rappel affiché : un clic WhatsApp ne prouve pas qu'une conversation a commencé)*.
- Par défaut, la mesure est **désactivée** dans **Réglages du site → Réglage site** (`mesure_activee = False`). Activez-la uniquement après validation.
