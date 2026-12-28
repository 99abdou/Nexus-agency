"""
Export portable des contenus NEXUS Agency au format JSON (hors données sensibles).
Exécution :
    python scripts/export_data.py --output exports/contenus.json
"""
import argparse
import json
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'nexus.settings')

import django
django.setup()

from django.utils import timezone
from apps.expertises.models import Expertise
from apps.media_library.models import Media
from apps.realisations.models import Realisation
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite


def exporter_contenus(include_leads: bool = False) -> dict:
    medias = [
        {
            'id': m.id,
            'titre': m.titre,
            'fichier': m.fichier.name if m.fichier else '',
            'fichier_recadre': m.fichier_recadre.name if m.fichier_recadre else '',
            'alt': m.alt,
            'focal_x': m.focal_x,
            'focal_y': m.focal_y,
            'largeur': m.largeur,
            'hauteur': m.hauteur,
        }
        for m in Media.objects.all().order_by('id')
    ]

    expertises = [
        {
            'titre': e.titre,
            'slug': e.slug,
            'resume': e.resume,
            'livrables': e.livrables,
            'est_nexus_one': e.est_nexus_one,
            'ordre': e.ordre,
            'status': e.status,
            'seo_titre': e.seo_titre,
            'seo_description': e.seo_description,
            'realisation_associee_slug': e.realisation_associee.slug if e.realisation_associee else None,
        }
        for e in Expertise.objects.select_related('realisation_associee').order_by('ordre', 'id')
    ]

    realisations = []
    for r in Realisation.objects.prefetch_related('expertises', 'visuels__media', 'videos__image_fixe').order_by('id'):
        realisations.append({
            'titre': r.titre,
            'slug': r.slug,
            'status': r.status,
            'est_maquette': r.est_maquette,
            'expertises': list(r.expertises.values_list('slug', flat=True)),
            'contexte': r.contexte,
            'mission': r.mission,
            'livrables': r.livrables,
            'credits': r.credits,
            'client': r.client,
            'lieu': r.lieu,
            'autorisation_citation': r.autorisation_citation,
            'seo_titre': r.seo_titre,
            'seo_description': r.seo_description,
            'image_partage_id': r.image_partage_id,
            'published_at': r.published_at.isoformat() if r.published_at else None,
            'visuels': [
                {'ordre': v.ordre, 'media_id': v.media_id, 'legende': v.legende}
                for v in r.visuels.all()
            ],
            'videos': [
                {'ordre': vid.ordre, 'url_video': vid.url_video, 'image_fixe_id': vid.image_fixe_id, 'legende': vid.legende}
                for vid in r.videos.all()
            ],
        })

    accueil = ReglageAccueil.charger()
    agence = ReglageAgence.charger()
    site = ReglageSite.charger()

    export_data = {
        'export_date': timezone.now().isoformat(),
        'format_version': '1.0',
        'medias': medias,
        'expertises': expertises,
        'realisations': realisations,
        'reglages': {
            'accueil': {
                'presentation': accueil.presentation,
                'projet_mis_en_image_slug': accueil.projet_mis_en_image.slug if accueil.projet_mis_en_image else None,
                'realisations_choisies_slugs': list(accueil.realisations_choisies.values_list('slug', flat=True)),
            },
            'agence': {
                'presentation': agence.presentation,
                'ancrage_senegal': agence.ancrage_senegal,
                'etapes_brief_livraison': agence.etapes_brief_livraison,
                'signature': agence.signature,
            },
            'site': {
                'numero_whatsapp': site.numero_whatsapp,
                'email_public': site.email_public,
                'message_whatsapp': site.message_whatsapp,
                'texte_confidentialite': site.texte_confidentialite,
                'duree_conservation': site.duree_conservation,
                'mesure_activee': site.mesure_activee,
            },
        },
    }

    if include_leads:
        from apps.demandes.models import Demande
        export_data['demandes'] = [
            {
                'reference': d.reference,
                'prestation': d.prestation,
                'nom': d.nom,
                'email': d.email,
                'telephone': d.telephone,
                'organisation': d.organisation,
                'ville': d.ville,
                'echeance': d.echeance,
                'budget_fcfa': d.budget_fcfa,
                'description': d.description,
                'impression': d.impression,
                'objets_textile': d.objets_textile,
                'evenement_campagne': d.evenement_campagne,
                'etat_notification': d.etat_notification,
                'created_at': d.created_at.isoformat(),
            }
            for d in Demande.objects.all().order_by('-created_at')
        ]

    return export_data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Exporter les contenus NEXUS Agency en JSON.")
    parser.add_argument('--output', default='exports/contenus_nexus.json', help="Chemin du fichier JSON de sortie.")
    parser.add_argument('--include-leads', action='store_true', help="Inclure les demandes de devis (données personnelles).")
    args = parser.parse_args()

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    data = exporter_contenus(include_leads=args.include_leads)
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f"Export réussi : {out_path} ({len(data['expertises'])} expertises, {len(data['realisations'])} réalisations)")
