from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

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
from apps.realisations.models import Realisation, RealisationVideo, RealisationVisuel
from apps.site_settings.models import ReglageAccueil, ReglageAgence, ReglageSite

User = get_user_model()


class NoteDemandeSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()

    class Meta:
        model = NoteDemande
        fields = ('id', 'auteur', 'auteur_nom', 'contenu', 'created_at')
        read_only_fields = ('id', 'auteur', 'auteur_nom', 'created_at')

    def get_auteur_nom(self, obj):
        if not obj.auteur:
            return 'Équipe'
        return obj.auteur.nom or obj.auteur.email


class HistoriqueDemandeSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()

    class Meta:
        model = HistoriqueDemande
        fields = ('id', 'auteur_nom', 'action', 'created_at')

    def get_auteur_nom(self, obj):
        if not obj.auteur:
            return 'Système'
        return obj.auteur.nom or obj.auteur.email


class EchangeDemandeSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()
    canal_libelle = serializers.CharField(source='get_canal_display', read_only=True)

    class Meta:
        model = EchangeDemande
        fields = (
            'id',
            'auteur',
            'auteur_nom',
            'canal',
            'canal_libelle',
            'resume',
            'date_echange',
            'created_at',
        )
        read_only_fields = ('id', 'auteur', 'auteur_nom', 'canal_libelle', 'created_at')

    def get_auteur_nom(self, obj):
        if not obj.auteur:
            return 'Équipe'
        return obj.auteur.nom or obj.auteur.email


class PropositionDemandeSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()
    statut_libelle = serializers.CharField(source='get_statut_display', read_only=True)
    fichier_document_url = serializers.SerializerMethodField()
    fichier_document_nom = serializers.SerializerMethodField()

    class Meta:
        model = PropositionDemande
        fields = (
            'id',
            'auteur',
            'auteur_nom',
            'titre',
            'montant_fcfa',
            'validite_jusqu_au',
            'details',
            'lien_document',
            'fichier_document',
            'fichier_document_url',
            'fichier_document_nom',
            'statut',
            'statut_libelle',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'auteur',
            'auteur_nom',
            'fichier_document_url',
            'fichier_document_nom',
            'statut_libelle',
            'created_at',
            'updated_at',
        )

    def validate_fichier_document(self, value):
        if not value:
            return value
        max_size = 15 * 1024 * 1024
        if value.size > max_size:
            raise serializers.ValidationError("Le fichier ne doit pas dépasser 15 Mo.")
        allowed_ext = ('.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.png', '.jpg', '.jpeg')
        lower_name = value.name.lower()
        if not lower_name.endswith(allowed_ext):
            raise serializers.ValidationError(
                "Format non autorisé. Formats acceptés : PDF, Office ou image."
            )
        # Vérification basique de la signature (magic bytes) contre les fichiers exécutables déguisés
        head = value.read(8)
        value.seek(0)
        if head.startswith((b'MZ', b'\x7fELF', b'#!')):
            raise serializers.ValidationError("Contenu de fichier refusé pour des raisons de sécurité.")
        if lower_name.endswith('.pdf') and not head.startswith(b'%PDF-'):
            raise serializers.ValidationError("Le fichier PDF semble invalide ou corrompu.")
        return value

    def get_auteur_nom(self, obj):
        if not obj.auteur:
            return 'Équipe'
        return obj.auteur.nom or obj.auteur.email

    def get_fichier_document_url(self, obj):
        if not obj.fichier_document:
            return ''
        url = obj.fichier_document.url
        request = self.context.get('request')
        if request is not None:
            return request.build_absolute_uri(url)
        return url

    def get_fichier_document_nom(self, obj):
        if not obj.fichier_document:
            return ''
        return obj.fichier_document.name.rsplit('/', 1)[-1]


class RappelDemandeSerializer(serializers.ModelSerializer):
    responsable_nom = serializers.SerializerMethodField()
    cree_par_nom = serializers.SerializerMethodField()

    class Meta:
        model = RappelDemande
        fields = (
            'id',
            'responsable',
            'responsable_nom',
            'cree_par_nom',
            'date_rappel',
            'motif',
            'effectue',
            'effectue_at',
            'created_at',
        )
        read_only_fields = ('id', 'responsable_nom', 'cree_par_nom', 'effectue_at', 'created_at')

    def get_responsable_nom(self, obj):
        if not obj.responsable:
            return 'Non assigné'
        return obj.responsable.nom or obj.responsable.email

    def get_cree_par_nom(self, obj):
        if not obj.cree_par:
            return 'Système'
        return obj.cree_par.nom or obj.cree_par.email

    def validate_responsable(self, value):
        if value is not None and not value.is_staff:
            raise serializers.ValidationError("Seul un membre de l'équipe peut être responsable d'un rappel.")
        return value


class AdminDemandeSerializer(serializers.ModelSerializer):
    prestation_libelle = serializers.CharField(source='get_prestation_display', read_only=True)
    statut_commercial_libelle = serializers.CharField(source='get_statut_commercial_display', read_only=True)
    assignee_a_nom = serializers.SerializerMethodField()
    notes_internes = NoteDemandeSerializer(many=True, read_only=True)
    echanges = EchangeDemandeSerializer(many=True, read_only=True)
    propositions = PropositionDemandeSerializer(many=True, read_only=True)
    rappels = RappelDemandeSerializer(many=True, read_only=True)
    historique = HistoriqueDemandeSerializer(many=True, read_only=True)

    class Meta:
        model = Demande
        fields = (
            'id',
            'reference',
            'nom',
            'prestation',
            'prestation_libelle',
            'description',
            'email',
            'telephone',
            'organisation',
            'ville',
            'echeance',
            'budget_fcfa',
            'impression',
            'objets_textile',
            'evenement_campagne',
            'statut_commercial',
            'statut_commercial_libelle',
            'assignee_a',
            'assignee_a_nom',
            'etat_notification',
            'derniere_erreur',
            'notification_tentatives',
            'notification_envoyee_at',
            'notification_maj_at',
            'notes_internes',
            'echanges',
            'propositions',
            'rappels',
            'historique',
            'created_at',
        )

    def get_assignee_a_nom(self, obj):
        if not obj.assignee_a:
            return 'Non assignée'
        return obj.assignee_a.nom or obj.assignee_a.email


class AdminDemandeTraitementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Demande
        fields = ('statut_commercial', 'assignee_a')

    def validate_assignee_a(self, value):
        if value is not None and not value.is_staff:
            raise serializers.ValidationError("Seul un membre de l'équipe peut être assigné à une demande.")
        return value


class AdminMediaSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    url_originale = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = (
            'id',
            'titre',
            'fichier',
            'alt',
            'focal_x',
            'focal_y',
            'crop_x',
            'crop_y',
            'crop_width',
            'crop_height',
            'largeur',
            'hauteur',
            'taille_octets',
            'mime_type',
            'url',
            'url_originale',
            'created_at',
        )
        read_only_fields = ('largeur', 'hauteur', 'taille_octets', 'mime_type', 'created_at')

    def get_url(self, obj):
        request = self.context.get('request')
        url = obj.url_publique
        return request.build_absolute_uri(url) if request and url else url

    def get_url_originale(self, obj):
        request = self.context.get('request')
        url = obj.fichier.url if obj.fichier else ''
        return request.build_absolute_uri(url) if request and url else url

    def validate(self, attrs):
        crop_vals = [
            attrs.get('crop_x', getattr(self.instance, 'crop_x', None)),
            attrs.get('crop_y', getattr(self.instance, 'crop_y', None)),
            attrs.get('crop_width', getattr(self.instance, 'crop_width', None)),
            attrs.get('crop_height', getattr(self.instance, 'crop_height', None)),
        ]
        if any(v is not None for v in crop_vals) and not all(v is not None for v in crop_vals):
            raise serializers.ValidationError(
                "Les 4 coordonnées de recadrage (X, Y, largeur, hauteur) sont requises ensemble."
            )
        return attrs


class AdminExpertiseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expertise
        fields = (
            'id',
            'titre',
            'slug',
            'resume',
            'livrables',
            'realisation_associee',
            'est_nexus_one',
            'ordre',
            'seo_titre',
            'seo_description',
            'status',
            'updated_at',
        )


class AdminRealisationVisuelSerializer(serializers.ModelSerializer):
    media_detail = AdminMediaSerializer(source='media', read_only=True)

    class Meta:
        model = RealisationVisuel
        fields = ('id', 'media', 'media_detail', 'legende', 'ordre')


class AdminRealisationVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = RealisationVideo
        fields = ('id', 'url_video', 'image_fixe', 'legende', 'ordre')


class AdminRealisationSerializer(serializers.ModelSerializer):
    visuels = AdminRealisationVisuelSerializer(many=True, read_only=True)
    videos = AdminRealisationVideoSerializer(many=True, read_only=True)
    visuels_input = serializers.ListField(
        child=serializers.DictField(), write_only=True, required=False
    )
    videos_input = serializers.ListField(
        child=serializers.DictField(), write_only=True, required=False
    )

    class Meta:
        model = Realisation
        fields = (
            'id',
            'titre',
            'slug',
            'expertises',
            'contexte',
            'mission',
            'livrables',
            'credits',
            'est_maquette',
            'client',
            'lieu',
            'autorisation_citation',
            'seo_titre',
            'seo_description',
            'image_partage',
            'status',
            'published_at',
            'visuels',
            'videos',
            'visuels_input',
            'videos_input',
            'updated_at',
        )
        read_only_fields = ('published_at', 'updated_at')

    def validate(self, attrs):
        status_val = attrs.get('status', getattr(self.instance, 'status', StatutPublication.BROUILLON))
        client_val = attrs.get('client', getattr(self.instance, 'client', ''))
        auth_val = attrs.get(
            'autorisation_citation',
            getattr(self.instance, 'autorisation_citation', False),
        )
        if status_val == StatutPublication.PUBLIE and client_val and client_val.strip() and not auth_val:
            raise serializers.ValidationError({
                'autorisation_citation': (
                    "Impossible de publier une réalisation qui cite un client sans "
                    "l'autorisation explicite de le citer."
                )
            })
        return attrs

    def _sync_media_inlines(self, instance, visuels_input, videos_input):
        if visuels_input is not None:
            instance.visuels.all().delete()
            for idx, item in enumerate(visuels_input):
                if item.get('media'):
                    RealisationVisuel.objects.create(
                        realisation=instance,
                        media_id=item['media'],
                        legende=item.get('legende', ''),
                        ordre=item.get('ordre', idx + 1),
                    )
        if videos_input is not None:
            instance.videos.all().delete()
            for idx, item in enumerate(videos_input):
                if item.get('url_video'):
                    if not item.get('image_fixe'):
                        raise serializers.ValidationError({
                            'videos_input': "Une image fixe est obligatoire pour chaque vidéo."
                        })
                    RealisationVideo.objects.create(
                        realisation=instance,
                        url_video=item['url_video'],
                        image_fixe_id=item['image_fixe'],
                        legende=item.get('legende', ''),
                        ordre=item.get('ordre', idx + 1),
                    )

    def create(self, validated_data):
        visuels_input = validated_data.pop('visuels_input', None)
        videos_input = validated_data.pop('videos_input', None)
        expertises = validated_data.pop('expertises', [])
        instance = Realisation(**validated_data)
        try:
            instance.save()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict if hasattr(exc, 'message_dict') else exc.messages)
        if expertises:
            instance.expertises.set(expertises)
        self._sync_media_inlines(instance, visuels_input, videos_input)
        return instance

    def update(self, instance, validated_data):
        visuels_input = validated_data.pop('visuels_input', None)
        videos_input = validated_data.pop('videos_input', None)
        expertises = validated_data.pop('expertises', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        try:
            instance.save()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict if hasattr(exc, 'message_dict') else exc.messages)
        if expertises is not None:
            instance.expertises.set(expertises)
        self._sync_media_inlines(instance, visuels_input, videos_input)
        return instance


class AdminUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'email', 'nom', 'role', 'is_active', 'password', 'date_joined', 'last_login')
        read_only_fields = ('id', 'date_joined', 'last_login')

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        if not password:
            raise serializers.ValidationError({'password': 'Le mot de passe est obligatoire à la création.'})
        role = validated_data.get('role', User.Role.EDITEUR)
        user = User.objects.create_user(
            email=validated_data['email'],
            password=password,
            nom=validated_data.get('nom', ''),
            role=role,
            is_active=validated_data.get('is_active', True),
            is_superuser=(role == User.Role.ADMIN),
        )
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.is_staff = instance.role != User.Role.CLIENT
        instance.is_superuser = instance.role == User.Role.ADMIN
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class AdminReglageAccueilSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReglageAccueil
        fields = ('projet_mis_en_image', 'presentation', 'realisations_choisies', 'updated_at')

    def validate_realisations_choisies(self, value):
        if len(value) > 3:
            raise serializers.ValidationError("Vous ne pouvez choisir que 3 réalisations au maximum.")
        return value


class AdminReglageAgenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReglageAgence
        fields = ('presentation', 'ancrage_senegal', 'etapes_brief_livraison', 'signature', 'updated_at')


class AdminReglageSiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReglageSite
        fields = (
            'numero_whatsapp',
            'email_public',
            'message_whatsapp',
            'texte_confidentialite',
            'duree_conservation',
            'mesure_activee',
            'updated_at',
        )
