import type { Expertise, MediaPublic, Realisation, ReglagesPublics } from '../../lib/types';

function makeMedia(
  id: number,
  filename: string,
  alt: string,
  focal_x = 0.5,
  focal_y = 0.5,
): MediaPublic {
  const url = `/media/${filename}`;
  return {
    id,
    url,
    url_originale: url,
    alt,
    focal_x,
    focal_y,
    largeur: 1400,
    hauteur: 960,
    mime_type: 'image/png',
  };
}

export interface ExpertisePrototype extends Expertise {
  accroche: string;
  delai_moyen: string;
  visuel_principal: MediaPublic;
  points_cles: string[];
}

export interface RealisationPrototype extends Realisation {
  categorie_label: string;
  annee: string;
  lieu: string;
  impact?: string;
}

export interface ChiffreCle {
  valeur: number;
  prefixe?: string;
  suffixe?: string;
  label: string;
  detail: string;
}

export const CHIFFRES_CLES: ChiffreCle[] = [
  {
    valeur: 180,
    prefixe: '+',
    label: 'Campagnes & productions',
    detail: 'Déployées au Sénégal et en Afrique de l’Ouest',
  },
  {
    valeur: 6,
    label: 'Pôles d’expertise intégrés',
    detail: 'De la stratégie au déploiement terrain',
  },
  {
    valeur: 14,
    label: 'Régions couvertes',
    detail: 'Dakar, Thiès, Saint-Louis, Ziguinchor…',
  },
  {
    valeur: 48,
    suffixe: 'h',
    label: 'Premier retour chiffré',
    detail: 'Réponse structurée sur tout brief complet',
  },
];

export const EXPERTISES_PROTOTYPE: ExpertisePrototype[] = [
  {
    titre: 'Conseil & campagnes 360°',
    slug: 'conseil-campagnes-360',
    accroche: 'Orchestrer le message sur tous les points de contact.',
    resume:
      'Stratégie de communication globale, plan média multi-canaux, affichage urbain et activations terrain coordonnées au Sénégal.',
    livrables: [
      'Audit et plateforme de marque',
      'Stratégie et plan de campagne 360°',
      'Affichage grand format 4×3, kakemonos et totems',
      'Activations terrain & déploiement multi-sites',
    ],
    est_nexus_one: false,
    ordre: 1,
    seo_titre: 'Conseil & campagnes 360° | NEXUS Agency',
    seo_description:
      'Accompagnement stratégique et campagnes de communication 360° sur mesure au Sénégal.',
    delai_moyen: '1 à 3 semaines',
    visuel_principal: makeMedia(
      101,
      'campagne-panneau-4x3.png',
      'Campagne d’affichage grand format 4×3 déployée par NEXUS Agency',
    ),
    points_cles: [
      'Un interlocuteur unique du brief au bilan',
      'Déploiement coordonné Dakar & régions',
      'Suivi terrain et reporting photo',
    ],
    realisation_associee: {
      titre: 'Déploiement urbain & affichage 4×3 — Dakar Mobilité',
      slug: 'deploiement-urbain-affichage-dakar',
      est_maquette: false,
      image_partage: makeMedia(
        1,
        'campagne-panneau-4x3.png',
        'Panneau urbain 4×3 installé à Dakar',
      ),
      published_at: '2026-10-15T10:00:00Z',
    },
  },
  {
    titre: 'Création graphique & identité',
    slug: 'creation-graphique-identite',
    accroche: 'Des systèmes visuels lisibles, mémorables et déclinables.',
    resume:
      'Conception d’identités visuelles fortes, chartes graphiques complètes, UI/digital et supports éditoriaux imprimés ou numériques.',
    livrables: [
      'Logotype, symboles et déclinaisons',
      'Charte graphique complète (print & digital)',
      'Direction artistique & interfaces web',
      'Packaging, rapports annuels et kits de marque',
    ],
    est_nexus_one: false,
    ordre: 2,
    seo_titre: 'Création graphique & identité visuelle | NEXUS Agency',
    seo_description:
      'Design de marque, chartes graphiques et direction artistique par NEXUS Agency.',
    delai_moyen: '5 à 15 jours',
    visuel_principal: makeMedia(
      102,
      'digital-studio-imac.png',
      'Studio de création graphique et direction artistique NEXUS Agency',
    ),
    points_cles: [
      'Systèmes pensés pour le print et l’écran',
      'Livrables vecteurs et gabarits prêts à produire',
      'Cohérence garantie par nos équipes internes',
    ],
    realisation_associee: {
      titre: 'Identité visuelle & écosystème digital — Studio Teranga',
      slug: 'identite-visuelle-studio-digital',
      est_maquette: false,
      image_partage: makeMedia(
        2,
        'digital-studio-imac.png',
        'Poste de création digitale et identité visuelle',
      ),
      published_at: '2026-09-22T10:00:00Z',
    },
  },
  {
    titre: 'Impression & édition (Nexus One)',
    slug: 'impression-edition',
    accroche: 'La précision industrielle au service des délais exigeants.',
    resume:
      'Pôle intégré Nexus One pour l’impression offset Man Roland, numérique, grand format et finitions haut de gamme avec contrôle qualité interne.',
    livrables: [
      'Brochures, catalogues, calendriers et rapports annuels',
      'Sacs luxe, pochettes à rabats et papeterie',
      'Bâches, adhésifs, kakemonos et PLV grand format',
      'Finitions : pelliculage soft-touch, vernis sélectif, dorure à chaud',
    ],
    est_nexus_one: true,
    ordre: 3,
    seo_titre: 'Impression & édition Nexus One | NEXUS Agency',
    seo_description:
      'Impression professionnelle petit et grand format au Sénégal avec le pôle Nexus One.',
    delai_moyen: '24h à 72h (express)',
    visuel_principal: makeMedia(
      103,
      'imprimerie-man-roland.png',
      'Presse offset Man Roland au sein du pôle d’impression Nexus One',
    ),
    points_cles: [
      'Parc offset & numérique intégré sans sous-traitance opaque',
      'Épreuvage couleur avant lancement série',
      'Conditionnement et livraison multi-sites',
    ],
    realisation_associee: {
      titre: 'Production offset & finitions dorure — Pôle Nexus One',
      slug: 'production-offset-nexus-one',
      est_maquette: false,
      image_partage: makeMedia(
        3,
        'imprimerie-man-roland.png',
        'Presse offset Man Roland en production',
      ),
      published_at: '2026-11-04T10:00:00Z',
    },
  },
  {
    titre: 'Audiovisuel',
    slug: 'audiovisuel',
    accroche: 'Capturer l’impact terrain et raconter vos projets.',
    resume:
      'Production de films institutionnels, captations d’événements, spots publicitaires, motion design et capsules sociales prêtes à diffuser.',
    livrables: [
      'Films institutionnels et documentaires terrain',
      'Captation multi-caméras d’événements & conférences',
      'Spots TV, radio et capsules réseaux sociaux',
      'Étalonnage, sound design et motion graphics',
    ],
    est_nexus_one: false,
    ordre: 4,
    seo_titre: 'Production audiovisuelle | NEXUS Agency',
    seo_description:
      'Réalisation vidéo, motion design et production publicitaire au Sénégal.',
    delai_moyen: '1 à 2 semaines',
    visuel_principal: makeMedia(
      104,
      'campagne-mur-presse.png',
      'Dispositif mur presse et couverture médiatique événementielle',
    ),
    points_cles: [
      'Équipe tournage agile sur Dakar et en région',
      'Formats optimisés TV, LinkedIn, Instagram & YouTube',
      'Livraison sous-titrée FR / EN',
    ],
    realisation_associee: {
      titre: 'Couverture média & mur presse — Sommet Institutionnel',
      slug: 'couverture-media-mur-presse',
      est_maquette: false,
      image_partage: makeMedia(
        4,
        'campagne-mur-presse.png',
        'Mur presse et dispositif audiovisuel',
      ),
      published_at: '2026-08-19T10:00:00Z',
    },
  },
  {
    titre: 'Objets publicitaires & textile',
    slug: 'objets-publicitaires-textile',
    accroche: 'Des dotations durables qui valorisent votre signature.',
    resume:
      'Sourcing et personnalisation de coffrets VIP, textile brodé, gourdes gravées, carnets wax et kits d’entreprise finis avec soin.',
    livrables: [
      'Coffrets VIP (bambou, liège, similicuir, stylos gravés)',
      'Textile corporate brodé & sérigraphié (polos, vestes, casquettes)',
      'Gourdes isothermes, sacs à dos & kits collaborateurs',
      'Carnets artisanaux et papeterie sur mesure',
    ],
    est_nexus_one: false,
    ordre: 5,
    seo_titre: 'Objets publicitaires & textile | NEXUS Agency',
    seo_description:
      'Personnalisation d’objets publicitaires et de textiles d’entreprise à Dakar.',
    delai_moyen: '5 à 12 jours',
    visuel_principal: makeMedia(
      105,
      'coffret-157-noir-bambou.png',
      'Coffret cadeau d’entreprise noir et bambou personnalisé',
    ),
    points_cles: [
      'Stock permanent de références premium à Dakar',
      'Marquage laser, broderie haute densité, UV & DTF',
      'Maquette BAT envoyée avant marquage',
    ],
    realisation_associee: {
      titre: 'Collection Coffrets VIP & Objets — Institutions Sénégal',
      slug: 'collection-coffrets-vip-institutions',
      est_maquette: false,
      image_partage: makeMedia(
        5,
        'coffret-157-noir-bambou.png',
        'Coffret VIP noir et bambou gravé',
      ),
      published_at: '2026-11-18T10:00:00Z',
    },
  },
  {
    titre: 'Événementiel, stands & signalétique',
    slug: 'evenementiel-stands-signaletique',
    accroche: 'Mettre en scène vos lieux et vos temps forts.',
    resume:
      'Scénographie, arches d’entrée, chapiteaux, pupitres institutionnels, stands sur mesure et signalétique intérieure/extérieure.',
    livrables: [
      'Arches d’accueil, chapiteaux et villages événementiels',
      'Pupitres, roll-ups, totems et fonds de scène',
      'Signalétique corporate, plaques dorées et labos',
      'Logistique, montage et coordination sur site',
    ],
    est_nexus_one: false,
    ordre: 6,
    seo_titre: 'Événementiel, stands & signalétique | NEXUS Agency',
    seo_description:
      'Stands sur mesure, signalétique et organisation d’événements professionnels au Sénégal.',
    delai_moyen: '1 à 4 semaines',
    visuel_principal: makeMedia(
      106,
      'evenement-chapiteau-dakar.png',
      'Chapiteau et aménagement événementiel installé à Dakar',
    ),
    points_cles: [
      'Plans d’implantation et repérage technique inclus',
      'Fabrication structures, bâches et signalétique en interne',
      'Équipes d’installation et de démontage dédiées',
    ],
    realisation_associee: {
      titre: 'Dispositif événementiel & chapiteaux — Forum Dakar',
      slug: 'dispositif-evenementiel-chapiteau-dakar',
      est_maquette: false,
      image_partage: makeMedia(
        6,
        'evenement-chapiteau-dakar.png',
        'Village événementiel sous chapiteau à Dakar',
      ),
      published_at: '2026-11-28T10:00:00Z',
    },
  },
];

export const REALISATIONS_PROTOTYPE: RealisationPrototype[] = [
  {
    titre: 'Déploiement urbain & affichage 4×3 — Dakar Mobilité',
    slug: 'deploiement-urbain-affichage-dakar',
    categorie_label: 'Campagne 360°',
    annee: '2026',
    lieu: 'Dakar & Thiès',
    impact: '32 faces urbaines & 18 totems déployés en 6 jours',
    expertises: [
      { titre: 'Conseil & campagnes 360°', slug: 'conseil-campagnes-360', est_nexus_one: false },
      { titre: 'Impression & édition (Nexus One)', slug: 'impression-edition', est_nexus_one: true },
    ],
    contexte:
      'Accompagner le lancement d’une campagne nationale de sensibilisation et de visibilité sur les grands axes de Dakar.',
    mission:
      'Adaptation grand format, impression haute résistance UV sur bâche et vinyle, pose sur panneaux 4×3, kakemonos et totems directionnels.',
    livrables: [
      'Panneaux grand format 4×3 m',
      'Kakemonos lampadaires sur axes stratégiques',
      'Totems d’accueil et roll-ups',
      'Bâches tendues haute tenue extérieure',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Affichage grand format 4×3 sur axe urbain à Dakar',
        media: makeMedia(201, 'campagne-panneau-4x3.png', 'Panneau 4×3 installé en ville'),
      },
      {
        ordre: 2,
        legende: 'Déploiement de kakemonos sur candélabres',
        media: makeMedia(202, 'campagne-kakemono-dakar.png', 'Kakemonos urbains à Dakar'),
      },
      {
        ordre: 3,
        legende: 'Impression grand format en atelier Nexus One',
        media: makeMedia(203, 'campagne-impression-bache.png', 'Impression grand format sur bâche'),
      },
      {
        ordre: 4,
        legende: 'Série de totems et roll-ups coordonnés',
        media: makeMedia(204, 'campagne-totems-rollups.png', 'Totems et roll-ups de campagne'),
      },
    ],
    videos: [],
    credits: 'Direction de campagne & production NEXUS Agency',
    est_maquette: false,
    client: 'Campagne Institutionnelle Mobilité',
    autorisation_citation: true,
    seo_titre: 'Déploiement urbain & affichage 4×3 | NEXUS Agency',
    seo_description: 'Campagne d’affichage grand format, kakemonos et totems à Dakar.',
    image_partage: makeMedia(201, 'campagne-panneau-4x3.png', 'Panneau 4×3 à Dakar'),
    published_at: '2026-10-15T10:00:00Z',
  },
  {
    titre: 'Production offset & finitions dorure — Pôle Nexus One',
    slug: 'production-offset-nexus-one',
    categorie_label: 'Nexus One · Print',
    annee: '2026',
    lieu: 'Atelier Dakar',
    impact: '12 000 exemplaires contrôlés & livrés sous 72h',
    expertises: [
      { titre: 'Impression & édition (Nexus One)', slug: 'impression-edition', est_nexus_one: true },
      { titre: 'Création graphique & identité', slug: 'creation-graphique-identite', est_nexus_one: false },
    ],
    contexte:
      'Répondre aux besoins d’édition corporate et de packaging de fin d’année avec un niveau de finition irréprochable.',
    mission:
      'Calage couleur sur presse Man Roland, façonnage de précision, pliage automatisé et dorure à chaud sur sacs et calendriers de prestige.',
    livrables: [
      'Calendriers chevalets et muraux sur mesure',
      'Sacs papier luxe avec dorure à chaud',
      'Brochures et dépliants à plis multiples',
      'Contrôle colorimétrique feuille à feuille',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Presse offset Man Roland — pôle intégré Nexus One',
        media: makeMedia(211, 'imprimerie-man-roland.png', 'Presse offset Man Roland'),
      },
      {
        ordre: 2,
        legende: 'Sacs événementiels avec finition dorure à chaud',
        media: makeMedia(212, 'imprimerie-sac-dore.png', 'Sac papier avec dorure'),
      },
      {
        ordre: 3,
        legende: 'Ligne de pliage et façonnage éditorial',
        media: makeMedia(213, 'imprimerie-pliage.png', 'Pliage et façonnage en atelier'),
      },
      {
        ordre: 4,
        legende: 'Édition de calendriers institutionnels',
        media: makeMedia(214, 'imprimerie-calendrier.png', 'Calendrier institutionnel imprimé'),
      },
    ],
    videos: [],
    credits: 'Pôle Impression Nexus One',
    est_maquette: false,
    client: 'Grands Comptes & Institutions',
    autorisation_citation: true,
    seo_titre: 'Production offset & finitions dorure — Nexus One',
    seo_description: 'Impression offset Man Roland, pliage, calendriers et sacs luxe.',
    image_partage: makeMedia(211, 'imprimerie-man-roland.png', 'Presse offset Nexus One'),
    published_at: '2026-11-04T10:00:00Z',
  },
  {
    titre: 'Collection Coffrets VIP & Objets — Institutions Sénégal',
    slug: 'collection-coffrets-vip-institutions',
    categorie_label: 'Objets & Textile',
    annee: '2026',
    lieu: 'Dakar · National',
    impact: '2 500 coffrets & kits collaborateurs personnalisés',
    expertises: [
      { titre: 'Objets publicitaires & textile', slug: 'objets-publicitaires-textile', est_nexus_one: false },
    ],
    contexte:
      'Concevoir des dotations protocolaires et des coffrets d’accueil alliant esthétique contemporaine, matériaux responsables et personnalisation fine.',
    mission:
      'Sélection de coffrets bambou, liège et cuir végan, gravure laser haute précision sur gourdes et stylos, et assemblage sur mesure.',
    livrables: [
      'Coffrets VIP séries 151, 156, 157 & 158 (bambou, noir, beige, vert)',
      'Coffrets liège & édition ARP',
      'Gourdes isothermes gravées Trésor Public',
      'Sacs à dos et kits atelier personnalisés',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Coffret prestige noir & bambou avec marquage laser',
        media: makeMedia(221, 'coffret-157-noir-bambou.png', 'Coffret noir et bambou'),
      },
      {
        ordre: 2,
        legende: 'Gourde isotherme gravée pour institution publique',
        media: makeMedia(222, 'gourde-tresor-public.png', 'Gourde gravée personnalisée'),
      },
      {
        ordre: 3,
        legende: 'Coffret éco-responsable en liège naturel',
        media: makeMedia(223, 'coffret-liege-arp.png', 'Coffret en liège personnalisé'),
      },
      {
        ordre: 4,
        legende: 'Sacs à dos corporate marqués pour équipes terrain',
        media: makeMedia(224, 'objets-sacs-dos.png', 'Sacs à dos personnalisés'),
      },
      {
        ordre: 5,
        legende: 'Déclinaisons coffrets 151 (beige, gris, vert, noir) & bambou',
        media: makeMedia(225, 'coffret-156-bambou.png', 'Coffret bambou 156'),
      },
    ],
    videos: [],
    credits: 'Département Objets & Sourcing NEXUS',
    est_maquette: false,
    client: 'Institutions & Entreprises Partenaires',
    autorisation_citation: true,
    seo_titre: 'Collection Coffrets VIP & Objets | NEXUS Agency',
    seo_description: 'Coffrets d’entreprise, gourdes gravées et dotations personnalisées.',
    image_partage: makeMedia(221, 'coffret-157-noir-bambou.png', 'Coffret VIP noir et bambou'),
    published_at: '2026-11-18T10:00:00Z',
  },
  {
    titre: 'Dispositif événementiel & chapiteaux — Forum Dakar',
    slug: 'dispositif-evenementiel-chapiteau-dakar',
    categorie_label: 'Événementiel',
    annee: '2026',
    lieu: 'Dakar',
    impact: '1 200 m² scénographiés et montés en 48h',
    expertises: [
      { titre: 'Événementiel, stands & signalétique', slug: 'evenementiel-stands-signaletique', est_nexus_one: false },
      { titre: 'Conseil & campagnes 360°', slug: 'conseil-campagnes-360', est_nexus_one: false },
    ],
    contexte:
      'Installer un village événementiel complet accueillant conférences plénières, partenaires institutionnels et flux visiteurs.',
    mission:
      'Conception de l’arche d’entrée monumentale, montage des chapiteaux, habillage du pupitre officiel et installation des zones presse.',
    livrables: [
      'Chapiteaux climatisés & aménagement espace VIP',
      'Arche d’entrée grand format habillée',
      'Pupitre officiel GIZ & signalétique de salle',
      'Mur presse et zones interviews médias',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Implantation des chapiteaux et espaces d’accueil à Dakar',
        media: makeMedia(231, 'evenement-chapiteau-dakar.png', 'Chapiteau événementiel à Dakar'),
      },
      {
        ordre: 2,
        legende: 'Arche d’entrée monumentale et signalétique d’accès',
        media: makeMedia(232, 'campagne-arche-entree.png', 'Arche d’entrée événementielle'),
      },
      {
        ordre: 3,
        legende: 'Pupitre institutionnel habillé sur mesure',
        media: makeMedia(233, 'campagne-pupitre-giz.png', 'Pupitre institutionnel personnalisé'),
      },
      {
        ordre: 4,
        legende: 'Mur presse partenaires pour couverture médiatique',
        media: makeMedia(234, 'campagne-mur-presse.png', 'Mur presse événementiel'),
      },
    ],
    videos: [],
    credits: 'Pôle Événementiel & Scénographie NEXUS',
    est_maquette: false,
    client: 'Partenaires Institutionnels & Coopération',
    autorisation_citation: true,
    seo_titre: 'Dispositif événementiel & chapiteaux | NEXUS Agency',
    seo_description: 'Arches d’entrée, chapiteaux, pupitres et murs presse à Dakar.',
    image_partage: makeMedia(231, 'evenement-chapiteau-dakar.png', 'Chapiteau événementiel Dakar'),
    published_at: '2026-11-28T10:00:00Z',
  },
  {
    titre: 'Textile brodé, carnets Wax & activation terrain',
    slug: 'textile-broderie-activation-terrain',
    categorie_label: 'Textile & Activation',
    annee: '2026',
    lieu: 'Dakar & Marchés régionaux',
    impact: '15 équipes terrain équipées & 4 000 articles marqués',
    expertises: [
      { titre: 'Objets publicitaires & textile', slug: 'objets-publicitaires-textile', est_nexus_one: false },
      { titre: 'Conseil & campagnes 360°', slug: 'conseil-campagnes-360', est_nexus_one: false },
    ],
    contexte:
      'Allier visibilité de proximité lors d’activations food-truck et marchés populaires avec des supports textiles durables et identitaires.',
    mission:
      'Broderie haute précision sur tenues d’équipes, production de carnets habillés de tissu Wax et habillage complet de véhicules d’activation.',
    livrables: [
      'Broderie corporate haute densité (Netexio)',
      'Carnets exclusifs finition Wax',
      'Tenues complètes pour brigades d’activation',
      'Total covering food-truck & animation terrain',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Broderie professionnelle haute précision sur textile corporate',
        media: makeMedia(241, 'textile-broderie-netexio.png', 'Broderie textile Netexio'),
      },
      {
        ordre: 2,
        legende: 'Carnets personnalisés avec couverture en tissu Wax',
        media: makeMedia(242, 'textile-carnets-wax.png', 'Carnets en tissu Wax'),
      },
      {
        ordre: 3,
        legende: 'Food-truck habillé pour activation de marque itinérante',
        media: makeMedia(243, 'activation-foodtruck.png', 'Food-truck d’activation brandé'),
      },
      {
        ordre: 4,
        legende: 'Équipe d’animation terrain en tenue personnalisée',
        media: makeMedia(244, 'activation-equipe-tenue.png', 'Équipe terrain en tenue NEXUS'),
      },
    ],
    videos: [],
    credits: 'Atelier Textile & Équipes Activation NEXUS',
    est_maquette: false,
    client: 'Marques Grand Public & B2B',
    autorisation_citation: true,
    seo_titre: 'Textile brodé, carnets Wax & activation terrain | NEXUS Agency',
    seo_description: 'Broderie textile, carnets wax et activations terrain au Sénégal.',
    image_partage: makeMedia(241, 'textile-broderie-netexio.png', 'Broderie textile corporate'),
    published_at: '2026-10-02T10:00:00Z',
  },
  {
    titre: 'Signalétique de prestige & espaces techniques',
    slug: 'signaletique-prestige-espaces-techniques',
    categorie_label: 'Signalétique',
    annee: '2026',
    lieu: 'Dakar · Sites institutionnels',
    impact: '280 panneaux et plaques directionnelles posés',
    expertises: [
      { titre: 'Événementiel, stands & signalétique', slug: 'evenementiel-stands-signaletique', est_nexus_one: false },
      { titre: 'Création graphique & identité', slug: 'creation-graphique-identite', est_nexus_one: false },
    ],
    contexte:
      'Clarifier les parcours visiteurs et affirmer l’image institutionnelle au sein de laboratoires et sièges de direction.',
    mission:
      'Fabrication de plaques laiton dorées gravées, signalétique murale de laboratoire haute lisibilité et pose sécurisée sur site.',
    livrables: [
      'Plaques institutionnelles dorées gravées',
      'Signalétique technique de laboratoire',
      'Totems d’orientation et repérage d’étages',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Plaque institutionnelle dorée gravée et posée',
        media: makeMedia(251, 'signaletique-plaque-doree.png', 'Plaque signalétique dorée'),
      },
      {
        ordre: 2,
        legende: 'Signalétique directionnelle et sécurité en laboratoire',
        media: makeMedia(252, 'signaletique-labo.png', 'Signalétique de laboratoire'),
      },
    ],
    videos: [],
    credits: 'Pôle Signalétique NEXUS Agency',
    est_maquette: false,
    client: 'Laboratoires & Administrations',
    autorisation_citation: true,
    seo_titre: 'Signalétique de prestige & espaces techniques | NEXUS Agency',
    seo_description: 'Plaques dorées gravées et signalétique corporate au Sénégal.',
    image_partage: makeMedia(251, 'signaletique-plaque-doree.png', 'Plaque signalétique dorée'),
    published_at: '2026-09-10T10:00:00Z',
  },
  {
    titre: 'Identité visuelle & écosystème digital — Studio Teranga',
    slug: 'identite-visuelle-studio-digital',
    categorie_label: 'Design & Digital',
    annee: '2026',
    lieu: 'Dakar',
    impact: 'Plateforme de marque complète + kit social media',
    expertises: [
      { titre: 'Création graphique & identité', slug: 'creation-graphique-identite', est_nexus_one: false },
    ],
    contexte:
      'Refonte globale de l’image d’une organisation afin d’unifier ses supports numériques, ses présentations et sa papeterie.',
    mission:
      'Création de l’identité, système typographique, interfaces web et déclinaisons sur les supports print et objets.',
    livrables: [
      'Identité visuelle et charte graphique',
      'Maquettes UI web & mobile',
      'Templates réseaux sociaux et présentations',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Studio de direction artistique et design d’interfaces',
        media: makeMedia(261, 'digital-studio-imac.png', 'Studio digital et création graphique'),
      },
      {
        ordre: 2,
        legende: 'Mosaïque d’identités et collaborations marques partenaires',
        media: makeMedia(262, 'clients-grid.png', 'Références clients NEXUS Agency'),
      },
    ],
    videos: [],
    credits: 'Studio Création NEXUS Agency',
    est_maquette: false,
    client: 'Marques & Institutions',
    autorisation_citation: true,
    seo_titre: 'Identité visuelle & écosystème digital | NEXUS Agency',
    seo_description: 'Direction artistique, charte graphique et interfaces digitales.',
    image_partage: makeMedia(261, 'digital-studio-imac.png', 'Studio création digitale'),
    published_at: '2026-09-22T10:00:00Z',
  },
  {
    titre: 'Couverture média & mur presse — Sommet Institutionnel',
    slug: 'couverture-media-mur-presse',
    categorie_label: 'Audiovisuel & Média',
    annee: '2026',
    lieu: 'Dakar',
    impact: 'Aftermovie 4K + 18 capsules interviews livrées en 24h',
    expertises: [
      { titre: 'Audiovisuel', slug: 'audiovisuel', est_nexus_one: false },
      { titre: 'Événementiel, stands & signalétique', slug: 'evenementiel-stands-signaletique', est_nexus_one: false },
    ],
    contexte:
      'Assurer la production audiovisuelle et l’accueil presse d’un sommet institutionnel réunissant décideurs publics et privés.',
    mission:
      'Conception du mur presse officiel, tournage multi-caméras, interviews à chaud et montage express pour diffusion immédiate.',
    livrables: [
      'Mur presse rétro-éclairé haute définition',
      'Film récapitulatif & interviews dirigeants',
      'Capsules sociales montées en temps réel',
    ],
    visuels: [
      {
        ordre: 1,
        legende: 'Mur presse et zone interviews lors du sommet',
        media: makeMedia(271, 'campagne-mur-presse.png', 'Mur presse officiel'),
      },
      {
        ordre: 2,
        legende: 'Dispositif marché et reportage terrain',
        media: makeMedia(272, 'textile-marche-dakar.png', 'Reportage et activation terrain Dakar'),
      },
    ],
    videos: [],
    credits: 'Studio Audiovisuel NEXUS',
    est_maquette: false,
    client: 'Sommets & Rencontres Économiques',
    autorisation_citation: true,
    seo_titre: 'Couverture média & mur presse | NEXUS Agency',
    seo_description: 'Production audiovisuelle, interviews et mur presse à Dakar.',
    image_partage: makeMedia(271, 'campagne-mur-presse.png', 'Mur presse événementiel'),
    published_at: '2026-08-19T10:00:00Z',
  },
];

export const COFFRETS_GALERIE = [
  { titre: 'Coffret 151 Noir', img: '/media/coffret-151-noir.png', tag: 'Business' },
  { titre: 'Coffret 151 Beige', img: '/media/coffret-151-beige.png', tag: 'Épure' },
  { titre: 'Coffret 151 Gris', img: '/media/coffret-151-gris.png', tag: 'Corporate' },
  { titre: 'Coffret 151 Vert', img: '/media/coffret-151-vert.png', tag: 'Signature' },
  { titre: 'Coffret 156 Bambou', img: '/media/coffret-156-bambou.png', tag: 'Éco-design' },
  { titre: 'Coffret 157 Noir Bambou', img: '/media/coffret-157-noir-bambou.png', tag: 'Prestige' },
  { titre: 'Coffret 158 Blanc Bambou', img: '/media/coffret-158-blanc-bambou.png', tag: 'VIP' },
  { titre: 'Coffret Liège ARP', img: '/media/coffret-liege-arp.png', tag: 'Naturel' },
  { titre: 'Coffret Noir ARP', img: '/media/coffret-noir-arp.png', tag: 'Exécutif' },
  { titre: 'Kit Atelier Complet', img: '/media/objets-kit-atelier.png', tag: 'Sur-mesure' },
];

export const MARQUEE_ITEMS = [
  'Conseil & Stratégie 360°',
  'Identité Visuelle',
  'Impression Nexus One',
  'Audiovisuel & Motion',
  'Coffrets VIP & Textile',
  'Stands & Signalétique',
  'Dakar · Thiès · Saint-Louis · Saly',
];

export interface ClientReference {
  nom: string;
  logo: string;
}

export const CLIENTS_CONFIANCE: ClientReference[] = [
  { nom: 'Ministère de la Santé et de l’Action Sociale', logo: '/media/clients/client-01.png' },
  { nom: 'Agence Sénégalaise de Réglementation Pharmaceutique (ARP)', logo: '/media/clients/client-02.png' },
  { nom: 'USAID', logo: '/media/clients/client-03.png' },
  { nom: 'GIZ', logo: '/media/clients/client-04.png' },
  { nom: 'Senelec', logo: '/media/clients/client-05.png' },
  { nom: 'SEN’EAU', logo: '/media/clients/client-06.png' },
  { nom: 'COS-PETROGAZ', logo: '/media/clients/client-07.png' },
  { nom: 'AMPTA / Union Africaine', logo: '/media/clients/client-08.png' },
  { nom: 'FAISE', logo: '/media/clients/client-09.png' },
  { nom: 'Groupe AACIC / IAPC', logo: '/media/clients/client-10.png' },
  { nom: 'CESAG', logo: '/media/clients/client-11.png' },
  { nom: 'Toshiba', logo: '/media/clients/client-12.png' },
  { nom: 'Oumou Group', logo: '/media/clients/client-13.png' },
  { nom: 'Netexio', logo: '/media/clients/client-14.png' },
  { nom: 'A&C Analysis & Conseils', logo: '/media/clients/client-15.png' },
  { nom: 'Buchra Cargo', logo: '/media/clients/client-16.png' },
  { nom: 'DAIAM', logo: '/media/clients/client-17.png' },
  { nom: 'KBE — Kafei Business Elite', logo: '/media/clients/client-18.png' },
  { nom: 'Sirius', logo: '/media/clients/client-19.png' },
];

export const REGLAGES_PROTOTYPE: ReglagesPublics = {
  accueil: {
    presentation:
      'NEXUS Agency vous accompagne du brief à la livraison : un seul interlocuteur pour concevoir votre message, le produire dans nos pôles et le connecter à ses publics au Sénégal.',
    projet_mis_en_image: {
      titre: 'Déploiement urbain & affichage 4×3 — Dakar Mobilité',
      slug: 'deploiement-urbain-affichage-dakar',
      est_maquette: false,
      image_partage: makeMedia(201, 'campagne-panneau-4x3.png', 'Affichage 4×3 NEXUS Agency à Dakar'),
      published_at: '2026-10-15T10:00:00Z',
    },
    realisations_choisies: REALISATIONS_PROTOTYPE.slice(0, 3).map((r) => ({
      titre: r.titre,
      slug: r.slug,
      est_maquette: r.est_maquette,
      image_partage: r.image_partage,
      published_at: r.published_at,
    })),
  },
  agence: {
    presentation:
      'NEXUS Agency est une agence sénégalaise de communication 360°. Nous réunissons conseil stratégique, studio créatif, pôle d’impression intégré Nexus One, audiovisuel, objets publicitaires et événementiel sous un même toit.',
    ancrage_senegal:
      'Implantés à Dakar avec une capacité de déploiement dans les 14 régions du Sénégal, nous maîtrisons les réalités terrain, les cadences de production et les exigences des institutions comme des marques.',
    etapes_brief_livraison: [
      {
        titre: 'Brief & écoute',
        description: 'Nous analysons vos objectifs, vos publics, vos contraintes terrain et vos échéances.',
      },
      {
        titre: 'Proposition & chiffrage',
        description: 'Nous structurons le dispositif, les supports recommandés et un devis clair sous 48h.',
      },
      {
        titre: 'Conception & BAT',
        description: 'Nos directeurs artistiques créent les visuels et valident avec vous chaque bon à tirer.',
      },
      {
        titre: 'Production interne',
        description: 'Impression Nexus One, marquage, tournage ou fabrication avec contrôle qualité rigoureux.',
      },
      {
        titre: 'Livraison & déploiement',
        description: 'Installation sur site, remise des livrables et reporting photo sur vos différents points.',
      },
    ],
    signature: 'We create and connect.',
  },
  site: {
    numero_whatsapp: '+221 77 000 00 00',
    email_public: 'contact@nexus-agency.sn',
    message_whatsapp:
      'Bonjour NEXUS Agency, je souhaite échanger au sujet d’un projet de communication / production.',
    texte_confidentialite:
      'Mode Prototype UI — Vos informations restent strictement dans cette démonstration et ne sont transmises à aucun serveur.',
    mesure_activee: false,
  },
};
