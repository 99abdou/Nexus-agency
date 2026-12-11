from collections import defaultdict
from zoneinfo import ZoneInfo

from django.contrib.admin.views.decorators import staff_member_required
from django.core.exceptions import PermissionDenied
from django.db.models import Count
from django.db.models.functions import TruncMonth
from django.shortcuts import render
from rest_framework.response import Response
from rest_framework.views import APIView

from api.v1.permissions import IsAdminOrCommercial
from apps.demandes.models import Demande
from apps.evenements.models import Evenement
from apps.site_settings.models import ReglageSite

DAKAR_TZ = ZoneInfo('Africa/Dakar')
AVERTISSEMENT_WHATSAPP = "Un clic WhatsApp ne prouve pas qu'une conversation a commencé."


def calculer_statistiques_mensuelles():
    """Agrège les événements par mois (fuseau Africa/Dakar) avec compteurs séparés."""
    rows = (
        Evenement.objects.annotate(
            mois=TruncMonth('created_at', tzinfo=DAKAR_TZ)
        )
        .values('mois', 'type', 'cible_type')
        .annotate(total=Count('id'))
        .order_by('-mois')
    )

    tableau_par_mois = defaultdict(
        lambda: {
            'mois': '',
            'vues_expertises': 0,
            'vues_realisations': 0,
            'vues_site': 0,
            'demandes_confirmees': 0,
            'clics_whatsapp': 0,
        }
    )

    for row in rows:
        mois_dt = row['mois']
        cle_mois = mois_dt.strftime('%Y-%m') if mois_dt else 'Inconnu'
        entree = tableau_par_mois[cle_mois]
        entree['mois'] = cle_mois

        evt_type = row['type']
        cible_type = row['cible_type']
        total = row['total']

        if evt_type == Evenement.TypeEvenement.FICHE_VUE:
            if cible_type == Evenement.TypeCible.EXPERTISE:
                entree['vues_expertises'] += total
            elif cible_type == Evenement.TypeCible.REALISATION:
                entree['vues_realisations'] += total
            else:
                entree['vues_site'] += total
        elif evt_type == Evenement.TypeEvenement.DEMANDE_ENVOYEE:
            entree['demandes_confirmees'] += total
        elif evt_type == Evenement.TypeEvenement.CLIC_WHATSAPP:
            entree['clics_whatsapp'] += total

    lignes = sorted(tableau_par_mois.values(), key=lambda x: x['mois'], reverse=True)
    reglage = ReglageSite.charger()
    return {
        'fuseau_horaire': 'Africa/Dakar',
        'mesure_activee': reglage.mesure_activee,
        'total_demandes_enregistrees': Demande.objects.count(),
        'avertissement_whatsapp': AVERTISSEMENT_WHATSAPP,
        'lignes_mensuelles': lignes,
    }


class StatistiquesMensuellesAPIView(APIView):
    """GET /api/v1/statistiques/ — réservé aux rôles admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def get(self, request):
        return Response(calculer_statistiques_mensuelles())


@staff_member_required
def admin_statistiques_view(request):
    user = request.user
    if not (getattr(user, 'is_admin', False) or getattr(user, 'role', None) == 'commercial'):
        raise PermissionDenied("Accès réservé aux rôles administrateur et commercial.")

    stats = calculer_statistiques_mensuelles()
    return render(
        request,
        'admin/statistiques.html',
        {
            'title': 'Statistiques mensuelles (Africa/Dakar)',
            **stats,
        },
    )
