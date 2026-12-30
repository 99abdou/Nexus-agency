export type LivrableIconKey =
  | 'search'
  | 'target'
  | 'calendar'
  | 'palette'
  | 'book'
  | 'layout'
  | 'layers'
  | 'printer'
  | 'sparkles'
  | 'clapperboard'
  | 'video'
  | 'wand'
  | 'gift'
  | 'shirt'
  | 'package'
  | 'tent'
  | 'signpost'
  | 'truck';

export interface LivrableEtape {
  num: '01' | '02' | '03';
  icon: LivrableIconKey;
  titre: string;
  description: string;
  points: string[];
  featured?: boolean;
}

export interface LivrablesExpertiseConfig {
  intro: string;
  etapes: [LivrableEtape, LivrableEtape, LivrableEtape];
}

export const LIVRABLES_ETAPES_PAR_EXPERTISE: Record<string, LivrablesExpertiseConfig> = {
  'conseil-campagnes-360': {
    intro:
      "Trois étapes, de l'analyse de votre marque jusqu'au déploiement sur le terrain. Chacune peut être commandée seule ou en parcours complet.",
    etapes: [
      {
        num: '01',
        icon: 'search',
        titre: 'Audit et plateforme de marque',
        description: 'Comprendre où en est votre marque et fixer un cap clair.',
        points: [
          "Diagnostic de l'existant",
          'Analyse des concurrents et des cibles',
          'Positionnement et messages clés',
        ],
      },
      {
        num: '02',
        icon: 'target',
        titre: 'Stratégie et plan de campagne 360°',
        description:
          'Transformer vos objectifs en une campagne cohérente sur tous les canaux.',
        points: [
          'Objectifs et indicateurs de suivi',
          'Concept créatif',
          'Calendrier et budget prévisionnel',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'calendar',
        titre: 'Planification média et coordination opérationnelle',
        description:
          'Diffuser au bon endroit, au bon moment, avec un seul interlocuteur.',
        points: [
          'Choix des médias et des supports',
          'Suivi des prestataires et des délais',
          'Bilan de fin de campagne',
        ],
      },
    ],
  },

  'creation-graphique-identite': {
    intro:
      'Trois étapes pour bâtir un système visuel fort, cohérent et immédiatement déclinable sur vos supports imprimés et digitaux.',
    etapes: [
      {
        num: '01',
        icon: 'palette',
        titre: 'Logotype et territoire visuel',
        description: 'Poser une signature mémorable qui reflète votre positionnement.',
        points: [
          'Pistes créatives et logotype principal',
          'Déclinaisons couleurs, icônes et monogrammes',
          'Palette chromatique et typographies',
        ],
      },
      {
        num: '02',
        icon: 'book',
        titre: 'Charte graphique complète',
        description: 'Garantir une image homogène partout où votre marque apparaît.',
        points: [
          'Règles d’usage et zones de protection',
          'Déclinaisons print, papeterie et digital',
          'Fichiers sources prêts à exploiter',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'layout',
        titre: 'Supports éditoriaux & interfaces',
        description: 'Donner vie à votre identité sur tous vos supports du quotidien.',
        points: [
          'Rapports annuels, brochures et présentations',
          'Packaging et kits de communication',
          'Maquettes web, réseaux sociaux et UI',
        ],
      },
    ],
  },

  'impression-edition': {
    intro:
      'Trois étapes maîtrisées en interne via notre pôle Nexus One, de la préparation des fichiers jusqu’aux finitions haut de gamme.',
    etapes: [
      {
        num: '01',
        icon: 'layers',
        titre: 'Prépresse & épreuves de contrôle',
        description: 'Sécuriser les couleurs, les formats et les supports avant tirage.',
        points: [
          'Contrôle technique des fichiers HD',
          'Conseil papier, grammage et format',
          'Bon à tirer (BAT) numérique ou imprimé',
        ],
      },
      {
        num: '02',
        icon: 'printer',
        titre: 'Production offset, numérique & grand format',
        description: 'Imprimer avec une précision industrielle dans des délais exigeants.',
        points: [
          'Brochures, catalogues et rapports annuels',
          'Sacs luxe, pochettes à rabats et papeterie',
          'Bâches, adhésifs, kakemonos et PLV',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'sparkles',
        titre: 'Finitions, façonnage & livraison',
        description: 'Sublimer chaque pièce et livrer vos tirages prêts à distribuer.',
        points: [
          'Pelliculage soft-touch, vernis sélectif, dorure',
          'Reliure, découpe sur mesure et conditionnement',
          'Contrôle qualité et livraison sur site',
        ],
      },
    ],
  },

  audiovisuel: {
    intro:
      'Trois étapes pour transformer vos projets, événements et messages clés en contenus vidéo percutants prêts à diffuser.',
    etapes: [
      {
        num: '01',
        icon: 'clapperboard',
        titre: 'Conception & préparation du tournage',
        description: 'Cadrer le récit, les formats et la logistique avant la première prise.',
        points: [
          'Scénario, conducteur et storyboard',
          'Repérages, casting et plan de tournage',
          'Direction artistique et choix des formats',
        ],
      },
      {
        num: '02',
        icon: 'video',
        titre: 'Tournage & captation multi-caméras',
        description: 'Capturer l’impact terrain avec une image et un son de qualité broadcast.',
        points: [
          'Films institutionnels et documentaires',
          'Captation d’événements, conférences et interviews',
          'Prises de vue studio et terrain',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'wand',
        titre: 'Post-production & déclinaisons sociales',
        description: 'Livrer des vidéos rythmées et optimisées pour chaque canal.',
        points: [
          'Montage, étalonnage et sound design',
          'Motion graphics, titres et sous-titrage',
          'Exports TV, web et capsules réseaux sociaux',
        ],
      },
    ],
  },

  'objets-publicitaires-textile': {
    intro:
      'Trois étapes pour concevoir des dotations durables, soignées et personnalisées qui valorisent votre signature.',
    etapes: [
      {
        num: '01',
        icon: 'gift',
        titre: 'Sourcing & sélection sur mesure',
        description: 'Choisir les matières et les gammes adaptées à votre image et budget.',
        points: [
          'Coffrets VIP (bambou, liège, similicuir)',
          'Textile corporate (polos, vestes, casquettes)',
          'Gourdes, sacs à dos et carnets artisanaux',
        ],
      },
      {
        num: '02',
        icon: 'shirt',
        titre: 'Marquage & personnalisation fine',
        description: 'Apposer votre logo avec une finition nette et durable dans le temps.',
        points: [
          'Broderie haute densité et sérigraphie',
          'Gravure laser sur métal, bois et bambou',
          'Impression UV et validation sur échantillon',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'package',
        titre: 'Assemblage des kits & livraison',
        description: 'Recevoir des dotations prêtes à remettre à vos équipes et partenaires.',
        points: [
          'Mise en coffret et kits collaborateurs',
          'Contrôle qualité pièce par pièce',
          'Conditionnement et livraison Dakar & régions',
        ],
      },
    ],
  },

  'evenementiel-stands-signaletique': {
    intro:
      'Trois étapes pour scénographier vos lieux et sécuriser la réussite de vos événements, de la conception à la pose finale.',
    etapes: [
      {
        num: '01',
        icon: 'tent',
        titre: 'Scénographie & conception spatiale',
        description: 'Imaginer un lieu lisible, accueillant et à l’image de votre organisation.',
        points: [
          'Plans d’aménagement et parcours visiteurs',
          'Conception d’arches, stands et villages',
          'Sélection du mobilier et des finitions',
        ],
      },
      {
        num: '02',
        icon: 'signpost',
        titre: 'Fabrication & signalétique sur mesure',
        description: 'Produire des structures robustes et une signalétique élégante.',
        points: [
          'Pupitres, roll-ups, totems et fonds de scène',
          'Signalétique intérieure, plaques dorées et labos',
          'Chapiteaux et habillages grand format',
        ],
        featured: true,
      },
      {
        num: '03',
        icon: 'truck',
        titre: 'Logistique, montage & suivi sur site',
        description: 'Assurer un déploiement fluide et sans stress jusqu’au démontage.',
        points: [
          'Transport, montage et pose sécurisée',
          'Coordination des équipes techniques le jour J',
          'Contrôle final et démontage propre',
        ],
      },
    ],
  },
};
