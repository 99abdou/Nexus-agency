import type { ChoixPrestation } from '../../lib/types';

export interface ImpressionPayload {
  support: string;
  format: string;
  quantite: string;
  finition: string;
}

export interface ObjetsTextilePayload {
  article: string;
  quantite: string;
  marquage: string;
}

export interface EvenementCampagnePayload {
  date: string;
  lieux: string;
  nombreSites: string;
}

export interface FormulaireDevisState {
  nom: string;
  prestation: ChoixPrestation | '';
  description: string;
  email: string;
  telephone: string;
  organisation: string;
  ville: string;
  echeance: string;
  budgetFcfa: string;
  impression: ImpressionPayload;
  objetsTextile: ObjetsTextilePayload;
  evenementCampagne: EvenementCampagnePayload;
  website: string; // Champ piège anti-spam (honeypot)
}

export const OPTIONS_PRESTATION: { value: ChoixPrestation; label: string }[] = [
  { value: 'conseil-campagnes-360', label: 'Conseil & campagnes 360°' },
  { value: 'creation-graphique-identite', label: 'Création graphique & identité' },
  { value: 'impression-edition', label: 'Impression & édition (Nexus One)' },
  { value: 'audiovisuel', label: 'Audiovisuel' },
  { value: 'objets-publicitaires-textile', label: 'Objets publicitaires & textile' },
  { value: 'evenementiel-stands-signaletique', label: 'Événementiel, stands & signalétique' },
  { value: 'plusieurs', label: 'Plusieurs prestations' },
];

export const OPTIONS_ECHEANCE_URGENCE: { value: string; label: string }[] = [
  { value: 'Très urgent (dans la journée)', label: 'Très urgent (dans la journée)' },
  { value: 'Urgent (sous 48h)', label: 'Urgent (sous 48h)' },
  { value: 'Sous 7 jours', label: 'Sous 7 jours' },
];

export const OPTIONS_ECHEANCE_DELAI: { value: string; label: string }[] = [
  { value: 'date_precise', label: 'Échéance précise (calendrier)' },
  { value: 'Sous 2 semaines', label: 'Sous 2 semaines' },
  { value: 'Sous 1 mois', label: 'Sous 1 mois' },
  { value: "Flexible / pas d'urgence", label: "Flexible / pas d'urgence" },
];

export function formaterDateEcheance(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [annee, mois, jour] = parts;
  return `Échéance le ${jour}/${mois}/${annee}`;
}

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RE_PHONE_ALLOWED = /^[+\d\s().-]+$/;

export function afficherImpression(prestation: string): boolean {
  return prestation === 'impression-edition' || prestation === 'plusieurs';
}

export function afficherObjetsTextile(prestation: string): boolean {
  return prestation === 'objets-publicitaires-textile' || prestation === 'plusieurs';
}

export function afficherEvenementCampagne(prestation: string): boolean {
  return (
    prestation === 'evenementiel-stands-signaletique' ||
    prestation === 'conseil-campagnes-360' ||
    prestation === 'plusieurs'
  );
}

function validerEntierOptionnel(val: string, label: string): string | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) {
    return `Le champ ${label} doit être un entier positif.`;
  }
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n < 1) {
    return `Le champ ${label} doit être supérieur à 0.`;
  }
  return null;
}

export function validerFormulaireDevis(state: FormulaireDevisState): Record<string, string> {
  const erreurs: Record<string, string> = {};

  if (!state.nom.trim()) {
    erreurs.nom = 'Le nom est obligatoire.';
  } else if (state.nom.trim().length > 150) {
    erreurs.nom = 'Le nom ne doit pas dépasser 150 caractères.';
  }

  const choixValides = new Set(OPTIONS_PRESTATION.map((o) => o.value));
  if (!state.prestation || !choixValides.has(state.prestation as ChoixPrestation)) {
    erreurs.prestation = 'Veuillez sélectionner une prestation.';
  }

  if (!state.description.trim()) {
    erreurs.description = 'La description du besoin est obligatoire.';
  } else if (state.description.trim().length > 5000) {
    erreurs.description = 'La description ne doit pas dépasser 5000 caractères.';
  }

  const email = state.email.trim();
  const telephone = state.telephone.trim();

  if (!email && !telephone) {
    const msg = 'Veuillez renseigner au moins un e-mail ou un numéro de téléphone.';
    erreurs.email = msg;
    erreurs.telephone = msg;
  } else {
    if (email && !RE_EMAIL.test(email)) {
      erreurs.email = "Le format de l'adresse e-mail est invalide.";
    }
    if (telephone) {
      if (!RE_PHONE_ALLOWED.test(telephone)) {
        erreurs.telephone = 'Le format du numéro de téléphone est invalide.';
      } else {
        const nbChiffres = telephone.replace(/\D/g, '').length;
        if (nbChiffres < 7 || nbChiffres > 15) {
          erreurs.telephone = 'Le numéro de téléphone doit contenir entre 7 et 15 chiffres.';
        }
      }
    }
  }

  if (state.budgetFcfa.trim()) {
    const errBudget = validerEntierOptionnel(state.budgetFcfa, 'budget en FCFA');
    if (errBudget) erreurs.budgetFcfa = errBudget;
  }

  if (afficherImpression(state.prestation)) {
    const errQ = validerEntierOptionnel(state.impression.quantite, 'quantité');
    if (errQ) erreurs['impression.quantite'] = errQ;
  }

  if (afficherObjetsTextile(state.prestation)) {
    const errQ = validerEntierOptionnel(state.objetsTextile.quantite, 'quantité');
    if (errQ) erreurs['objetsTextile.quantite'] = errQ;
  }

  if (afficherEvenementCampagne(state.prestation)) {
    const errSites = validerEntierOptionnel(state.evenementCampagne.nombreSites, 'nombre de sites');
    if (errSites) erreurs['evenementCampagne.nombreSites'] = errSites;
  }

  return erreurs;
}

export function construirePayloadApi(
  state: FormulaireDevisState,
  idempotencyKey: string,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    nom: state.nom.trim(),
    prestation: state.prestation,
    description: state.description.trim(),
    email: state.email.trim(),
    telephone: state.telephone.trim(),
    organisation: state.organisation.trim(),
    ville: state.ville.trim(),
    echeance: state.echeance.trim(),
    budgetFcfa: state.budgetFcfa.trim() ? Number(state.budgetFcfa.trim()) : null,
    idempotencyKey,
    website: state.website,
  };

  if (afficherImpression(state.prestation)) {
    payload.impression = {
      support: state.impression.support.trim(),
      format: state.impression.format.trim(),
      quantite: state.impression.quantite.trim() || null,
      finition: state.impression.finition.trim(),
    };
  }

  if (afficherObjetsTextile(state.prestation)) {
    payload.objetsTextile = {
      article: state.objetsTextile.article.trim(),
      quantite: state.objetsTextile.quantite.trim() || null,
      marquage: state.objetsTextile.marquage.trim(),
    };
  }

  if (afficherEvenementCampagne(state.prestation)) {
    payload.evenementCampagne = {
      date: state.evenementCampagne.date.trim(),
      lieux: state.evenementCampagne.lieux.trim(),
      nombreSites: state.evenementCampagne.nombreSites.trim() || null,
    };
  }

  return payload;
}
