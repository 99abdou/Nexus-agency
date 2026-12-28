"""
Script d'initialisation des données de base NEXUS Agency (idempotent).
Exécution :
    python scripts/seed.py
ou via import dans les tests / management command.
"""
import os
import sys
from io import BytesIO
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'nexus.settings')

import django
django.setup()

from django.core.files.base import ContentFile
from PIL import Image
from apps.expertises.models import Expertise, StatutPublication
from apps.media_library.models import Media
from apps.realisations.models import Realisation, RealisationVisuel
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite


EXPERTISES_INITIALES = [
    {
        'ordre': 1,
        'slug': 'conseil-campagnes-360',
        'titre': 'Conseil & campagnes 360°',
        'resume': 'Stratégie de communication globale, plan média multi-canaux et déploiement de campagnes intégrées au Sénégal et en Afrique de l’Ouest.',
        'livrables': [
            'Audit et plateforme de marque',
            'Stratégie et plan de campagne 360°',
            'Planification média et coordination opérationnelle',
        ],
        'est_nexus_one': False,
        'seo_titre': 'Conseil & campagnes 360° | NEXUS Agency',
        'seo_description': 'Accompagnement stratégique et campagnes de communication 360° sur mesure au Sénégal.',
    },
    {
        'ordre': 2,
        'slug': 'creation-graphique-identite',
        'titre': 'Création graphique & identité',
        'resume': 'Conception d’identités visuelles fortes, chartes graphiques complètes et supports éditoriaux imprimés ou numériques.',
        'livrables': [
            'Logotype et déclinaisons',
            'Charte graphique complète',
            'Kit de communication print & digital',
        ],
        'est_nexus_one': False,
        'seo_titre': 'Création graphique & identité visuelle | NEXUS Agency',
        'seo_description': 'Design de marque, chartes graphiques et direction artistique par NEXUS Agency.',
    },
    {
        'ordre': 3,
        'slug': 'impression-edition',
        'titre': 'Impression & édition (Nexus One)',
        'resume': 'Pôle intégré Nexus One pour l’impression offset, numérique, grand format et l’édition corporate avec contrôle qualité rigoureux.',
        'livrables': [
            'Brochures, catalogues et rapports annuels',
            'Supports grand format et PLV',
            'Finitions spéciales (pelliculage, vernis sélectif, dorure)',
        ],
        'est_nexus_one': True,
        'seo_titre': 'Impression & édition Nexus One | NEXUS Agency',
        'seo_description': 'Impression professionnelle petit et grand format au Sénégal avec le pôle Nexus One.',
    },
    {
        'ordre': 4,
        'slug': 'audiovisuel',
        'titre': 'Audiovisuel',
        'resume': 'Production de films institutionnels, spots publicitaires, captations d’événements et contenus vidéo adaptés aux réseaux sociaux.',
        'livrables': [
            'Films institutionnels et reportages',
            'Spots TV, radio et capsules sociales',
            'Post-production et motion design',
        ],
        'est_nexus_one': False,
        'seo_titre': 'Production audiovisuelle | NEXUS Agency',
        'seo_description': 'Réalisation vidéo, motion design et production publicitaire au Sénégal.',
    },
    {
        'ordre': 5,
        'slug': 'objets-publicitaires-textile',
        'titre': 'Objets publicitaires & textile',
        'resume': 'Sourcing et personnalisation de cadeaux d’entreprise, textile professionnel et articles promotionnels durables.',
        'livrables': [
            'Textile corporate (polos, t-shirts, casquettes)',
            'Goodies et coffrets VIP personnalisés',
            'Marquage sérigraphie, broderie, DTF ou gravure laser',
        ],
        'est_nexus_one': False,
        'seo_titre': 'Objets publicitaires & textile | NEXUS Agency',
        'seo_description': 'Personnalisation d’objets publicitaires et de textiles d’entreprise à Dakar.',
    },
    {
        'ordre': 6,
        'slug': 'evenementiel-stands-signaletique',
        'titre': 'Événementiel, stands & signalétique',
        'resume': 'Scénographie, conception de stands sur mesure, habillage de sites et signalétique intérieure/extérieure.',
        'livrables': [
            'Conception et montage de stands d’exposition',
            'Signalétique corporate et directionnelle',
            'Logistique événementielle clé en main',
        ],
        'est_nexus_one': False,
        'seo_titre': 'Événementiel, stands & signalétique | NEXUS Agency',
        'seo_description': 'Stands sur mesure, signalétique et organisation d’événements professionnels au Sénégal.',
    },
]


REALISATIONS_INITIALES = [
    {
        'slug': 'campagne-lancement-teranga-fintech',
        'titre': 'Campagne de lancement 360° — Teranga Pay (Maquette)',
        'expertise_slugs': ['conseil-campagnes-360', 'creation-graphique-identite'],
        'contexte': 'Projet de démonstration illustrant le lancement d’une solution de paiement mobile fictive au Sénégal.',
        'mission': 'Définir le positionnement, déployer l’identité visuelle et orchestrer une campagne multicanale Dakar et régions.',
        'livrables': ['Plateforme de marque', 'Affichage urbain', 'Kit réseaux sociaux'],
        'credits': 'NEXUS Agency (contenu fictif de démonstration)',
        'client': 'Teranga Pay (Fictif)',
        'lieu': 'Dakar & régions',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (18, 52, 86),
    },
    {
        'slug': 'identite-visuelle-atelier-sine',
        'titre': 'Identité visuelle & packaging — Atelier Sine (Maquette)',
        'expertise_slugs': ['creation-graphique-identite'],
        'contexte': 'Projet fictif d’une marque agroalimentaire sénégalaise souhaitant moderniser son image.',
        'mission': 'Refonte complète du logo, création de la charte graphique et conception d’emballages.',
        'livrables': ['Logotype', 'Charte graphique', 'Gamme packaging'],
        'credits': 'NEXUS Agency (contenu fictif de démonstration)',
        'client': 'Atelier Sine (Fictif)',
        'lieu': 'Sine Saloum',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (145, 72, 34),
    },
    {
        'slug': 'rapport-annuel-edition-nexus-one',
        'titre': 'Rapport annuel & brochures institutionnelles — Nexus One (Maquette)',
        'expertise_slugs': ['impression-edition', 'creation-graphique-identite'],
        'contexte': 'Démonstration du savoir-faire Nexus One sur les tirages institutionnels haute finition.',
        'mission': 'Mise en page, impression offset 500 exemplaires et finition vernis sélectif.',
        'livrables': ['Rapport annuel 64 pages', 'Brochures A5', 'Pochettes à rabats'],
        'credits': 'Pôle Nexus One (contenu fictif de démonstration)',
        'client': 'Groupe Horizon Atlantique (Fictif)',
        'lieu': 'Atelier Dakar',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (32, 92, 68),
    },
    {
        'slug': 'film-institutionnel-port-ndar',
        'titre': 'Film institutionnel — Port de Ndar (Maquette)',
        'expertise_slugs': ['audiovisuel'],
        'contexte': 'Projet de démonstration audiovisuelle mettant en valeur une infrastructure logistique fictive.',
        'mission': 'Écriture du scénario, tournage multi-caméras, prises de vue drone et montage.',
        'livrables': ['Film 3 min HD', 'Teaser 45 sec', 'Capsules sociales'],
        'credits': 'Studio Audiovisuel NEXUS (contenu fictif)',
        'client': 'Logistique Ndar (Fictif)',
        'lieu': 'Saint-Louis',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (48, 48, 96),
    },
    {
        'slug': 'dotation-textile-goodies-salon-dakar',
        'titre': 'Dotation textile & coffrets — Forum Énergie Dakar (Maquette)',
        'expertise_slugs': ['objets-publicitaires-textile'],
        'contexte': 'Exemple de dotation complète pour un forum professionnel fictif à Dakar.',
        'mission': 'Sourcing textile brodé, carnets personnalisés et stylos gravés dans des délais courts.',
        'livrables': ['300 polos brodés', '300 coffrets conférenciers', 'Badges personnalisés'],
        'credits': 'NEXUS Agency (contenu fictif de démonstration)',
        'client': 'Forum Énergie (Fictif)',
        'lieu': 'Dakar',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (112, 34, 72),
    },
    {
        'slug': 'stand-sur-mesure-fidak-expo',
        'titre': 'Stand modulaire & signalétique — Expo Industrie (Maquette)',
        'expertise_slugs': ['evenementiel-stands-signaletique', 'impression-edition'],
        'contexte': 'Projet de démonstration d’aménagement d’espace d’exposition de 36 m².',
        'mission': 'Conception 3D, fabrication du stand, signalétique lumineuse et installation sur site.',
        'livrables': ['Plans 3D', 'Structure stand 36 m²', 'Totems signalétiques'],
        'credits': 'NEXUS Agency (contenu fictif de démonstration)',
        'client': 'Expo Industrie Sénégal (Fictif)',
        'lieu': 'Dakar · FIDAK',
        'autorisation_citation': True,
        'est_maquette': True,
        'couleur_rgb': (24, 24, 32),
    },
]


def _creer_image_demo(nom_fichier: str, couleur_rgb: tuple[int, int, int], alt: str) -> Media:
    media_existant = Media.objects.filter(titre=nom_fichier).first()
    if media_existant:
        return media_existant
    img = Image.new('RGB', (1200, 800), color=couleur_rgb)
    buffer = BytesIO()
    img.save(buffer, format='WEBP', quality=85)
    media = Media(titre=nom_fichier, alt=alt)
    media.fichier.save(f'{nom_fichier}.webp', ContentFile(buffer.getvalue()), save=False)
    media.save()
    return media


def seed_all():
    expertises_map = {}
    for item in EXPERTISES_INITIALES:
        exp, _ = Expertise.objects.update_or_create(
            slug=item['slug'],
            defaults={
                'titre': item['titre'],
                'resume': item['resume'],
                'livrables': item['livrables'],
                'est_nexus_one': item['est_nexus_one'],
                'ordre': item['ordre'],
                'seo_titre': item['seo_titre'],
                'seo_description': item['seo_description'],
                'status': StatutPublication.PUBLIE,
            },
        )
        expertises_map[exp.slug] = exp

    realisations_creees = []
    for item in REALISATIONS_INITIALES:
        media_demo = _creer_image_demo(
            f"demo-{item['slug']}",
            item['couleur_rgb'],
            f"Visuel de démonstration pour {item['titre']}",
        )
        real, _ = Realisation.objects.update_or_create(
            slug=item['slug'],
            defaults={
                'titre': item['titre'],
                'contexte': item['contexte'],
                'mission': item['mission'],
                'livrables': item['livrables'],
                'credits': item['credits'],
                'client': item['client'],
                'lieu': item.get('lieu', ''),
                'autorisation_citation': item['autorisation_citation'],
                'est_maquette': item['est_maquette'],
                'seo_titre': item['titre'],
                'seo_description': item['contexte'][:160],
                'image_partage': media_demo,
                'status': StatutPublication.PUBLIE,
            },
        )
        real.expertises.set([expertises_map[s] for s in item['expertise_slugs']])
        if not real.visuels.exists():
            RealisationVisuel.objects.create(
                realisation=real,
                media=media_demo,
                legende=f"Aperçu — {item['titre']}",
                ordre=1,
            )
        realisations_creees.append(real)

        # Associer une réalisation à l'expertise principale si non encore définie
        premier_slug = item['expertise_slugs'][0]
        exp_principale = expertises_map[premier_slug]
        if exp_principale.realisation_associee is None:
            exp_principale.realisation_associee = real
            exp_principale.save(update_fields=['realisation_associee'])

    # Réglages globaux
    accueil = ReglageAccueil.charger()
    if not accueil.presentation:
        accueil.presentation = (
            "NEXUS Agency est une agence sénégalaise de communication 360° "
            "alliant conseil stratégique, création, impression Nexus One, audiovisuel, "
            "objets publicitaires et événementiel."
        )
    if accueil.projet_mis_en_image is None and realisations_creees:
        accueil.projet_mis_en_image = realisations_creees[0]
    accueil.save()
    if accueil.realisations_choisies.count() == 0 and len(realisations_creees) >= 3:
        accueil.realisations_choisies.set(realisations_creees[:3])

    agence = ReglageAgence.charger()
    if not agence.presentation:
        agence.presentation = "Agence sénégalaise de communication 360° au service des marques et institutions."
    if not agence.ancrage_senegal:
        agence.ancrage_senegal = "Présence opérationnelle à Dakar et déploiement sur l'ensemble du territoire sénégalais."
    if not agence.etapes_brief_livraison:
        agence.etapes_brief_livraison = [
            {'titre': '1. Brief & écoute', 'description': 'Analyse du besoin, des objectifs et des contraintes de délai.'},
            {'titre': '2. Conception & conseil', 'description': 'Proposition créative, technique et budgétaire structurée.'},
            {'titre': '3. Production & contrôle', 'description': 'Fabrication, tournage ou développement avec suivi qualité.'},
            {'titre': '4. Livraison & déploiement', 'description': 'Installation, remise des livrables et bilan.'},
        ]
    agence.signature = 'We create and connect.'
    agence.save()

    # RéglageSite : ne jamais inventer de coordonnées ni durée légale
    ReglageSite.charger()
    return expertises_map, realisations_creees


if __name__ == '__main__':
    exps, reals = seed_all()
    print(f"Seed terminé : {len(exps)} expertises, {len(reals)} réalisations, 3 réglages globaux.")
