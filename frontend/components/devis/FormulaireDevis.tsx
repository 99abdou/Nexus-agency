'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChoixPrestation } from '../../lib/types';
import { getApiBaseUrl } from '../../lib/config';
import {
  OPTIONS_ECHEANCE_DELAI,
  OPTIONS_ECHEANCE_URGENCE,
  OPTIONS_PRESTATION,
  afficherEvenementCampagne,
  afficherImpression,
  afficherObjetsTextile,
  construirePayloadApi,
  formaterDateEcheance,
  validerFormulaireDevis,
  type FormulaireDevisState,
} from './validation';
import './FormulaireDevis.css';

export interface FormulaireDevisProps {
  /** Prestation présélectionnée (sinon lecture automatique de ?prestation=<slug>) */
  prestationInitiale?: ChoixPrestation | '';
  /** URL de l'endpoint backend (défaut : VITE_NEXUS_API_URL + /devis/) */
  apiUrl?: string;
  /** Texte d'information sur l'usage des données (depuis getReglagesPublics().site.texte_confidentialite) */
  texteConfidentialite?: string;
  /** Token JWT optionnel si un client connecté soumet un devis */
  accessToken?: string | null;
  /** Active la simulation locale sans appel réseau (mode prototype UI) */
  demoMode?: boolean;
  /** Préremplit le formulaire avec un exemple réaliste si demandé */
  exemplePreRempli?: boolean;
  /** Callback appelé après confirmation réussie avec la référence serveur */
  onSuccess?: (reference: string) => void;
}

function genererUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const INITIAL_STATE: FormulaireDevisState = {
  nom: '',
  prestation: '',
  description: '',
  email: '',
  telephone: '',
  organisation: '',
  ville: '',
  echeance: '',
  budgetFcfa: '',
  impression: { support: '', format: '', quantite: '', finition: '' },
  objetsTextile: { article: '', quantite: '', marquage: '' },
  evenementCampagne: { date: '', lieux: '', nombreSites: '' },
  website: '',
};

export function FormulaireDevis({
  prestationInitiale = '',
  apiUrl,
  texteConfidentialite = 'À VALIDER PAR NEXUS',
  accessToken = null,
  demoMode = false,
  exemplePreRempli = false,
  onSuccess,
}: FormulaireDevisProps) {
  const [formState, setFormState] = useState<FormulaireDevisState>(() => ({
    ...INITIAL_STATE,
    prestation: prestationInitiale,
  }));
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreurGlobale, setErreurGlobale] = useState<string>('');
  const [enCours, setEnCours] = useState<boolean>(false);
  const [referenceConfirmee, setReferenceConfirmee] = useState<string | null>(null);
  const [modeEcheance, setModeEcheance] = useState<string>('');
  const [dateEcheance, setDateEcheance] = useState<string>('');

  const dateMinAujourdhui = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // Clé d'idempotence conservée entre deux tentatives identiques, renouvelée si le contenu change
  const idempotencyKeyRef = useRef<string>(genererUuidV4());
  const lastSubmittedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (exemplePreRempli) {
      setFormState({
        ...INITIAL_STATE,
        nom: 'Aminata Diop',
        prestation: 'impression-edition',
        email: 'a.diop@institution-demo.sn',
        telephone: '+221 77 450 12 89',
        organisation: 'Fondation Horizon',
        ville: 'Thiès',
        echeance: 'Sous 7 jours',
        budgetFcfa: '850000',
        description:
          'Impression de 500 brochures institutionnelles format A5 avec pelliculage mat et livraison sur notre antenne de Thiès.',
        impression: {
          support: 'Papier couché 170g / couverture 300g',
          format: 'A5 (148 × 210 mm)',
          quantite: '500',
          finition: 'Pelliculage mat + dos agrafé',
        },
      });
      setModeEcheance('Sous 7 jours');
      setDateEcheance('');
      return;
    }
    if (prestationInitiale) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramPrestation = params.get('prestation');
    if (
      paramPrestation &&
      OPTIONS_PRESTATION.some((o) => o.value === paramPrestation)
    ) {
      setFormState((prev) => ({
        ...prev,
        prestation: paramPrestation as ChoixPrestation,
      }));
    }
  }, [prestationInitiale, exemplePreRempli]);

  const endpoint = useMemo(() => {
    if (apiUrl) return apiUrl;
    return `${getApiBaseUrl()}/devis/`;
  }, [apiUrl]);

  const mettreAJourChamp = <K extends keyof FormulaireDevisState>(
    champ: K,
    valeur: FormulaireDevisState[K],
  ) => {
    setFormState((prev) => ({ ...prev, [champ]: valeur }));
    setErreurs((prev) => {
      if (!prev[champ]) return prev;
      const copie = { ...prev };
      delete copie[champ];
      return copie;
    });
    setErreurGlobale('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enCours) return;

    setErreurGlobale('');
    const erreursClient = validerFormulaireDevis(formState);
    if (modeEcheance === 'date_precise' && !dateEcheance) {
      erreursClient.echeance = "Veuillez sélectionner une date d'échéance.";
    }
    if (Object.keys(erreursClient).length > 0) {
      setErreurs(erreursClient);
      setModeEcheance('Sous 7 jours');
      setDateEcheance('');
      return;
    }

    const signatureActuelle = JSON.stringify(formState);
    if (
      lastSubmittedSignatureRef.current !== null &&
      lastSubmittedSignatureRef.current !== signatureActuelle
    ) {
      idempotencyKeyRef.current = genererUuidV4();
    }
    lastSubmittedSignatureRef.current = signatureActuelle;

    const payload = construirePayloadApi(formState, idempotencyKeyRef.current);
    setEnCours(true);

    if (demoMode) {
      await new Promise((resolve) => window.setTimeout(resolve, 420));
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const ref = `NX-2026-${suffix}`;
      setReferenceConfirmee(ref);
      setErreurs({});
      setEnCours(false);
      onSuccess?.(ref);
      setModeEcheance('Sous 7 jours');
      setDateEcheance('');
      return;
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 201 || response.status === 200) {
        const ref = String(data.reference || '');
        setReferenceConfirmee(ref);
        setErreurs({});
        onSuccess?.(ref);
        return;
      }

      if (response.status === 422 && data?.erreurs) {
        setErreurs(data.erreurs);
        return;
      }

      if (response.status === 409) {
        idempotencyKeyRef.current = genererUuidV4();
        setErreurGlobale(
          data?.detail || "Le contenu a changé ; veuillez renvoyer le formulaire.",
        );
        return;
      }

      if (response.status === 429) {
        setErreurGlobale(
          data?.detail || 'Trop de tentatives. Veuillez réessayer dans quelques minutes.',
        );
        return;
      }

      setErreurGlobale(
        data?.detail || "Une erreur est survenue lors de l'envoi. Votre saisie a été conservée.",
      );
    } catch {
      setErreurGlobale(
        'Connexion impossible au serveur. Votre saisie est conservée, vous pouvez réessayer.',
      );
    } finally {
      setEnCours(false);
    }
  };

  if (referenceConfirmee) {
    return (
      <div className="nexus-devis-form nexus-devis-confirmation" role="status" aria-live="polite">
        <span className="nexus-devis-badge">
          {demoMode ? 'Simulation locale enregistrée' : 'Demande confirmée'}
        </span>
        <h2>Demande de devis enregistrée</h2>
        <p>
          Merci{formState.nom ? ` ${formState.nom}` : ''}. Votre brief a bien été structuré sous la
          référence :{' '}
          <strong className="nexus-devis-ref">{referenceConfirmee}</strong>
        </p>
        {demoMode && (
          <p className="nexus-devis-demo-note">
            Mode Prototype UI : aucune requête réseau n’a été envoyée vers le backend. Lorsque les
            endpoints seront branchés, ce formulaire transmettra directement votre dossier à
            l’équipe commerciale.
          </p>
        )}
        <button
          type="button"
          className="nexus-devis-reset"
          onClick={() => {
            setReferenceConfirmee(null);
            setModeEcheance('');
            setDateEcheance('');
            setFormState({ ...INITIAL_STATE, prestation: prestationInitiale });
          }}
        >
          Préparer une autre demande
        </button>
      </div>
    );
  }

  return (
    <form className="nexus-devis-form" onSubmit={handleSubmit} noValidate>
      {/* Champ piège anti-spam masqué aux lecteurs d'écran et à la navigation clavier */}
      <div className="nexus-devis-honeypot" aria-hidden="true">
        <label htmlFor="nexus-website">Site web</label>
        <input
          id="nexus-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={formState.website}
          onChange={(e) => mettreAJourChamp('website', e.target.value)}
        />
      </div>

      <div className="nexus-devis-grid nexus-devis-grid-2">
        <div className="nexus-devis-field">
          <label htmlFor="nexus-nom">Nom complet *</label>
          <input
            id="nexus-nom"
            name="nom"
            type="text"
            required
            aria-invalid={Boolean(erreurs.nom)}
            aria-describedby={erreurs.nom ? 'err-nom' : undefined}
            value={formState.nom}
            onChange={(e) => mettreAJourChamp('nom', e.target.value)}
          />
          {erreurs.nom && (
            <p id="err-nom" className="nexus-devis-error" role="alert">
              {erreurs.nom}
            </p>
          )}
        </div>

        <div className="nexus-devis-field">
          <label htmlFor="nexus-prestation">Prestation souhaitée *</label>
          <select
            id="nexus-prestation"
            name="prestation"
            required
            aria-invalid={Boolean(erreurs.prestation)}
            aria-describedby={erreurs.prestation ? 'err-prestation' : undefined}
            value={formState.prestation}
            onChange={(e) =>
              mettreAJourChamp('prestation', e.target.value as ChoixPrestation | '')
            }
          >
            <option value="">-- Choisissez une prestation --</option>
            {OPTIONS_PRESTATION.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {erreurs.prestation && (
            <p id="err-prestation" className="nexus-devis-error" role="alert">
              {erreurs.prestation}
            </p>
          )}
        </div>
      </div>

      <div className="nexus-devis-grid nexus-devis-grid-2" style={{ marginTop: '1rem' }}>
        <div className="nexus-devis-field">
          <label htmlFor="nexus-email">Adresse e-mail (e-mail ou téléphone requis)</label>
          <input
            id="nexus-email"
            name="email"
            type="email"
            aria-invalid={Boolean(erreurs.email)}
            aria-describedby={erreurs.email ? 'err-email' : undefined}
            value={formState.email}
            onChange={(e) => {
              mettreAJourChamp('email', e.target.value);
              setErreurs((prev) => {
                const c = { ...prev };
                delete c.telephone;
                return c;
              });
            }}
          />
          {erreurs.email && (
            <p id="err-email" className="nexus-devis-error" role="alert">
              {erreurs.email}
            </p>
          )}
        </div>

        <div className="nexus-devis-field">
          <label htmlFor="nexus-telephone">Téléphone (e-mail ou téléphone requis)</label>
          <input
            id="nexus-telephone"
            name="telephone"
            type="tel"
            aria-invalid={Boolean(erreurs.telephone)}
            aria-describedby={erreurs.telephone ? 'err-telephone' : undefined}
            value={formState.telephone}
            onChange={(e) => {
              mettreAJourChamp('telephone', e.target.value);
              setErreurs((prev) => {
                const c = { ...prev };
                delete c.email;
                return c;
              });
            }}
          />
          {erreurs.telephone && (
            <p id="err-telephone" className="nexus-devis-error" role="alert">
              {erreurs.telephone}
            </p>
          )}
        </div>
      </div>

      <div className="nexus-devis-grid nexus-devis-grid-2" style={{ marginTop: '1rem' }}>
        <div className="nexus-devis-field">
          <label htmlFor="nexus-organisation">Organisation / Entreprise</label>
          <input
            id="nexus-organisation"
            name="organisation"
            type="text"
            value={formState.organisation}
            onChange={(e) => mettreAJourChamp('organisation', e.target.value)}
          />
        </div>

        <div className="nexus-devis-field">
          <label htmlFor="nexus-ville">Ville</label>
          <input
            id="nexus-ville"
            name="ville"
            type="text"
            value={formState.ville}
            onChange={(e) => mettreAJourChamp('ville', e.target.value)}
          />
        </div>
      </div>

      <div className="nexus-devis-grid nexus-devis-grid-2" style={{ marginTop: '1rem' }}>
        <div className="nexus-devis-field">
          <label htmlFor="nexus-echeance">Échéance / Urgence</label>
          <select
            id="nexus-echeance"
            name="echeanceMode"
            aria-invalid={Boolean(erreurs.echeance)}
            aria-describedby={erreurs.echeance ? 'err-echeance' : undefined}
            value={modeEcheance}
            onChange={(e) => {
              const val = e.target.value;
              setModeEcheance(val);
              if (val === 'date_precise') {
                mettreAJourChamp(
                  'echeance',
                  dateEcheance ? formaterDateEcheance(dateEcheance) : '',
                );
              } else {
                setDateEcheance('');
                mettreAJourChamp('echeance', val);
              }
            }}
          >
            <option value="">-- Choisissez une urgence ou une échéance --</option>
            <optgroup label="Urgence">
              {OPTIONS_ECHEANCE_URGENCE.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Échéance / Délai">
              {OPTIONS_ECHEANCE_DELAI.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          </select>

          {modeEcheance === 'date_precise' && (
            <div style={{ marginTop: '0.55rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label htmlFor="nexus-echeance-date">Date d&apos;échéance souhaitée *</label>
              <input
                id="nexus-echeance-date"
                name="echeanceDate"
                type="date"
                min={dateMinAujourdhui}
                required
                aria-invalid={Boolean(erreurs.echeance)}
                aria-describedby={erreurs.echeance ? 'err-echeance' : undefined}
                value={dateEcheance}
                onChange={(e) => {
                  const dateVal = e.target.value;
                  setDateEcheance(dateVal);
                  mettreAJourChamp(
                    'echeance',
                    dateVal ? formaterDateEcheance(dateVal) : '',
                  );
                }}
              />
            </div>
          )}

          {erreurs.echeance && (
            <p id="err-echeance" className="nexus-devis-error" role="alert">
              {erreurs.echeance}
            </p>
          )}
        </div>

        <div className="nexus-devis-field">
          <label htmlFor="nexus-budget">Budget estimatif (FCFA)</label>
          <input
            id="nexus-budget"
            name="budgetFcfa"
            type="number"
            min={1}
            step={1}
            aria-invalid={Boolean(erreurs.budgetFcfa)}
            aria-describedby={erreurs.budgetFcfa ? 'err-budget' : undefined}
            value={formState.budgetFcfa}
            onChange={(e) => mettreAJourChamp('budgetFcfa', e.target.value)}
          />
          {erreurs.budgetFcfa && (
            <p id="err-budget" className="nexus-devis-error" role="alert">
              {erreurs.budgetFcfa}
            </p>
          )}
        </div>
      </div>

      <div className="nexus-devis-field" style={{ marginTop: '1rem' }}>
        <label htmlFor="nexus-description">Description de votre besoin *</label>
        <textarea
          id="nexus-description"
          name="description"
          rows={5}
          required
          aria-invalid={Boolean(erreurs.description)}
          aria-describedby={erreurs.description ? 'err-description' : undefined}
          value={formState.description}
          onChange={(e) => mettreAJourChamp('description', e.target.value)}
        />
        {erreurs.description && (
          <p id="err-description" className="nexus-devis-error" role="alert">
            {erreurs.description}
          </p>
        )}
      </div>

      {afficherImpression(formState.prestation) && (
        <fieldset className="nexus-devis-fieldset">
          <legend>Précisions impression (Nexus One)</legend>
          <div className="nexus-devis-grid nexus-devis-grid-2">
            <div className="nexus-devis-field">
              <label htmlFor="imp-support">Support</label>
              <input
                id="imp-support"
                type="text"
                value={formState.impression.support}
                onChange={(e) =>
                  mettreAJourChamp('impression', {
                    ...formState.impression,
                    support: e.target.value,
                  })
                }
              />
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="imp-format">Format</label>
              <input
                id="imp-format"
                type="text"
                value={formState.impression.format}
                onChange={(e) =>
                  mettreAJourChamp('impression', {
                    ...formState.impression,
                    format: e.target.value,
                  })
                }
              />
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="imp-quantite">Quantité</label>
              <input
                id="imp-quantite"
                type="number"
                min={1}
                aria-invalid={Boolean(erreurs['impression.quantite'])}
                value={formState.impression.quantite}
                onChange={(e) =>
                  mettreAJourChamp('impression', {
                    ...formState.impression,
                    quantite: e.target.value,
                  })
                }
              />
              {erreurs['impression.quantite'] && (
                <p className="nexus-devis-error" role="alert">
                  {erreurs['impression.quantite']}
                </p>
              )}
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="imp-finition">Finition</label>
              <input
                id="imp-finition"
                type="text"
                value={formState.impression.finition}
                onChange={(e) =>
                  mettreAJourChamp('impression', {
                    ...formState.impression,
                    finition: e.target.value,
                  })
                }
              />
            </div>
          </div>
        </fieldset>
      )}

      {afficherObjetsTextile(formState.prestation) && (
        <fieldset className="nexus-devis-fieldset">
          <legend>Précisions objets publicitaires & textile</legend>
          <div className="nexus-devis-grid nexus-devis-grid-2">
            <div className="nexus-devis-field">
              <label htmlFor="obj-article">Article</label>
              <input
                id="obj-article"
                type="text"
                value={formState.objetsTextile.article}
                onChange={(e) =>
                  mettreAJourChamp('objetsTextile', {
                    ...formState.objetsTextile,
                    article: e.target.value,
                  })
                }
              />
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="obj-quantite">Quantité</label>
              <input
                id="obj-quantite"
                type="number"
                min={1}
                aria-invalid={Boolean(erreurs['objetsTextile.quantite'])}
                value={formState.objetsTextile.quantite}
                onChange={(e) =>
                  mettreAJourChamp('objetsTextile', {
                    ...formState.objetsTextile,
                    quantite: e.target.value,
                  })
                }
              />
              {erreurs['objetsTextile.quantite'] && (
                <p className="nexus-devis-error" role="alert">
                  {erreurs['objetsTextile.quantite']}
                </p>
              )}
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="obj-marquage">Marquage</label>
              <input
                id="obj-marquage"
                type="text"
                value={formState.objetsTextile.marquage}
                onChange={(e) =>
                  mettreAJourChamp('objetsTextile', {
                    ...formState.objetsTextile,
                    marquage: e.target.value,
                  })
                }
              />
            </div>
          </div>
        </fieldset>
      )}

      {afficherEvenementCampagne(formState.prestation) && (
        <fieldset className="nexus-devis-fieldset">
          <legend>Précisions événement & campagne</legend>
          <div className="nexus-devis-grid nexus-devis-grid-2">
            <div className="nexus-devis-field">
              <label htmlFor="evt-date">Date souhaitée</label>
              <input
                id="evt-date"
                type="date"
                value={formState.evenementCampagne.date}
                onChange={(e) =>
                  mettreAJourChamp('evenementCampagne', {
                    ...formState.evenementCampagne,
                    date: e.target.value,
                  })
                }
              />
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="evt-lieux">Lieux</label>
              <input
                id="evt-lieux"
                type="text"
                value={formState.evenementCampagne.lieux}
                onChange={(e) =>
                  mettreAJourChamp('evenementCampagne', {
                    ...formState.evenementCampagne,
                    lieux: e.target.value,
                  })
                }
              />
            </div>
            <div className="nexus-devis-field">
              <label htmlFor="evt-sites">Nombre de sites</label>
              <input
                id="evt-sites"
                type="number"
                min={1}
                aria-invalid={Boolean(erreurs['evenementCampagne.nombreSites'])}
                value={formState.evenementCampagne.nombreSites}
                onChange={(e) =>
                  mettreAJourChamp('evenementCampagne', {
                    ...formState.evenementCampagne,
                    nombreSites: e.target.value,
                  })
                }
              />
              {erreurs['evenementCampagne.nombreSites'] && (
                <p className="nexus-devis-error" role="alert">
                  {erreurs['evenementCampagne.nombreSites']}
                </p>
              )}
            </div>
          </div>
        </fieldset>
      )}

      <div className="nexus-devis-privacy">
        <strong>Utilisation de vos données :</strong> {texteConfidentialite}
      </div>

      {erreurGlobale && (
        <p className="nexus-devis-error" role="alert" style={{ marginBottom: '0.75rem' }}>
          {erreurGlobale}
        </p>
      )}

      <button type="submit" className="nexus-devis-submit" disabled={enCours}>
        {enCours ? 'Envoi en cours…' : 'Envoyer la demande de devis'}
      </button>
    </form>
  );
}

export default FormulaireDevis;
