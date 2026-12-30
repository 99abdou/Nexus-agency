import logging
from django.conf import settings
from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from api.v1.serializers.devis import (
    DemandeDevisSerializer,
    aplatir_erreurs_drf,
    calculer_payload_hash,
)
from apps.demandes.models import Demande, HistoriqueDemande
from apps.evenements.models import Evenement
from apps.expertises.models import Expertise
from apps.site_settings.models import ReglageSite
from lib.antispam import calculer_empreinte_client, verifier_et_incrementer_rate_limit
from lib.email_service import planifier_notification_demande
from lib.reference import generer_code_reference

logger = logging.getLogger('nexus.devis')
security_logger = logging.getLogger('nexus.security')


class DevisCreateView(APIView):
    """
    POST /api/v1/devis/
    Réception sécurisée, idempotente et transactionnelle des demandes de devis.
    Ouvert aux visiteurs ; si un token JWT valide est fourni, rattache la demande au compte.
    """

    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request):
        # 1. Limitation de fréquence partagée entre instances (sans IP en clair)
        empreinte = calculer_empreinte_client(request, scope='devis')
        max_req = getattr(settings, 'RATE_LIMIT_DEVIS_REQUESTS', 5)
        fenetre_min = getattr(settings, 'RATE_LIMIT_DEVIS_DURATION_MINUTES', 15)
        if not verifier_et_incrementer_rate_limit(empreinte, max_req, fenetre_min):
            security_logger.warning(
                "Rate limit devis atteint (empreinte=%s)",
                empreinte[:12],
            )
            return Response(
                {'detail': 'Trop de tentatives. Veuillez réessayer dans quelques minutes.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        # 2. Validation stricte des champs (même contrat que le formulaire)
        serializer = DemandeDevisSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'erreurs': aplatir_erreurs_drf(serializer.errors)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        data = serializer.validated_data

        # 3. Protection anti-spam par champ piège (honeypot)
        if data.get('website'):
            security_logger.warning(
                "Honeypot devis déclenché (empreinte=%s)",
                empreinte[:12],
            )
            return Response(
                {'erreurs': {'global': 'Soumission refusée par la protection anti-spam.'}},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        idempotency_key = data['idempotencyKey']
        payload_hash = calculer_payload_hash(data)

        # 4. Transaction atomique : idempotence + création demande + événement éventuel
        try:
            with transaction.atomic():
                existante = (
                    Demande.objects.select_for_update()
                    .filter(idempotency_key=idempotency_key)
                    .first()
                )
                if existante is not None:
                    if existante.payload_hash == payload_hash:
                        return Response(
                            {'reference': existante.reference},
                            status=status.HTTP_200_OK,
                        )
                    return Response(
                        {'detail': "Cette clé d'envoi a déjà été utilisée avec un contenu différent."},
                        status=status.HTTP_409_CONFLICT,
                    )

                demande = None
                for _ in range(10):
                    reference = generer_code_reference()
                    try:
                        with transaction.atomic():
                            utilisateur_connecte = (
                                request.user
                                if getattr(request, 'user', None) and request.user.is_authenticated
                                else None
                            )
                            demande = Demande.objects.create(
                                reference=reference,
                                idempotency_key=idempotency_key,
                                payload_hash=payload_hash,
                                utilisateur=utilisateur_connecte,
                                nom=data['nom'],
                                prestation=data['prestation'],
                                description=data['description'],
                                email=data['email'],
                                telephone=data['telephone'],
                                organisation=data.get('organisation', ''),
                                ville=data.get('ville', ''),
                                echeance=data.get('echeance', ''),
                                budget_fcfa=data.get('budgetFcfa'),
                                impression=data.get('impression'),
                                objets_textile=data.get('objetsTextile'),
                                evenement_campagne=data.get('evenementCampagne'),
                                etat_notification=Demande.EtatNotification.EN_ATTENTE,
                            )
                            break
                    except IntegrityError:
                        # Soit collision concurrente sur idempotency_key, soit collision sur reference
                        concurrente = Demande.objects.filter(idempotency_key=idempotency_key).first()
                        if concurrente is not None:
                            if concurrente.payload_hash == payload_hash:
                                return Response(
                                    {'reference': concurrente.reference},
                                    status=status.HTTP_200_OK,
                                )
                            return Response(
                                {'detail': "Cette clé d'envoi a déjà été utilisée avec un contenu différent."},
                                status=status.HTTP_409_CONFLICT,
                            )
                        continue

                if demande is None:
                    raise RuntimeError("Impossible de générer une référence unique.")

                HistoriqueDemande.objects.create(
                    demande=demande,
                    action="Demande reçue, référence attribuée.",
                )

                # Enregistrer l'événement demande_envoyee dans la même transaction si mesure activée
                reglage_site = ReglageSite.charger()
                if reglage_site.mesure_activee:
                    expertise_obj = None
                    cible_type = Evenement.TypeCible.SITE
                    cible_slug = data['prestation']
                    if data['prestation'] != Demande.PrestationChoix.PLUSIEURS:
                        expertise_obj = Expertise.objects.filter(slug=data['prestation']).first()
                        if expertise_obj is not None:
                            cible_type = Evenement.TypeCible.EXPERTISE

                    Evenement.objects.create(
                        type=Evenement.TypeEvenement.DEMANDE_ENVOYEE,
                        cible_type=cible_type,
                        cible_slug=cible_slug,
                        expertise=expertise_obj,
                    )

                planifier_notification_demande(demande.pk)

            return Response(
                {'reference': demande.reference},
                status=status.HTTP_201_CREATED,
            )
        except Exception as exc:
            logger.error("Erreur interne lors de l'enregistrement d'une demande de devis (%s).", type(exc).__name__)
            return Response(
                {
                    'detail': "Une erreur technique est survenue lors de l'enregistrement de votre demande. Veuillez réessayer."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
