from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from api.v1.permissions import IsAdminOrEditeur, PublicReadOnly
from api.v1.serializers.public import (
    ExpertisePublicSerializer,
    RealisationPublicSerializer,
    RealisationResumeSerializer,
)
from apps.expertises.models import Expertise, StatutPublication
from apps.realisations.models import Realisation
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite
from lib.preview import generer_token_previsualisation, verifier_token_previsualisation


class ExpertiseListView(generics.ListAPIView):
    """Liste des expertises publiées."""

    permission_classes = [PublicReadOnly]
    serializer_class = ExpertisePublicSerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Expertise.objects.filter(status=StatutPublication.PUBLIE)
            .select_related('realisation_associee', 'realisation_associee__image_partage')
            .order_by('ordre', 'titre')
        )


class ExpertiseDetailView(generics.RetrieveAPIView):
    """Détail d'une expertise publiée par slug."""

    permission_classes = [PublicReadOnly]
    serializer_class = ExpertisePublicSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Expertise.objects.filter(status=StatutPublication.PUBLIE).select_related(
            'realisation_associee', 'realisation_associee__image_partage'
        )


class RealisationListView(generics.ListAPIView):
    """Liste des réalisations publiées, filtrables par ?expertise=<slug>."""

    permission_classes = [PublicReadOnly]
    serializer_class = RealisationPublicSerializer
    pagination_class = None

    def get_queryset(self):
        qs = (
            Realisation.objects.filter(status=StatutPublication.PUBLIE)
            .prefetch_related('expertises', 'visuels__media', 'videos__image_fixe')
            .select_related('image_partage')
            .order_by('-published_at', '-created_at')
        )
        expertise_slug = self.request.query_params.get('expertise')
        if expertise_slug:
            qs = qs.filter(
                expertises__slug=expertise_slug,
                expertises__status=StatutPublication.PUBLIE,
            ).distinct()
        return qs


class RealisationDetailView(generics.RetrieveAPIView):
    """Détail d'une réalisation publiée par slug."""

    permission_classes = [PublicReadOnly]
    serializer_class = RealisationPublicSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return (
            Realisation.objects.filter(status=StatutPublication.PUBLIE)
            .prefetch_related('expertises', 'visuels__media', 'videos__image_fixe')
            .select_related('image_partage')
        )


class ReglagesPublicsView(APIView):
    """Retourne uniquement les champs publics des réglages du site."""

    permission_classes = [PublicReadOnly]

    def get(self, request):
        accueil = ReglageAccueil.charger()
        agence = ReglageAgence.charger()
        site = ReglageSite.charger()

        projet_mis_en_image = None
        if accueil.projet_mis_en_image and accueil.projet_mis_en_image.status == StatutPublication.PUBLIE:
            projet_mis_en_image = RealisationResumeSerializer(
                accueil.projet_mis_en_image, context={'request': request}
            ).data

        realisations_choisies = RealisationResumeSerializer(
            accueil.realisations_choisies.filter(status=StatutPublication.PUBLIE)[:3],
            many=True,
            context={'request': request},
        ).data

        return Response({
            'accueil': {
                'presentation': accueil.presentation,
                'projet_mis_en_image': projet_mis_en_image,
                'realisations_choisies': realisations_choisies,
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
                'mesure_activee': site.mesure_activee,
            },
        })


class PreviewTokenView(APIView):
    """Génère un token signé de prévisualisation pour un administrateur ou un éditeur."""

    permission_classes = [IsAdminOrEditeur]

    def post(self, request):
        type_objet = request.data.get('type')
        slug = request.data.get('slug')
        if type_objet not in ('realisation', 'expertise') or not slug:
            return Response(
                {'detail': "Paramètres invalides : 'type' ('realisation'|'expertise') et 'slug' requis."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        token = generer_token_previsualisation(type_objet, slug)
        return Response({'token': token})


class _BasePreviewView(APIView):
    """Accès sécurisé aux brouillons (token signé ou session Admin/Éditeur)."""

    permission_classes = [PublicReadOnly]

    def _est_autorise(self, request, type_objet: str, slug: str) -> bool:
        user = request.user
        if user and user.is_authenticated:
            if getattr(user, 'is_admin', False) or getattr(user, 'role', None) == 'editeur':
                return True
        token = request.query_params.get('token', '')
        return verifier_token_previsualisation(token, type_objet, slug)


class PreviewRealisationView(_BasePreviewView):
    def get(self, request, slug):
        if not self._est_autorise(request, 'realisation', slug):
            return Response(
                {'detail': 'Accès refusé à la prévisualisation.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        realisation = get_object_or_404(
            Realisation.objects.prefetch_related('expertises', 'visuels__media', 'videos__image_fixe')
            .select_related('image_partage'),
            slug=slug,
        )
        data = RealisationPublicSerializer(realisation, context={'request': request}).data
        data['status'] = realisation.status
        data['est_previsualisation'] = True
        response = Response(data)
        response['X-Robots-Tag'] = 'noindex, nofollow'
        return response


class PreviewExpertiseView(_BasePreviewView):
    def get(self, request, slug):
        if not self._est_autorise(request, 'expertise', slug):
            return Response(
                {'detail': 'Accès refusé à la prévisualisation.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        expertise = get_object_or_404(
            Expertise.objects.select_related('realisation_associee', 'realisation_associee__image_partage'),
            slug=slug,
        )
        data = ExpertisePublicSerializer(expertise, context={'request': request}).data
        data['status'] = expertise.status
        data['est_previsualisation'] = True
        response = Response(data)
        response['X-Robots-Tag'] = 'noindex, nofollow'
        return response
