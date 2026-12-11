# Intégration Frontend — Personne A

Ce dossier contient les modules prêts à importer dans le projet frontend (Next.js / React + TypeScript).

## 1. Fonctions de lecture et mesure (`frontend/lib/`)
- `getExpertises()`
- `getExpertise(slug)`
- `getRealisations(expertise?)`
- `getRealisation(slug)`
- `getReglagesPublics()`
- `getPreviewRealisation(slug, token)` / `getPreviewExpertise(slug, token)`
- `getSitemapSlugs()` (pour générer `sitemap.xml`)
- `suivre(type, cible)` (`'fiche_vue' | 'clic_whatsapp'`)

Variable d'environnement côté frontend :
```env
NEXT_PUBLIC_NEXUS_API_URL=https://api.votre-domaine.sn/api/v1
```

## 2. Composant `FormulaireDevis` (`frontend/components/devis/FormulaireDevis.tsx`)
Exemple d'utilisation sur la page Contact :
```tsx
import FormulaireDevis from '@/components/devis/FormulaireDevis';
import { getReglagesPublics } from '@/lib/api';

export default async function ContactPage() {
  const reglages = await getReglagesPublics();
  return (
    <main>
      <FormulaireDevis
        texteConfidentialite={reglages.site.texte_confidentialite}
      />
    </main>
  );
}
```
Le composant lit automatiquement `?prestation=<slug>` dans l'URL, gère la clé d'idempotence UUID, conserve la saisie en cas d'erreur et affiche la référence renvoyée par `POST /api/v1/devis/`.
