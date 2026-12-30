import { fetchWithSession, type UserRole } from './auth';

export type StatutCommercial =
  | 'nouvelle'
  | 'en_cours'
  | 'en_attente'
  | 'a_reviser'
  | 'devis_envoye'
  | 'acceptee'
  | 'refusee'
  | 'cloturee';

export type CanalEchange = 'appel' | 'email' | 'whatsapp' | 'reunion' | 'autre';
export type StatutProposition = 'brouillon' | 'envoyee' | 'acceptee' | 'refusee';

export interface EchangeDemande {
  id: number;
  auteur: number | null;
  auteur_nom: string;
  canal: CanalEchange;
  canal_libelle: string;
  resume: string;
  date_echange: string;
  created_at: string;
}

export interface PropositionDemande {
  id: number;
  auteur: number | null;
  auteur_nom: string;
  titre: string;
  montant_fcfa: number | null;
  validite_jusqu_au: string | null;
  details: string;
  lien_document: string;
  fichier_document_url?: string;
  fichier_document_nom?: string;
  statut: StatutProposition;
  statut_libelle: string;
  created_at: string;
  updated_at: string;
}

export interface RappelDemande {
  id: number;
  responsable: number | null;
  responsable_nom: string;
  cree_par_nom: string;
  date_rappel: string;
  motif: string;
  effectue: boolean;
  effectue_at: string | null;
  created_at: string;
}

export interface NoteDemande {
  id: number;
  auteur: number | null;
  auteur_nom: string;
  contenu: string;
  created_at: string;
}

export interface HistoriqueDemande {
  id: number;
  auteur_nom: string;
  action: string;
  created_at: string;
}

export interface AdminDemande {
  id: number;
  reference: string;
  nom: string;
  prestation: string;
  prestation_libelle: string;
  description: string;
  email: string;
  telephone: string;
  organisation: string;
  ville: string;
  echeance: string;
  budget_fcfa: number | null;
  impression: Record<string, unknown> | null;
  objets_textile: Record<string, unknown> | null;
  evenement_campagne: Record<string, unknown> | null;
  statut_commercial: StatutCommercial;
  statut_commercial_libelle: string;
  assignee_a: number | null;
  assignee_a_nom: string;
  etat_notification: 'en_attente' | 'envoyee' | 'echec';
  derniere_erreur: string;
  notification_tentatives: number;
  notification_envoyee_at: string | null;
  notes_internes: NoteDemande[];
  echanges?: EchangeDemande[];
  propositions?: PropositionDemande[];
  rappels?: RappelDemande[];
  historique: HistoriqueDemande[];
  created_at: string;
}

export interface AdminDemandesResponse {
  alertes: {
    nb_echecs: number;
    nb_attente_prolongee: number;
    delai_alerte_minutes: number;
  };
  compteurs_statuts: {
    toutes: number;
    nouvelle: number;
    en_cours: number;
    en_attente: number;
    a_reviser: number;
    devis_envoye: number;
    acceptee: number;
    refusee: number;
    cloturee: number;
  };
  results: AdminDemande[];
}

export interface AdminDashboardResponse {
  periode: number;
  role: UserRole;
  realisations_publiees?: number;
  realisations_brouillons?: number;
  demandes_recues?: number;
  a_traiter?: number;
  total_nouvelles?: number;
  devis_envoyes?: number;
  taux_transformation?: number;
  par_prestation?: { slug: string; label: string; total: number }[];
  par_statut?: { code: StatutCommercial; label: string; total: number }[];
  alertes?: { nb_echecs: number; nb_attente_prolongee: number; delai_alerte_minutes: number };
  dernieres_demandes?: AdminDemande[];
}

export interface EquipeMembre {
  id: number;
  nom: string;
  email: string;
  role: UserRole;
}

export interface StatistiqueMensuelle {
  mois: string;
  vues_expertises: number;
  vues_realisations: number;
  vues_site: number;
  demandes_confirmees: number;
  clics_whatsapp: number;
}

export interface AdminStatistiquesResponse {
  fuseau_horaire: string;
  mesure_activee: boolean;
  total_demandes_enregistrees: number;
  avertissement_whatsapp: string;
  lignes_mensuelles: StatistiqueMensuelle[];
}

export interface AdminMedia {
  id: number;
  titre: string;
  fichier: string;
  alt: string;
  focal_x: number;
  focal_y: number;
  crop_x: number | null;
  crop_y: number | null;
  crop_width: number | null;
  crop_height: number | null;
  largeur: number | null;
  hauteur: number | null;
  mime_type: string;
  url: string;
  url_originale: string;
  created_at: string;
}

export interface AdminExpertise {
  id: number;
  titre: string;
  slug: string;
  resume: string;
  livrables: string[];
  realisation_associee: number | null;
  est_nexus_one: boolean;
  ordre: number;
  seo_titre: string;
  seo_description: string;
  status: 'brouillon' | 'publie';
  updated_at: string;
}

export interface AdminRealisation {
  id: number;
  titre: string;
  slug: string;
  expertises: number[];
  contexte: string;
  mission: string;
  livrables: string[];
  credits: string;
  est_maquette: boolean;
  client: string;
  lieu: string;
  autorisation_citation: boolean;
  seo_titre: string;
  seo_description: string;
  image_partage: number | null;
  status: 'brouillon' | 'publie';
  published_at: string | null;
  visuels: { id: number; media: number; legende: string; ordre: number; media_detail?: AdminMedia }[];
  videos: { id: number; url_video: string; image_fixe: number; legende: string; ordre: number }[];
  updated_at: string;
}

export interface AdminUserRecord {
  id: number;
  email: string;
  nom: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface AdminReglages {
  accueil: {
    projet_mis_en_image: number | null;
    presentation: string;
    realisations_choisies: number[];
  };
  agence: {
    presentation: string;
    ancrage_senegal: string;
    etapes_brief_livraison: { titre: string; description: string }[];
    signature: string;
  };
  site?: {
    numero_whatsapp: string;
    email_public: string;
    message_whatsapp: string;
    texte_confidentialite: string;
    duree_conservation: string;
    mesure_activee: boolean;
  };
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    let message = `Erreur serveur (${res.status})`;
    const fieldErrors: Record<string, string> = {};
    if (typeof data?.detail === 'string') {
      message = data.detail;
    } else if (typeof data === 'object' && data !== null) {
      for (const [key, val] of Object.entries(data)) {
        if (Array.isArray(val) && val.length > 0) {
          fieldErrors[key] = String(val[0]);
        } else if (typeof val === 'string') {
          fieldErrors[key] = val;
        }
      }
      const firstVal = Object.values(fieldErrors)[0];
      if (firstVal) message = firstVal;
    }
    const err = new Error(message) as Error & { fieldErrors?: Record<string, string> };
    if (Object.keys(fieldErrors).length > 0) {
      err.fieldErrors = fieldErrors;
    }
    throw err;
  }
  return data as T;
}

export interface AdminNotificationItem {
  id: number;
  reference: string;
  nom: string;
  prestation: string;
  prestation_libelle: string;
  statut_commercial: StatutCommercial;
  statut_commercial_libelle: string;
  est_nouvelle: boolean;
  created_at: string;
}

export interface AdminNotificationsResponse {
  total_nouvelles: number;
  derniere_id: number;
  alertes: {
    nb_echecs: number;
    nb_attente_prolongee: number;
    delai_alerte_minutes: number;
  };
  notifications: AdminNotificationItem[];
}

export async function getAdminDashboard(periode: 7 | 30 | 90 = 30): Promise<AdminDashboardResponse> {
  const res = await fetchWithSession('admin', `/admin/dashboard/?periode=${periode}`);
  return parseJsonOrThrow(res);
}

export async function getAdminNotifications(): Promise<AdminNotificationsResponse> {
  const res = await fetchWithSession('admin', '/admin/notifications/');
  return parseJsonOrThrow(res);
}

export async function getAdminDemandes(params?: {
  search?: string;
  prestation?: string;
  statut_commercial?: string;
  etat_notification?: string;
  assignee_a?: string;
}): Promise<AdminDemandesResponse> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.prestation) qs.set('prestation', params.prestation);
  if (params?.statut_commercial) qs.set('statut_commercial', params.statut_commercial);
  if (params?.etat_notification) qs.set('etat_notification', params.etat_notification);
  if (params?.assignee_a) qs.set('assignee_a', params.assignee_a);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await fetchWithSession('admin', `/admin/demandes/${suffix}`);
  return parseJsonOrThrow(res);
}

export async function getAdminDemandeDetail(id: number): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/`);
  return parseJsonOrThrow(res);
}

export async function updateAdminDemandeTraitement(
  id: number,
  payload: { statut_commercial?: StatutCommercial; assignee_a?: number | null },
): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function ajouterNoteAdminDemande(id: number, contenu: string): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/notes/`, {
    method: 'POST',
    body: JSON.stringify({ contenu }),
  });
  return parseJsonOrThrow(res);
}

export async function ajouterEchangeAdminDemande(
  id: number,
  payload: { canal: CanalEchange; resume: string; date_echange?: string },
): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/echanges/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function ajouterPropositionAdminDemande(
  id: number,
  payload: {
    titre: string;
    montant_fcfa?: number | null;
    validite_jusqu_au?: string | null;
    details?: string;
    lien_document?: string;
    fichier_document?: File | null;
    statut?: StatutProposition;
  },
): Promise<AdminDemande> {
  const formData = new FormData();
  formData.append('titre', payload.titre);
  if (payload.montant_fcfa !== undefined && payload.montant_fcfa !== null) {
    formData.append('montant_fcfa', String(payload.montant_fcfa));
  }
  if (payload.validite_jusqu_au) {
    formData.append('validite_jusqu_au', payload.validite_jusqu_au);
  }
  if (payload.details) {
    formData.append('details', payload.details);
  }
  if (payload.lien_document) {
    formData.append('lien_document', payload.lien_document);
  }
  if (payload.statut) {
    formData.append('statut', payload.statut);
  }
  if (payload.fichier_document) {
    formData.append('fichier_document', payload.fichier_document);
  }
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/propositions/`, {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow(res);
}

export async function updatePropositionAdminDemande(
  id: number,
  propId: number,
  payload: Partial<{
    titre: string;
    montant_fcfa: number | null;
    validite_jusqu_au: string | null;
    details: string;
    lien_document: string;
    statut: StatutProposition;
  }>,
): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/propositions/${propId}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function deletePropositionAdminDemande(id: number, propId: number): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/propositions/${propId}/`, {
    method: 'DELETE',
  });
  return parseJsonOrThrow(res);
}

export async function ajouterRappelAdminDemande(
  id: number,
  payload: { date_rappel: string; motif: string; responsable?: number | null },
): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/rappels/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function updateRappelAdminDemande(
  id: number,
  rappelId: number,
  payload: Partial<{ effectue: boolean; date_rappel: string; motif: string; responsable: number | null }>,
): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/rappels/${rappelId}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function deleteRappelAdminDemande(id: number, rappelId: number): Promise<AdminDemande> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/rappels/${rappelId}/`, {
    method: 'DELETE',
  });
  return parseJsonOrThrow(res);
}

export async function exportAdminDemandesCsv(): Promise<void> {
  const res = await fetchWithSession('admin', '/admin/demandes/export-csv/');
  if (!res.ok) throw new Error("Impossible d'exporter le fichier CSV.");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'nexus_demandes_devis.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function getAdminEquipe(): Promise<EquipeMembre[]> {
  const res = await fetchWithSession('admin', '/admin/equipe/');
  return parseJsonOrThrow(res);
}

export async function relancerAdminDemande(id: number): Promise<{ succes: boolean; demande: AdminDemande }> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/relancer/`, { method: 'POST' });
  return parseJsonOrThrow(res);
}

export async function deleteAdminDemande(id: number): Promise<void> {
  const res = await fetchWithSession('admin', `/admin/demandes/${id}/`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}

export async function getAdminStatistiques(): Promise<AdminStatistiquesResponse> {
  const res = await fetchWithSession('admin', '/statistiques/');
  return parseJsonOrThrow(res);
}

export async function getAdminExpertises(): Promise<AdminExpertise[]> {
  const res = await fetchWithSession('admin', '/admin/expertises/');
  return parseJsonOrThrow(res);
}

export async function saveAdminExpertise(
  payload: Partial<AdminExpertise>,
  id?: number,
): Promise<AdminExpertise> {
  const res = await fetchWithSession(
    'admin',
    id ? `/admin/expertises/${id}/` : '/admin/expertises/',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(payload) },
  );
  return parseJsonOrThrow(res);
}

export async function deleteAdminExpertise(id: number): Promise<void> {
  const res = await fetchWithSession('admin', `/admin/expertises/${id}/`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}

export async function getAdminRealisations(): Promise<AdminRealisation[]> {
  const res = await fetchWithSession('admin', '/admin/realisations/');
  return parseJsonOrThrow(res);
}

export async function saveAdminRealisation(
  payload: Partial<AdminRealisation> & { visuels_input?: unknown[]; videos_input?: unknown[] },
  id?: number,
): Promise<AdminRealisation> {
  const res = await fetchWithSession(
    'admin',
    id ? `/admin/realisations/${id}/` : '/admin/realisations/',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(payload) },
  );
  return parseJsonOrThrow(res);
}

export async function deleteAdminRealisation(id: number): Promise<void> {
  const res = await fetchWithSession('admin', `/admin/realisations/${id}/`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}

export async function genererPreviewToken(type: 'realisation' | 'expertise', slug: string): Promise<string> {
  const res = await fetchWithSession('admin', '/preview/token/', {
    method: 'POST',
    body: JSON.stringify({ type, slug }),
  });
  const data = await parseJsonOrThrow<{ token: string }>(res);
  return data.token;
}

export async function getAdminMedias(): Promise<AdminMedia[]> {
  const res = await fetchWithSession('admin', '/admin/medias/');
  return parseJsonOrThrow(res);
}

export async function uploadAdminMedia(formData: FormData): Promise<AdminMedia> {
  const res = await fetchWithSession('admin', '/admin/medias/', {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminMedia(id: number, payload: Partial<AdminMedia>): Promise<AdminMedia> {
  const res = await fetchWithSession('admin', `/admin/medias/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function deleteAdminMedia(id: number): Promise<void> {
  const res = await fetchWithSession('admin', `/admin/medias/${id}/`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}

export async function getAdminUsers(): Promise<AdminUserRecord[]> {
  const res = await fetchWithSession('admin', '/admin/users/');
  return parseJsonOrThrow(res);
}

export async function createAdminUser(
  payload: { email: string; nom: string; role: UserRole; password: string },
): Promise<AdminUserRecord> {
  const res = await fetchWithSession('admin', '/admin/users/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function updateAdminUser(
  id: number,
  payload: Partial<AdminUserRecord> & { password?: string },
): Promise<AdminUserRecord> {
  const res = await fetchWithSession('admin', `/admin/users/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function deleteAdminUser(id: number): Promise<void> {
  const res = await fetchWithSession('admin', `/admin/users/${id}/`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}

export async function getAdminReglages(): Promise<AdminReglages> {
  const res = await fetchWithSession('admin', '/admin/reglages/');
  return parseJsonOrThrow(res);
}

export async function updateAdminReglages(payload: Partial<AdminReglages>): Promise<AdminReglages> {
  const res = await fetchWithSession('admin', '/admin/reglages/', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}
