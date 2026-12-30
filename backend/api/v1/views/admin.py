import csv
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from api.v1.permissions import IsAdminOrCommercial, IsAdminOrEditeur, IsAdminUser
from api.v1.serializers.admin import (
    AdminDemandeSerializer,
    AdminDemandeTraitementSerializer,
    AdminExpertiseSerializer,
    AdminMediaSerializer,
    AdminRealisationSerializer,
    AdminReglageAccueilSerializer,
    AdminReglageAgenceSerializer,
    AdminReglageSiteSerializer,
    AdminUserSerializer,
    EchangeDemandeSerializer,
    NoteDemandeSerializer,
    PropositionDemandeSerializer,
    RappelDemandeSerializer,
)
from apps.demandes.models import (
    Demande,
    EchangeDemande,
    HistoriqueDemande,
    NoteDemande,
    PropositionDemande,
    RappelDemande,
)
from apps.expertises.models import Expertise, StatutPublication
from apps.media_library.models import Media
from apps.realisations.models import Realisation
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite
from lib.email_service import envoyer_notification_demande_synchrone

User = get_user_model()
DELAI_ATTENTE_ALERTE_MINUTES = 5


def _est_admin(user) -> bool:
    return bool(user and user.is_authenticated and getattr(user, 'is_admin', False))


def _est_editeur(user) -> bool:
    return bool(user and user.is_authenticated and getattr(user, 'role', None) == 'editeur')


def _est_commercial(user) -> bool:
    return bool(user and user.is_authenticated and getattr(user, 'role', None) == 'commercial')


def _safe_csv_cell(val) -> str:
    text = '' if val is None else str(val)
    if text and text[0] in ('=', '+', '-', '@', '\t', '\r'):
        return "'" + text
    return text


class AdminDashboardView(APIView):
    """GET /api/v1/admin/dashboard/?periode=7|30|90 — données adaptées au rôle."""

    permission_classes = [(IsAdminOrEditeur | IsAdminOrCommercial)]

    def get(self, request):
        try:
            periode = int(request.query_params.get('periode', 30))
        except (TypeError, ValueError):
            periode = 30
        if periode not in (7, 30, 90):
            periode = 30

        payload = {
            'periode': periode,
            'role': request.user.role,
        }

        if _est_admin(request.user) or _est_editeur(request.user):
            payload['realisations_publiees'] = Realisation.objects.filter(
                status=StatutPublication.PUBLIE
            ).count()
            payload['realisations_brouillons'] = Realisation.objects.filter(
                status=StatutPublication.BROUILLON
            ).count()

        if _est_admin(request.user) or _est_commercial(request.user):
            depuis = timezone.now() - timedelta(days=periode)
            qs_periode = Demande.objects.filter(created_at__gte=depuis)

            demandes_recues = qs_periode.count()
            a_traiter = qs_periode.filter(statut_commercial=Demande.StatutCommercial.NOUVELLE).count()
            devis_envoyes = qs_periode.filter(statut_commercial=Demande.StatutCommercial.DEVIS_ENVOYE).count()
            gagnees = qs_periode.filter(statut_commercial=Demande.StatutCommercial.ACCEPTEE).count()
            taux = round((gagnees / demandes_recues) * 100) if demandes_recues > 0 else 0

            counts_prest = dict(
                qs_periode.values_list('prestation').annotate(total=Count('id'))
            )
            par_prestation = [
                {
                    'slug': slug,
                    'label': label,
                    'total': counts_prest.get(slug, 0),
                }
                for slug, label in Demande.PrestationChoix.choices
            ]
            par_prestation.sort(key=lambda x: x['total'], reverse=True)

            counts_stat = dict(
                qs_periode.values_list('statut_commercial').annotate(total=Count('id'))
            )
            par_statut = [
                {
                    'code': code,
                    'label': label,
                    'total': counts_stat.get(code, 0),
                }
                for code, label in Demande.StatutCommercial.choices
            ]

            seuil_attente = timezone.now() - timedelta(minutes=DELAI_ATTENTE_ALERTE_MINUTES)
            nb_echecs = Demande.objects.filter(etat_notification=Demande.EtatNotification.ECHEC).count()
            nb_bloquees = Demande.objects.filter(
                etat_notification=Demande.EtatNotification.EN_ATTENTE,
                created_at__lt=seuil_attente,
            ).count()

            dernieres = Demande.objects.select_related('assignee_a').order_by('-created_at')[:5]

            payload.update({
                'demandes_recues': demandes_recues,
                'a_traiter': a_traiter,
                'total_nouvelles': Demande.objects.filter(
                    statut_commercial=Demande.StatutCommercial.NOUVELLE
                ).count(),
                'devis_envoyes': devis_envoyes,
                'taux_transformation': taux,
                'par_prestation': par_prestation,
                'par_statut': par_statut,
                'alertes': {
                    'nb_echecs': nb_echecs,
                    'nb_attente_prolongee': nb_bloquees,
                    'delai_alerte_minutes': DELAI_ATTENTE_ALERTE_MINUTES,
                },
                'dernieres_demandes': AdminDemandeSerializer(dernieres, many=True).data,
            })

        return Response(payload)


class AdminNotificationsView(APIView):
    """GET /api/v1/admin/notifications/ — résumé léger pour le polling temps réel admin."""

    permission_classes = [IsAdminOrCommercial]

    def get(self, request):
        nouvelles_qs = Demande.objects.filter(
            statut_commercial=Demande.StatutCommercial.NOUVELLE
        ).order_by('-created_at')
        total_nouvelles = nouvelles_qs.count()

        recentes = list(
            Demande.objects.order_by('-created_at').values(
                'id',
                'reference',
                'nom',
                'prestation',
                'statut_commercial',
                'created_at',
            )[:12]
        )
        labels_prestation = dict(Demande.PrestationChoix.choices)
        labels_statut = dict(Demande.StatutCommercial.choices)
        notifications = [
            {
                'id': item['id'],
                'reference': item['reference'],
                'nom': item['nom'],
                'prestation': item['prestation'],
                'prestation_libelle': labels_prestation.get(item['prestation'], item['prestation']),
                'statut_commercial': item['statut_commercial'],
                'statut_commercial_libelle': labels_statut.get(item['statut_commercial'], item['statut_commercial']),
                'est_nouvelle': item['statut_commercial'] == Demande.StatutCommercial.NOUVELLE,
                'created_at': item['created_at'].isoformat(),
            }
            for item in recentes
        ]

        derniere_id = recentes[0]['id'] if recentes else 0
        seuil_attente = timezone.now() - timedelta(minutes=DELAI_ATTENTE_ALERTE_MINUTES)
        nb_echecs = Demande.objects.filter(etat_notification=Demande.EtatNotification.ECHEC).count()
        nb_bloquees = Demande.objects.filter(
            etat_notification=Demande.EtatNotification.EN_ATTENTE,
            created_at__lt=seuil_attente,
        ).count()

        return Response({
            'total_nouvelles': total_nouvelles,
            'derniere_id': derniere_id,
            'alertes': {
                'nb_echecs': nb_echecs,
                'nb_attente_prolongee': nb_bloquees,
                'delai_alerte_minutes': DELAI_ATTENTE_ALERTE_MINUTES,
            },
            'notifications': notifications,
        })


class AdminDemandeListView(APIView):
    """GET /api/v1/admin/demandes/ — admin et commercial (recherche, filtres, compteurs)."""

    permission_classes = [IsAdminOrCommercial]

    def get(self, request):
        base_qs = Demande.objects.select_related('assignee_a').prefetch_related(
            'notes_internes__auteur', 'historique__auteur'
        ).order_by('-created_at')

        search = (request.query_params.get('search') or '').strip()
        prestation = (request.query_params.get('prestation') or '').strip()
        statut_commercial = (request.query_params.get('statut_commercial') or '').strip()
        etat = (request.query_params.get('etat_notification') or '').strip()
        assignee_a = (request.query_params.get('assignee_a') or '').strip()

        if search:
            base_qs = base_qs.filter(
                Q(reference__icontains=search)
                | Q(nom__icontains=search)
                | Q(description__icontains=search)
                | Q(ville__icontains=search)
                | Q(organisation__icontains=search)
            )
        if prestation:
            base_qs = base_qs.filter(prestation=prestation)
        if etat:
            base_qs = base_qs.filter(etat_notification=etat)
        if assignee_a == 'me':
            base_qs = base_qs.filter(assignee_a=request.user)
        elif assignee_a == 'none':
            base_qs = base_qs.filter(assignee_a__isnull=True)
        elif assignee_a.isdigit():
            base_qs = base_qs.filter(assignee_a_id=int(assignee_a))

        counts_stat = dict(
            base_qs.values_list('statut_commercial').annotate(total=Count('id'))
        )
        compteurs_statuts = {
            'toutes': base_qs.count(),
            **{code: counts_stat.get(code, 0) for code, _ in Demande.StatutCommercial.choices},
        }

        qs = base_qs.filter(statut_commercial=statut_commercial) if statut_commercial else base_qs

        seuil_attente = timezone.now() - timedelta(minutes=DELAI_ATTENTE_ALERTE_MINUTES)
        nb_echecs = Demande.objects.filter(etat_notification=Demande.EtatNotification.ECHEC).count()
        nb_bloquees = Demande.objects.filter(
            etat_notification=Demande.EtatNotification.EN_ATTENTE,
            created_at__lt=seuil_attente,
        ).count()

        return Response({
            'alertes': {
                'nb_echecs': nb_echecs,
                'nb_attente_prolongee': nb_bloquees,
                'delai_alerte_minutes': DELAI_ATTENTE_ALERTE_MINUTES,
            },
            'compteurs_statuts': compteurs_statuts,
            'results': AdminDemandeSerializer(qs, many=True).data,
        })


def _charger_demande_detail(pk):
    return get_object_or_404(
        Demande.objects.select_related('assignee_a').prefetch_related(
            'notes_internes__auteur',
            'echanges__auteur',
            'propositions__auteur',
            'rappels__responsable',
            'rappels__cree_par',
            'historique__auteur',
        ),
        pk=pk,
    )


class AdminDemandeDetailView(APIView):
    """
    GET / PATCH /api/v1/admin/demandes/<pk>/ — admin et commercial
    DELETE /api/v1/admin/demandes/<pk>/ — admin uniquement
    """

    def get_permissions(self):
        if self.request.method == 'DELETE':
            return [IsAdminUser()]
        return [IsAdminOrCommercial()]

    def get(self, request, pk):
        demande = _charger_demande_detail(pk)
        return Response(AdminDemandeSerializer(demande, context={'request': request}).data)

    def patch(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        ancien_statut = demande.statut_commercial
        ancien_assignee_id = demande.assignee_a_id

        serializer = AdminDemandeTraitementSerializer(demande, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        demande = serializer.save()

        if demande.statut_commercial != ancien_statut:
            HistoriqueDemande.objects.create(
                demande=demande,
                auteur=request.user,
                action=f"Statut mis à jour : « {demande.get_statut_commercial_display()} ».",
            )
        if demande.assignee_a_id != ancien_assignee_id:
            nom_cible = (
                (demande.assignee_a.nom or demande.assignee_a.email)
                if demande.assignee_a
                else 'Non assignée'
            )
            HistoriqueDemande.objects.create(
                demande=demande,
                auteur=request.user,
                action=f"Prise en charge / assignation : {nom_cible}.",
            )

        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data)

    def delete(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        demande.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminDemandeNoteCreateView(APIView):
    """POST /api/v1/admin/demandes/<pk>/notes/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def post(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        serializer = NoteDemandeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        NoteDemande.objects.create(
            demande=demande,
            auteur=request.user,
            contenu=serializer.validated_data['contenu'].strip(),
        )
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action="Note interne ajoutée.",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data, status=status.HTTP_201_CREATED)


class AdminDemandeEchangeCreateView(APIView):
    """POST /api/v1/admin/demandes/<pk>/echanges/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def post(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        serializer = EchangeDemandeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        echange = serializer.save(demande=demande, auteur=request.user)
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action=f"Échange enregistré ({echange.get_canal_display()}).",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data, status=status.HTTP_201_CREATED)


class AdminDemandePropositionCreateView(APIView):
    """POST /api/v1/admin/demandes/<pk>/propositions/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        serializer = PropositionDemandeSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        prop = serializer.save(demande=demande, auteur=request.user)
        montant_txt = f" ({prop.montant_fcfa:,} FCFA)".replace(',', ' ') if prop.montant_fcfa else ''
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action=f"Proposition enregistrée : « {prop.titre} »{montant_txt} — {prop.get_statut_display()}.",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(
            AdminDemandeSerializer(demande, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class AdminDemandePropositionDetailView(APIView):
    """PATCH / DELETE /api/v1/admin/demandes/<pk>/propositions/<prop_id>/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def patch(self, request, pk, prop_id):
        demande = get_object_or_404(Demande, pk=pk)
        prop = get_object_or_404(PropositionDemande, pk=prop_id, demande=demande)
        ancien_statut = prop.statut
        serializer = PropositionDemandeSerializer(
            prop, data=request.data, partial=True, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        prop = serializer.save()
        if prop.statut != ancien_statut:
            HistoriqueDemande.objects.create(
                demande=demande,
                auteur=request.user,
                action=f"Proposition « {prop.titre} » passée à « {prop.get_statut_display()} ».",
            )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande, context={'request': request}).data)

    def delete(self, request, pk, prop_id):
        demande = get_object_or_404(Demande, pk=pk)
        prop = get_object_or_404(PropositionDemande, pk=prop_id, demande=demande)
        titre = prop.titre
        if prop.fichier_document:
            prop.fichier_document.delete(save=False)
        prop.delete()
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action=f"Proposition « {titre} » supprimée.",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande, context={'request': request}).data)


class AdminDemandeRappelCreateView(APIView):
    """POST /api/v1/admin/demandes/<pk>/rappels/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def post(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        serializer = RappelDemandeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        responsable = serializer.validated_data.get('responsable') or demande.assignee_a or request.user
        rappel = serializer.save(
            demande=demande,
            responsable=responsable,
            cree_par=request.user,
        )
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action=f"Rappel programmé : « {rappel.motif} » ({rappel.date_rappel.strftime('%d/%m/%Y %H:%M')}).",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data, status=status.HTTP_201_CREATED)


class AdminDemandeRappelDetailView(APIView):
    """PATCH / DELETE /api/v1/admin/demandes/<pk>/rappels/<rappel_id>/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def patch(self, request, pk, rappel_id):
        demande = get_object_or_404(Demande, pk=pk)
        rappel = get_object_or_404(RappelDemande, pk=rappel_id, demande=demande)
        ancien_effectue = rappel.effectue
        serializer = RappelDemandeSerializer(rappel, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        rappel = serializer.save()
        if rappel.effectue != ancien_effectue:
            rappel.effectue_at = timezone.now() if rappel.effectue else None
            rappel.save(update_fields=['effectue_at'])
            etat_txt = 'effectué' if rappel.effectue else 'rouvert'
            HistoriqueDemande.objects.create(
                demande=demande,
                auteur=request.user,
                action=f"Rappel « {rappel.motif} » marqué comme {etat_txt}.",
            )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data)

    def delete(self, request, pk, rappel_id):
        demande = get_object_or_404(Demande, pk=pk)
        rappel = get_object_or_404(RappelDemande, pk=rappel_id, demande=demande)
        motif = rappel.motif
        rappel.delete()
        HistoriqueDemande.objects.create(
            demande=demande,
            auteur=request.user,
            action=f"Rappel « {motif} » supprimé.",
        )
        demande = _charger_demande_detail(demande.pk)
        return Response(AdminDemandeSerializer(demande).data)


class AdminDemandeExportCSVView(APIView):
    """GET /api/v1/admin/demandes/export-csv/ — admin et commercial."""

    permission_classes = [IsAdminOrCommercial]

    def get(self, request):
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="nexus_demandes_devis.csv"'
        response.write('\ufeff')
        writer = csv.writer(response, delimiter=';')
        writer.writerow([
            'Référence',
            'Date',
            'Nom',
            'Prestation',
            'Statut commercial',
            'Assignée à',
            'E-mail',
            'Téléphone',
            'Ville',
            'Organisation',
            'Échéance',
            'Budget FCFA',
            'Description',
            'État notification',
        ])
        for d in Demande.objects.select_related('assignee_a').order_by('-created_at'):
            writer.writerow([
                _safe_csv_cell(d.reference),
                _safe_csv_cell(d.created_at.isoformat()),
                _safe_csv_cell(d.nom),
                _safe_csv_cell(d.get_prestation_display()),
                _safe_csv_cell(d.get_statut_commercial_display()),
                _safe_csv_cell(
                    (d.assignee_a.nom or d.assignee_a.email) if d.assignee_a else 'Non assignée'
                ),
                _safe_csv_cell(d.email),
                _safe_csv_cell(d.telephone),
                _safe_csv_cell(d.ville),
                _safe_csv_cell(d.organisation),
                _safe_csv_cell(d.echeance),
                _safe_csv_cell(d.budget_fcfa or ''),
                _safe_csv_cell(d.description),
                _safe_csv_cell(d.etat_notification),
            ])
        return response


class AdminEquipeListView(APIView):
    """GET /api/v1/admin/equipe/ — liste des membres staff pour l'assignation (admin/commercial)."""

    permission_classes = [IsAdminOrCommercial]

    def get(self, request):
        membres = User.objects.filter(
            is_active=True,
            is_staff=True,
            role__in=[User.Role.ADMIN, User.Role.COMMERCIAL, User.Role.EDITEUR],
        ).order_by('nom', 'email')
        return Response([
            {
                'id': u.id,
                'nom': u.nom or u.email,
                'email': u.email,
                'role': u.role,
            }
            for u in membres
        ])


class AdminDemandeRelancerView(APIView):
    """POST /api/v1/admin/demandes/<pk>/relancer/ — admin uniquement."""

    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        demande = get_object_or_404(Demande, pk=pk)
        succes = envoyer_notification_demande_synchrone(demande)
        demande.refresh_from_db()
        return Response({
            'succes': succes,
            'demande': AdminDemandeSerializer(demande).data,
        })


class _EditorialOrCommercialReadMixin:
    """Admin/Éditeur : lecture + écriture ; Commercial : lecture publiée uniquement."""

    def check_permissions_lecture_ecriture(self, request):
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return _est_admin(request.user) or _est_editeur(request.user) or _est_commercial(request.user)
        return _est_admin(request.user) or _est_editeur(request.user)


class AdminExpertiseListCreateView(_EditorialOrCommercialReadMixin, generics.ListCreateAPIView):
    serializer_class = AdminExpertiseSerializer
    pagination_class = None

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]

    def get_queryset(self):
        qs = Expertise.objects.all().order_by('ordre', 'titre')
        if _est_commercial(self.request.user) and not _est_admin(self.request.user):
            return qs.filter(status=StatutPublication.PUBLIE)
        return qs


class AdminExpertiseDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminExpertiseSerializer

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]

    def get_queryset(self):
        qs = Expertise.objects.all()
        if _est_commercial(self.request.user) and not _est_admin(self.request.user):
            return qs.filter(status=StatutPublication.PUBLIE)
        return qs


class AdminRealisationListCreateView(generics.ListCreateAPIView):
    serializer_class = AdminRealisationSerializer
    pagination_class = None

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]

    def get_queryset(self):
        qs = (
            Realisation.objects.all()
            .prefetch_related('expertises', 'visuels__media', 'videos')
            .order_by('-updated_at')
        )
        if _est_commercial(self.request.user) and not _est_admin(self.request.user):
            return qs.filter(status=StatutPublication.PUBLIE)
        return qs


class AdminRealisationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminRealisationSerializer

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]

    def get_queryset(self):
        qs = Realisation.objects.all().prefetch_related('expertises', 'visuels__media', 'videos')
        if _est_commercial(self.request.user) and not _est_admin(self.request.user):
            return qs.filter(status=StatutPublication.PUBLIE)
        return qs


class AdminMediaListCreateView(generics.ListCreateAPIView):
    serializer_class = AdminMediaSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = None
    queryset = Media.objects.all().order_by('-created_at')

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]


class AdminMediaDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminMediaSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    queryset = Media.objects.all()

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [IsAdminOrEditeur()]


class AdminUserListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/v1/admin/users/ — admin uniquement."""

    permission_classes = [IsAdminUser]
    serializer_class = AdminUserSerializer
    pagination_class = None
    queryset = User.objects.all().order_by('-date_joined')


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/v1/admin/users/<pk>/ — admin uniquement."""

    permission_classes = [IsAdminUser]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()

    def perform_destroy(self, instance):
        if instance.pk == self.request.user.pk:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("Vous ne pouvez pas supprimer votre propre compte administrateur connecté.")
        instance.delete()


class AdminReglagesView(APIView):
    """
    GET/PATCH /api/v1/admin/reglages/
    - accueil & agence : admin + editeur (lecture aussi pour commercial)
    - site : admin uniquement
    """

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [(IsAdminOrEditeur | IsAdminOrCommercial)()]
        return [(IsAdminOrEditeur)()]

    def get(self, request):
        accueil = ReglageAccueil.charger()
        agence = ReglageAgence.charger()
        payload = {
            'accueil': AdminReglageAccueilSerializer(accueil).data,
            'agence': AdminReglageAgenceSerializer(agence).data,
        }
        if _est_admin(request.user):
            site = ReglageSite.charger()
            payload['site'] = AdminReglageSiteSerializer(site).data
        return Response(payload)

    def patch(self, request):
        accueil = ReglageAccueil.charger()
        agence = ReglageAgence.charger()

        if 'site' in request.data and not _est_admin(request.user):
            return Response(
                {'detail': 'Seul un administrateur peut modifier les réglages généraux du site.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if 'accueil' in request.data:
            s_acc = AdminReglageAccueilSerializer(accueil, data=request.data['accueil'], partial=True)
            s_acc.is_valid(raise_exception=True)
            s_acc.save()

        if 'agence' in request.data:
            s_ag = AdminReglageAgenceSerializer(agence, data=request.data['agence'], partial=True)
            s_ag.is_valid(raise_exception=True)
            s_ag.save()

        if 'site' in request.data and _est_admin(request.user):
            site = ReglageSite.charger()
            s_site = AdminReglageSiteSerializer(site, data=request.data['site'], partial=True)
            s_site.is_valid(raise_exception=True)
            s_site.save()

        return self.get(request)
