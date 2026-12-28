export type SlugPrestation =
  | 'conseil-campagnes-360'
  | 'creation-graphique-identite'
  | 'impression-edition'
  | 'audiovisuel'
  | 'objets-publicitaires-textile'
  | 'evenementiel-stands-signaletique';

export type ChoixPrestation = SlugPrestation | 'plusieurs';

export interface MediaPublic {
  id: number;
  url: string;
  url_originale: string;
  alt: string;
  focal_x: number;
  focal_y: number;
  largeur: number | null;
  hauteur: number | null;
  mime_type: string;
}

export interface ExpertiseResume {
  titre: string;
  slug: SlugPrestation;
  est_nexus_one: boolean;
}

export interface RealisationResume {
  titre: string;
  slug: string;
  est_maquette: boolean;
  image_partage: MediaPublic | null;
  published_at: string | null;
  lieu?: string;
  client?: string;
}

export interface Expertise {
  titre: string;
  slug: SlugPrestation;
  resume: string;
  livrables: string[];
  est_nexus_one: boolean;
  ordre: number;
  seo_titre: string;
  seo_description: string;
  realisation_associee: RealisationResume | null;
}

export interface RealisationVisuel {
  ordre: number;
  legende: string;
  media: MediaPublic;
}

export interface RealisationVideo {
  ordre: number;
  url_video: string;
  legende: string;
  image_fixe: MediaPublic;
}

export interface Realisation {
  titre: string;
  slug: string;
  expertises: ExpertiseResume[];
  contexte: string;
  mission: string;
  livrables: string[];
  visuels: RealisationVisuel[];
  videos: RealisationVideo[];
  credits: string;
  est_maquette: boolean;
  client: string;
  lieu?: string;
  autorisation_citation: boolean;
  seo_titre: string;
  seo_description: string;
  image_partage: MediaPublic | null;
  published_at: string | null;
}

export interface EtapeBriefLivraison {
  titre: string;
  description: string;
}

export interface ReglagesPublics {
  accueil: {
    presentation: string;
    projet_mis_en_image: RealisationResume | null;
    realisations_choisies: RealisationResume[];
  };
  agence: {
    presentation: string;
    ancrage_senegal: string;
    etapes_brief_livraison: EtapeBriefLivraison[];
    signature: string;
  };
  site: {
    numero_whatsapp: string;
    email_public: string;
    message_whatsapp: string;
    texte_confidentialite: string;
    mesure_activee: boolean;
  };
}

export type TypeEvenementMesure = 'fiche_vue' | 'clic_whatsapp';
export type CibleMesure = {
  cible_type: 'expertise' | 'realisation' | 'site';
  cible_slug?: string;
};
