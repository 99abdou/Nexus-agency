from rest_framework import serializers
from apps.expertises.models import Expertise, StatutPublication
from apps.media_library.models import Media
from apps.realisations.models import Realisation, RealisationVideo, RealisationVisuel


class MediaPublicSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    url_originale = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = (
            'id',
            'url',
            'url_originale',
            'alt',
            'focal_x',
            'focal_y',
            'largeur',
            'hauteur',
            'mime_type',
        )

    def get_url(self, obj):
        request = self.context.get('request')
        url = obj.url_publique
        if request and url:
            return request.build_absolute_uri(url)
        return url

    def get_url_originale(self, obj):
        request = self.context.get('request')
        url = obj.fichier.url if obj.fichier else ''
        if request and url:
            return request.build_absolute_uri(url)
        return url


class ExpertiseResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expertise
        fields = ('titre', 'slug', 'est_nexus_one')


class RealisationResumeSerializer(serializers.ModelSerializer):
    image_partage = MediaPublicSerializer(read_only=True)

    class Meta:
        model = Realisation
        fields = ('titre', 'slug', 'est_maquette', 'image_partage', 'published_at', 'lieu')


class ExpertisePublicSerializer(serializers.ModelSerializer):
    realisation_associee = serializers.SerializerMethodField()

    class Meta:
        model = Expertise
        fields = (
            'titre',
            'slug',
            'resume',
            'livrables',
            'est_nexus_one',
            'ordre',
            'seo_titre',
            'seo_description',
            'realisation_associee',
        )

    def get_realisation_associee(self, obj):
        real = obj.realisation_associee
        if not real or real.status != StatutPublication.PUBLIE:
            return None
        return RealisationResumeSerializer(real, context=self.context).data


class RealisationVisuelSerializer(serializers.ModelSerializer):
    media = MediaPublicSerializer(read_only=True)

    class Meta:
        model = RealisationVisuel
        fields = ('ordre', 'legende', 'media')


class RealisationVideoSerializer(serializers.ModelSerializer):
    image_fixe = MediaPublicSerializer(read_only=True)

    class Meta:
        model = RealisationVideo
        fields = ('ordre', 'url_video', 'legende', 'image_fixe')


class RealisationPublicSerializer(serializers.ModelSerializer):
    expertises = serializers.SerializerMethodField()
    visuels = RealisationVisuelSerializer(many=True, read_only=True)
    videos = RealisationVideoSerializer(many=True, read_only=True)
    image_partage = MediaPublicSerializer(read_only=True)
    client = serializers.SerializerMethodField()

    class Meta:
        model = Realisation
        fields = (
            'titre',
            'slug',
            'expertises',
            'contexte',
            'mission',
            'livrables',
            'visuels',
            'videos',
            'credits',
            'est_maquette',
            'client',
            'lieu',
            'autorisation_citation',
            'seo_titre',
            'seo_description',
            'image_partage',
            'published_at',
        )

    def get_expertises(self, obj):
        publiees = obj.expertises.filter(status=StatutPublication.PUBLIE)
        return ExpertiseResumeSerializer(publiees, many=True).data

    def get_client(self, obj):
        if obj.autorisation_citation and obj.client:
            return obj.client
        return ''
