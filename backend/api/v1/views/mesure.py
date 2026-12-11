from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from api.v1.serializers.devis import StrictFieldsMixin, aplatir_erreurs_drf
from apps.evenements.models import Evenement
from apps.expertises.models import Expertise
from apps.realisations.models import Realisation
from apps.site_settings.models import ReglageSite
from lib.antispam import calculer_empreinte_client, verifier_et_incrementer_rate_limit


class MesureInputSerializer(StrictFieldsMixin, serializers.Serializer):
    TYPES_AUTORISES = (
        (Evenement.TypeEvenement.FICHE_VUE, 'Fiche vue'),
        (Evenement.TypeEvenement.CLIC_WHATSAPP, 'Clic WhatsApp'),
    )
    type = serializers.ChoiceField(
        choices=TYPES_AUTORISES,
        required=True,
        error_messages={
            'invalid_choice': "Seuls les événements 'fiche_vue' et 'clic_whatsapp' sont acceptés.",
        },
    )
    cible_type = serializers.ChoiceField(
        choices=Evenement.TypeCible.choices,
        required=False,
        default=Evenement.TypeCible.SITE,
    )
    cible_slug = serializers.SlugField(max_length=140, required=False, allow_blank=True, default='')


class MesureCreateView(APIView):
    """
    POST /api/v1/mesure/
    Enregistre fiche_vue ou clic_whatsapp sans donnée personnelle,
    uniquement lorsque ReglageSite.mesure_activee est activée.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        empreinte = calculer_empreinte_client(request, scope='mesure')
        if not verifier_et_incrementer_rate_limit(empreinte, max_requetes=60, fenetre_minutes=1):
            return Response(
                {'detail': 'Trop de requêtes de mesure.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        serializer = MesureInputSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        reglage_site = ReglageSite.charger()
        if not reglage_site.mesure_activee:
            return Response({'enregistre': False}, status=status.HTTP_200_OK)

        data = serializer.validated_data
        cible_type = data['cible_type']
        cible_slug = data.get('cible_slug', '')
        expertise_obj = None
        realisation_obj = None

        if cible_slug:
            if cible_type == Evenement.TypeCible.EXPERTISE:
                expertise_obj = Expertise.objects.filter(slug=cible_slug).first()
            elif cible_type == Evenement.TypeCible.REALISATION:
                realisation_obj = Realisation.objects.filter(slug=cible_slug).first()

        Evenement.objects.create(
            type=data['type'],
            cible_type=cible_type,
            cible_slug=cible_slug,
            expertise=expertise_obj,
            realisation=realisation_obj,
        )
        return Response({'enregistre': True}, status=status.HTTP_201_CREATED)
